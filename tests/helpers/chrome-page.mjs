// Test helper (NRD-631): serve a built dist/ and drive the installed Chrome over CDP.
// Reuses the launch pieces of scripts/lib/reflow-sweep.mjs. Node built-ins only.
import http from "node:http";
import { spawn } from "node:child_process";
import { mkdtemp, rm, readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  chromePath,
  chromeArgs,
  startChrome,
  startupFailure,
  CHROME_START_ATTEMPTS,
  CHROME_PORT_WAIT_MS,
  ChromePortTimeout,
  ANSWER_TIMEOUT_MS,
} from "../../scripts/lib/reflow-sweep.mjs";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".xml": "application/xml",
  ".txt": "text/plain",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// chromePath() returns a bare command ("google-chrome") on Linux, which spawn
// resolves through PATH but existsSync does not: look it up in PATH ourselves.
export function chromeAvailable(
  env = process.env,
  platform = process.platform,
) {
  const bin = chromePath(env, platform);
  if (path.isAbsolute(bin)) return existsSync(bin);
  const exts = platform === "win32" ? ["", ".exe", ".cmd"] : [""];
  return (env.PATH ?? "")
    .split(path.delimiter)
    .filter(Boolean)
    .some((dir) => exts.some((e) => existsSync(path.join(dir, bin + e))));
}

// rewrite() is read on every request, so a test can swap it between cases:
// it receives the body (string) and extension of each .html and .css response.
function serve(root, rewrite = () => (body) => body) {
  const base = path.resolve(root);
  const server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
      let file = path.join(base, rel);
      if (!file.startsWith(base)) throw new Error("outside");
      if ((await stat(file).catch(() => null))?.isDirectory())
        file = path.join(file, "index.html");
      const ext = path.extname(file);
      let body = await readFile(file);
      if (ext === ".html" || ext === ".css")
        body = rewrite()(body.toString("utf8"), ext);
      res.writeHead(200, {
        "content-type": MIME[ext] ?? "application/octet-stream",
        "cache-control": "no-store",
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

// Resolves once the Chrome process is gone (SIGKILL after 5 s), so the profile
// dir is no longer being written when it is removed.
function waitForExit(child) {
  if (child.exitCode !== null || child.signalCode !== null)
    return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => child.kill("SIGKILL"), 5000);
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

async function launch(bin, profile, env, portWaitMs) {
  const child = spawn(bin, chromeArgs(profile, env), {
    env,
    stdio: ["ignore", "ignore", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", (d) => (stderr = (stderr + d).slice(-8192)));
  const failed = new Promise((_, rej) => {
    child.once("error", rej);
    child.once("exit", (code, signal) =>
      rej(new Error(startupFailure({ code, signal, stderr }))),
    );
  });
  failed.catch(() => {});
  const portFile = path.join(profile, "DevToolsActivePort");
  const deadline = Date.now() + portWaitMs;
  while (Date.now() < deadline) {
    if (existsSync(portFile)) {
      const [port] = (await readFile(portFile, "utf8")).split("\n");
      if (port) return { child, port: Number(port) };
    }
    await Promise.race([sleep(100), failed]);
  }
  const exited = waitForExit(child);
  child.kill("SIGKILL");
  await exited;
  throw new ChromePortTimeout();
}

const seconds = (ms) => ms / 1000;
const lostError = (cause) =>
  new Error(
    "The connection with Chrome was lost",
    cause ? { cause } : undefined,
  );

// Every wait on Chrome has a deadline (answerMs) and is cut as soon as the
// connection drops, so a closed or frozen Chrome fails the test with a message
// instead of leaving it waiting. onBroken() tells the caller that Chrome can no
// longer be trusted to exit on SIGTERM.
function cdp(wsUrl, answerMs, onBroken = () => {}) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  let lost = false;
  let done = false;
  const pending = new Map();
  const waiters = [];
  const timers = new Set();
  const timer = (fn, ms) => {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    t.unref();
    timers.add(t);
    return t;
  };
  const cut = () => {
    if (lost || done) return;
    lost = true;
    onBroken();
    for (const { reject } of [...pending.values()]) reject(lostError());
    pending.clear();
    for (const w of [...waiters]) w.reject(lostError());
  };
  ws.addEventListener("close", cut);
  ws.addEventListener("error", cut);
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
    const t = timer(() => {
      onBroken();
      reject(
        new Error(
          `Chrome did not answer the connection within ${seconds(answerMs)} s`,
        ),
      );
    }, answerMs);
    ws.addEventListener("open", () => {
      clearTimeout(t);
      timers.delete(t);
      resolve();
    });
    ws.addEventListener("error", () => {
      clearTimeout(t);
      timers.delete(t);
      reject(lostError());
    });
  });
  ready.catch(() => {});
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      if (lost) return reject(lostError());
      const n = ++id;
      const t = timer(() => {
        pending.delete(n);
        onBroken();
        reject(
          new Error(
            `Chrome did not answer ${method} within ${seconds(answerMs)} s`,
          ),
        );
      }, answerMs);
      const settle = (fn) => (v) => {
        clearTimeout(t);
        timers.delete(t);
        fn(v);
      };
      pending.set(n, { resolve: settle(resolve), reject: settle(reject) });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  // `cause` is the command whose event is awaited, for the timeout message.
  const once = (method, cause = method) => {
    const p = new Promise((resolve, reject) => {
      if (lost) return reject(lostError());
      const t = timer(() => {
        waiters.splice(waiters.indexOf(w), 1);
        onBroken();
        reject(
          new Error(
            `Chrome did not answer ${cause} (no ${method}) within ${seconds(answerMs)} s`,
          ),
        );
      }, answerMs);
      const leave = () => {
        clearTimeout(t);
        timers.delete(t);
        const i = waiters.indexOf(w);
        if (i >= 0) waiters.splice(i, 1);
      };
      const w = {
        method,
        resolve: (m) => (leave(), resolve(m)),
        reject: (e) => (leave(), reject(e)),
      };
      waiters.push(w);
    });
    // A wait nobody collects (the other one failed first) is not a second error.
    p.catch(() => {});
    return p;
  };
  return {
    ready,
    send,
    once,
    // Cancels deadlines and waits without rejecting them.
    close: () => {
      done = true;
      for (const t of timers) clearTimeout(t);
      timers.clear();
      pending.clear();
      waiters.length = 0;
      ws.close();
    },
  };
}

// Runs fn({ open, evaluate, click, send, setRewrite }) against a served dist/ in headless Chrome.
//   open(pathname, { width, height, fontPx }): clean storage, set the browser
//     font size, navigate and wait for load.
//   evaluate(expression): runs an async expression in the page, returns its value.
//   click(x, y): real mouse click at viewport coordinates.
//   send(method, params): raw CDP call on the page.
//   setRewrite((body, ext) => body): applied to every .html and .css response
//     (identity by default); dist/ is never touched.
// Every wait on Chrome (connection, commands, load events) fails after answerMs
// (30 s by default) naming what did not answer, and at once with "The connection
// with Chrome was lost" if Chrome closes. After either failure Chrome is killed
// with SIGKILL. Chrome, the server and the temporary profile are always cleaned up.
export async function withChromePage(
  distDir,
  fn,
  {
    env = process.env,
    portWaitMs = CHROME_PORT_WAIT_MS,
    answerMs = ANSWER_TIMEOUT_MS,
  } = {},
) {
  const profile = await mkdtemp(path.join(tmpdir(), "nrd-chrome-page-"));
  let server, chrome, client;
  let broken = false;
  let rewriteFn = (body) => body;
  try {
    server = await serve(distDir, () => rewriteFn);
    const origin = `http://127.0.0.1:${server.address().port}`;
    chrome = await startChrome({
      attempts: CHROME_START_ATTEMPTS,
      launch: async () =>
        launch(
          chromePath(env, process.platform),
          await mkdtemp(path.join(profile, "attempt-")),
          env,
          portWaitMs,
        ),
      onRetry: (n, total, reason) =>
        process.stderr.write(
          `chrome-page: Chrome start attempt ${n} of ${total} failed: ${reason}; retrying\n`,
        ),
    });
    let targets;
    try {
      targets = await (
        await fetch(`http://127.0.0.1:${chrome.port}/json/list`, {
          signal: AbortSignal.timeout(answerMs),
        })
      ).json();
    } catch (e) {
      broken = true;
      if (e.name === "TimeoutError" || e.name === "AbortError")
        throw new Error(
          `Chrome did not answer /json/list within ${seconds(answerMs)} s`,
        );
      throw e instanceof TypeError ? lostError(e) : e;
    }
    client = cdp(
      targets.find((t) => t.type === "page").webSocketDebuggerUrl,
      answerMs,
      () => (broken = true),
    );
    await client.ready;
    await client.send("Page.enable");
    const evaluate = async (expression) => {
      const { result, exceptionDetails } = await client.send(
        "Runtime.evaluate",
        {
          expression,
          awaitPromise: true,
          returnByValue: true,
        },
      );
      if (exceptionDetails)
        throw new Error(
          exceptionDetails.exception?.description ?? "evaluate failed",
        );
      return result.value;
    };
    const open = async (pathname, { width, height, fontPx }) => {
      await client.send("Page.setFontSizes", {
        fontSizes: { standard: fontPx },
      });
      await client.send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await client.send("Page.navigate", { url: `${origin}/` });
      await client.once("Page.loadEventFired", "Page.navigate");
      await evaluate("localStorage.clear(); sessionStorage.clear(); true");
      const loaded = client.once("Page.loadEventFired", "Page.navigate");
      await client.send("Page.navigate", { url: origin + pathname });
      await loaded;
      await evaluate(
        "document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))).then(() => true)",
      );
    };
    const click = async (x, y) => {
      for (const type of ["mousePressed", "mouseReleased"])
        await client.send("Input.dispatchMouseEvent", {
          type,
          x,
          y,
          button: "left",
          clickCount: 1,
        });
    };
    const setRewrite = (f) => {
      rewriteFn = f ?? ((body) => body);
    };
    return await fn({
      open,
      evaluate,
      click,
      send: (method, params) => client.send(method, params),
      setRewrite,
    });
  } finally {
    client?.close();
    const exited = chrome ? waitForExit(chrome.child) : Promise.resolve();
    // A closed or frozen Chrome may ignore SIGTERM: do not wait 5 s for it.
    chrome?.child.kill(broken ? "SIGKILL" : "SIGTERM");
    await exited;
    server?.closeAllConnections();
    await new Promise((r) => (server ? server.close(r) : r()));
    await rm(profile, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 200,
    });
  }
}
