#!/usr/bin/env node
// QA reflow sweep (NRD-478): page width vs viewport width with the text enlarged
// (200 % by default; --text 100|125|150|175|200).
// Serves a build over node:http and drives the installed Chrome over CDP.
// Node built-ins only; CI runs it through `pnpm check:reflow:dist`. Exit: 0 every page measured and fits, 1 overflow,
// 2 usage/setup error, a requested page missing from the build, a page that does
// not answer 2xx or does not load in 30 s, Chrome stops answering or closes (the
// sweep stops and names what is left), or no page left to measure (2 wins).
// Every wait on Chrome has a deadline (DEADLINES); each failure is written to
// stderr when found. Tests call run() with short deadlines (NRD-614).
import http from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, readFile, stat } from "node:fs/promises";
import { existsSync, realpathSync, readFileSync } from "node:fs";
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
  resolveWidths,
  chromeArgs,
  startupFailure,
  startChrome,
  ChromePortTimeout,
  CHROME_START_ATTEMPTS,
  DEADLINES,
  ANSWER_TIMEOUT_MS,
  START_FAILURES,
  PROFILE_REMOVE_ATTEMPTS,
  PROFILE_REMOVE_DELAY_MS,
  removeWithRetries,
  selectRequested,
  stopFailures,
  pageFailure,
  problemLines,
  finalExit,
} from "./lib/reflow-sweep.mjs";
import { narrowestBar } from "./lib/header-bar.mjs";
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

const within = (promise, ms) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, rej) => {
      timer = setTimeout(() => rej(new Error("deadline")), ms);
    }),
  ]).finally(() => clearTimeout(timer));
};

// One start attempt with one deadline for three steps (port, tab list,
// connection), each retried every 100 ms until the deadline. A Chrome that
// exits fails at once with its own reason; an expired deadline throws
// ChromePortTimeout naming the step. Either way the attempt cleans up after itself.
async function launchChrome(bin, profile, startMs, closeMs) {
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
  const deadline = Date.now() + startMs;
  const left = () => Math.max(0, deadline - Date.now());
  let step = "port";
  let stopped = false;
  let client = null;
  const poll = async (name, attempt) => {
    step = name;
    for (;;) {
      if (stopped) throw new Error("stopped");
      try {
        return await attempt();
      } catch {
        if (left() === 0) throw new ChromePortTimeout(START_FAILURES[step]);
        await sleep(Math.min(100, left()));
      }
    }
  };
  const walk = async () => {
    const portFile = path.join(profile, "DevToolsActivePort");
    const port = await poll("port", async () => {
      const [first] = (await readFile(portFile, "utf8")).split("\n");
      if (!first) throw new Error("empty");
      return Number(first);
    });
    const page = await poll("list", async () => {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`, {
        signal: AbortSignal.timeout(Math.max(1, left())),
      });
      const target = (await res.json()).find((t) => t.type === "page");
      if (!target) throw new Error("no page yet");
      return target;
    });
    return poll("connect", async () => {
      const c = cdp(page.webSocketDebuggerUrl);
      try {
        await within(c.ready, left());
        await c.send("Page.enable", {}, left());
        await c.send(
          "Page.setLifecycleEventsEnabled",
          { enabled: true },
          left(),
        );
        return c;
      } catch (e) {
        c.close();
        throw e;
      }
    });
  };
  try {
    client = await Promise.race([walk(), failed]);
    return { child, client };
  } catch (e) {
    await closeChrome(child, closeMs);
    await rm(profile, { recursive: true, force: true }).catch(() => {});
    throw e;
  } finally {
    stopped = true;
  }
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
  const loaded = new Set();
  const closedError = () => new Error("Chrome closed the connection");
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else if (
      msg.method === "Page.lifecycleEvent" &&
      msg.params.name === "load"
    ) {
      loaded.add(msg.params.loaderId);
      for (const w of [...waiters])
        if (w.loaderId === msg.params.loaderId) w.resolve();
    }
  });
  // A closed socket answers nothing again: reject every command waiting for it.
  ws.addEventListener("close", () => {
    for (const { reject } of pending.values()) reject(closedError());
    pending.clear();
    for (const w of [...waiters]) w.reject(closedError());
  });
  const ready = new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", () =>
      reject(new Error("CDP connection failed")),
    );
  });
  ready.catch(() => {});
  return {
    ready,
    send: (method, params = {}, ms = ANSWER_TIMEOUT_MS) =>
      new Promise((resolve, reject) => {
        if (ws.readyState > 1) return reject(closedError());
        const n = ++id;
        const timer = setTimeout(() => {
          pending.delete(n);
          reject(
            new Error(`Chrome did not answer ${method} within ${ms / 1000} s`),
          );
        }, ms);
        const settle = (fn) => (value) => {
          clearTimeout(timer);
          fn(value);
        };
        pending.set(n, { resolve: settle(resolve), reject: settle(reject) });
        ws.send(JSON.stringify({ id: n, method, params }));
      }),
    // True when the load of that navigation arrives, false when ms pass.
    // A load of another navigation never counts; a closed socket rejects.
    waitLoad: (loaderId, ms) =>
      new Promise((resolve, reject) => {
        if (loaded.has(loaderId)) return resolve(true);
        if (ws.readyState > 1) return reject(closedError());
        const w = {
          loaderId,
          resolve: () => (clear(), resolve(true)),
          reject: (e) => (clear(), reject(e)),
        };
        const timer = setTimeout(
          () => (clear(), resolve(false)),
          Math.max(0, ms),
        );
        const clear = () => {
          clearTimeout(timer);
          const i = waiters.indexOf(w);
          if (i >= 0) waiters.splice(i, 1);
        };
        waiters.push(w);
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
  const barShown =
    !!document.querySelector("header .header-desktop-nav") &&
    rendered(document.querySelector("header .header-desktop-nav")) &&
    !(document.querySelector("#mobile-menu-btn") &&
      rendered(document.querySelector("#mobile-menu-btn")));
  if (!nav) return { pill: null, controls: [], barShown };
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
  return { pill, controls, barShown };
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
  // The words of --widths become pixels before anything else (NRD-615).
  if (args.widths.some((w) => typeof w === "string")) {
    const source = (rel) =>
      readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
    const header = source("src/components/Header.astro");
    const layout = source("src/layouts/Layout.astro");
    try {
      args.widths = resolveWidths(args.widths, args.text, (band) =>
        narrowestBar({ header, layout, band, text: args.text }),
      );
    } catch (e) {
      if (e instanceof UsageError) fail(`${e.message}. ${usageLine()}`);
      throw e;
    }
  }
  const plan = fontPlan(args);
  if (!existsSync(args.dist)) fail(`build directory not found: ${args.dist}`);
  let pages;
  try {
    pages = listPages(args.dist);
  } catch (e) {
    fail(e.message);
  }
  // Every failure goes to stderr the moment it is found, once; `problems`
  // only feeds finalExit.
  const problems = [];
  const report = (lines) => {
    for (const line of lines) process.stderr.write(`${line}\n`);
    problems.push(...lines);
  };
  if (args.only.length) {
    const sel = selectRequested(pages, args.only);
    pages = sel.pages;
    report(problemLines({ missing: sel.missing }));
  }
  if (args.skipParked) {
    const r = skipParkedPages(pages, parkedRoutes);
    pages = r.pages;
    process.stderr.write(
      `reflow-sweep: skipped ${r.skipped.length} parked page(s): ${r.skipped.join(", ")}\n`,
    );
  }

  const noPage = () => {
    report(problemLines({ empty: true }));
    process.exitCode = 2;
  };
  if (!pages.length) return noPage();

  const bin = chromePath(process.env, process.platform);
  const profile = await mkdtemp(path.join(tmpdir(), "reflow-sweep-"));
  let server, chrome, client;
  const rows = [];
  try {
    server = await serve(args.dist);
    const origin = `http://127.0.0.1:${server.address().port}`;
    const answered = [];
    for (const p of pages) {
      const res = await fetch(origin + p);
      await res.arrayBuffer();
      const failure = pageFailure({ path: p, status: res.status });
      if (failure) report(problemLines({ failures: [failure] }));
      else answered.push(p);
    }
    pages = answered;
    if (!pages.length) return noPage();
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
    client = chrome.client;
    const send = (method, params) =>
      client.send(method, params, deadlines.answerMs);
    if (plan.kind === "browser") {
      try {
        await send("Page.setFontSizes", {
          fontSizes: { standard: plan.standardPx },
        });
      } catch (e) {
        fail(`cannot set the browser font size over CDP: ${e.message}`);
      }
    }
    if (args.bar) {
      try {
        await send("Emulation.setScrollbarsHidden", { hidden: true });
      } catch (e) {
        fail(`cannot hide the scrollbar over CDP: ${e.message}`);
      }
    }
    const measure = measureScript(plan, args.openDetails);
    // One visit: the row, a slow-page failure (the sweep goes on) or a throw
    // (the sweep stops). The width is set inside the visit of its first page.
    const visit = async (width, p, first) => {
      if (first)
        await send("Emulation.setDeviceMetricsOverride", {
          width,
          height: 800,
          deviceScaleFactor: 1,
          mobile: false,
        });
      const began = Date.now();
      const nav = await client.send(
        "Page.navigate",
        { url: origin + p },
        deadlines.loadMs,
      );
      if (!nav.loaderId)
        throw new Error(`Page.navigate to ${p} started no load`);
      const loaded = await client.waitLoad(
        nav.loaderId,
        deadlines.loadMs - (Date.now() - began),
      );
      if (!loaded) {
        // A busy page still answers the browser process; no answer means Chrome is gone.
        await send("Page.getNavigationHistory");
        return {
          failure: pageFailure({
            path: p,
            loaded: false,
            width,
            ms: deadlines.loadMs,
          }),
        };
      }
      const { result, exceptionDetails } = await send("Runtime.evaluate", {
        expression: measure,
        awaitPromise: true,
        returnByValue: true,
      });
      if (exceptionDetails) throw new Error(`measure failed on ${p}`);
      const row = { path: p, width, ...result.value };
      if (args.header) {
        const h = await send("Runtime.evaluate", {
          expression: HEADER_MEASURE,
          awaitPromise: true,
          returnByValue: true,
        });
        if (h.exceptionDetails)
          throw new Error(`header measure failed on ${p}`);
        row.headerOffenders = h.result.value;
      }
      if (args.pill) {
        const q = await send("Runtime.evaluate", {
          expression: PILL_MEASURE,
          awaitPromise: true,
          returnByValue: true,
        });
        if (q.exceptionDetails) throw new Error(`pill measure failed on ${p}`);
        const { pill, controls, barShown } = q.result.value;
        if (!pill) throw new Error(`header pill not found on ${p}`);
        row.pillOffenders = pillOffenders(pill, controls);
        if (args.bar) row.barMissing = !barShown;
      }
      return { row };
    };
    sweep: for (const [wi, width] of args.widths.entries()) {
      for (const [pi, p] of pages.entries()) {
        try {
          const visited = await visit(width, p, pi === 0);
          if (visited.failure)
            report(problemLines({ failures: [visited.failure] }));
          else rows.push(visited.row);
        } catch (e) {
          report(
            problemLines({
              failures: stopFailures({
                pages,
                widths: args.widths,
                at: { width: wi, page: pi },
                cause: e.message,
              }),
            }),
          );
          break sweep;
        }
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
  for (const line of overflowSummary(out, args.text))
    process.stderr.write(`${line}\n`);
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
