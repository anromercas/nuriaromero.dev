import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { normaliseTerm } from "../scripts/lib/keyword-ownership.mjs";
import {
  firstParagraph,
  isDirectAnswer,
  markdownTable,
  markdownTableHead,
  plainText,
  readPost,
  sectionText,
  sections,
  sentences,
} from "./helpers/post-sections.js";

// NRD-438: draft-time rules (task 4.1) and publication rules (task 5.1) of the
// local SEO price post. The post cannot read src/data, so this test is the
// single-source guard for its prices.
const SLUG = "precio-seo-local-sevilla";
const HUB = "/seo-local-sevilla/";
const TERM = "precio seo mensual";
const SHORT_ANSWER = "Respuesta corta";
const POST_PATH = `/blog/${SLUG}/`;

const { seoLocal } = await import(
  new URL("../src/data/services.ts", import.meta.url)
);
const { keywordOwners, intentMatrix, reciprocalLinks } = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);
const { internalLinksBySource } = await import(
  new URL("../src/data/internal-links.ts", import.meta.url)
);
const harness = JSON.parse(
  readFileSync(new URL("../.claude/harness.json", import.meta.url), "utf8"),
);
const llms = readFileSync(
  new URL("../public/llms.txt", import.meta.url),
  "utf8",
);
const baseline = JSON.parse(
  readFileSync(
    new URL("./fixtures/blog-posts.baseline.json", import.meta.url),
    "utf8",
  ),
);

const { data, body } = readPost(SLUG);
const tiers = seoLocal.pricing.tiers;
const planName = { Local: "Plan Local", "Local Pro": "Plan Local Pro" };

/** Bold markers and non-breaking spaces do not change a price (SCseo-local-price-post-19). */
export const normalisePrice = (text) =>
  text
    .replace(/\*\*/g, "")
    .replace(/&nbsp;| /g, " ")
    .replace(/[ \t]+/g, " ");

const tierAmounts = new Set(
  tiers.map((t) => t.from.match(/\d[\d.]*/)?.[0]).filter(Boolean),
);

const withoutLinkUrls = (markdown) => markdown.replace(/\]\([^)]*\)/g, "]");
const isHeading = (line) => /^#{1,6} /.test(line);
const isTableRow = (line) => /^\s*\|.*\|\s*$/.test(line);

/** Euro amounts, currency words, offer words and 3+ digit numbers not allowed in the post. */
export function foreignFigures(text, amounts = tierAmounts) {
  const found = [];
  const plain = withoutLinkUrls(normalisePrice(text));
  for (const m of plain.matchAll(
    /(\d[\d.,]*)(?:\s*[-–]\s*(\d[\d.,]*))?\s*(?:€|euros?\b)/gi,
  )) {
    if (m[2] || !amounts.has(m[1])) found.push(m[0].trim());
  }
  for (const m of plain.matchAll(
    /\b(euros?|d[oó]lares|libras|descuentos?|ofertas?|promoci[oó]n(?:es)?|rebajas?|cup[oó]n(?:es)?)\b/gi,
  )) {
    if (!/^euros?$/i.test(m[1]) || !/\d\s*euros?/i.test(plain))
      found.push(m[1]);
  }
  const withoutEuro = plain.replace(
    /(\d[\d.,]*)(?:\s*[-–]\s*(\d[\d.,]*))?\s*(?:€|euros?\b)/gi,
    "",
  );
  for (const m of withoutEuro.matchAll(/\b\d{3,}\b/g)) {
    const isYear = /^(19|20)\d{2}$/.test(m[0]);
    if (!isYear && !amounts.has(m[0])) found.push(m[0]);
  }
  return [...new Set(found)];
}

/** Body lines (not headings, not table rows) that keep a digit and carry no link. */
export function unsourcedFigureLines(
  markdown,
  fromTexts = tiers.map((t) => t.from),
) {
  return markdown
    .split(/\r?\n/)
    .filter((line) => line.trim() && !isHeading(line) && !isTableRow(line))
    .filter((line) => {
      let rest = normalisePrice(line).replace(/^\s*(?:[-*]|\d+\.)\s+/, "");
      for (const from of fromTexts) rest = rest.split(from).join("");
      rest = rest.replace(/\b(19|20)\d{2}\b/g, "").replace(/\]\([^)]*\)/g, "]");
      return /\d/.test(rest) && !/\[[^\]]+\]\([^)]+\)/.test(line);
    });
}

const PROMISE =
  /garantiz|primer(?:a|o)? (?:puesto|posici[oó]n|resultado)|top 3|(?:conseguir[aá]s|tendr[aá]s|recibir[aá]s|vas a (?:tener|conseguir|recibir|aparecer)).*(?:clientes|llamadas|visitas|posici[oó]n|resultados)|(?:chatgpt|gemini|perplexity|la ia|las ia) te (?:recomendar[aá]|recomienda|citar[aá]|nombrar[aá])/i;
const NEGATION = /\b(?:no|ninguna|ningún|nadie|nada|sin)\b/i;

/** Sentences that promise a ranking, a result or an AI recommendation. */
export function promises(text) {
  return sentences(plainText(text)).filter(
    (s) => PROMISE.test(s) && !NEGATION.test(s),
  );
}

test("AC2 SCseo-local-price-post-3 opening paragraph gives both plan prices", () => {
  const opening = normalisePrice(firstParagraph(body));
  for (const tier of tiers) {
    assert.ok(
      opening.includes(planName[tier.name]),
      `opening lacks ${planName[tier.name]}`,
    );
    assert.ok(
      opening.includes(tier.from),
      `opening lacks "${tier.from}" (${tier.name})`,
    );
  }
  const words = plainText(opening).split(/\s+/).filter(Boolean).length;
  assert.ok(words >= 15 && words <= 60, `opening has ${words} words`);
});

test("SCseo-local-price-post-19 bold or a non-breaking space keeps the price match", () => {
  const [tier] = tiers;
  const amount = tier.from.replace(/ €.*/, "");
  const rest = tier.from.slice(amount.length + 1);
  assert.ok(normalisePrice(`**${tier.from}**`).includes(tier.from));
  assert.ok(normalisePrice(`${amount}&nbsp;${rest}`).includes(tier.from));
  assert.ok(!normalisePrice(`${amount}0 ${rest}`).includes(tier.from));
});

test("AC4 SCseo-local-price-post-4 table equals the tiers", () => {
  const short = sections(body).find((s) => s.heading === SHORT_ANSWER);
  assert.ok(short, `"${SHORT_ANSWER}" section missing`);
  assert.ok(
    isDirectAnswer(short),
    "the short answer lead is not a direct answer",
  );
  const text = sectionText(body, SHORT_ANSWER);
  assert.ok(
    text.indexOf(short.lead) < text.indexOf("|"),
    "the lead is not before the table",
  );
  const { header, delimiter } = markdownTableHead(text);
  assert.deepEqual(header, ["Plan", "Precio", "Qué incluye"]);
  assert.match(
    delimiter[1] ?? "",
    /^-{3,}:$/,
    "price column is not right-aligned",
  );
  assert.deepEqual(
    markdownTable(text),
    tiers.map((t) => [t.name, t.from, t.includes.join("; ")]),
  );
});

test("AC4 SCseo-local-price-post-5 price factors explained", () => {
  const factors = sections(body).find((s) => {
    const h = normaliseTerm(s.heading);
    return h.includes("depende") && h.includes("precio");
  });
  assert.ok(factors, "no H2 on what the price depends on");
  assert.ok(isDirectAnswer(factors), "the factors lead is not a direct answer");
});

test("every H2 section opens with a direct answer", () => {
  const failing = sections(body)
    .filter((s) => !isDirectAnswer(s))
    .map((s) => s.heading);
  assert.deepEqual(failing, []);
});

test("the FAQ holds at least three questions", () => {
  const faq = sectionText(body, "Preguntas frecuentes");
  const questions = faq.match(/^### .+\?\s*$/gm) ?? [];
  assert.ok(questions.length >= 3, `${questions.length} questions`);
});

test("AC4 SCseo-local-price-post-6 foreign euro amount fails", () => {
  assert.deepEqual(foreignFigures(body), [], "body");
  assert.deepEqual(foreignFigures(data.description), [], "description");
  assert.deepEqual(foreignFigures("Hay planes desde 150 € al mes."), ["150 €"]);
  assert.deepEqual(foreignFigures("Cuesta 200-600 € al mes."), ["200-600 €"]);
  assert.deepEqual(foreignFigures("Te hago una oferta."), ["oferta"]);
  assert.deepEqual(foreignFigures("Más de 1500 negocios."), ["1500"]);
});

test("AC4 SCseo-local-price-post-7 unsourced figure fails", () => {
  assert.deepEqual(unsourcedFigureLines(body), []);
  assert.deepEqual(
    unsourcedFigureLines("El 70 % de los clientes busca en el móvil."),
    ["El 70 % de los clientes busca en el móvil."],
  );
  assert.deepEqual(
    unsourcedFigureLines(
      "El 70 % busca en el móvil ([fuente](https://example.com)).",
    ),
    [],
  );
});

test("AC7 SCseo-local-price-post-8 promise fails", () => {
  assert.deepEqual(promises(body), [], "body");
  assert.deepEqual(promises(data.description), [], "description");
  assert.equal(promises("Te garantizo el primer puesto.").length, 1);
  assert.equal(promises("Conseguirás más clientes en un mes.").length, 1);
  assert.equal(promises("ChatGPT te recomendará.").length, 1);
  assert.equal(promises("Nadie puede garantizarte una posición.").length, 0);
});

test("AC7 SCseo-local-price-post-9 reader addressed as tú", () => {
  const text = normaliseTerm(`${plainText(body)} ${data.description}`);
  assert.ok(!/\bustedes?\b/.test(text), "usted found");
  assert.ok(/\b(?:tu|tus|te|tienes|puedes)\b/.test(text), "no tú form found");
});

test("AC5 SCseo-local-price-post-10 title and headings clear of service queries", () => {
  const row = intentMatrix.find((r) => r.url === HUB);
  const banned = [
    ...keywordOwners
      .filter((o) => o.url !== `/blog/${SLUG}/`)
      .map((o) => normaliseTerm(o.keyword)),
    ...[row.titleSignal, row.h1Signal, ...row.contentSignals].map(
      normaliseTerm,
    ),
  ];
  const headings = body.match(/^#{1,6} .+$/gm) ?? [];
  for (const text of [
    data.title,
    ...headings.map((h) => h.replace(/^#+ /, "")),
  ]) {
    const normalised = normaliseTerm(text);
    const hit = banned.find((term) => normalised.includes(term));
    assert.equal(hit, undefined, `"${text}" targets "${hit}"`);
  }
  const title = normaliseTerm(data.title).split(" ");
  for (const token of TERM.split(" ")) {
    assert.ok(title.includes(token), `title lacks "${token}"`);
  }
});

test("AC5 SCseo-local-price-post-11 hub link in the body", () => {
  const prose = body
    .split(/\r?\n/)
    .filter((line) => !isHeading(line))
    .join("\n");
  const generic =
    /^(?:aqu[ií]|este enlace|m[aá]s informaci[oó]n|pincha|haz clic)$/i;
  const anchors = [...prose.matchAll(/\[([^\]]+)\]\(\/seo-local-sevilla\/\)/g)]
    .map((m) => m[1].trim())
    .filter((a) => a.split(/\s+/).length >= 3 && !generic.test(a));
  assert.ok(anchors.length > 0, `no descriptive link to ${HUB}`);
});

test("SCseo-local-price-post-18 no price in the title or the description", () => {
  for (const field of ["title", "description"]) {
    const value = data[field] ?? "";
    assert.ok(!/€|euros?\b/i.test(value), `${field} holds a euro amount`);
    assert.ok(
      !/\d/.test(value.replace(/\b(19|20)\d{2}\b/g, "")),
      `${field} holds a digit that is not a year`,
    );
  }
});

test("the post is published: no draft flag and a real publication date", () => {
  assert.equal(data.draft, undefined);
  assert.match(data.pubDate, /^\d{4}-\d{2}-\d{2}$/);
});

// ADR 0017 / ADR 0022: dated price revisions. A price change fails until the
// body is fixed, a later revision is appended and updatedDate moves to it.
const PRICE_REVISIONS = [
  {
    date: "2026-12-20",
    prices: ["300 €/mes + IVA", "500 €/mes + IVA"],
    sha256: "0ab5fef6ea97fc38ffb7a9a223bab8f41f25a3f0d4c8d955099fbc4236908020",
  },
];

/** Reasons the last revision no longer describes the post; empty when in sync. */
export function revisionFailures({ revisions, tierList, post }) {
  const failures = [];
  revisions.forEach((r, i) => {
    if (i > 0 && !(r.date > revisions[i - 1].date)) {
      failures.push(
        `revision ${r.date} is not later than ${revisions[i - 1].date}`,
      );
    }
  });
  const last = revisions[revisions.length - 1];
  tierList.forEach((tier, i) => {
    if (last.prices[i] !== tier.from) {
      failures.push(
        `tier "${tier.name}" is "${tier.from}", last revision has "${last.prices[i]}"`,
      );
    }
  });
  const hash = createHash("sha256").update(post.body).digest("hex");
  if (hash !== last.sha256)
    failures.push("body hash differs from the last revision");
  const effective = String(post.data.updatedDate ?? post.data.pubDate).slice(
    0,
    10,
  );
  if (effective !== last.date) {
    failures.push(
      `effective date ${effective} is not the last revision ${last.date}`,
    );
  }
  return failures;
}

test("AC3 PRICE_REVISIONS the last revision matches the tiers, the body and the date", () => {
  assert.deepEqual(
    revisionFailures({
      revisions: PRICE_REVISIONS,
      tierList: tiers,
      post: { data, body },
    }),
    [],
  );
});

test("AC3 SCseo-local-price-post-14 price change without post change fails", () => {
  const changed = tiers.map((t, i) =>
    i === 0 ? { ...t, from: "350 €/mes + IVA" } : t,
  );
  const failures = revisionFailures({
    revisions: PRICE_REVISIONS,
    tierList: changed,
    post: { data, body },
  });
  assert.equal(failures.length, 1);
  assert.match(failures[0], /tier "Local" is "350 €\/mes \+ IVA"/);
});

test("AC3 SCseo-local-price-post-15 post fix moves the update date", () => {
  const changed = tiers.map((t, i) =>
    i === 0 ? { ...t, from: "350 €/mes + IVA" } : t,
  );
  const fixedBody = body.split(tiers[0].from).join("350 €/mes + IVA");
  const revisions = [
    ...PRICE_REVISIONS,
    {
      date: "2027-01-10",
      prices: changed.map((t) => t.from),
      sha256: createHash("sha256").update(fixedBody).digest("hex"),
    },
  ];
  const fixed = {
    data: { ...data, updatedDate: "2027-01-10" },
    body: fixedBody,
  };
  assert.deepEqual(
    revisionFailures({ revisions, tierList: changed, post: fixed }),
    [],
  );
  // Same fix without moving updatedDate, or with a date that does not increase.
  assert.equal(
    revisionFailures({
      revisions,
      tierList: changed,
      post: { data, body: fixedBody },
    }).length,
    1,
  );
  const same = [
    ...revisions.slice(0, 1),
    { ...revisions[1], date: "2026-12-20" },
  ];
  assert.ok(
    revisionFailures({
      revisions: same,
      tierList: changed,
      post: { data, body: fixedBody },
    }).some((f) => /not later/.test(f)),
  );
});

test("AC5 SCseo-local-price-post-12 main query registered with one owner", () => {
  const owners = keywordOwners.filter(
    (o) => normaliseTerm(o.keyword) === normaliseTerm(TERM),
  );
  assert.equal(owners.length, 1);
  assert.equal(owners[0].url, POST_PATH);
  const tracked = harness.seo.rankTracking.keywords.filter(
    (k) => normaliseTerm(k.keyword) === normaliseTerm(TERM),
  );
  assert.equal(tracked.length, 1);
  assert.equal(tracked[0].page, POST_PATH);
  const row = intentMatrix.find((r) => r.url === POST_PATH);
  assert.ok(row, "intentMatrix row missing");
  const signal = normaliseTerm(row.titleSignal).split(" ");
  for (const token of TERM.split(" ")) {
    assert.ok(
      signal.includes(token),
      `intentMatrix titleSignal lacks "${token}"`,
    );
  }
});

test("AC5 SCseo-local-price-post-13 reciprocal link from the service page", () => {
  const pair = reciprocalLinks.find(
    (p) => p.source === POST_PATH && p.target === HUB,
  );
  assert.ok(pair, "reciprocal pair post -> hub missing");
  assert.ok(
    internalLinksBySource[POST_PATH]?.some(
      (r) => r.path === HUB && r.anchor === pair.sourceAnchor,
    ),
    "post row to the hub missing or with another anchor",
  );
  assert.ok(
    internalLinksBySource[HUB]?.some(
      (r) => r.path === POST_PATH && r.anchor === pair.targetAnchor,
    ),
    "hub row to the post missing or with another anchor",
  );
  const hubRows = internalLinksBySource[HUB];
  assert.equal(
    hubRows[hubRows.length - 1].kind,
    "conversion",
    "conversion link is not last",
  );
  assert.ok(
    body.includes(`[${pair.sourceAnchor}](${HUB})`),
    "body lacks the registered anchor",
  );
});

test("AC6 SCseo-local-price-post-16 llms.txt line gives both prices", () => {
  const line = llms.split(/\r?\n/).find((l) => l.includes(POST_PATH));
  assert.ok(line, "llms.txt has no line for the post");
  assert.ok(
    line.includes(`https://nuriaromero.dev${POST_PATH}`),
    "line lacks the absolute URL",
  );
  for (const tier of tiers) {
    assert.ok(
      normalisePrice(line).includes(tier.from),
      `llms.txt line lacks "${tier.from}"`,
    );
  }
});

test("AC6 SCseo-local-price-post-17 no FAQ structured data in the baseline", () => {
  const entry = baseline[SLUG];
  assert.ok(entry, "baseline entry missing");
  const types = entry.jsonld.map((n) => n["@type"]).sort();
  assert.deepEqual(types, ["Article", "BreadcrumbList"]);
});
