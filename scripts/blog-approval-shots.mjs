// Screenshots of a finished blog post for the approval notice (ADR 0024):
//   node scripts/blog-approval-shots.mjs --slug <slug> --base-url http://localhost:4321
// Saves two full-page JPEG screenshots of /blog/<slug>/, 375 px and 1280 px
// wide, in seo/contenido/<slug>/capturas/ with the installed Chrome (CDP, the
// helpers of scripts/lib/reflow-sweep.mjs). Exit: 0 written, 1 the page or an
// image is not good enough (nothing is written), 2 usage or Chrome error.
// Provisional: removed by NRD-621.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { CONSENT_KEY } from "../src/scripts/analytics-consent.js";
import {
  ChromePortTimeout,
  chromeArgs,
  chromePath,
  removeWithRetries,
  startChrome,
  startupFailure,
} from "./lib/reflow-sweep.mjs";
import { REPO_ROOT } from "./lib/repo-root.mjs";

const SIZES = [
  { file: "movil.jpg", width: 375 },
  { file: "escritorio.jpg", width: 1280 },
];
const DEFAULT_MAX_BYTES = 1024 * 1024;
const QUALITIES = [85, 70, 55, 40];
const ANSWER_MS = 30000;

class Usage extends Error {}
class Rejected extends Error {}

function parse(argv) {
  const opts = {
    slug: null,
    baseUrl: "http://localhost:4321",
    root: REPO_ROOT,
    maxBytes: DEFAULT_MAX_BYTES,
  };
  const names = {
    "--slug": "slug",
    "--base-url": "baseUrl",
    "--root": "root",
    "--max-bytes": "maxBytes",
  };
  for (let i = 0; i < argv.length; i += 2) {
    const key = names[argv[i]];
    if (!key || argv[i + 1] === undefined)
      throw new Usage(`unknown or incomplete option ${argv[i]}`);
    opts[key] = argv[i + 1];
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(opts.slug ?? ""))
    throw new Usage("--slug <kebab-case slug> is required");
  try {
    opts.url = new URL(`/blog/${opts.slug}/`, opts.baseUrl);
    if (!/^https?:$/.test(opts.url.protocol)) throw new Error("protocol");
  } catch {
    throw new Usage(`--base-url must be an http(s) URL, got ${opts.baseUrl}`);
  }
  opts.maxBytes = Number(opts.maxBytes);
  if (!Number.isInteger(opts.maxBytes) || opts.maxBytes < 1)
    throw new Usage("--max-bytes must be a positive whole number");
  return opts;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method) {
      for (const l of [...listeners]) l(msg);
    }
  });
  ws.addEventListener("close", () => {
    for (const { reject } of pending.values())
      reject(new Error("Chrome closed the connection"));
    pending.clear();
  });
  const ready = new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", () =>
      reject(new Error("CDP connection failed")),
    );
  });
  return {
    ready,
    send: (method, params = {}, ms = ANSWER_MS) =>
      new Promise((resolve, reject) => {
        const n = ++id;
        const timer = setTimeout(() => {
          pending.delete(n);
          reject(
            new Error(`Chrome did not answer ${method} in ${ms / 1000} s`),
          );
        }, ms);
        const done = (fn) => (v) => {
          clearTimeout(timer);
          fn(v);
        };
        pending.set(n, { resolve: done(resolve), reject: done(reject) });
        ws.send(JSON.stringify({ id: n, method, params }));
      }),
    waitFor: (method, ms) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          listeners.splice(listeners.indexOf(l), 1);
          reject(new Error(`Chrome sent no ${method} in ${ms / 1000} s`));
        }, ms);
        const l = (msg) => {
          if (msg.method !== method) return;
          clearTimeout(timer);
          listeners.splice(listeners.indexOf(l), 1);
          resolve(msg.params);
        };
        listeners.push(l);
      }),
    close: () => ws.close(),
  };
}

async function launch(bin, profile) {
  const child = spawn(bin, chromeArgs(profile, process.env), {
    stdio: ["ignore", "ignore", "pipe"],
  });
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
  const walk = async () => {
    const deadline = Date.now() + 20000;
    const until = async (attempt) => {
      for (;;) {
        try {
          return await attempt();
        } catch {
          if (Date.now() > deadline) throw new ChromePortTimeout();
          await sleep(100);
        }
      }
    };
    const port = await until(async () => {
      const [first] = (
        await readFile(path.join(profile, "DevToolsActivePort"), "utf8")
      ).split("\n");
      if (!first) throw new Error("empty");
      return Number(first);
    });
    const target = await until(async () => {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const t = (await res.json()).find((x) => x.type === "page");
      if (!t) throw new Error("no page yet");
      return t;
    });
    const client = cdp(target.webSocketDebuggerUrl);
    await client.ready;
    return client;
  };
  try {
    return { child, client: await Promise.race([walk(), failed]) };
  } catch (e) {
    child.kill("SIGKILL");
    throw e;
  }
}

async function stop(child) {
  if (child.exitCode === null && child.signalCode === null) {
    const closed = once(child, "exit").catch(() => {});
    child.kill("SIGTERM");
    await Promise.race([closed, sleep(5000)]);
    if (child.exitCode === null && child.signalCode === null)
      child.kill("SIGKILL");
  }
  child.stderr?.destroy();
  child.unref();
}

// Scrolls to the end so lazy images load, waits for every image and returns the
// page height and the images that did not load.
const PREPARE = `(async () => {
  const step = Math.max(200, Math.floor(window.innerHeight / 2));
  for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 60));
  }
  window.scrollTo(0, 0);
  await document.fonts.ready;
  const images = [...document.images];
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline && images.some((i) => !i.complete))
    await new Promise((r) => setTimeout(r, 100));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return {
    height: Math.ceil(document.documentElement.scrollHeight),
    broken: images.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.currentSrc || i.src),
  };
})()`;

async function capture(client, url, width, maxBytes) {
  const send = client.send;
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  // The site then shows every section without its scroll animation and jumps
  // back to the top at once, so the shot has no hidden block or covered title.
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  const loaded = client.waitFor("Page.loadEventFired", 30000);
  loaded.catch(() => {});
  const nav = await send("Page.navigate", { url: url.href });
  if (nav.errorText) throw new Rejected(`${url.href}: ${nav.errorText}`);
  await loaded;
  const { result, exceptionDetails } = await send(
    "Runtime.evaluate",
    { expression: PREPARE, awaitPromise: true, returnByValue: true },
    60000,
  );
  if (exceptionDetails) throw new Error("the page could not be prepared");
  const { height, broken } = result.value;
  if (broken.length)
    throw new Rejected(
      `an image did not load at ${width} px: ${broken.join(", ")}`,
    );
  let last = 0;
  for (const quality of QUALITIES) {
    const { data } = await send(
      "Page.captureScreenshot",
      {
        format: "jpeg",
        quality,
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width, height, scale: 1 },
      },
      60000,
    );
    const bytes = Buffer.from(data, "base64");
    last = bytes.length;
    if (bytes.length <= maxBytes) return bytes;
  }
  throw new Rejected(
    `the ${width} px screenshot is ${last} bytes, over the limit of ${maxBytes}`,
  );
}

async function main() {
  const opts = parse(process.argv.slice(2));

  // The page must answer 200 before anything is launched or written.
  let status;
  try {
    status = (await fetch(opts.url, { signal: AbortSignal.timeout(15000) }))
      .status;
  } catch (e) {
    throw new Rejected(`${opts.url.href} did not answer: ${e.message}`);
  }
  if (status !== 200)
    throw new Rejected(`${opts.url.href} answered ${status}, expected 200`);

  const bin = chromePath(process.env, process.platform);
  const profile = await mkdtemp(path.join(tmpdir(), "blog-shots-"));
  let session = null;
  const shots = [];
  try {
    session = await startChrome({
      attempts: 3,
      launch: () => launch(bin, profile),
      onRetry: (n, total, why) =>
        console.error(`blog-approval-shots: ${why}; start ${n}/${total}`),
    });
    try {
      const { send } = session.client;
      await send("Page.enable");
      // No consent banner over the text: the visitor "rejected" analytics.
      await send("Page.addScriptToEvaluateOnNewDocument", {
        source: `try { localStorage.setItem(${JSON.stringify(CONSENT_KEY)}, "rejected"); } catch {}`,
      });
      await send("Emulation.setScrollbarsHidden", { hidden: true });
      for (const size of SIZES)
        shots.push({
          ...size,
          bytes: await capture(
            session.client,
            opts.url,
            size.width,
            opts.maxBytes,
          ),
        });
    } finally {
      session.client.close();
      await stop(session.child);
      session = null;
    }
  } finally {
    await removeWithRetries({
      remove: () => rm(profile, { recursive: true, force: true }),
      sleep,
      attempts: 5,
      delayMs: 200,
    });
  }

  const dir = path.join(opts.root, "seo/contenido", opts.slug, "capturas");
  await mkdir(dir, { recursive: true });
  for (const { file, bytes } of shots)
    await writeFile(path.join(dir, file), bytes);
  for (const { file, width, bytes } of shots)
    console.log(
      `blog-approval-shots: ${file} ${width} px, ${bytes.length} bytes`,
    );
}

main().catch((e) => {
  console.error(`blog-approval-shots: ${e.message}`);
  process.exit(e instanceof Rejected ? 1 : 2);
});
