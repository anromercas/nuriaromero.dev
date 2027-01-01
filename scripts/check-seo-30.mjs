// NRD-805: /diseno-web-seo-la-rinconada/ publishes the owner-approved copy
// (SCla-rinconada-page-1, -2, -3), is indexable and listed (-5), says in its
// structured data only what it shows (-7, -8, -9) and keeps off other pages'
// searches (-13). Part of check:seo:dist (-17).
import { readFile, readdir } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { bookingUrl, SITE } from "../src/data/site.ts";
import { keywordOwners } from "../src/data/seo-intents.ts";
import { normaliseTerm } from "./lib/keyword-ownership.mjs";
import { copyLines } from "./lib/page-copy.mjs";
import { headingOutline, jsonLdEntities } from "./lib/page-contract.mjs";
import { decodeEntities, parseSitemapPaths } from "./lib/seo-inventory.mjs";

const ROUTE = "/diseno-web-seo-la-rinconada/";
const URL_ = new URL(ROUTE, SITE.url).href;
const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

const failures = [];
const check = (ok, message) => ok || failures.push(message);

let html;
try {
  html = await read(`dist${ROUTE}index.html`);
} catch {
  console.error(`check-seo-30: dist${ROUTE}index.html not found (pnpm build)`);
  process.exit(1);
}
const doc = await read("docs/page-copy/la-rinconada.md");

// Inline tags disappear and block tags become a space, as the browser shows it.
const visible = (fragment) =>
  decodeEntities(
    fragment
      .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<\/?(a|em|strong|span)\b[^>]*>/gi, "")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();

const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";
const text = visible(main);

let cursor = 0;
for (const line of copyLines(doc)) {
  const at = text.indexOf(line, cursor);
  if (at < 0) failures.push(`copy line missing or out of order: "${line}"`);
  else cursor = at + line.length;
}
check(!/Opcional|\[|\]/.test(text), "an optional line or placeholder shows");

const field = (name) =>
  decodeEntities(
    doc.match(new RegExp(`^- ${name}: (.+)$`, "m"))?.[1] ?? "(missing)",
  );
const title = decodeEntities(html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "");
const description = decodeEntities(
  html.match(/<meta name="description" content="([^"]*)"/i)?.[1] ?? "",
);
check(title.startsWith(field("Título")), `title is "${title}"`);
check(description === field("Descripción"), `description is "${description}"`);
for (const [, vat] of `${title} ${description} ${text}`.matchAll(
  /\b(?:149|399)\s€(\s\+\sIVA)?/g,
)) {
  check(vat, "a 149 € or 399 € price lacks + IVA");
}

const outline = headingOutline(html);
const h1 = outline.filter((h) => h.level === 1);
check(
  h1.length === 1 && h1[0].text === "Diseño web y SEO en La Rinconada",
  `H1 is ${JSON.stringify(h1)}`,
);
const booking = [...main.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)].some(
  ([a]) =>
    decodeEntities(a.match(/href="([^"]*)"/)?.[1] ?? "") === bookingUrl &&
    visible(a).includes("Reservar una llamada"),
);
check(booking, 'no "Reservar una llamada" link to the booking calendar');

const noindex = /<meta name="robots" content="[^"]*noindex/i.test(html);
check(!noindex, "the page is noindex");
const canonical = html.match(/<link rel="canonical" href="([^"]*)"/i)?.[1];
check(canonical === URL_, `canonical is ${canonical}`);
const dist = await readdir(new URL("dist/", root));
const listed = [];
for (const file of dist.filter((f) => /^sitemap-\d+\.xml$/.test(f))) {
  listed.push(...parseSitemapPaths(await read(`dist/${file}`)));
}
check(listed.includes(ROUTE), "the sitemap does not list the page");

const entities = jsonLdEntities(html);
const only = (type) => {
  const found = entities.filter((e) => e["@type"] === type);
  check(found.length === 1, `${found.length} ${type} entities, expected 1`);
  return found[0] ?? {};
};

const service = only("Service");
const area = [service.areaServed ?? []].flat().map((a) => a.name);
check(
  isDeepStrictEqual(area, ["La Rinconada", "San José de la Rinconada"]),
  `areaServed is ${JSON.stringify(area)}`,
);
const offers = [service.offers ?? []].flat().map((o) => ({
  price: o.price,
  type: o.priceSpecification?.["@type"],
  unit: o.priceSpecification?.unitText,
  vat: o.priceSpecification?.valueAddedTaxIncluded,
}));
const oneTime = { type: "PriceSpecification", unit: undefined, vat: false };
const monthly = { type: "UnitPriceSpecification", unit: "MON", vat: false };
const expected = [
  { price: "149", ...oneTime },
  { price: "399", ...oneTime },
  { price: "300", ...monthly },
  { price: "500", ...monthly },
];
check(
  isDeepStrictEqual(offers, expected),
  `offers are ${JSON.stringify(offers)}`,
);
for (const offer of [service.offers ?? []].flat()) {
  check(text.includes(offer.name), `offer "${offer.name}" is not visible`);
  check(text.includes(`${offer.price} €`), `${offer.price} € is not visible`);
}
check(text.includes(service.name), "the Service name is not visible");

const faq = only("FAQPage");
const shown = [...main.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/gi)].map(
  ([, body]) => ({
    q: visible(body.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)?.[1] ?? ""),
    a: visible(body.replace(/<summary\b[\s\S]*?<\/summary>/i, "")),
  }),
);
const structured = (faq.mainEntity ?? []).map((q) => ({
  q: q.name,
  a: q.acceptedAnswer.text,
}));
check(shown.length === 5, `${shown.length} visible questions, expected 5`);
check(
  isDeepStrictEqual(shown, structured),
  "FAQPage differs from the visible questions and answers",
);

const crumbs = only("BreadcrumbList").itemListElement ?? [];
check(
  isDeepStrictEqual(
    crumbs.map((c) => c.item),
    [new URL("/", SITE.url).href, URL_],
  ),
  `breadcrumbs are ${JSON.stringify(crumbs)}`,
);
for (const crumb of crumbs) {
  check(text.includes(crumb.name), `crumb "${crumb.name}" is not visible`);
}

const banned = [
  "consultor seo",
  "consultora seo",
  ...keywordOwners
    .filter((o) => o.url !== ROUTE)
    .map((o) => normaliseTerm(o.keyword)),
];
for (const heading of [title, ...outline.map((h) => h.text)]) {
  for (const term of banned) {
    check(
      !normaliseTerm(heading).includes(term),
      `"${heading}" targets "${term}"`,
    );
  }
}

if (failures.length) {
  for (const f of failures) console.error(`check-seo-30: ${f}`);
  process.exit(1);
}
console.log(`check-seo-30: ${ROUTE} publishes the approved copy`);
