// Pure helpers of the text-zoom reflow sweep (NRD-478). No I/O beyond reading the build.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";

export class UsageError extends Error {}

export function parseArgs(argv) {
  const out = {
    dist: "dist",
    widths: [320, 375, 768],
    json: false,
    only: [],
    header: false,
    font: "root",
  };
  let widthsGiven = false;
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
      widthsGiven = true;
    } else if (flag === "--header") out.header = true;
    else if (flag === "--font") {
      const font = value();
      if (font !== "root" && font !== "browser")
        throw new UsageError("--font must be root or browser");
      out.font = font;
    } else if (flag === "--only") {
      out.only = value()
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
    } else throw new UsageError(`unknown flag ${flag}`);
  }
  if (out.header && !widthsGiven) out.widths = [768, 1024, 1280];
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
    overflow:
      r.pageWidth > r.viewportWidth || (r.headerOffenders ?? []).length > 0,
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
    if (r.overflow)
      for (const h of r.headerOffenders ?? [])
        lines.push(
          `    header ${h.selector} "${h.text}"  left=${h.left} right=${h.right}`,
        );
  }
  return lines.join("\n");
}
