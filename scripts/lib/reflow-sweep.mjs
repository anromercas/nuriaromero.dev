// Pure helpers of the text-zoom reflow sweep (NRD-478). No I/O beyond reading the build.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";

export class UsageError extends Error {}

export const OPTIONS = [
  {
    flag: "--dist",
    value: "dir",
    help: "build directory to sweep (default dist)",
  },
  {
    flag: "--widths",
    value: "320,375,768",
    help: "viewport widths in px (default 320,375,768; 768,1024,1280 with --header); with --bar also tablet-bar and desktop-bar, the narrowest windows that show the header bar",
  },
  { flag: "--only", value: "/a/,/b/", help: "sweep only these page paths" },
  {
    flag: "--json",
    value: null,
    help: "print one JSON array instead of the table",
  },
  {
    flag: "--header",
    value: null,
    help: "also measure header controls against the viewport",
  },
  {
    flag: "--pill",
    value: null,
    help: "with --header, also measure header controls against the header pill",
  },
  {
    flag: "--drawer",
    value: null,
    help: "with --header, open the mobile menu and measure it against the window and its controls against the drawer, with the Servicios submenu folded and unfolded",
  },
  {
    flag: "--bar",
    value: null,
    help: "with --header --pill, hide the scrollbar and fail when the mobile menu shows instead of the header bar",
  },
  {
    flag: "--font",
    value: "root|browser",
    help: "enlarge the text through the html font size (default) or the browser default size",
  },
  {
    flag: "--text",
    value: "100|125|150|175|200",
    help: "text size in percent (default 200)",
  },
  {
    flag: "--skip-parked",
    value: null,
    help: "leave out the parked pages (PRD section 5) and list them on stderr",
  },
  {
    flag: "--open-details",
    value: null,
    help: "also measure every page with its details elements open",
  },
  { flag: "--help", value: null, help: "print this help and exit 0 (also -h)" },
];

const optionLabel = (o) => (o.value ? `${o.flag} ${o.value}` : o.flag);

export function usageLine() {
  return `Usage: node scripts/reflow-sweep.mjs ${OPTIONS.map((o) => `[${optionLabel(o)}]`).join(" ")}`;
}

export function helpText() {
  return [
    usageLine(),
    ...OPTIONS.map((o) => `  ${optionLabel(o).padEnd(28)}  ${o.help}`),
  ].join("\n");
}

const TEXT_SIZES = [100, 125, 150, 175, 200];

// Words of --widths with --bar: the band of the header whose narrowest window
// that shows the bar they stand for (NRD-615).
export const BAR_WIDTHS = { "tablet-bar": "tablet", "desktop-bar": "desktop" };

// Replaces the words of --widths by pixels. `narrowest(band)` gives the width
// or null when no window of the band shows the bar at this size.
export function resolveWidths(widths, text, narrowest) {
  return widths.map((w) => {
    if (typeof w === "number") return w;
    const px = narrowest(BAR_WIDTHS[w]);
    if (px === null)
      throw new UsageError(
        `${w} has no window that shows the bar at ${text} %`,
      );
    return px;
  });
}

export function fontPlan({ font, text }) {
  if (font === "browser")
    return { kind: "browser", standardPx: (16 * text) / 100 };
  if (text === 200) return { kind: "root-legacy" };
  return { kind: "root-scaled", factor: text / 100 };
}

export function rootFontStatement(plan) {
  if (plan.kind === "root-legacy")
    return 'document.documentElement.style.fontSize = "200%";';
  if (plan.kind === "root-scaled")
    return `document.documentElement.style.fontSize = (parseFloat(getComputedStyle(document.documentElement).fontSize) * ${plan.factor}) + "px";`;
  return "";
}

// Each control is judged against the pill of its own `nav` (`control.nav`, 0
// when absent). The opened «Servicios» panel and its links are flagged
// `inDropdown`: only their sides are judged, since they hang below the pill.
export function pillOffenders(pills, controls) {
  return controls
    .filter((c) => {
      const pill = pills[c.nav ?? 0];
      if (!pill) return false;
      const sides = c.left < pill.left - 0.5 || c.right > pill.right + 0.5;
      if (c.inDropdown) return sides;
      return sides || c.top < pill.top - 0.5 || c.bottom > pill.bottom + 0.5;
    })
    .map(({ selector, text, left, right }) => ({
      selector,
      text,
      left: Math.round(left),
      right: Math.round(right),
    }));
}

// The open mobile menu (NRD-587): the drawer against the sides of the window,
// each control against the sides of the drawer (the drawer scrolls, so top and
// bottom are free), in every state measured. `measured` is null when the menu
// button is not rendered. An element found in two states is listed once.
export function drawerOffenders(measured) {
  if (!measured) return [];
  const out = [];
  const seen = new Set();
  const add = ({ selector, text, left, right }) => {
    const o = {
      selector,
      text,
      left: Math.round(left),
      right: Math.round(right),
    };
    const key = JSON.stringify(o);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(o);
  };
  for (const { drawer, controls } of measured.states) {
    if (drawer.left < -0.5 || drawer.right > measured.viewport + 0.5)
      add(drawer);
    for (const c of controls)
      if (c.left < drawer.left - 0.5 || c.right > drawer.right + 0.5) add(c);
  }
  return out;
}

export function parseArgs(argv) {
  if (argv.includes("--help") || argv.includes("-h"))
    return { ...parseArgs([]), help: true };
  const out = {
    dist: "dist",
    widths: [320, 375, 768],
    json: false,
    only: [],
    header: false,
    font: "root",
    text: 200,
    pill: false,
    drawer: false,
    bar: false,
    skipParked: false,
    openDetails: false,
    help: false,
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
        .map((w) =>
          /^\d+$/.test(w.trim())
            ? Number(w)
            : Object.hasOwn(BAR_WIDTHS, w.trim())
              ? w.trim()
              : NaN,
        );
      if (!widths.length || widths.some(Number.isNaN))
        throw new UsageError(
          "--widths needs comma-separated numbers, tablet-bar or desktop-bar",
        );
      out.widths = widths;
      widthsGiven = true;
    } else if (flag === "--header") out.header = true;
    else if (flag === "--skip-parked") out.skipParked = true;
    else if (flag === "--open-details") out.openDetails = true;
    else if (flag === "--font") {
      const font = value();
      if (font !== "root" && font !== "browser")
        throw new UsageError("--font must be root or browser");
      out.font = font;
    } else if (flag === "--pill") out.pill = true;
    else if (flag === "--drawer") out.drawer = true;
    else if (flag === "--bar") out.bar = true;
    else if (flag === "--text") {
      const raw = value();
      const n = /^\d+$/.test(raw) ? Number(raw) : NaN;
      if (!TEXT_SIZES.includes(n))
        throw new UsageError("--text must be 100, 125, 150, 175 or 200");
      out.text = n;
    } else if (flag === "--only") {
      out.only = value()
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
    } else throw new UsageError(`unknown flag ${flag}`);
  }
  if (out.pill && !out.header) throw new UsageError("--pill needs --header");
  if (out.drawer && !out.header)
    throw new UsageError("--drawer needs --header");
  if (out.bar && !out.pill) throw new UsageError("--bar needs --header --pill");
  if (!out.bar && out.widths.some((w) => typeof w === "string"))
    throw new UsageError("--widths tablet-bar and desktop-bar need --bar");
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
      r.pageWidth > r.viewportWidth ||
      (r.headerOffenders ?? []).length > 0 ||
      (r.pillOffenders ?? []).length > 0 ||
      (r.drawerOffenders ?? []).length > 0 ||
      r.barMissing === true,
  }));
  return { rows: out, exitCode: out.some((r) => r.overflow) ? 1 : 0 };
}

export const BAR_MISSING = "the mobile menu shows instead of the header bar";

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
    if (r.overflow)
      for (const h of r.pillOffenders ?? [])
        lines.push(
          `    pill ${h.selector} "${h.text}"  left=${h.left} right=${h.right}`,
        );
    if (r.overflow)
      for (const h of r.drawerOffenders ?? [])
        lines.push(
          `    drawer ${h.selector} "${h.text}"  left=${h.left} right=${h.right}`,
        );
    if (r.overflow && r.barMissing) lines.push(`    bar: ${BAR_MISSING}`);
  }
  return lines.join("\n");
}

export function skipParkedPages(pages, parked) {
  return {
    pages: pages.filter((p) => !parked.includes(p)),
    skipped: pages.filter((p) => parked.includes(p)),
  };
}

// Injected into the page with toString(): keep it free of outer references.
export function isOffender(rect, visibility, vw) {
  return visibility === "visible" && rect.width > 0 && rect.right > vw + 0.5;
}

// Injected into the page with toString(): keep it free of outer references.
export function widerMeasure(closed, opened) {
  return opened && opened.pageWidth > closed.pageWidth ? opened : closed;
}

export function overflowSummary(rows, text) {
  const lines = [];
  for (const r of rows) {
    if (!r.overflow) continue;
    const at = `reflow-sweep: OVERFLOW ${r.path} at ${r.width} px, text ${text} %:`;
    if (r.pageWidth > r.viewportWidth)
      lines.push(`${at} page ${r.pageWidth}/${r.viewportWidth}`);
    for (const h of r.headerOffenders ?? [])
      lines.push(
        `${at} header ${h.selector} "${h.text}" left=${h.left} right=${h.right}`,
      );
    for (const h of r.pillOffenders ?? [])
      lines.push(
        `${at} pill ${h.selector} "${h.text}" left=${h.left} right=${h.right}`,
      );
    for (const h of r.drawerOffenders ?? [])
      lines.push(
        `${at} drawer ${h.selector} "${h.text}" left=${h.left} right=${h.right}`,
      );
    if (r.barMissing) lines.push(`${at} ${BAR_MISSING}`);
  }
  return lines;
}

export function chromeArgs(profile, env) {
  return [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--disable-gpu",
    ...(env.CI === "true" ? ["--no-sandbox"] : []),
    "about:blank",
  ];
}

export function startupFailure({ code, signal, stderr }) {
  const last =
    stderr
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .pop() ?? "(no output)";
  return signal
    ? `killed by ${signal}: ${last}`
    : `exited with code ${code}: ${last}`;
}

export const CHROME_START_ATTEMPTS = 3;
// One deadline for a whole start attempt: debugging port, tab list and connection.
export const CHROME_PORT_WAIT_MS = 20000;

// The step an attempt was at when its deadline expired (NRD-614).
export const START_FAILURES = {
  port: "Chrome did not expose a debugging port",
  list: "Chrome did not list its tabs",
  connect: "Chrome did not accept the debugging connection",
};

export class ChromePortTimeout extends Error {
  constructor(message = "Chrome did not expose a debugging port") {
    super(message);
  }
}

// Only a missed port is worth a new start (NRD-609): a Chrome that exits, is
// killed or cannot be spawned fails at once with its own reason.
export async function startChrome({ attempts, launch, onRetry }) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await launch(attempt);
    } catch (e) {
      if (!(e instanceof ChromePortTimeout) || attempt >= attempts) throw e;
      onRetry(attempt, attempts, e.message);
    }
  }
}

export const PROFILE_REMOVE_ATTEMPTS = 5;
export const PROFILE_REMOVE_DELAY_MS = 200;

// Deletes with our own loop: fs.rm's maxRetries skips some codes (EACCES).
// Returns null when deleted, else the last error; never throws (NRD-614).
export async function removeWithRetries({ remove, sleep, attempts, delayMs }) {
  let last = null;
  for (let i = 0; i < attempts; i++) {
    try {
      await remove();
      return null;
    } catch (e) {
      last = e;
      if (i < attempts - 1) await sleep(delayMs);
    }
  }
  return last;
}

// Exit 2 when the sweep did not measure a page it should (NRD-590).
export const LOAD_TIMEOUT_MS = 30000;
export const ANSWER_TIMEOUT_MS = 30000;
export const CHROME_CLOSE_WAIT_MS = 5000;

// Every wait on Chrome has one of these (NRD-614). Tests pass shorter ones to run().
export const DEADLINES = Object.freeze({
  startMs: CHROME_PORT_WAIT_MS,
  loadMs: LOAD_TIMEOUT_MS,
  answerMs: ANSWER_TIMEOUT_MS,
  closeMs: CHROME_CLOSE_WAIT_MS,
});

// A path with no trailing slash and no extension in its last segment is a
// directory page: /contacto is /contacto/.
export function normalizeRequested(p) {
  if (p.endsWith("/")) return p;
  return p.split("/").pop().includes(".") ? p : `${p}/`;
}

export function selectRequested(pages, only) {
  const wanted = [...new Set(only.map(normalizeRequested))];
  return {
    pages: pages.filter((p) => wanted.includes(p)),
    missing: wanted.filter((p) => !pages.includes(p)),
  };
}

export function pageFailure({
  path: p,
  status,
  loaded,
  width,
  ms = LOAD_TIMEOUT_MS,
}) {
  if (loaded === false)
    return `${p} did not load within ${ms / 1000} s at ${width} px`;
  if (status !== undefined && (status < 200 || status > 299))
    return `${p} answered HTTP ${status}`;
  return null;
}

// The lines of a sweep that stopped (NRD-614). `at` holds the indexes of the
// visit that stopped: the pages left after it at its width, then every page of
// each later width, are named as not measured.
export function stopFailures({ pages, widths, at, cause }) {
  const out = [
    `stopped on ${pages[at.page]} at ${widths[at.width]} px: ${cause}`,
  ];
  const left = pages.slice(at.page + 1);
  if (left.length)
    out.push(`not measured at ${widths[at.width]} px: ${left.join(", ")}`);
  for (const w of widths.slice(at.width + 1))
    out.push(`not measured at ${w} px: ${pages.join(", ")}`);
  return out;
}

export function problemLines({ missing = [], failures = [], empty = false }) {
  return [
    ...missing.map((p) => `reflow-sweep: ${p} is not in the build sitemap`),
    ...failures.map((f) => `reflow-sweep: ${f}`),
    ...(empty ? ["reflow-sweep: no page left to sweep"] : []),
  ];
}

export function finalExit(exitCode, problems) {
  return problems.length ? 2 : exitCode;
}
