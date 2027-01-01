import { readdirSync, readFileSync } from "node:fs";
import { plainText, sentences } from "./post-sections.js";

// NRD-456: generic checks of the intent tests of blog posts (design D11). Each
// function is pure (or reads files under the repository) and returns the failures it
// found, `[]` when the input is clean, so a test can also feed it a bad sample.

const NEGATION = /\b(?:no|ninguna|ningún|nadie|nada|sin|nunca)\b/i;
const YEAR = /\b20\d{2}\b/;
const LINK = /\[[^\]]+\]\((https?:\/\/[^)\s]+)\)/g;
const AMOUNT = /\d[\d.,]*\s*(?:€|euros?\b)/gi;

/** Lines that link outside the allowed hosts, or have an external link and no year outside the URL. */
export function externalLinkFailures(markdown, { hosts }) {
  const allowed = new Set(hosts);
  const failures = [];
  for (const line of markdown.split(/\r?\n/)) {
    const urls = [...line.matchAll(LINK)].map((m) => m[1]);
    if (urls.length === 0) continue;
    const offHost = urls.some((url) => !allowed.has(new URL(url).hostname));
    const stripped = line.replace(/\]\([^)]*\)/g, "]");
    if (offHost || !YEAR.test(stripped)) failures.push(line);
  }
  return failures;
}

/** The only sentence of the post that carries the price of the service (design D7, NRD-793). */
export const priceSentence = (price) =>
  `Cada automatización cuesta desde ${price} + IVA.`;

/** Reasons the post does not carry the price sentence, gives the price without VAT apart, or carries another amount without a dated link. */
export function servicePriceFailures(markdown, price) {
  const failures = [];
  const sentence = priceSentence(price);
  if (!markdown.includes(sentence))
    failures.push(`lacks the sentence "${sentence}"`);
  for (const line of markdown.split(/\r?\n/)) {
    if (
      line
        .split(price)
        .slice(1)
        .some((after) => !after.startsWith(" + IVA"))
    )
      failures.push(`gives "${price}" without "+ IVA": ${line}`);
    if (!line.trim() || /^#{1,6} /.test(line)) continue;
    const rest = line.replace(sentence, "");
    if (!(rest.match(AMOUNT) ?? []).length) continue;
    const hasLink = /\[[^\]]+\]\([^)]+\)/.test(rest);
    const hasDate = YEAR.test(rest.replace(/\]\([^)]*\)/g, "]"));
    if (!(hasLink && hasDate)) failures.push(line);
  }
  return failures;
}

/** The sentence that keeps the costs of WhatsApp and the tools out of the price (AC14). */
export const COST_EXCLUSION_SENTENCE =
  "Ese precio no incluye lo que cobran WhatsApp y las herramientas por su uso: lo pagas tú aparte.";

const SERVICE_TERMS =
  /mi precio|el precio|ese precio|precio del servicio|cada automatización|mi servicio|presupuesto|incluid/i;
const COVERS = /inclu|cubre|\bpaga\b/i;
const NOT_COVERED = /\bno\s+(?:te\s+)?(?:inclu|cubre|paga|están? incluid)/i;
const COST_SUBJECTS =
  /whatsapp|n8n|\bmake\b|zapier|herramientas?|plataformas?|coste|costes|cobra|tarifas?/i;

/** Sentences that say the price of the service includes the costs of WhatsApp or a tool. */
export function costInclusionSentences(markdown) {
  return sentences(plainText(markdown)).filter(
    (s) =>
      SERVICE_TERMS.test(s) &&
      COVERS.test(s) &&
      COST_SUBJECTS.test(s) &&
      !NOT_COVERED.test(s),
  );
}

/** Reasons the post does not say that the price leaves the costs out, or says they are in it. */
export function costExclusionFailures(markdown) {
  const failures = markdown.includes(COST_EXCLUSION_SENTENCE)
    ? []
    : ["lacks the exclusion sentence"];
  return [...failures, ...costInclusionSentences(markdown)];
}

const PROMISE = /garantiz|ahorr|m[aá]s ventas|m[aá]s clientes|vender m[aá]s/i;

/** Sentences that promise a result, a saving or a sale and do not negate it. */
export function promiseSentences(text) {
  return sentences(plainText(text)).filter(
    (s) => PROMISE.test(s) && !NEGATION.test(s),
  );
}

const TEXT_FILE =
  /\.(?:astro|ts|tsx|js|mjs|md|mdx|json|txt|xml|html|css|svg|webmanifest)$/i;

function scanTree(root, out = []) {
  const base = new URL(`../../${root}/`, import.meta.url);
  const walk = (relative) => {
    for (const entry of readdirSync(new URL(relative, base), {
      withFileTypes: true,
    })) {
      const next = `${relative}${entry.name}`;
      if (entry.isDirectory()) walk(`${next}/`);
      else if (TEXT_FILE.test(entry.name))
        out.push({
          path: `${root}/${next}`,
          content: readFileSync(new URL(next, base), "utf8"),
        });
    }
  };
  walk("");
  return out;
}

/** Paths of the artifacts, except `except` and the credits file, whose content has `url`. Pass `artifacts` to scan a sample. */
export function filesContaining(url, { roots, except = [], artifacts }) {
  const files = artifacts ?? roots.flatMap((root) => scanTree(root));
  return files
    .filter(({ path }) => !except.includes(path))
    .filter(({ path }) => !/(?:^|\/)credits\.json$/.test(path))
    .filter(({ content }) => content.includes(url))
    .map(({ path }) => path);
}

/** Reasons the llms.txt line of the post is missing or carries a price or a promise. */
export function llmsLineFailures(llms, path, site = "https://nuriaromero.dev") {
  const line = llms.split(/\r?\n/).find((l) => l.includes(`${site}${path}`));
  if (!line) return ["llms.txt has no line for the post"];
  const failures = [];
  if (/€|euros?\b/i.test(line)) failures.push("the line carries a price");
  if (promiseSentences(line).length)
    failures.push("the line carries a promise");
  return failures;
}

/** Reasons the built page lacks Article and BreadcrumbList or declares FAQPage. */
export function structuredDataFailures(html) {
  const types = [];
  for (const m of html.matchAll(
    /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
  )) {
    const parsed = JSON.parse(m[1]);
    for (const node of parsed["@graph"] ?? [parsed]) types.push(node["@type"]);
  }
  const problems = [];
  for (const needed of ["Article", "BreadcrumbList"])
    if (!types.includes(needed)) problems.push(`lacks ${needed}`);
  if (types.includes("FAQPage")) problems.push("declares FAQPage");
  return problems;
}
