import test, { after } from "node:test";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  copyFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import {
  parseSitemapPaths,
  parsePage,
  countInboundLinks,
  classifyPath,
  findCannibalization,
  topQueriesByPage,
  fromGscExport,
  fromInspectExport,
  fromGscPageExport,
  notInProduction,
  reconcileGscPages,
  gitCommitLabel,
} from "../scripts/lib/seo-inventory.mjs";

const intents = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);

test("parseSitemapPaths returns trailing-slash pathnames in order", () => {
  const xml = `<?xml version="1.0"?><urlset>
    <url><loc>https://nuriaromero.dev/</loc></url>
    <url><loc>https://nuriaromero.dev/seo-local-sevilla/</loc></url>
    <url><loc>https://nuriaromero.dev/blog/post</loc></url>
  </urlset>`;
  assert.deepEqual(parseSitemapPaths(xml), [
    "/",
    "/seo-local-sevilla/",
    "/blog/post/",
  ]);
});

const page = `<!doctype html><html><head>
<title>Diseño &amp; web</title>
<meta name="description" content="Una &quot;descripción&quot; &amp; más">
<link rel="canonical" href="https://nuriaromero.dev/x/">
<style>.a{color:red}</style>
</head><body>
<header><a href="/recursos/">Recursos</a></header>
<main>
  <h1>Uno</h1><h1>Dos <span>b</span></h1>
  <p>Tres cuatro cinco.</p>
  <script>var palabras = "no cuentan";</script>
  <a href="/x/">self</a>
  <a href="/otra/#seccion">frag</a>
  <a href="/otra/?q=1">query</a>
  <a href="/sin-barra">sin barra</a>
  <a href="https://nuriaromero.dev/abs/">abs</a>
  <a href="https://example.com/ext/">ext</a>
  <a href="#ancla">ancla</a>
  <a href="mailto:a@b.c">mail</a>
</main>
<footer><a href="/footer/">F</a> pie pie pie</footer>
</body></html>`;

test("parsePage extracts on-page columns from main only", () => {
  const p = parsePage(page);
  assert.equal(p.title, "Diseño & web");
  assert.deepEqual(p.h1, ["Uno", "Dos b"]);
  assert.equal(p.metaDescriptionLength, 'Una "descripción" & más'.length);
  assert.equal(p.canonical, "https://nuriaromero.dev/x/");
  // Uno Dos b Tres cuatro cinco. self frag query sin barra abs ext ancla mail
  assert.equal(p.mainWordCount, 3 + 3 + 1 + 1 + 1 + 2 + 1 + 1 + 1 + 1);
  assert.deepEqual(p.mainLinks, [
    "/x/",
    "/otra/",
    "/otra/",
    "/sin-barra/",
    "/abs/",
  ]);
});

test("parsePage handles a page without main, canonical or description", () => {
  const p = parsePage(
    "<html><head><title>T</title></head><body>hola</body></html>",
  );
  assert.equal(p.mainWordCount, 0);
  assert.equal(p.canonical, null);
  assert.equal(p.metaDescriptionLength, 0);
  assert.deepEqual(p.mainLinks, []);
});

test("countInboundLinks ignores self links and counts distinct source pages", () => {
  const pages = new Map([
    ["/a/", { mainLinks: ["/a/", "/b/", "/b/"] }],
    ["/b/", { mainLinks: ["/a/"] }],
    ["/recursos/", { mainLinks: [] }],
  ]);
  const inbound = countInboundLinks(pages);
  assert.equal(inbound.get("/a/"), 1);
  assert.equal(inbound.get("/b/"), 1);
  assert.equal(inbound.get("/recursos/"), 0);
});

test("classifyPath assigns status and target query", () => {
  assert.deepEqual(classifyPath("/", intents), {
    status: "in-focus",
    targetQuery: "consultor seo sevilla",
  });
  assert.deepEqual(classifyPath("/seo-local-sevilla/", intents), {
    status: "in-focus",
    targetQuery:
      "seo local sevilla; agencia seo sevilla; posicionamiento web sevilla",
  });
  assert.equal(
    classifyPath("/seo-para-clinicas-capilares-sevilla/", intents).status,
    "parked",
  );
  assert.deepEqual(classifyPath("/web-para-comercios-sevilla/", intents), {
    status: "parked",
    targetQuery: "web para comercios de barrio en Sevilla",
  });
  assert.equal(classifyPath("/privacidad/", intents).status, "legal");
  assert.deepEqual(
    classifyPath("/blog/cuanto-cuesta-una-pagina-web-en-sevilla/", intents),
    {
      status: "support",
      targetQuery: "cuanto cuesta una pagina web en sevilla",
    },
  );
  assert.deepEqual(classifyPath("/contacto/", intents), {
    status: "support",
    targetQuery: "none",
  });
  assert.equal(classifyPath("/automatizaciones/", intents).status, "in-focus");
});

const rows = [
  {
    page: "/",
    query: "seo local sevilla",
    clicks: 0,
    impressions: 5,
    position: 20,
  },
  {
    page: "/seo-local-sevilla/",
    query: "seo local sevilla",
    clicks: 1,
    impressions: 50,
    position: 9,
  },
  { page: "/", query: "consultor", clicks: 0, impressions: 100, position: 30 },
  { page: "/", query: "consultor", clicks: 0, impressions: 10, position: 31 },
  { page: "/a/", query: "x", clicks: 0, impressions: 1, position: 3 },
  { page: "/b/", query: "y", clicks: 0, impressions: 2, position: 4 },
  { page: "/b/", query: "z", clicks: 0, impressions: 9, position: 4 },
  { page: "/b/", query: "w", clicks: 0, impressions: 7, position: 4 },
  { page: "/b/", query: "v", clicks: 0, impressions: 3, position: 4 },
];

test("findCannibalization keeps queries with 2+ distinct pages by impressions", () => {
  const out = findCannibalization(rows);
  assert.equal(out.length, 1);
  assert.equal(out[0].query, "seo local sevilla");
  assert.equal(out[0].pages.length, 2);
});

test("topQueriesByPage returns the top N queries per page by impressions", () => {
  const top = topQueriesByPage(rows, 3);
  assert.deepEqual(
    top.get("/b/").map((r) => r.query),
    ["z", "w", "v"],
  );
  assert.equal(top.get("/a/").length, 1);
});

test("fromGscExport normalises page URLs and keeps the row shape", () => {
  const rows = fromGscExport({
    rows: [
      {
        keys: ["https://nuriaromero.dev/x", "q"],
        page: "https://nuriaromero.dev/x",
        query: "q",
        clicks: 1,
        impressions: 4,
        position: 2.5,
      },
    ],
  });
  assert.deepEqual(rows, [
    { page: "/x/", query: "q", clicks: 1, impressions: 4, position: 2.5 },
  ]);
  assert.deepEqual(fromGscExport({}), []);
});

test("fromInspectExport maps coverage state and last crawl by path", () => {
  const map = fromInspectExport({
    results: [
      {
        url: "https://nuriaromero.dev/a/",
        index_status: {
          coverage_state: "Submitted and indexed",
          last_crawl_time: "2026-11-11T06:05:48Z",
        },
      },
      {
        url: "https://nuriaromero.dev/b/",
        index_status: { coverage_state: "URL is unknown to Google" },
      },
      { url: "https://nuriaromero.dev/c/", error: "boom" },
    ],
  });
  assert.deepEqual(map.get("/a/"), {
    coverageState: "Submitted and indexed",
    lastCrawl: "2026-11-11",
    googleCanonical: null,
    userCanonical: null,
  });
  assert.deepEqual(map.get("/b/"), {
    coverageState: "URL is unknown to Google",
    lastCrawl: null,
    googleCanonical: null,
    userCanonical: null,
  });
  assert.equal(map.get("/c/").coverageState, "N/D");
});

test("fromInspectExport keeps Google and declared canonicals (NRD-452 AC3)", () => {
  const map = fromInspectExport({
    results: [
      {
        url: "https://nuriaromero.dev/a/",
        index_status: {
          coverage_state:
            "Duplicate, Google chose different canonical than user",
        },
        canonical: {
          google_canonical: "https://nuriaromero.dev/b/",
          user_canonical: "https://nuriaromero.dev/a/",
        },
      },
    ],
  });
  assert.equal(map.get("/a/").googleCanonical, "https://nuriaromero.dev/b/");
  assert.equal(map.get("/a/").userCanonical, "https://nuriaromero.dev/a/");
});

test("fromGscPageExport reads page totals and the window without summing queries (NRD-452 AC2)", () => {
  const out = fromGscPageExport({
    date_range: { start: "2026-11-10", end: "2026-12-07" },
    rows: [
      {
        page: "https://nuriaromero.dev/x",
        clicks: 3,
        impressions: 40,
        position: 7.25,
      },
      {
        keys: ["https://nuriaromero.dev/y/"],
        clicks: 0,
        impressions: 5,
        position: 22.1,
      },
    ],
  });
  assert.deepEqual(out.window, { start: "2026-11-10", end: "2026-12-07" });
  assert.deepEqual(out.totals.get("/x/"), {
    clicks: 3,
    impressions: 40,
    position: 7.25,
  });
  assert.deepEqual(out.totals.get("/y/"), {
    clicks: 0,
    impressions: 5,
    position: 22.1,
  });
  assert.equal(out.totals.size, 2);
});

test("fromGscPageExport handles an empty export (NRD-452 AC2)", () => {
  const out = fromGscPageExport({});
  assert.equal(out.window, null);
  assert.equal(out.totals.size, 0);
});

test("notInProduction returns paths missing from the production sitemap (NRD-452 AC1)", () => {
  const xml = `<urlset><url><loc>https://nuriaromero.dev/</loc></url><url><loc>https://nuriaromero.dev/a</loc></url></urlset>`;
  const missing = notInProduction(["/", "/a/", "/new/"], xml);
  assert.deepEqual([...missing], ["/new/"]);
});

test("SC1: fromGscPageExport sums rows that normalise to the same path and reports the headline", () => {
  const out = fromGscPageExport({
    rows: [
      {
        page: "https://nuriaromero.dev/x",
        clicks: 1,
        impressions: 10,
        position: 10,
      },
      {
        page: "https://nuriaromero.dev/x/",
        clicks: 2,
        impressions: 30,
        position: 20,
      },
      {
        page: "https://nuriaromero.dev/out/",
        clicks: 0,
        impressions: 5,
        position: 3,
      },
    ],
  });
  assert.deepEqual(out.totals.get("/x/"), {
    clicks: 3,
    impressions: 40,
    position: 17.5,
  });
  assert.equal(out.rowCount, 3);
  assert.equal(out.impressions, 45);
  assert.equal(out.clicks, 3);
});

test("SC1: reconcileGscPages lists export rows matching no sitemap path so table + listed = headline", () => {
  const out = fromGscPageExport({
    rows: [
      {
        page: "https://nuriaromero.dev/a/",
        clicks: 1,
        impressions: 10,
        position: 2,
      },
      {
        page: "https://nuriaromero.dev/gone/",
        clicks: 1,
        impressions: 7,
        position: 9,
      },
    ],
  });
  const rec = reconcileGscPages(out.totals, ["/a/", "/b/"]);
  assert.deepEqual(rec.table, { impressions: 10, clicks: 1 });
  assert.deepEqual(rec.unmatched, [
    { path: "/gone/", impressions: 7, clicks: 1 },
  ]);
  assert.equal(
    rec.table.impressions + rec.unmatched[0].impressions,
    out.impressions,
  );
});

test("gitCommitLabel marks a dirty tree and returns N/D outside a repository", () => {
  const dir = makeTempDir("nrd452-git-");
  if (!insideGitTree(dir)) assert.equal(gitCommitLabel(dir), "N/D");
  const git = (...a) => execFileSync("git", a, { cwd: dir, stdio: "pipe" });
  git("init", "-q");
  git(
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-q",
    "--allow-empty",
    "-m",
    "x",
  );
  assert.match(gitCommitLabel(dir), /^[0-9a-f]{7,}$/);
  writeFileSync(join(dir, "f.txt"), "1");
  assert.match(gitCommitLabel(dir), /^[0-9a-f]{7,}-dirty$/);
});

const tempDirs = [];
function makeTempDir(prefix) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}
after(() => {
  for (const d of tempDirs) rmSync(d, { recursive: true, force: true });
});
function insideGitTree(dir) {
  try {
    execFileSync("git", ["rev-parse", "--git-dir"], {
      cwd: dir,
      stdio: "pipe",
    });
    return true;
  } catch {
    return false;
  }
}

function makeCliRoot() {
  const root = makeTempDir("nrd452-cli-");
  for (const f of [
    "scripts/seo-inventory.mjs",
    "scripts/lib/seo-inventory.mjs",
    "src/data/seo-intents.ts",
  ]) {
    mkdirSync(join(root, f, ".."), { recursive: true });
    copyFileSync(new URL("../" + f, import.meta.url), join(root, f));
  }
  writeFileSync(join(root, "package.json"), '{"type":"module"}');
  mkdirSync(join(root, "dist/a"), { recursive: true });
  const sm = (paths) =>
    "<urlset>" +
    paths
      .map((p) => "<url><loc>https://nuriaromero.dev" + p + "</loc></url>")
      .join("") +
    "</urlset>";
  writeFileSync(join(root, "dist/sitemap-0.xml"), sm(["/", "/a/"]));
  const page = (t) =>
    "<html><head><title>" +
    t +
    '</title><link rel="canonical" href="https://nuriaromero.dev/"></head><body><main><h1>' +
    t +
    "</h1><p>hola</p></main></body></html>";
  writeFileSync(join(root, "dist/index.html"), page("Home"));
  writeFileSync(join(root, "dist/a/index.html"), page("A"));
  return { root, sm };
}
const run = (root, ...args) =>
  execFileSync("node", [join(root, "scripts/seo-inventory.mjs"), ...args], {
    cwd: root,
    encoding: "utf8",
    stdio: "pipe",
  });

test("CLI without the new flags prints no build commit and no new columns", () => {
  const { root } = makeCliRoot();
  const out = run(root);
  assert.doesNotMatch(out, /Build commit/);
  assert.doesNotMatch(out, /Totals \(imp/);
  assert.doesNotMatch(out, /\| Prod \|/);
});

test("SC1: CLI with --gsc-pages and --prod-sitemap prints commit, window, reconciliation and columns", () => {
  const { root, sm } = makeCliRoot();
  writeFileSync(
    join(root, "pages.json"),
    JSON.stringify({
      date_range: { start: "2026-11-09", end: "2026-12-06" },
      rows: [
        {
          page: "https://nuriaromero.dev/",
          clicks: 1,
          impressions: 10,
          position: 2,
        },
        {
          page: "https://nuriaromero.dev/gone/",
          clicks: 1,
          impressions: 7,
          position: 9,
        },
      ],
    }),
  );
  writeFileSync(join(root, "prod.xml"), sm(["/"]));
  const out = run(
    root,
    "--gsc-pages",
    join(root, "pages.json"),
    "--prod-sitemap",
    join(root, "prod.xml"),
  );
  if (!insideGitTree(root)) assert.match(out, /Build commit: N\/D/);
  else assert.match(out, /Build commit: /);
  assert.match(out, /GSC window: 2026-11-09 to 2026-12-06/);
  assert.match(out, /GSC export: 2 rows, 17 impressions, 2 clicks/);
  assert.match(out, /Table total: 10 impressions, 1 clicks/);
  assert.match(out, /Not in the sitemap: \/gone\/ \(7 imp, 1 clicks\)/);
  assert.match(out, /Totals \(imp \/ clicks \/ pos\)/);
  assert.match(out, /no publicada/);
});

test("CLI exits with an error when the production sitemap has no URLs (NRD-452)", () => {
  const { root } = makeCliRoot();
  writeFileSync(join(root, "prod.xml"), "<urlset></urlset>");
  assert.throws(
    () => run(root, "--prod-sitemap", join(root, "prod.xml")),
    /production sitemap/,
  );
});
