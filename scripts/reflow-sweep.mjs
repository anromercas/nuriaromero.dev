#!/usr/bin/env node
// QA reflow sweep (NRD-478): page width vs viewport width with the text enlarged
// (200 % by default; --text 125|150|175|200).
// Serves a build over node:http and drives the installed Chrome over CDP.
// Node built-ins only; CI runs it through `pnpm check:reflow:dist`. Exit: 0 every page measured and fits, 1 overflow,
// 2 usage/setup error, a requested page missing from the build, a page that does
// not answer 2xx or does not load in 30 s, or no page left to measure (2 wins).
import http from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, readFile, stat } from "node:fs/promises";
import { existsSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  parseArgs,
  listPages,
  chromePath,
  summarize,
  formatTable,
  UsageError,
  usageLine,
  helpText,
  fontPlan,
  rootFontStatement,
  pillOffenders,
  skipParkedPages,
  isOffender,
  widerMeasure,
  overflowSummary,
  chromeArgs,
  startupFailure,
  startChrome,
  ChromePortTimeout,
  CHROME_START_ATTEMPTS,
  DEADLINES,
  PROFILE_REMOVE_ATTEMPTS,
  PROFILE_REMOVE_DELAY_MS,
  removeWithRetries,
  selectRequested,
  pageFailure,
  problemLines,
  finalExit,
} from "./lib/reflow-sweep.mjs";
import { parkedRoutes } from "../src/data/seo-intents.ts";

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

// Setup errors are thrown so the `finally` in main() still closes Chrome and
// the local server; the top-level handler prints the reason and exits 2.
function fail(msg) {
  throw new Error(msg);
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

async function launchChrome(bin, profile, waitMs, closeMs) {
  const child = spawn(bin, chromeArgs(profile, process.env), {
    stdio: ["ignore", "ignore", "pipe"],
  });
  // Keep the last 8 KB of stderr and drain it for the whole run.
  let stderr = "";
  child.stderr.on("data", (d) => {
    stderr = (stderr + d).slice(-8192);
  });
  const failed = new Promise((_, rej) => {
    child.once("error", rej);
    child.once("exit", (code, signal) =>
      rej(new Error(startupFailure({ code, signal, stderr }))),
    );
  });
  failed.catch(() => {});
  const portFile = path.join(profile, "DevToolsActivePort");
  const deadline = Date.now() + waitMs;
  while (Date.now() < deadline) {
    if (existsSync(portFile)) {
      const [port] = (await readFile(portFile, "utf8")).split("\n");
      if (port) return { child, port: Number(port) };
    }
    await Promise.race([sleep(100), failed]);
  }
  await closeChrome(child, closeMs);
  throw new ChromePortTimeout();
}

// Asks Chrome to close, waits closeMs, forces it down and waits up to 2 s more.
// A child that never spawned (no pid) or already exited returns at once; the
// stderr pipe is destroyed and the child unref'd so nothing holds the process.
async function closeChrome(child, closeMs) {
  if (
    child.pid !== undefined &&
    child.exitCode === null &&
    child.signalCode === null
  ) {
    const exits = (ms) =>
      once(child, "exit", { signal: AbortSignal.timeout(ms) }).then(
        () => true,
        () => false,
      );
    const closed = exits(closeMs);
    child.kill("SIGTERM");
    if (!(await closed)) {
      const forced = exits(2000);
      child.kill("SIGKILL");
      await forced;
    }
  }
  child.stderr?.destroy();
  child.unref();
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
        setTimeout(() => {
          const i = waiters.indexOf(w);
          if (i >= 0) waiters.splice(i, 1);
          reject(new Error(`timeout waiting for ${method}`));
        }, ms).unref();
      }),
    close: () => ws.close(),
  };
}

const measureScript = (plan, openDetails) => `(async () => {
  const isOffender = ${isOffender.toString()};
  const widerMeasure = ${widerMeasure.toString()};
  ${rootFontStatement(plan)}
  await document.fonts.ready;
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await frames();
  const vw = window.innerWidth;
  const label = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") +
    (el.classList.length ? "." + el.classList[0] : "");
  const measure = () => {
    const offenders = [...document.querySelectorAll("body *")]
      .map((el) => ({ el, r: el.getBoundingClientRect(), v: getComputedStyle(el).visibility }))
      .filter(({ r, v }) => isOffender(r, v, vw))
      .sort((a, b) => b.r.right - a.r.right)
      .slice(0, 5)
      .map(({ el, r }) => ({ selector: label(el), right: Math.round(r.right), width: Math.round(r.width) }));
    return { pageWidth: document.documentElement.scrollWidth, viewportWidth: vw, offenders };
  };
  const closed = measure();
  ${
    openDetails
      ? `const shut = [...document.querySelectorAll("details:not([open])")];
  let opened = null;
  if (shut.length) {
    for (const d of shut) d.open = true;
    await frames();
    opened = measure();
    for (const d of shut) d.open = false;
  }
  return widerMeasure(closed, opened);`
      : "return closed;"
  }
})()`;

// Header controls (NRD-487): rendered links, buttons and images of the fixed
// header, plus the opened «Servicios» dropdown links, against the viewport.
const HEADER_MEASURE = `(async () => {
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const vw = window.innerWidth;
  const rendered = (el) =>
    el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible";
  const label = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") +
    (el.classList.length ? "." + el.classList[0] : "");
  const seen = new Set();
  const out = [];
  const collect = (els) => {
    for (const el of els) {
      if (seen.has(el) || !rendered(el)) continue;
      seen.add(el);
      const r = el.getBoundingClientRect();
      if (r.left < -0.5 || r.right > vw + 0.5)
        out.push({
          selector: label(el),
          text: (el.textContent || el.getAttribute("alt") || el.getAttribute("aria-label") || "").trim().replace(/\\s+/g, " ").slice(0, 40),
          left: Math.round(r.left),
          right: Math.round(r.right),
        });
    }
  };
  collect(document.querySelectorAll("header a, header button, header img"));
  const trigger = [...document.querySelectorAll("header button")].find(
    (b) => /servicios/i.test(b.textContent || "") && rendered(b),
  );
  if (trigger) {
    trigger.click();
    await frames();
    collect(document.querySelectorAll("#servicios-menu a"));
    trigger.click();
  }
  return out;
})()`;

// Header pill (NRD-554): border box of `header nav` and every rendered header
// control, with the «Servicios» dropdown links flagged so they are not judged.
const PILL_MEASURE = `(async () => {
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const rendered = (el) =>
    el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible";
  const label = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") +
    (el.classList.length ? "." + el.classList[0] : "");
  const nav = document.querySelector("header nav");
  if (!nav) return { pill: null, controls: [] };
  const site = nav.closest("header");
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  };
  const trigger = [...site.querySelectorAll("button")].find(
    (b) => /servicios/i.test(b.textContent || "") && rendered(b),
  );
  if (trigger) {
    trigger.click();
    await frames();
  }
  const pill = box(nav);
  const controls = [...site.querySelectorAll("a, button, img")]
    .filter(rendered)
    .map((el) => ({
      selector: label(el),
      text: (el.textContent || el.getAttribute("alt") || el.getAttribute("aria-label") || "").trim().replace(/\\s+/g, " ").slice(0, 40),
      ...box(el),
      inDropdown: !!el.closest("#servicios-menu"),
    }));
  if (trigger) trigger.click();
  return { pill, controls };
})()`;

async function main(argv, deadlines) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    if (e instanceof UsageError) fail(`${e.message}. ${usageLine()}`);
    throw e;
  }
  if (args.help) {
    console.log(helpText());
    return;
  }
  const plan = fontPlan(args);
  if (!existsSync(args.dist)) fail(`build directory not found: ${args.dist}`);
  let pages;
  try {
    pages = listPages(args.dist);
  } catch (e) {
    fail(e.message);
  }
  let missing = [];
  if (args.only.length) {
    const sel = selectRequested(pages, args.only);
    pages = sel.pages;
    missing = sel.missing;
  }
  if (args.skipParked) {
    const r = skipParkedPages(pages, parkedRoutes);
    pages = r.pages;
    process.stderr.write(
      `reflow-sweep: skipped ${r.skipped.length} parked page(s): ${r.skipped.join(", ")}\n`,
    );
  }

  if (!pages.length) {
    for (const line of problemLines({ missing, empty: true }))
      process.stderr.write(`${line}\n`);
    process.exitCode = 2;
    return;
  }

  const bin = chromePath(process.env, process.platform);
  const profile = await mkdtemp(path.join(tmpdir(), "reflow-sweep-"));
  let server, chrome, client;
  const rows = [];
  const failures = [];
  try {
    server = await serve(args.dist);
    const origin = `http://127.0.0.1:${server.address().port}`;
    const answered = [];
    for (const p of pages) {
      const res = await fetch(origin + p);
      await res.arrayBuffer();
      const failure = pageFailure({ path: p, status: res.status });
      if (failure) failures.push(failure);
      else answered.push(p);
    }
    pages = answered;
    if (!pages.length) {
      for (const line of problemLines({ missing, failures, empty: true }))
        process.stderr.write(`${line}\n`);
      process.exitCode = 2;
      return;
    }
    try {
      chrome = await startChrome({
        attempts: CHROME_START_ATTEMPTS,
        launch: async () =>
          launchChrome(
            bin,
            await mkdtemp(path.join(profile, "attempt-")),
            deadlines.startMs,
            deadlines.closeMs,
          ),
        onRetry: (attempt, attempts, message) =>
          process.stderr.write(
            `reflow-sweep: Chrome start attempt ${attempt} of ${attempts} failed: ${message}; retrying\n`,
          ),
      });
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
    if (plan.kind === "browser") {
      try {
        await client.send("Page.setFontSizes", {
          fontSizes: { standard: plan.standardPx },
        });
      } catch (e) {
        fail(`cannot set the browser font size over CDP: ${e.message}`);
      }
    }
    const measure = measureScript(plan, args.openDetails);
    for (const width of args.widths) {
      await client.send("Emulation.setDeviceMetricsOverride", {
        width,
        height: 800,
        deviceScaleFactor: 1,
        mobile: false,
      });
      for (const p of pages) {
        const loaded = client.once("Page.loadEventFired", deadlines.loadMs);
        await client.send("Page.navigate", { url: origin + p });
        try {
          await loaded;
        } catch {
          failures.push(
            pageFailure({
              path: p,
              loaded: false,
              width,
              ms: deadlines.loadMs,
            }),
          );
          continue;
        }
        const { result, exceptionDetails } = await client.send(
          "Runtime.evaluate",
          {
            expression: measure,
            awaitPromise: true,
            returnByValue: true,
          },
        );
        if (exceptionDetails) throw new Error(`measure failed on ${p}`);
        const row = { path: p, width, ...result.value };
        if (args.header) {
          const h = await client.send("Runtime.evaluate", {
            expression: HEADER_MEASURE,
            awaitPromise: true,
            returnByValue: true,
          });
          if (h.exceptionDetails)
            throw new Error(`header measure failed on ${p}`);
          row.headerOffenders = h.result.value;
        }
        if (args.pill) {
          const q = await client.send("Runtime.evaluate", {
            expression: PILL_MEASURE,
            awaitPromise: true,
            returnByValue: true,
          });
          if (q.exceptionDetails)
            throw new Error(`pill measure failed on ${p}`);
          const { pill, controls } = q.result.value;
          if (!pill) throw new Error(`header pill not found on ${p}`);
          row.pillOffenders = pillOffenders(pill, controls);
        }
        rows.push(row);
      }
    }
  } finally {
    client?.close();
    if (chrome) await closeChrome(chrome.child, deadlines.closeMs);
    if (server) {
      server.closeAllConnections();
      await new Promise((r) => server.close(r));
    }
    const stuck = await removeWithRetries({
      remove: () => rm(profile, { recursive: true, force: true }),
      sleep,
      attempts: PROFILE_REMOVE_ATTEMPTS,
      delayMs: PROFILE_REMOVE_DELAY_MS,
    });
    if (stuck)
      process.stderr.write(
        `reflow-sweep: could not delete the temporary profile ${profile}: ${stuck.message}\n`,
      );
  }
  const { rows: out, exitCode } = summarize(rows);
  console.log(args.json ? JSON.stringify(out, null, 2) : formatTable(out));
  for (const line of overflowSummary(out)) process.stderr.write(`${line}\n`);
  const problems = problemLines({ missing, failures });
  for (const line of problems) process.stderr.write(`${line}\n`);
  process.exitCode = finalExit(exitCode, problems);
}

// Tests call run() with short deadlines; the CLI uses the defaults (NRD-614).
export function run(argv = process.argv.slice(2), deadlines = DEADLINES) {
  return main(argv, deadlines).catch((e) => {
    process.stderr.write(`reflow-sweep: ${e.message}\n`);
    process.exit(2);
  });
}

const isEntry =
  process.argv[1] !== undefined &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) await run();
