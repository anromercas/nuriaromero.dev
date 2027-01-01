import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (p) =>
  readFile(new URL(`../src/components/${p}`, import.meta.url), "utf8");

const proof = await read("seo-local/RealProof.astro");
const projects = await read("Projects.astro");
const bento = await read("seo-local/ReviewBento.astro");
const listing = await read("seo-local/ListingMock.astro");
const related = await read("seo-local/SeoLocalRelated.astro");
const heading = await read("seo-local/SectionHeading.astro");
const plans = await read("seo-local/SeoLocalPlans.astro");
const scope = await read("tienda-online/StoreScope.astro");
const faq = await read("seo-local/SeoLocalFaq.astro");
const hero = await read("seo-local/SeoLocalHero.astro");
const agencia = await read("seo-local/SeoLocalAgencia.astro");
const process = await read("seo-local/SeoLocalProcess.astro");
const tile = await read("seo-local/BentoTile.astro");
const about = await readFile(
  new URL("../src/pages/sobre-mi.astro", import.meta.url),
  "utf8",
);

// Style block text outside any @media block.
const baseCss = (src) => {
  const css = src.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1];
  let out = "";
  let depth = 0;
  let inMedia = false;
  let i = 0;
  while (i < css.length) {
    if (!inMedia && css.startsWith("@media", i)) {
      inMedia = true;
      depth = 0;
      while (css[i] !== "{") i++;
      depth = 1;
      i++;
      continue;
    }
    if (inMedia) {
      if (css[i] === "{") depth++;
      if (css[i] === "}") {
        depth--;
        if (depth === 0) inMedia = false;
      }
      i++;
      continue;
    }
    out += css[i++];
  }
  return out;
};

const mediaCss = (src, min) => {
  const css = src.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1];
  const i = css.indexOf(`@media (min-width: ${min}px)`);
  assert.ok(i >= 0, `no ${min}px media block`);
  let j = css.indexOf("{", i) + 1;
  let depth = 1;
  const start = j;
  while (depth > 0) {
    if (css[j] === "{") depth++;
    if (css[j] === "}") depth--;
    j++;
  }
  return css.slice(start, j - 1);
};

const rule = (css, selector) => {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`(?:^|[}\\s])${esc}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `no rule ${selector}`);
  return m[1];
};

const has = (body, decl) =>
  assert.ok(
    body.replace(/\s+/g, " ").includes(decl),
    `expected "${decl}" in: ${body.trim()}`,
  );

test("SCpage-template-1 AC1 proof section and quote have an explicit single column", () => {
  const base = baseCss(proof);
  has(rule(base, ".proof"), "grid-template-columns: minmax(0, 1fr)");
  has(rule(base, ".quote"), "grid-template-columns: minmax(0, 1fr)");
});

test("SCpage-template-3 AC1 the 768px quote keeps its two tracks", () => {
  has(
    rule(mediaCss(proof, 768), ".quote"),
    "grid-template-columns: minmax(0, 1fr) auto",
  );
});

test("SCpage-template-2 AC7 quote text breaks, author and reviews link may break inside", () => {
  const base = baseCss(proof);
  has(rule(base, "blockquote p"), "overflow-wrap: break-word");
  has(rule(base, ".author"), "overflow-wrap: anywhere");
  has(rule(base, "figcaption a"), "overflow-wrap: anywhere");
});

test("SCpage-template-1 AC1 ink project cards have an explicit single column", () => {
  const base = baseCss(projects);
  has(rule(base, ".ink-projects"), "grid-template-columns: minmax(0, 1fr)");
  has(rule(base, ".ink-project"), "grid-template-columns: minmax(0, 1fr)");
});

test("SCpage-template-3 AC1 the 768px ink project keeps its two tracks", () => {
  const media = mediaCss(projects, 768);
  has(
    rule(media, ".ink-project"),
    "grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr)",
  );
  has(
    rule(media, ".ink-project:nth-child(even)"),
    "grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr)",
  );
});

test("SCpage-template-2 AC1 ink body breaks long words and links break anywhere", () => {
  const base = baseCss(projects);
  has(rule(base, ".ink-body"), "overflow-wrap: break-word");
  has(rule(base, ".ink-links a"), "overflow-wrap: anywhere");
});

test("AC6 SCpage-template-2 legacy tag list wraps and title breaks long words", () => {
  const h3 = projects.match(/<h3 class="([^"]*text-2xl[^"]*)"/);
  assert.ok(h3);
  assert.ok(h3[1].split(/\s+/).includes("break-words"));
  const ul = projects.match(/<ul class="(flex flex-row[^"]*)"/);
  assert.ok(ul);
  const cls = ul[1].split(/\s+/);
  assert.ok(cls.includes("flex-wrap"));
  assert.ok(cls.includes("gap-y-2"));
});

test("SCpage-template-4 AC2 base bento track can shrink below tile min-content", () => {
  has(rule(baseCss(bento), ".bento"), "grid-template-columns: minmax(0, 1fr)");
});

test("SCpage-template-5 AC2 bento keeps its 768px and 1024px tracks", () => {
  has(
    rule(mediaCss(bento, 768), ".bento"),
    "grid-template-columns: repeat(2, minmax(0, 1fr))",
  );
  has(
    rule(mediaCss(bento, 1024), ".bento"),
    "grid-template-columns: repeat(6, minmax(0, 1fr))",
  );
});

test("SCpage-template-6 AC3 listing body has an explicit column and the rating row wraps", () => {
  const base = baseCss(listing);
  has(rule(base, ".body"), "grid-template-columns: minmax(0, 1fr)");
  has(rule(base, ".rating-row"), "flex-wrap: wrap");
});

test("SCpage-template-9 AC3 listing name and category break long words", () => {
  const base = baseCss(listing);
  has(rule(base, ".name"), "overflow-wrap: break-word");
  has(rule(base, ".category"), "overflow-wrap: break-word");
});

test("SCpage-template-6 SCpage-template-9 AC3 listing checklist and hours row shrink and break long words", () => {
  const base = baseCss(listing);
  has(rule(base, ".checks"), "grid-template-columns: minmax(0, 1fr)");
  const li = rule(base, ".checks li");
  has(li, "min-width: 0");
  has(li, "overflow-wrap: anywhere");
  const span = rule(base, ".row span");
  has(span, "min-width: 0");
  has(span, "overflow-wrap: anywhere");
});

test("SCpage-template-7 SCpage-template-9 AC3 related pills are at most the row width and break inside", () => {
  const a = rule(baseCss(related), "a");
  has(a, "overflow-wrap: anywhere");
  has(a, "max-width: 100%");
});

test("SCpage-template-8 AC3 the accent phrase stays inside the tpl-display element", () => {
  assert.match(
    heading,
    /<Display [^>]*class:list=\{\["tpl-display", className\]\}>[^\n]*<em class="tpl-accent">[^\n]*<\/em>[^\n]*<\/Display>/,
  );
});

test("SCpage-template-12 AC5 plan head, title, list and item text can shrink inside the card", () => {
  const base = baseCss(plans);
  has(rule(base, ".plan-head"), "max-width: 100%");
  has(rule(base, "h3"), "min-width: 0");
  has(rule(base, "ul"), "grid-template-columns: minmax(0, 1fr)");
  has(rule(base, "li > span"), "min-width: 0");
});

test("SCpage-template-12 AC5 store scope columns and list items can shrink and break", () => {
  const base = baseCss(scope);
  const grid = rule(base, ".scope-grid");
  has(grid, "grid-template-columns: minmax(0, 1fr)");
  has(grid, "overflow-wrap: break-word");
  has(rule(base, "ul"), "grid-template-columns: minmax(0, 1fr)");
  has(rule(base, "li > span"), "min-width: 0");
});

test("SCpage-template-12 AC5 the 768px store scope keeps its two tracks", () => {
  has(
    rule(mediaCss(scope, 768), ".scope-grid"),
    "grid-template-columns: repeat(2, minmax(0, 1fr))",
  );
});

test("SCpage-template-13 AC5 FAQ question shrinks beside the indicator and breaks long words", () => {
  const q = rule(baseCss(faq), ".question");
  has(q, "min-width: 0");
  has(q, "overflow-wrap: break-word");
});

test("SCpage-template-14 AC5 comparison and process grids have an explicit column and break long words", () => {
  const a = rule(baseCss(agencia), ".agencia");
  has(a, "grid-template-columns: minmax(0, 1fr)");
  has(a, "overflow-wrap: break-word");
  const base = baseCss(process);
  const g = rule(base, ".process-grid");
  has(g, "grid-template-columns: minmax(0, 1fr)");
  has(g, "overflow-wrap: break-word");
  has(rule(base, ".steps"), "grid-template-columns: minmax(0, 1fr)");
});

test("SCpage-template-14 AC5 comparison and process keep their 1024px tracks", () => {
  has(
    rule(mediaCss(agencia, 1024), ".agencia"),
    "grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr)",
  );
  has(
    rule(mediaCss(process, 1024), ".process-grid"),
    "grid-template-columns: minmax(0, 20rem) minmax(0, 1fr)",
  );
});

test("SCpage-template-14 AC5 the tile link breaks long words", () => {
  has(rule(baseCss(tile), ".tile .tile-link"), "overflow-wrap: break-word");
});

test("SCpage-template-15 AC5 career rows are wrapping flex rows, the role moves below the year when it does not fit", () => {
  const base = baseCss(about);
  const li = rule(base, ".career-list li");
  has(li, "display: flex");
  has(li, "flex-wrap: wrap");
  has(li, "gap: 0.25rem 1rem");
  has(rule(base, ".career-year"), "flex: 0 0 6.5rem");
  const role = rule(base, ".career-role");
  has(role, "flex: 1 1 9rem");
  has(role, "min-width: 0");
  has(role, "overflow-wrap: break-word");
});

test("SCpage-template-15 NRD-511 AC5 the career role base fits beside the year at 320 px and 100 % text", () => {
  const role = rule(baseCss(about), ".career-role");
  const base = Number(role.match(/flex:\s*1 1 ([\d.]+)rem/)[1]) * 16;
  // Row 278.5 px minus year 6.5rem (104) minus gap 1rem (16) leaves 158.5 px.
  assert.ok(base <= 158.5, `role base ${base}px does not fit in 158.5px`);
});

test("SCpage-template-6 NRD-511 AC3 the review text stays beside the stars at 320 px and 100 % text and keeps wrapping", () => {
  const base = baseCss(listing);
  has(rule(base, ".rating-row"), "flex-wrap: wrap");
  const span = rule(base, ".rating-row span");
  has(span, "min-width: 0");
  has(span, "max-width: max-content");
  has(span, "overflow-wrap: break-word");
  const spanBase = Number(span.match(/flex:\s*1 1 ([\d.]+)rem/)[1]) * 16;
  const stars = (5 * 1.1 + 4 * 0.2) * 16;
  const gap = 0.75 * 16;
  // Rating row measures 234.6 px at 320 px and 100 % text.
  assert.ok(
    stars + gap + spanBase <= 234.6,
    `stars + gap + base ${stars + gap + spanBase}px does not fit in 234.6px`,
  );
});

test("SCpage-template-16 SCpage-template-17 AC5 hero subtitle breaks a lone long word", () => {
  has(rule(baseCss(hero), ".hero-subtitle"), "overflow-wrap: break-word");
});

test("SCpage-template-17 AC5 the base hero keeps its explicit single column", () => {
  has(rule(baseCss(hero), ".hero"), "grid-template-columns: minmax(0, 1fr)");
});
