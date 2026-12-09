#!/usr/bin/env node
// QA reflow sweep (NRD-478): page width vs viewport width with text at 200 %.
// Serves a build over node:http and drives the installed Chrome over CDP.
// Node built-ins only; not part of CI. Exit: 0 all fit, 1 overflow, 2 usage/setup error.
import http from "node:http";
import { spawn } from "node:child_process";
import { mkdtemp, rm, readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  parseArgs,
  listPages,
  chromePath,
  summarize,
  formatTable,
  UsageError,
} from "./lib/reflow-sweep.mjs";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".txt": "text/plain",
};

function fail(msg) {
  process.stderr.write(`reflow-sweep: ${msg}\n`);
  process.exit(2);
}

function serve(root) {
  const base = path.resolve(root);
  const server = http.createServer(async (req, res) => {
    try {
      let rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
      let file = path.join(base, rel);
      if (!file.startsWith(base)) throw new Error("outside");
      const st = await stat(file).catch(() => null);
      if (st?.isDirectory()) file = path.join(file, "index.html");
      const body = await readFile(file);
      res.writeHead(200, {
        "content-type": MIME[path.extname(file)] ?? "application/octet-stream",
      });
      res.end(body);
    } catch {
      res.writeHead(404).end("not found");
    }
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve(server)),
  );
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launchChrome(bin, profile) {
  const child = spawn(
    bin,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--disable-gpu",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  const failed = new Promise((_, rej) => child.once("error", rej));
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100; i++) {
    if (existsSync(portFile)) {
      const [port] = (await readFile(portFile, "utf8")).split("\n");
      if (port) return { child, port: Number(port) };
    }
    await Promise.race([sleep(100), failed]);
  }
  child.kill();
  throw new Error("Chrome did not expose a debugging port");
}

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const waiters = [];
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else if (msg.method) {
      for (const w of [...waiters]) if (w.method === msg.method) w.resolve(msg);
    }
  });
  const ready = new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", () =>
      reject(new Error("CDP connection failed")),
    );
  });
  return {
    ready,
    send: (method, params = {}) =>
      new Promise((resolve, reject) => {
        const n = ++id;
        pending.set(n, { resolve, reject });
        ws.send(JSON.stringify({ id: n, method, params }));
      }),
    once: (method, ms = 30000) =>
      new Promise((resolve, reject) => {
        const w = {
          method,
          resolve: (m) => (waiters.splice(waiters.indexOf(w), 1), resolve(m)),
        };
        waiters.push(w);
        setTimeout(
          () => reject(new Error(`timeout waiting for ${method}`)),
          ms,
        ).unref();
      }),
    close: () => ws.close(),
  };
}

const MEASURE = `(async () => {
  document.documentElement.style.fontSize = "200%";
  await document.fonts.ready;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const vw = window.innerWidth;
  const label = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") +
    (el.classList.length ? "." + el.classList[0] : "");
  const offenders = [...document.querySelectorAll("body *")]
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && r.right > vw + 0.5)
    .sort((a, b) => b.r.right - a.r.right)
    .slice(0, 5)
    .map(({ el, r }) => ({ selector: label(el), right: Math.round(r.right), width: Math.round(r.width) }));
  return { pageWidth: document.documentElement.scrollWidth, viewportWidth: vw, offenders };
})()`;

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (e) {
    if (e instanceof UsageError)
      fail(
        `${e.message}. Usage: node scripts/reflow-sweep.mjs [--dist dir] [--widths 320,375] [--only /a/,/b/] [--json]`,
      );
    throw e;
  }
  if (!existsSync(args.dist)) fail(`build directory not found: ${args.dist}`);
  let pages;
  try {
    pages = listPages(args.dist);
  } catch (e) {
    fail(e.message);
  }
  if (args.only.length) pages = pages.filter((p) => args.only.includes(p));

  const bin = chromePath(process.env, process.platform);
  const profile = await mkdtemp(path.join(tmpdir(), "reflow-sweep-"));
  let server, chrome, client;
  const rows = [];
  try {
    server = await serve(args.dist);
    const origin = `http://127.0.0.1:${server.address().port}`;
    try {
      chrome = await launchChrome(bin, profile);
    } catch (e) {
      fail(`cannot start Chrome at ${bin}: ${e.message}`);
    }
    const targets = await (
      await fetch(`http://127.0.0.1:${chrome.port}/json/list`)
    ).json();
    const page = targets.find((t) => t.type === "page");
    client = cdp(page.webSocketDebuggerUrl);
    await client.ready;
    await client.send("Page.enable");
    for (const width of args.widths) {
      await client.send("Emulation.setDeviceMetricsOverride", {
        width,
        height: 800,
        deviceScaleFactor: 1,
        mobile: false,
      });
      for (const p of pages) {
        const loaded = client.once("Page.loadEventFired");
        await client.send("Page.navigate", { url: origin + p });
        await loaded;
        const { result, exceptionDetails } = await client.send(
          "Runtime.evaluate",
          {
            expression: MEASURE,
            awaitPromise: true,
            returnByValue: true,
          },
        );
        if (exceptionDetails) throw new Error(`measure failed on ${p}`);
        rows.push({ path: p, width, ...result.value });
      }
    }
  } finally {
    client?.close();
    chrome?.child.kill();
    await new Promise((r) => (server ? server.close(r) : r()));
    await sleep(200);
    await rm(profile, { recursive: true, force: true });
  }
  const { rows: out, exitCode } = summarize(rows);
  console.log(args.json ? JSON.stringify(out, null, 2) : formatTable(out));
  process.exitCode = exitCode;
}

main().catch((e) => fail(e.message));
