import { test } from "node:test";
import { isolatedBuild } from "./helpers/isolated-build.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

const design = read("DESIGN.md");
const css = read("src/styles/template.css");

function designColors() {
  const front = design.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const block = front.match(/^colors:\n((?:[ ]{2}.+\n?)+)/m)?.[1] ?? "";
  return [...block.matchAll(/^ {2}([\w-]+):\s*"(#[0-9a-fA-F]{6})"/gm)].map(
    (m) => [m[1], m[2].toLowerCase()],
  );
}

const ruleBody = (selector) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? null;
};

test("template.css defines every DESIGN.md colour token with its value", () => {
  const colors = designColors();
  assert.ok(colors.length >= 20, "DESIGN.md colour tokens parsed");
  for (const [name, hex] of colors) {
    assert.match(
      css,
      new RegExp(`--${name}:\\s*${hex}\\s*;`, "i"),
      `--${name} should be ${hex}`,
    );
  }
});

test("template.css defines the alpha channel triplets and shared values", () => {
  assert.match(css, /--sky-signal-rgb:\s*56 189 248\s*;/);
  assert.match(css, /--ink-band-rgb:\s*8 16 36\s*;/);
  assert.match(css, /--accent-size:\s*1\.12em\s*;/);
  assert.match(css, /--ease-out:\s*cubic-bezier\(0\.16, 1, 0\.3, 1\)\s*;/);
});

test("template.css carries today's ground, band and heading rules", () => {
  const ground = ruleBody(".template-ground");
  assert.ok(ground, ".template-ground exists");
  assert.match(ground, /background-color:\s*var\(--ink-ground\)/);
  assert.match(ground, /radial-gradient\(\s*ellipse 80% 30% at 50% 0%/);
  assert.match(ground, /rgb\(var\(--sky-signal-rgb\) \/ 0\.1\)/);

  const band = ruleBody(".band");
  assert.ok(band, ".band exists");
  assert.match(band, /margin-inline:\s*-1rem/);
  assert.match(band, /padding:\s*3rem 1rem/);
  assert.match(band, /border-block:\s*1px solid var\(--hairline-quiet\)/);
  assert.match(band, /rgb\(var\(--ink-band-rgb\) \/ 0\.85\)/);

  const kw = ruleBody(".tpl-kw");
  assert.ok(kw, ".tpl-kw exists");
  assert.match(kw, /font-size:\s*1\.0625rem/);
  assert.match(kw, /font-weight:\s*600/);
  assert.match(kw, /color:\s*var\(--text-secondary\)/);
  assert.doesNotMatch(kw, /uppercase|letter-spacing/);

  const display = ruleBody(".tpl-display");
  assert.ok(display, ".tpl-display exists");
  assert.match(display, /clamp\(1\.9rem, 4\.5vw, 3rem\)/);
  assert.match(display, /color:\s*var\(--text-strong\)/);
  assert.match(display, /text-wrap:\s*balance/);

  const accent = ruleBody(".tpl-accent");
  assert.ok(accent, ".tpl-accent exists");
  assert.match(accent, /color:\s*var\(--sky-accent\)/);
  assert.match(
    accent,
    /"Instrument Serif", "Instrument Serif Fallback", Georgia, serif/,
  );
  assert.match(accent, /font-style:\s*italic/);
  assert.match(accent, /font-size:\s*var\(--accent-size\)/);

  const link = ruleBody(".tpl-link");
  assert.ok(link, ".tpl-link exists");
  assert.match(link, /text-underline-offset:\s*0\.3em/);
  assert.match(css, /\.tpl-link:hover/);
  assert.match(css, /\.tpl-link:focus-visible/);
});

test("types.ts exports the shared prop types", () => {
  const types = read("src/components/seo-local/types.ts");
  for (const name of [
    "AccentTitle",
    "TextLink",
    "ProofItem",
    "Step",
    "ComparisonItem",
    "FaqItem",
    "Tier",
    "BentoArea",
  ]) {
    assert.match(types, new RegExp(`export (interface|type) ${name}\\b`));
  }
});

test("SectionHeading declares its Props and renders a single optional em", () => {
  const src = read("src/components/seo-local/SectionHeading.astro");
  assert.match(src, /import "@\/styles\/template\.css"/);
  assert.match(src, /import "@fontsource\/instrument-serif\/400-italic\.css"/);
  assert.match(src, /interface Props/);
  for (const field of ["id", "keyword", "title", "level", "class"]) {
    assert.match(src, new RegExp(`\\b${field}\\??:`), `Props.${field}`);
  }
  assert.match(src, /AccentTitle/);
  assert.equal((src.match(/<em\b/g) ?? []).length, 1);
  assert.match(src, /class="tpl-accent"/);
  assert.match(src, /tpl-kw/);
  assert.match(src, /tpl-display/);
  assert.doesNotMatch(src, /@\/data\//);
});

const component = (name) => read(`src/components/seo-local/${name}.astro`);
const page = () => read("src/pages/seo-local-sevilla.astro");

function assertTemplateSection(src, name, fields) {
  assert.match(src, /interface Props/, `${name} declares Props`);
  for (const field of fields) {
    assert.match(src, new RegExp(`\\b${field}\\??:`), `${name} Props.${field}`);
  }
  assert.doesNotMatch(src, /@\/data\/services/, `${name} imports no page data`);
  assert.doesNotMatch(src, /\bseoLocal\b/, `${name} reads no seoLocal`);
  assert.match(src, /var\(--/, `${name} uses tokens`);
  assert.doesNotMatch(src, /\.display em\s*\{/, `${name} redefines the accent`);
  assert.doesNotMatch(src, /\.band\s*\{/, `${name} redefines the band`);
}

test("hero takes copy by props and the drawing by the visual slot", () => {
  const src = component("SeoLocalHero");
  assertTemplateSection(src, "SeoLocalHero", [
    "keyword",
    "title",
    "subtitle",
    "primaryCtaLabel",
    "secondaryLink",
    "actionsAttrs",
  ]);
  assert.match(src, /<SectionHeading[^>]*level="h1"/);
  assert.match(src, /<slot name="visual"/);
  assert.match(src, /Astro\.slots\.has\("visual"\)/);
  assert.match(src, /\{\.\.\.actionsAttrs\}/);
  assert.doesNotMatch(src, /ListingMock/);
});

test("proof strip renders the items it is given and nothing when empty", () => {
  const src = component("ProofStrip");
  assertTemplateSection(src, "ProofStrip", ["items"]);
  assert.match(src, /ProofItem\[\]/);
  assert.match(src, /items\.length/);
  assert.doesNotMatch(src, /\+12 años|NTT DATA|GoogleReviewsData/);
  const site = read("src/data/site.ts");
  assert.match(site, /export const SITE_PROOF/);
  assert.match(site, /stat: "\+12 años", label: "haciendo software"/);
  assert.match(
    site,
    /stat: "NTT DATA, CNA y Vixion", label: "equipos donde he trabajado"/,
  );
});

test("closing takes copy by props and the drawing by the visual slot", () => {
  const src = component("SeoLocalClosing");
  assertTemplateSection(src, "SeoLocalClosing", [
    "headingId",
    "keyword",
    "title",
    "text",
    "ctaLabel",
    "meta",
  ]);
  assert.match(src, /<SectionHeading/);
  assert.match(src, /<slot name="visual"/);
  assert.match(src, /Astro\.slots\.has\("visual"\)/);
  assert.match(src, /30 minutos · Sin compromiso · Directamente conmigo/);
  assert.doesNotMatch(src, /ListingMock/);
});

test("NAP takes the heading by props and the lines from SITE", () => {
  const src = component("SeoLocalNap");
  assertTemplateSection(src, "SeoLocalNap", ["headingId", "keyword"]);
  assert.match(src, /SITE\.address\.full/);
  assert.match(src, /aria-labelledby=\{headingId\}/);
});

test("listing mock reads the shared tokens", () => {
  const src = component("ListingMock");
  assert.match(src, /var\(--/);
  // rgb(100 116 139) is a drawing detail with no DESIGN.md token; it stays
  // as is because this story introduces no new colour.
  const literals = [...src.matchAll(/rgb\(\d+ \d+ \d+\)/g)].map((m) => m[0]);
  assert.deepEqual([...new Set(literals)], ["rgb(100 116 139)"]);
});

test("the reference page passes the hero, proof, closing and NAP content", () => {
  const src = page();
  assert.match(src, /<SeoLocalHero[\s\S]*?keyword=\{seoLocal\.hero\.h1\}/);
  assert.match(src, /accent: seoLocal\.hero\.titleAccent/);
  assert.match(
    src,
    /secondaryLink=\{\{ label: "Ver los planes", href: "#precios" \}\}/,
  );
  assert.match(src, /<ListingMock slot="visual" \/>/);
  assert.match(src, /<ListingMock slot="visual" animate=\{false\} \/>/);
  assert.match(src, /SITE_PROOF/);
  assert.match(src, /<ProofStrip items=\{proofItems\}/);
  assert.match(src, /reviewsData\s*\?/);
  assert.match(src, /userRatingCount === 1 \? "opinión" : "opiniones"/);
  assert.match(src, /keyword="Reserva una llamada sobre SEO local en Sevilla"/);
  assert.match(src, /accent: "tu presencia local"/);
  assert.match(
    src,
    /<SeoLocalNap\s+headingId="nap-title"\s+keyword="Consultora SEO en La Rinconada: dirección y teléfono"/,
  );
});

test("bento wrapper takes the heading by props and tiles by children", () => {
  const src = component("ReviewBento");
  assertTemplateSection(src, "ReviewBento", [
    "headingId",
    "id",
    "keyword",
    "title",
    "caption",
  ]);
  assert.match(src, /<SectionHeading/);
  assert.match(src, /<slot\s*\/>/);
  assert.match(src, /Ejemplo ilustrativo/);
  assert.match(
    src,
    /"a a a a b b"\s+"c c d d d d"\s+"c c e e e e"\s+"f f f f f f"/,
  );
  assert.doesNotMatch(src, /<svg|<h3/);
});

test("bento tile takes text and link by props and the drawing by slot", () => {
  const src = component("BentoTile");
  assertTemplateSection(src, "BentoTile", [
    "area",
    "title",
    "text",
    "layout",
    "link",
    "class",
  ]);
  assert.match(src, /BentoArea/);
  assert.match(src, /<slot\s*\/>/);
  assert.match(src, /tpl-link/);
  for (const strokeClass of ["signal", "soft", "label", "strong"]) {
    assert.match(src, new RegExp(`:global\\(\\.${strokeClass}\\)`));
  }
  assert.match(src, /\.tile :global\(svg\)/);
  assert.doesNotMatch(src, /<svg/);
});

test("process takes steps by props with byline and aside slots", () => {
  const src = component("SeoLocalProcess");
  assertTemplateSection(src, "SeoLocalProcess", [
    "headingId",
    "id",
    "keyword",
    "title",
    "steps",
    "portrait",
    "portraitAlt",
  ]);
  assert.match(src, /<slot name="byline"/);
  assert.match(src, /<slot name="aside"/);
  assert.match(src, /<SectionHeading/);
  assert.match(src, /@\/assets\/perfil-home\.webp/);
  assert.doesNotMatch(src, /<svg|cycle-diagram/);
});

test("cycle diagram takes its labels by props", () => {
  const src = component("SeoLocalCycle");
  assertTemplateSection(src, "SeoLocalCycle", ["items", "centre", "label"]);
  assert.match(src, /class="cycle-diagram"/);
  assert.match(src, /aria-hidden="true"/);
  assert.match(src, /class="cycle-list"/);
  assert.match(src, /instrument-serif\/400-italic\.css/);
  assert.doesNotMatch(src, /Trabajo revisable|Vídeo-informe|cada mes/);
});

test("real proof and comparison take their copy by props", () => {
  const proof = component("RealProof");
  assertTemplateSection(proof, "RealProof", [
    "headingId",
    "id",
    "keyword",
    "title",
    "reviews",
    "note",
    "projects",
  ]);
  assert.match(proof, /<SectionHeading/);
  assert.match(proof, /<Projects only=\{projects\}/);
  assert.doesNotMatch(proof, /arkady|adfsevilla|Dos webs reales/);

  const agencia = component("SeoLocalAgencia");
  assertTemplateSection(agencia, "SeoLocalAgencia", [
    "id",
    "headingId",
    "keyword",
    "title",
    "items",
    "link",
  ]);
  assert.match(agencia, /<SectionHeading/);
  assert.doesNotMatch(agencia, /consultora SEO|Una agencia SEO|Conmigo/);
});

test("the reference page draws its own bento tiles and passes the section copy", () => {
  const src = page();
  assert.equal((src.match(/<BentoTile\b/g) ?? []).length, 6);
  for (const area of ["a", "b", "c", "d", "e", "f"]) {
    assert.match(src, new RegExp(`<BentoTile[^>]*area="${area}"`));
  }
  assert.match(src, /<BentoTile[^>]*area="f"[^>]*layout="row"/);
  assert.ok((src.match(/<svg\b/g) ?? []).length >= 6);
  for (const heading of [
    "Ficha de Google Business Profile",
    "Datos coherentes en directorios locales",
    "Búsquedas locales en Sevilla",
    "Reseñas de Google",
    "Web para negocios locales",
    "Medición de llamadas, clics y rutas",
  ]) {
    assert.ok(src.includes(`title="${heading}"`), heading);
  }
  assert.match(src, /<ReviewBento[\s\S]*?headingId="revision-title"/);
  assert.match(src, /accent: "te encuentren"/);
  assert.match(src, /accent: "quien hace el trabajo"/);
  assert.match(src, /accent: "puedes ver"/);
  assert.match(src, /accent: "tu SEO local"/);
  assert.match(src, /<Fragment slot="byline">/);
  assert.match(src, /<a href="\/">consultor SEO en Sevilla<\/a>/);
  assert.match(src, /<SeoLocalCycle[\s\S]*?slot="aside"/);
  assert.match(src, /steps=\{seoLocal\.process\}/);
  assert.match(src, /projects=\{\["arkady", "adfsevilla"\]\}/);
  assert.match(src, /Dos webs reales de negocios de Sevilla/);
  assert.match(src, /Una agencia SEO suele repartir tu cuenta/);
});

test("plans take tiers and note by props with a lede slot", () => {
  const src = component("SeoLocalPlans");
  assertTemplateSection(src, "SeoLocalPlans", [
    "id",
    "headingId",
    "keyword",
    "title",
    "tiers",
    "note",
  ]);
  assert.match(src, /<SectionHeading/);
  assert.match(src, /<slot name="lede"/);
  assert.match(src, /id = "precios"/);
  assert.doesNotMatch(src, /(?:300|500)\s*€|Local Pro/);
});

test("FAQ takes questions by props and renders the optional links of an item", () => {
  const src = component("SeoLocalFaq");
  assertTemplateSection(src, "SeoLocalFaq", [
    "headingId",
    "keyword",
    "title",
    "lede",
    "faqs",
    "ctaLabel",
  ]);
  assert.match(src, /<SectionHeading/);
  assert.match(src, /FaqItem\[\]/);
  assert.match(src, /faq\.links/);
  assert.match(src, /class="answer-links"/);
  assert.match(src, /tpl-link/);
  assert.match(src, /<span aria-hidden="true">/);
  assert.match(src, /splitAnswer/);
  assert.doesNotMatch(src, /Si tu duda no está aquí/);
});

test("faqSchema ignores FAQ item links and keeps its signature", () => {
  const schema = read("src/lib/schema.ts");
  assert.match(
    schema,
    /export function faqSchema\(faqs: \{ q: string; a: string \}\[\]\)/,
  );
  assert.doesNotMatch(schema, /\.links/);
});

test("related links take the list by props", () => {
  const src = component("SeoLocalRelated");
  assertTemplateSection(src, "SeoLocalRelated", ["links", "label"]);
  assert.match(src, /links\.length > 0/);
  assert.doesNotMatch(src, /internalLinksBySource/);
});

test("the reference page passes plans, FAQ and related content", () => {
  const src = page();
  assert.match(
    src,
    /<SeoLocalPlans[\s\S]*?headingId="planes-title"[\s\S]*?keyword="Cuánto cuesta un plan SEO local en Sevilla"/,
  );
  assert.match(src, /tiers=\{seoLocal\.pricing\.tiers \?\? \[\]\}/);
  assert.match(src, /note=\{seoLocal\.pricing\.note\}/);
  assert.match(
    src,
    /answer=\{`[^`]*\$\{tierFrom\(seoLocal, "Local"\)\}[^`]*\$\{tierFrom\(seoLocal, "Local Pro"\)\}/,
  );
  assert.doesNotMatch(src, /(?:300|500)\s*€/);
  assert.match(
    src,
    /<SeoLocalFaq[\s\S]*?headingId="faq-title"[\s\S]*?keyword="Preguntas frecuentes sobre SEO local en Sevilla"/,
  );
  assert.match(src, /faqs=\{seoLocal\.faqs\}/);
  assert.match(src, /accent: "antes de empezar"/);
  assert.match(src, /accent: "un alcance claro"/);
  assert.match(src, /<SeoLocalFaq[\s\S]*?answer="[^"]+"/);
  assert.doesNotMatch(src, /lede="Si tu duda no está aquí/);
  assert.match(
    src,
    /links=\{internalLinksBySource\[seoLocal\.slug\] \?\? \[\]\}/,
  );
});

test("no section copies the shared heading styles or imports the serif font twice", () => {
  const dir = new URL("src/components/seo-local/", root);
  const files = readdirSync(dir).filter((name) => name.endsWith(".astro"));
  assert.ok(files.length >= 15);
  for (const file of files) {
    const src = readFileSync(new URL(file, dir), "utf8");
    assert.doesNotMatch(
      src,
      /^ {2}\.(?:kw|display)(?: em)? \{/m,
      `${file} redefines heading styles`,
    );
    assert.doesNotMatch(src, /^ {2}\.band \{/m, `${file} redefines the band`);
    const importsSerif = /@fontsource\/instrument-serif/.test(src);
    const mayImport = ["SectionHeading.astro", "SeoLocalCycle.astro"].includes(
      file,
    );
    assert.equal(importsSerif, mayImport, `${file} serif import`);
  }
});

test("ServiceLayout has a template variant without slot fallbacks and the ink ground", () => {
  const layout = read("src/layouts/ServiceLayout.astro");
  assert.match(layout, /variant\?:\s*"legacy"\s*\|\s*"template"/);
  assert.match(layout, /variant\s*=\s*"legacy"/);
  assert.match(layout, /variant === "template"/);
  assert.match(layout, /template-ground px-4 pt-24/);

  const start = layout.indexOf('{variant === "template" ? (');
  const templateBranch = layout.slice(
    layout.indexOf("(", start),
    layout.indexOf(") : (", start),
  );
  for (const name of [
    "hero",
    "benefits",
    "process",
    "pricing",
    "faq",
    "related",
    "closing",
  ]) {
    assert.match(
      templateBranch,
      new RegExp(`<slot name="${name}"\\s*/>`),
      name,
    );
  }
  assert.doesNotMatch(
    templateBranch,
    /ServiceHero|BenefitsGrid|ProcessSteps|PricingCard|<FAQ|InternalLinks|CTASection|TitleSection/,
  );

  const legacyBranch = layout.slice(layout.indexOf(") : (", start));
  for (const fallback of [
    "ServiceHero",
    "BenefitsGrid",
    "ProcessSteps",
    "PricingCard",
    "<FAQ",
    "InternalLinks",
    "CTASection",
  ]) {
    assert.ok(legacyBranch.includes(fallback), `legacy keeps ${fallback}`);
  }
  assert.match(layout, /faqSchema\(page\.faqs\)/);
});

test("the reference page uses the template variant and no route-local global style", () => {
  const src = page();
  assert.match(src, /<ServiceLayout page=\{seoLocal\} variant="template">/);
  assert.doesNotMatch(src, /<style/);
  assert.doesNotMatch(src, /rgb\(5 10 24\)/);
  assert.equal((src.match(/<div class="band">/g) ?? []).length, 2);
});

test("DESIGN.md describes the shared tokens and how to use the components on another page", () => {
  const drift = design.slice(design.indexOf("## Known Drift"));
  assert.doesNotMatch(drift, /Page-scoped tokens/);
  assert.doesNotMatch(drift, /defined per component/);
  assert.doesNotMatch(drift, /copy-pasted per component/);
  assert.match(drift, /gray-950/, "the timeline dot note stays");

  assert.match(design, /src\/styles\/template\.css/);
  assert.match(design, /theme\.extend/);
  assert.match(design, /ADR 0014|0014-template-section-components/);

  const guide = design.slice(
    design.indexOf("## Using the components on another page"),
  );
  assert.ok(design.includes("## Using the components on another page"));
  for (const term of [
    'variant="template"',
    "SectionHeading",
    "BentoTile",
    "visual",
    "templatePages",
    "FaqItem",
    "diff-main",
  ]) {
    assert.ok(guide.includes(term), `guide mentions ${term}`);
  }
  for (const section of [
    "hero",
    "proof strip",
    "bento",
    "process",
    "real proof",
    "plans",
    "FAQ",
    "related",
    "closing",
  ]) {
    assert.match(guide, new RegExp(section, "i"), section);
  }
});

test("RealProof review quote carries the word budget marker", () => {
  const src = read("src/components/seo-local/RealProof.astro");
  const figure = src.match(
    /<figure class="quote" data-word-budget="exclude">([\s\S]*?)<\/figure>/,
  )?.[1];
  assert.ok(figure, "figure.quote has data-word-budget=exclude");
  for (const part of ["<blockquote", "stars", "author", "when", "reviews"]) {
    assert.match(figure, new RegExp(part));
  }
});

test("Projects declares the legacy and ink variants and keeps legacy markup", () => {
  const src = read("src/components/Projects.astro");
  assert.match(src, /variant\?:\s*"legacy"\s*\|\s*"ink"/);
  assert.match(src, /variant\s*=\s*"legacy"/);
  for (const legacyClass of [
    "shadow-xl",
    "lg:border-gray-800",
    "text-gray-100",
    "md:group-hover:-translate-y-1",
    "md:scale-110",
    "LinkButton",
  ]) {
    assert.ok(src.includes(legacyClass), `legacy keeps ${legacyClass}`);
  }
});

test("Projects ink branch uses the template tokens and none of the legacy world", () => {
  const src = read("src/components/Projects.astro");
  const markup = src.match(
    /variant === "ink"([\s\S]*?)variant === "legacy"/,
  )?.[1];
  assert.ok(markup, "ink branch exists");
  for (const banned of ["shadow-", "gray-", "scale-", "translate-", "rotate"]) {
    assert.ok(!markup.includes(banned), `ink markup has no ${banned}`);
  }
  const style = src.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? "";
  assert.match(style, /border-radius:\s*0\.9rem/);
  assert.match(style, /var\(--hairline\)/);
  assert.ok(!/box-shadow/.test(style), "ink styles have no box-shadow");
  assert.match(markup, /<h3/);
  assert.match(markup, /rel="noopener noreferrer"/);
  assert.match(markup, /target="_blank"/);
  assert.match(markup, /se abre en una pestaña nueva/);
  assert.match(markup, /alt=\{title\}/);
});

test("RealProof forwards projectsVariant to Projects as variant", () => {
  const src = read("src/components/seo-local/RealProof.astro");
  assert.match(src, /projectsVariant\?:\s*"legacy"\s*\|\s*"ink"/);
  assert.match(src, /<Projects[^>]*variant=\{projectsVariant\}/);
  assert.match(src, /projectsVariant\s*=\s*"legacy"/);
});

test("SectionHeading renders the direct answer only when set, after the display title", () => {
  const src = component("SectionHeading");
  assert.match(src, /answer\??:\s*string/);
  assert.match(src, /answer\?\.trim\(\)/);
  assert.match(src, /keepPricesTogether\(answerText\)/);
  const display = src.indexOf("tpl-display");
  const answer = src.indexOf("data-direct-answer");
  assert.ok(display >= 0 && answer > display, "answer after tpl-display");
  assert.match(src, /<p class="tpl-answer" data-direct-answer>/);
  assert.match(src, /hasAnswer && /);
});

test("the five key-section components declare and forward answer", () => {
  for (const name of [
    "ReviewBento",
    "SeoLocalProcess",
    "SeoLocalAgencia",
    "SeoLocalPlans",
    "SeoLocalFaq",
  ]) {
    const src = component(name);
    assert.match(src, /\banswer\??:\s*string/, `${name} Props.answer`);
    assert.match(src, /answer=\{answer\}/, `${name} forwards answer`);
  }
});

test("FAQ renders the lede only when present, so an answer can replace it", () => {
  const src = component("SeoLocalFaq");
  assert.match(src, /\blede\?:\s*string/);
  assert.match(src, /\{lede &&/);
});

test(".tpl-answer is plain lead copy in the shared stylesheet", () => {
  const body = ruleBody(".tpl-answer");
  assert.ok(body, ".tpl-answer rule exists");
  assert.match(body, /max-width:\s*52ch/);
  assert.match(body, /color:\s*var\(--text-body\)/);
  assert.match(body, /font-size:\s*1\.125rem/);
  assert.match(body, /line-height:\s*1\.6/);
  assert.match(body, /text-wrap:\s*pretty/);
  assert.doesNotMatch(body, /italic|Instrument|sky-accent|background|border/);
});

test("Price answer reads the site data", () => {
  // No page passes an answer literal with a figure followed by the euro sign.
  for (const file of readdirSync(new URL("src/pages/", root))) {
    if (!file.endsWith(".astro")) continue;
    const src = read(`src/pages/${file}`);
    for (const m of src.matchAll(/\banswer=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
      const text = m[1] ?? m[2];
      assert.doesNotMatch(
        text,
        /\d\s*€/,
        `${file}: answer holds a price literal: ${text}`,
      );
    }
  }
});

test("FAQ intro sticks only on tall desktop viewports", () => {
  const src = component("SeoLocalFaq");
  assert.match(
    src,
    /@media \(min-width: 1024px\) and \(min-height: 800px\)\s*\{\s*\.faq-intro\s*\{\s*position: sticky/,
  );
  assert.equal((src.match(/position: sticky/g) ?? []).length, 1);
});

test("no page answer or plan note claims a Landing-tier feature for every web plan", () => {
  const src = read("src/pages/diseno-web-sevilla.astro");
  const answer = src.match(
    /headingId="que-incluye-title"[\s\S]*?answer="([^"]*)"/,
  )[1];
  assert.doesNotMatch(answer, /alta en Google(?!\.)/);
  assert.match(answer, /la web completa suma el alta en Google/);
});

const FIXTURE_PAGE = `---
import SectionHeading from "@/components/seo-local/SectionHeading.astro";
import SeoLocalAgencia from "@/components/seo-local/SeoLocalAgencia.astro";
import SeoLocalClosing from "@/components/seo-local/SeoLocalClosing.astro";
---
<div id="with-accent"><SectionHeading title={{ text: "Uno dos tres", accent: "dos" }} class="own" /></div>
<div id="without-accent"><SectionHeading title={{ text: "Uno dos tres", accent: "cuatro" }} /></div>
<div id="with-keyword"><SectionHeading keyword="Clave" title={{ text: "Uno dos tres" }} /></div>
<SeoLocalAgencia id="prose" headingId="prose-title" title={{ text: "Solo prosa" }}>
  <p>Primer párrafo.</p>
</SeoLocalAgencia>
<SeoLocalClosing headingId="end-title" title={{ text: "Final" }} text="Texto." meta="" />
`;

test(
  "SCpage-template-1 SCpage-template-2 SCpage-template-3 a title without a keyword is the one heading, in display style",
  { timeout: 240_000 },
  async () => {
    const site = await isolatedBuild({
      files: [
        { path: "src/pages/fixture-headings.astro", contents: FIXTURE_PAGE },
      ],
    });
    try {
      const html = readFileSync(
        `${site.dist}/fixture-headings/index.html`,
        "utf8",
      ).replace(/ data-astro-cid-\w+(="[^"]*")?/g, "");
      const block = (id) =>
        html.match(new RegExp(`<div id="${id}">([\\s\\S]*?)</div>`))[1].trim();

      assert.equal(
        block("with-accent"),
        '<h2 class="tpl-display own">Uno <em class="tpl-accent">dos</em> tres</h2>',
      );
      assert.equal(
        block("without-accent"),
        '<h2 class="tpl-display">Uno dos tres</h2>',
      );
      assert.match(
        block("with-keyword"),
        /^<h2 class="tpl-kw">Clave<\/h2>\s*<p class="tpl-display">Uno dos tres<\/p>$/,
      );

      const prose = html.match(/<section id="prose"[\s\S]*?<\/section>/)[0];
      assert.match(prose, /<h2 id="prose-title"[^>]*>Solo prosa<\/h2>/);
      assert.match(prose, /<p>Primer párrafo\.<\/p>/);
      assert.doesNotMatch(prose, /<ul|tpl-kw/);

      const closing = html.match(
        /<section class="closing[\s\S]*?<\/section>/,
      )[0];
      assert.match(closing, /<h2 id="end-title"[^>]*>Final<\/h2>/);
      assert.doesNotMatch(closing, /class="meta"|tpl-kw/);
    } finally {
      await site.cleanup();
    }
  },
);

const napPages = [
  "",
  "contacto",
  "automatizaciones",
  "inteligencia-artificial",
  "desarrollo-software-medida",
  "diseno-web-sevilla",
  "seo-local-sevilla",
  "seo-para-ia",
  "tienda-online-sevilla",
];
const builtPage = (route) =>
  new URL(`dist/${route ? `${route}/` : ""}index.html`, root);
const needsDist = {
  skip: napPages.every((route) => existsSync(builtPage(route)))
    ? false
    : "needs a built dist/",
};
const napOf = (html) =>
  html.match(/<section class="nap"[\s\S]*?<\/section>/)?.[0] ?? "";
const textOf = (fragment) =>
  fragment
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const LINK =
  /<a\b[^>]*href="\/diseno-web-seo-la-rinconada\/"[^>]*>([\s\S]*?)<\/a>/;

for (const [ids, route, heading] of [
  [
    "SCseo-local-page-1 SCseo-local-page-4 AC5",
    "seo-local-sevilla",
    "Consultora SEO en La Rinconada: dirección y teléfono",
  ],
  [
    "SCdiseno-web-page-1 AC5",
    "diseno-web-sevilla",
    "Dónde trabajo: dirección y teléfono",
  ],
]) {
  test(
    `${ids}: /${route}/ heads the address section as approved and links La Rinconada`,
    needsDist,
    () => {
      const html = readFileSync(builtPage(route), "utf8");
      const nap = napOf(html);
      assert.equal(textOf(nap.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)[1]), heading);
      assert.equal(
        textOf(nap.match(LINK)?.[1] ?? ""),
        "Diseño web y SEO en La Rinconada",
      );
      assert.ok(
        nap.search(LINK) > nap.indexOf("Ver en Google Maps"),
        "the link comes after the map link",
      );
      assert.match(html.match(/<title>([^<]*)<\/title>/)[1], /Sevilla/);
      assert.match(
        textOf(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]),
        /Sevilla/,
      );
    },
  );
}

test(
  "SCseo-local-page-2 SCseo-local-page-3: the other address blocks have no answer and no La Rinconada link, and the lines come from SITE",
  needsDist,
  () => {
    for (const route of napPages) {
      const nap = napOf(readFileSync(builtPage(route), "utf8"));
      assert.ok(nap.includes("611 812 431"), `${route} NAP block`);
      if (route === "seo-local-sevilla") continue;
      assert.doesNotMatch(nap, /data-direct-answer/, route);
      if (route !== "diseno-web-sevilla") assert.doesNotMatch(nap, LINK, route);
    }
    const src = component("SeoLocalNap");
    assert.match(src, /SITE\.address\.full/);
    assert.match(src, /`tel:\+\$\{SITE\.whatsapp\}`/);
    assert.doesNotMatch(src, /La Rinconada|611/);
  },
);
