// Test helper (NRD-615): the real sweep script and the installed Chrome on a
// small build written to a temporary folder. Node built-ins only.
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = new URL("../..", import.meta.url).pathname;

// Like buildGate of published-css.mjs: without Chrome the tests skip with a
// reason on a local run and fail in CI (`ready` is asserted).
export function chromeGate({ chrome, ci }) {
  const ready = Boolean(chrome);
  return { ready, skip: !ready && !ci ? "needs Chrome" : false };
}

// pages: { "/route/": "<html>" }. Writes the pages and a sitemap.
export function buildSite(pages) {
  const dist = mkdtempSync(path.join(tmpdir(), "nrd-615-"));
  const locs = [];
  for (const [route, html] of Object.entries(pages)) {
    const dir = path.join(dist, route);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "index.html"), html);
    locs.push(`<url><loc>https://x.test${route}</loc></url>`);
  }
  writeFileSync(
    path.join(dist, "sitemap-0.xml"),
    `<urlset>${locs.join("")}</urlset>`,
  );
  return { dist, remove: () => rmSync(dist, { recursive: true, force: true }) };
}

// Runs scripts/reflow-sweep.mjs on `dist`; with --json in argv, `rows` is the
// parsed table.
export function realSweep(dist, argv, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ["scripts/reflow-sweep.mjs", "--dist", dist, ...argv],
      { cwd: root, env: { ...process.env, ...env } },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", reject);
    child.on("close", (code) => {
      let rows = null;
      if (argv.includes("--json")) {
        try {
          rows = JSON.parse(stdout);
        } catch {
          rows = null;
        }
      }
      resolve({ stdout, stderr, code, rows });
    });
  });
}
