import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { chromePath } from "../scripts/lib/reflow-sweep.mjs";

const chrome = chromePath(process.env, process.platform);
// Outside CI a missing Chrome skips the browser cases, as the reflow tests do.
const noChrome =
  process.env.CI !== "true" && !existsSync(chrome)
    ? `Chrome not found at ${chrome}`
    : false;

const SLUG = "post-de-prueba";
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

function page({ broken = false } = {}) {
  return `<!doctype html><html lang="es"><body style="margin:0">
<h1>Post de prueba</h1>
<div style="height:3000px;background:linear-gradient(#fff,#ccc)">cuerpo</div>
<img loading="lazy" width="200" height="100" alt="ok" src="/ok.png">
${broken ? '<img width="10" height="10" alt="roto" src="/missing.png">' : ""}
<p>fin</p></body></html>`;
}

// Mimics the site: smooth scrolling, a fixed header and a last section that
// only fades in while it enters the screen, all off with reduced motion.
function animatedPage() {
  return `<!doctype html><html lang="es"><head><style>
html { scroll-behavior: smooth }
body { margin: 0; background: #fff }
header { position: fixed; top: 0; left: 0; right: 0; height: 40px; background: #f00 }
h1 { margin: 100px 0 0; height: 300px; background: #00f }
section { height: 200px; background: #0f0 }
@keyframes aparecer { from { opacity: 0 } to { opacity: 1 } }
@media (prefers-reduced-motion: no-preference) {
  section {
    animation: aparecer linear both;
    animation-timeline: view();
    animation-range: entry 0% entry 35%;
  }
}
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto } }
</style></head><body>
<header></header>
<h1></h1>
<div style="height:3000px"></div>
<section></section></body></html>`;
}

function serve({ broken = false, status = 200, animated = false } = {}) {
  const server = http.createServer((req, res) => {
    if (req.url === `/blog/${SLUG}/`) {
      res.writeHead(status, { "content-type": "text/html; charset=utf-8" });
      if (status !== 200) return res.end("not found");
      return res.end(animated ? animatedPage() : page({ broken }));
    }
    if (req.url === "/ok.png") {
      res.writeHead(200, { "content-type": "image/png" });
      return res.end(PNG);
    }
    res.writeHead(404).end("not found");
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () =>
      resolve({
        server,
        url: `http://127.0.0.1:${server.address().port}`,
      }),
    ),
  );
}

// Async spawn: the page is served by this same process.
function run(args) {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      ["scripts/blog-approval-shots.mjs", ...args],
      { cwd: new URL("..", import.meta.url).pathname, env: process.env },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
}

// Width and height of a JPEG from its start-of-frame marker.
function jpegSize(buffer) {
  assert.equal(buffer[0], 0xff);
  assert.equal(buffer[1], 0xd8);
  let i = 2;
  while (i < buffer.length) {
    assert.equal(buffer[i], 0xff);
    const marker = buffer[i + 1];
    const length = buffer.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3)
      return {
        height: buffer.readUInt16BE(i + 5),
        width: buffer.readUInt16BE(i + 7),
      };
    i += 2 + length;
  }
  throw new Error("no frame header");
}

const shotsDir = (root) => path.join(root, "seo/contenido", SLUG, "capturas");

test("AC15 SCblog-approval-notice-6 the script exits 2 on a missing or malformed argument", async () => {
  for (const args of [
    [],
    ["--slug", "Con Espacios", "--base-url", "http://localhost:4321"],
    ["--slug", SLUG, "--base-url", "not a url"],
    ["--slug", SLUG, "--max-bytes", "0"],
    ["--unknown"],
  ]) {
    const r = await run(args);
    assert.equal(r.status, 2, `${args.join(" ")}: ${r.stderr}`);
    assert.match(r.stderr, /blog-approval-shots/);
  }
});

test("AC15 SCblog-approval-notice-6 a page that answers 404 exits 1 and writes nothing", async () => {
  const { server, url } = await serve({ status: 404 });
  const root = await mkdtemp(path.join(tmpdir(), "shots-"));
  try {
    const r = await run(["--slug", SLUG, "--base-url", url, "--root", root]);
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stderr, /404/);
    assert.equal(existsSync(path.join(root, "seo")), false);
  } finally {
    server.close();
    await rm(root, { recursive: true, force: true });
  }
});

test(
  "AC15 SCblog-approval-notice-6 two full-page screenshots, 375 and 1280 px wide",
  { skip: noChrome },
  async () => {
    const { server, url } = await serve();
    const root = await mkdtemp(path.join(tmpdir(), "shots-"));
    try {
      const r = await run(["--slug", SLUG, "--base-url", url, "--root", root]);
      assert.equal(r.status, 0, r.stderr);
      assert.deepEqual(readdirSync(shotsDir(root)).sort(), [
        "escritorio.jpg",
        "movil.jpg",
      ]);
      const mobile = jpegSize(
        readFileSync(path.join(shotsDir(root), "movil.jpg")),
      );
      const desktop = jpegSize(
        readFileSync(path.join(shotsDir(root), "escritorio.jpg")),
      );
      assert.equal(mobile.width, 375);
      assert.equal(desktop.width, 1280);
      // the whole page, not the first screen: the body alone is 3000 px high
      assert.ok(mobile.height > 3000, `mobile height ${mobile.height}`);
      assert.ok(desktop.height > 3000, `desktop height ${desktop.height}`);
    } finally {
      server.close();
      await rm(root, { recursive: true, force: true });
    }
  },
);

test(
  "AC15 SCblog-approval-notice-6 an image over the limit, or an image that does not load, exits 1 and writes nothing",
  { skip: noChrome },
  async () => {
    const root = await mkdtemp(path.join(tmpdir(), "shots-"));
    const good = await serve();
    const bad = await serve({ broken: true });
    try {
      const big = await run([
        "--slug",
        SLUG,
        "--base-url",
        good.url,
        "--root",
        root,
        "--max-bytes",
        "1000",
      ]);
      assert.equal(big.status, 1, big.stderr);
      assert.match(big.stderr, /limit/);
      assert.equal(existsSync(path.join(root, "seo")), false);
      const broken = await run([
        "--slug",
        SLUG,
        "--base-url",
        bad.url,
        "--root",
        root,
      ]);
      assert.equal(broken.status, 1, broken.stderr);
      assert.match(broken.stderr, /missing\.png/);
      assert.equal(existsSync(path.join(root, "seo")), false);
    } finally {
      good.server.close();
      bad.server.close();
      await rm(root, { recursive: true, force: true });
    }
  },
);

// Colour name of one pixel, with room for JPEG compression.
async function pixelReader(file) {
  const { data, info } = await sharp(file)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    height: info.height,
    at(x, y) {
      const i = (y * info.width + x) * info.channels;
      const [r, g, b] = data.subarray(i, i + 3);
      const high = (v) => v > 200;
      const low = (v) => v < 60;
      if (high(r) && low(g) && low(b)) return "red";
      if (low(r) && high(g) && low(b)) return "green";
      if (low(r) && low(g) && high(b)) return "blue";
      return `rgb(${r},${g},${b})`;
    },
  };
}

test(
  "AC1 AC2 SCblog-approval-notice-6 the last section is visible and the fixed header stays at the top",
  { skip: noChrome },
  async () => {
    const { server, url } = await serve({ animated: true });
    const root = await mkdtemp(path.join(tmpdir(), "shots-"));
    try {
      const r = await run(["--slug", SLUG, "--base-url", url, "--root", root]);
      assert.equal(r.status, 0, r.stderr);
      for (const file of ["movil.jpg", "escritorio.jpg"]) {
        const shot = await pixelReader(path.join(shotsDir(root), file));
        assert.equal(
          shot.at(50, shot.height - 20),
          "green",
          `${file}: last section`,
        );
        assert.equal(shot.at(50, 20), "red", `${file}: header at the top`);
        // the whole title (y 100 to 400), away from its blurred edges
        for (let y = 104; y < 396; y += 4)
          assert.equal(shot.at(50, y), "blue", `${file}: title at y=${y}`);
      }
    } finally {
      server.close();
      await rm(root, { recursive: true, force: true });
    }
  },
);
