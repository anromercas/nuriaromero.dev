import { execFileSync } from "node:child_process";
// Pure helpers for the URL inventory (NRD-22). Dependency-free: regex parsing
// over built HTML, same approach as scripts/check-seo-06.mjs and check-seo-07.mjs.

const ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body) => {
    if (body[0] === "#") {
      const code =
        body[1].toLowerCase() === "x"
          ? parseInt(body.slice(2), 16)
          : parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[body.toLowerCase()] ?? match;
  });
}

function withTrailingSlash(pathname) {
  return pathname.endsWith("/") ? pathname : `${pathname}/`;
}

/** @returns {string[]} pathnames with trailing slash, in sitemap order */
export function parseSitemapPaths(xml, origin = "https://nuriaromero.dev") {
  const paths = [];
  for (const match of xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)) {
    const url = new URL(decodeEntities(match[1]), origin);
    paths.push(withTrailingSlash(url.pathname));
  }
  return paths;
}

function stripTags(html) {
  return decodeEntities(
    html
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " "),
  );
}

function attr(tag, name) {
  const m = tag.match(
    new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"),
  );
  return m ? (m[2] ?? m[3]) : null;
}

function normaliseInternal(href, origin) {
  if (!href || href.startsWith("#")) return null;
  let url;
  try {
    url = new URL(decodeEntities(href), `${origin}/`);
  } catch {
    return null;
  }
  if (url.origin !== origin) return null;
  return withTrailingSlash(url.pathname);
}

/**
 * mainLinks: internal pathnames found in <main>, normalised (no query/fragment, trailing slash)
 */
export function parsePage(html, origin = "https://nuriaromero.dev") {
  const title = (html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "")
    .replace(/\s+/g, " ")
    .trim();

  const metaTag = [...html.matchAll(/<meta\b[^>]*>/gi)]
    .map((m) => m[0])
    .find((tag) => attr(tag, "name")?.toLowerCase() === "description");
  const description = metaTag
    ? decodeEntities(attr(metaTag, "content") ?? "")
    : "";

  const canonicalTag = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map((m) => m[0])
    .find((tag) => attr(tag, "rel")?.toLowerCase() === "canonical");
  const canonical = canonicalTag ? attr(canonicalTag, "href") : null;

  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";

  const h1 = [...main.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
    stripTags(m[1]).replace(/\s+/g, " ").trim(),
  );

  const text = stripTags(main).trim();
  const mainWordCount = text ? text.split(/\s+/).length : 0;

  const mainLinks = [];
  for (const m of main.matchAll(/<a\b[^>]*>/gi)) {
    const path = normaliseInternal(attr(m[0], "href"), origin);
    if (path) mainLinks.push(path);
  }

  return {
    title: decodeEntities(title),
    h1,
    metaDescriptionLength: [...description].length,
    canonical,
    mainWordCount,
    mainLinks,
  };
}

/** Distinct other pages whose <main> links to each page; self links ignored. */
export function countInboundLinks(pages) {
  const inbound = new Map([...pages.keys()].map((path) => [path, new Set()]));
  for (const [source, { mainLinks }] of pages) {
    for (const target of mainLinks) {
      if (target !== source && inbound.has(target))
        inbound.get(target).add(source);
    }
  }
  return new Map([...inbound].map(([path, set]) => [path, set.size]));
}

const LEGAL_ROUTES = ["/aviso-legal/", "/privacidad/", "/cookies/"];
const PARKED_EXTRA = ["/seo-para-clinicas-capilares-sevilla/"];

/** @param {{ keywordOwners, intentMatrix, nicheRoutes, serviceRoutes }} intents */
export function classifyPath(path, intents) {
  const {
    keywordOwners = [],
    intentMatrix = [],
    nicheRoutes = [],
    serviceRoutes = [],
  } = intents;

  let status = "support";
  if (nicheRoutes.includes(path) || PARKED_EXTRA.includes(path))
    status = "parked";
  else if (LEGAL_ROUTES.includes(path)) status = "legal";
  else if (path === "/" || serviceRoutes.includes(path)) status = "in-focus";

  const owned = keywordOwners
    .filter((o) => o.url === path)
    .map((o) => o.keyword);
  const topic = intentMatrix.find((row) => row.url === path)?.topic;
  const targetQuery = owned.length ? owned.join("; ") : (topic ?? "none");

  return { status, targetQuery };
}

/**
 * @param {{ page: string, query: string, clicks: number, impressions: number, position: number }[]} rows
 * @returns {{ query: string, pages: typeof rows }[]} queries with >= 2 distinct pages, by total impressions desc
 */
export function findCannibalization(rows) {
  const byQuery = new Map();
  for (const row of rows) {
    if (!byQuery.has(row.query)) byQuery.set(row.query, []);
    byQuery.get(row.query).push(row);
  }
  const total = (pages) => pages.reduce((sum, r) => sum + r.impressions, 0);
  return [...byQuery]
    .map(([query, pages]) => ({
      query,
      pages: pages.sort((a, b) => b.impressions - a.impressions),
    }))
    .filter(({ pages }) => new Set(pages.map((r) => r.page)).size >= 2)
    .sort((a, b) => total(b.pages) - total(a.pages));
}

/** @returns {Map<string, typeof rows>} top N queries per page by impressions */
export function topQueriesByPage(rows, n = 3) {
  const byPage = new Map();
  for (const row of rows) {
    if (!byPage.has(row.page)) byPage.set(row.page, []);
    byPage.get(row.page).push(row);
  }
  return new Map(
    [...byPage].map(([page, list]) => [
      page,
      [...list].sort((a, b) => b.impressions - a.impressions).slice(0, n),
    ]),
  );
}

function toPath(url, origin = "https://nuriaromero.dev") {
  return withTrailingSlash(new URL(url, origin).pathname);
}

/** Adapter for `run.sh gsc_query --dimensions page,query --json`. */
export function fromGscExport(json) {
  return (json.rows ?? []).map((r) => ({
    page: toPath(r.page ?? r.keys?.[0]),
    query: r.query ?? r.keys?.[1],
    clicks: r.clicks,
    impressions: r.impressions,
    position: r.position,
  }));
}

/** Adapter for `run.sh gsc_inspect --batch ... --json`: path -> coverage state and last crawl date. */
export function fromInspectExport(json) {
  const map = new Map();
  for (const item of json.results ?? []) {
    if (!item.url) continue;
    map.set(toPath(item.url), {
      coverageState: item.index_status?.coverage_state ?? "N/D",
      lastCrawl: item.index_status?.last_crawl_time?.slice(0, 10) ?? null,
      googleCanonical: item.canonical?.google_canonical ?? null,
      userCanonical: item.canonical?.user_canonical ?? null,
    });
  }
  return map;
}

/**
 * Adapter for `run.sh gsc_query --dimensions page --json` (NRD-452): totals per
 * page straight from Search Console, never summed from page-query rows.
 * @returns {{ window: { start: string, end: string } | null, totals: Map<string, { clicks: number, impressions: number, position: number }> }}
 */
export function fromGscPageExport(json) {
  const acc = new Map();
  let rowCount = 0;
  let impressions = 0;
  let clicks = 0;
  for (const r of json.rows ?? []) {
    const url = r.page ?? r.keys?.[0];
    if (!url) continue;
    const path = toPath(url);
    const cur = acc.get(path) ?? {
      clicks: 0,
      impressions: 0,
      weighted: 0,
      posSum: 0,
      n: 0,
    };
    cur.clicks += r.clicks;
    cur.impressions += r.impressions;
    cur.weighted += r.position * r.impressions;
    cur.posSum += r.position;
    cur.n += 1;
    acc.set(path, cur);
    rowCount += 1;
    impressions += r.impressions;
    clicks += r.clicks;
  }
  const totals = new Map();
  for (const [path, c] of acc) {
    totals.set(path, {
      clicks: c.clicks,
      impressions: c.impressions,
      position: c.impressions > 0 ? c.weighted / c.impressions : c.posSum / c.n,
    });
  }
  const range = json.date_range;
  return {
    window:
      range?.start && range?.end
        ? { start: range.start, end: range.end }
        : null,
    totals,
    rowCount,
    impressions,
    clicks,
  };
}

/**
 * Splits the page totals into those matching a sitemap path (the table) and
 * those that do not, so table + unmatched equals the export headline.
 */
export function reconcileGscPages(totals, paths) {
  const inSitemap = new Set(paths);
  const table = { impressions: 0, clicks: 0 };
  const unmatched = [];
  for (const [path, t] of totals) {
    if (inSitemap.has(path)) {
      table.impressions += t.impressions;
      table.clicks += t.clicks;
    } else {
      unmatched.push({ path, impressions: t.impressions, clicks: t.clicks });
    }
  }
  return { table, unmatched };
}

/** Short HEAD sha of the repo at `cwd`, `-dirty` when the tree has changes, `N/D` outside a repo. */
export function gitCommitLabel(cwd) {
  try {
    const run = (...args) =>
      execFileSync("git", args, {
        cwd,
        encoding: "utf8",
        stdio: "pipe",
      }).trim();
    const sha = run("rev-parse", "--short", "HEAD");
    return run("status", "--porcelain") ? `${sha}-dirty` : sha;
  } catch {
    return "N/D";
  }
}

/** @returns {Set<string>} paths of the build that are absent from the production sitemap */
export function notInProduction(
  paths,
  productionSitemapXml,
  origin = "https://nuriaromero.dev",
) {
  const live = new Set(parseSitemapPaths(productionSitemapXml, origin));
  return new Set(paths.filter((p) => !live.has(p)));
}
