// Pure helpers of the text-zoom reflow sweep (NRD-478). No I/O beyond reading the build.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";

export class UsageError extends Error {}

export function parseArgs(argv) {
  const out = { dist: "dist", widths: [320, 375], json: false, only: [] };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const value = () => {
      const v = argv[++i];
      if (v === undefined) throw new UsageError(`${flag} needs a value`);
      return v;
    };
    if (flag === "--json") out.json = true;
    else if (flag === "--dist") out.dist = value();
    else if (flag === "--widths") {
      const widths = value()
        .split(",")
        .map((w) => (/^\d+$/.test(w.trim()) ? Number(w) : NaN));
      if (!widths.length || widths.some(Number.isNaN))
        throw new UsageError("--widths needs comma-separated numbers");
      out.widths = widths;
    } else if (flag === "--only") {
      out.only = value()
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
    } else throw new UsageError(`unknown flag ${flag}`);
  }
  return out;
}

export function listPages(distDir) {
  const sitemaps = readdirSync(distDir)
    .filter((f) => /^sitemap-.*\.xml$/.test(f) && f !== "sitemap-index.xml")
    .sort();
  if (!sitemaps.length) throw new Error(`no sitemap-*.xml in ${distDir}`);
  const pages = [];
  for (const file of sitemaps) {
    const xml = readFileSync(path.join(distDir, file), "utf8");
    for (const m of xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)) {
      const p = new URL(m[1]).pathname;
      if (!pages.includes(p)) pages.push(p);
    }
  }
  if (
    existsSync(path.join(distDir, "404.html")) &&
    !pages.includes("/404.html")
  )
    pages.push("/404.html");
  return pages;
}

export function chromePath(env, platform) {
  if (env.CHROME_PATH) return env.CHROME_PATH;
  if (platform === "darwin")
    return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  if (platform === "win32")
    return "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  return "google-chrome";
}

export function summarize(rows) {
  const out = rows.map((r) => ({
    ...r,
    overflow: r.pageWidth > r.viewportWidth,
  }));
  return { rows: out, exitCode: out.some((r) => r.overflow) ? 1 : 0 };
}

export function formatTable(rows) {
  const lines = [];
  for (const r of rows) {
    lines.push(
      `${r.path.padEnd(48)} ${String(r.width).padStart(4)}  ${r.pageWidth}/${r.viewportWidth}  ${r.overflow ? "OVERFLOW" : "OK"}`,
    );
    if (r.overflow)
      for (const o of r.offenders ?? [])
        lines.push(`    ${o.selector}  right=${o.right} width=${o.width}`);
  }
  return lines.join("\n");
}
