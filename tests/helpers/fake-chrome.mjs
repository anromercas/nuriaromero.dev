// Test helper (NRD-614): a fake Chrome the sweep spawns through CHROME_PATH.
// It writes DevToolsActivePort, serves /json/list and speaks the WebSocket
// subset the sweep uses, and misbehaves as the plan file (FAKE_CHROME_PLAN)
// tells it. node:http and node:crypto only.
//
// Plan fields (all optional): log (file, one JSON line per start/navigation),
// starts[] per attempt: ok | no-port | no-list | no-connect | exit-after-port |
// exit-on-list (exits on /json/list) | exit-mid-list (cuts the /json/list body short, then exits),
// portDelayMs, startDelayMs (synchronous wait before the start is logged), pages{path: behaviour | behaviour[]} (the last one repeats):
// ok | slow | late | no-navigate | hang-after-navigate | exit-after-navigate |
// hang-on-measure | exit-on-measure, pageWidth (width -> px, or path -> width
// -> px), hangOnWidth, ignoreSigterm, lockProfile (until-closed | always).
import http from "node:http";
import crypto from "node:crypto";
import path from "node:path";
import { spawn } from "node:child_process";
import {
  readFileSync,
  appendFileSync,
  existsSync,
  mkdirSync,
  writeFileSync,
  readdirSync,
  chmodSync,
} from "node:fs";

const plan = JSON.parse(readFileSync(process.env.FAKE_CHROME_PLAN, "utf8"));
// startDelayMs: a slow start. Block before reading the log and noting the
// start, as a loaded machine does while Node boots.
if (plan.startDelayMs)
  Atomics.wait(
    new Int32Array(new SharedArrayBuffer(4)),
    0,
    0,
    plan.startDelayMs,
  );
const profileArg = process.argv.find((a) => a.startsWith("--user-data-dir="));
const profile = profileArg.slice("--user-data-dir=".length);
const log = (entry) => {
  if (plan.log)
    appendFileSync(
      plan.log,
      JSON.stringify({ ...entry, pid: process.pid, time: Date.now() }) + "\n",
    );
};
const startIndex = existsSync(plan.log)
  ? readFileSync(plan.log, "utf8")
      .split("\n")
      .filter((l) => l && JSON.parse(l).type === "start").length
  : 0;
const mode = (plan.starts ?? [])[startIndex] ?? "ok";
log({
  type: "start",
  profile,
  siblings: readdirSync(path.dirname(profile)),
  mode,
});

if (plan.ignoreSigterm) process.on("SIGTERM", () => {});

if (plan.lockProfile) {
  const locked = path.join(profile, "locked");
  mkdirSync(locked, { recursive: true });
  writeFileSync(path.join(locked, "busy"), "x");
  chmodSync(locked, 0o500);
  if (plan.lockProfile === "until-closed") {
    const helper = `
      const { chmodSync } = require("node:fs");
      const alive = () => { try { process.kill(${process.pid}, 0); return true; } catch { return false; } };
      const t = setInterval(() => {
        if (alive()) return;
        clearInterval(t);
        setTimeout(() => chmodSync(${JSON.stringify(locked)}, 0o700), 300);
      }, 50);`;
    spawn(process.execPath, ["-e", helper], {
      detached: true,
      stdio: "ignore",
    }).unref();
  }
}

// --- document model ---------------------------------------------------------
const widthOf = (p, w) => plan.pageWidth?.[p]?.[w] ?? plan.pageWidth?.[w] ?? w;
const visits = new Map();
let nextLoader = 0;
let current = { path: "about:blank", loaderId: "0" };
let viewport = 800;
let lateLoader = null;
let hung = false;

function behaviourFor(p) {
  const spec = plan.pages?.[p] ?? "ok";
  const list = Array.isArray(spec) ? spec : [spec];
  const n = visits.get(p) ?? 0;
  visits.set(p, n + 1);
  return list[Math.min(n, list.length - 1)];
}

// --- WebSocket (text frames only) ---------------------------------------------
function frame(opcode, payload) {
  const len = payload.length;
  const head =
    len < 126
      ? Buffer.from([0x80 | opcode, len])
      : len < 65536
        ? Buffer.from([0x80 | opcode, 126, len >> 8, len & 255])
        : (() => {
            const b = Buffer.alloc(10);
            b[0] = 0x80 | opcode;
            b[1] = 127;
            b.writeBigUInt64BE(BigInt(len), 2);
            return b;
          })();
  return Buffer.concat([head, payload]);
}

function parseFrames(socket, onText) {
  let buf = Buffer.alloc(0);
  socket.on("data", (d) => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return;
      const opcode = buf[0] & 15;
      let len = buf[1] & 127;
      let off = 2;
      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        off = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        len = Number(buf.readBigUInt64BE(2));
        off = 10;
      }
      const masked = (buf[1] & 128) !== 0;
      const need = off + (masked ? 4 : 0) + len;
      if (buf.length < need) return;
      const mask = masked ? buf.subarray(off, off + 4) : null;
      const data = Buffer.from(buf.subarray(off + (masked ? 4 : 0), need));
      if (mask) for (let i = 0; i < data.length; i++) data[i] ^= mask[i % 4];
      buf = buf.subarray(need);
      if (opcode === 1) onText(data.toString("utf8"));
      else if (opcode === 8) {
        socket.end(frame(8, Buffer.alloc(0)));
        return;
      } else if (opcode === 9) socket.write(frame(10, data));
    }
  });
}

const sockets = new Set();
const sendJson = (socket, obj) =>
  socket.write(frame(1, Buffer.from(JSON.stringify(obj))));
const broadcast = (obj) => {
  for (const s of sockets) sendJson(s, obj);
};
const emitLoad = (loaderId) => {
  broadcast({ method: "Page.loadEventFired", params: { timestamp: 1 } });
  broadcast({
    method: "Page.lifecycleEvent",
    params: { frameId: "F", loaderId, name: "load", timestamp: 1 },
  });
};

function measureResult(expression) {
  const pw = widthOf(current.path, viewport);
  if (expression.includes("isOffender"))
    return {
      pageWidth: pw,
      viewportWidth: viewport,
      offenders:
        pw > viewport ? [{ selector: "div.wide", right: pw, width: pw }] : [],
    };
  if (expression.includes("mobile-menu-close")) return null;
  if (expression.includes("servicios-menu a")) return [];
  return {
    pills: [{ left: 0, right: viewport, top: 0, bottom: 60 }],
    controls: [],
    barShown: false,
  };
}

function handle(socket, msg) {
  if (hung) return;
  const reply = (result = {}) => sendJson(socket, { id: msg.id, result });
  switch (msg.method) {
    case "Emulation.setDeviceMetricsOverride":
      if (plan.hangOnWidth === msg.params.width) return;
      viewport = msg.params.width;
      return reply();
    case "Page.navigate": {
      const url = new URL(msg.params.url);
      const p = url.pathname;
      const how = behaviourFor(p);
      log({ type: "navigate", url: msg.params.url, path: p, behaviour: how });
      if (how === "no-navigate") return;
      const loaderId = String(++nextLoader);
      reply({ frameId: "F", loaderId });
      if (lateLoader) {
        const stale = lateLoader;
        lateLoader = null;
        emitLoad(stale);
        pendingMeasure = how;
        setTimeout(() => {
          current = { path: p, loaderId };
          emitLoad(loaderId);
        }, 100);
        return;
      }
      if (how === "slow") return;
      if (how === "late") {
        lateLoader = loaderId;
        return;
      }
      if (how === "hang-after-navigate") {
        hung = true;
        return;
      }
      if (how === "exit-after-navigate") return process.exit(1);
      // The page keeps the behaviour that matters at measure time.
      pendingMeasure = how;
      setTimeout(() => {
        current = { path: p, loaderId };
        emitLoad(loaderId);
      }, 20);
      return;
    }
    case "Page.getNavigationHistory":
      return reply({ currentIndex: 0, entries: [] });
    case "Runtime.evaluate": {
      if (pendingMeasure === "hang-on-measure") return;
      if (pendingMeasure === "exit-on-measure") return process.exit(1);
      return reply({
        result: { type: "object", value: measureResult(msg.params.expression) },
      });
    }
    default:
      return reply();
  }
}
let pendingMeasure = "ok";

// --- server -------------------------------------------------------------------
if (mode !== "no-port") {
  const server = http.createServer((req, res) => {
    if (req.url === "/json/list") {
      if (mode === "no-list") return;
      if (mode === "exit-on-list") return process.exit(1);
      if (mode === "exit-mid-list") {
        res.writeHead(200, {
          "content-type": "application/json",
          "content-length": 1000,
        });
        res.write("[{");
        return void setTimeout(() => process.exit(1), 50);
      }
      const { port } = server.address();
      res.setHeader("content-type", "application/json");
      return res.end(
        JSON.stringify([
          {
            type: "page",
            webSocketDebuggerUrl: `ws://127.0.0.1:${port}/devtools/page/1`,
          },
        ]),
      );
    }
    res.writeHead(404).end();
  });
  server.on("upgrade", (req, socket) => {
    if (mode === "no-connect") return;
    const key = req.headers["sec-websocket-key"];
    const accept = crypto
      .createHash("sha1")
      .update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")
      .digest("base64");
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n" +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => {});
    parseFrames(socket, (text) => handle(socket, JSON.parse(text)));
  });
  server.listen(0, "127.0.0.1", () => {
    const writePort = () => {
      mkdirSync(profile, { recursive: true });
      writeFileSync(
        path.join(profile, "DevToolsActivePort"),
        `${server.address().port}\n/devtools/browser/fake\n`,
      );
      if (mode === "exit-after-port") {
        process.stderr.write("fake chrome: crashed after opening its port\n");
        process.exit(1);
      }
    };
    if (plan.portDelayMs) setTimeout(writePort, plan.portDelayMs);
    else writePort();
  });
} else {
  setInterval(() => {}, 1000);
}
