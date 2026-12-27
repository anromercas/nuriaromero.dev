import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mainWordCount } from "../scripts/lib/page-contract.mjs";
import { normaliseTerm } from "../scripts/lib/keyword-ownership.mjs";
import { topicOriginProblem } from "../scripts/lib/blog-approval.mjs";
import { parseCalendar } from "../scripts/lib/blog-calendar.mjs";
import { parseOutline } from "../scripts/lib/outline-lint.mjs";
import {
  firstParagraph,
  isDirectAnswer,
  plainText,
  readPost,
  sectionText,
  sections,
  sentences,
} from "./helpers/post-sections.js";

// NRD-517: intent test of the post "Cómo aparecer en ChatGPT". Two states (design D7):
// the rules on the text and on the files always run; with `draft: true` nothing may
// link to or list the post, and without it the links, the sitemap, the llms.txt line
// and the structured data are asserted. Helpers stay in this file on purpose: moving
// those of tests/ai-agent-post-intent.test.js would conflict with the NRD-455 branch.
const SLUG = "como-aparecer-en-chatgpt";
const POST_PATH = `/blog/${SLUG}/`;
const SERVICE = "/seo-para-ia/";
const GEO_GUIDE = "/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/";
const SITE = "https://nuriaromero.dev";
const SHORT_ANSWER = "Respuesta corta";

const { seoParaIa } = await import(
  new URL("../src/data/services.ts", import.meta.url)
);
const { keywordOwners, intentMatrix, reciprocalLinks } = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);
const { internalLinksBySource } = await import(
  new URL("../src/data/internal-links.ts", import.meta.url)
);
const read = (relative) =>
  readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");
const llms = read("public/llms.txt");
const temaPath = `seo/contenido/${SLUG}/tema.md`;
const esquemaPath = `seo/contenido/${SLUG}/esquema.md`;

const { data, body } = readPost(SLUG);
const isDraft = data.draft === "true";

const isHeading = (line) => /^#{1,6} /.test(line);
const wordCount = (text) => text.split(/\s+/).filter(Boolean).length;

// ---- AC8: the owner knows the demand before the post is written ----

/** Reasons a topic file does not carry the saved measurement and its warning. */
export function demandProblems(tema) {
  const problems = [];
  if (!/^- Origen: calendario 2027-02-02\s*$/m.test(tema))
    problems.push("origin is not calendario 2027-02-02");
  if (!/170 búsquedas al mes/.test(tema)) problems.push("lacks 170 al mes");
  if (!/llamada del 2026-12-12/.test(tema))
    problems.push("lacks the measurement date 2026-12-12");
  if (!/^- Aviso de demanda: .*la demanda no se sostiene/m.test(tema))
    problems.push("the demand line does not say it does not hold");
  if (!/pico mensual 1600/.test(tema)) problems.push("lacks the peak of 1600");
  return problems;
}

/** Date on which the warning was sent in the story, or null. */
export const warningDate = (tema) =>
  /^- Aviso enviado: (\d{4}-\d{2}-\d{2}) \(NRD-517\)\s*$/m.exec(tema)?.[1] ??
  null;

/** Date of the automatic approval of the draft in the outline, or null. */
export const draftDate = (esquema) =>
  /^- Borrador: aprobado automáticamente \((\d{4}-\d{2}-\d{2})\)\s*$/m.exec(
    esquema,
  )?.[1] ?? null;

/** Reasons the warning was not sent before the draft. */
export function toldBeforeProblems(tema, esquema) {
  const sent = warningDate(tema);
  const drafted = draftDate(esquema);
  if (!sent) return ["tema.md has no «Aviso enviado» line"];
  if (!drafted) return ["esquema.md has no automatic approval of the draft"];
  return sent <= drafted
    ? []
    : [`warning ${sent} is later than draft ${drafted}`];
}

test("AC8 SCchatgpt-guide-post-1 the topic gives the saved demand with its peak and that it does not hold", () => {
  assert.deepEqual(demandProblems(read(temaPath)), []);
  const good = read(temaPath);
  assert.ok(
    demandProblems(good.replaceAll("calendario 2027-02-02", "idea x")).some(
      (p) => /origin/.test(p),
    ),
  );
  assert.ok(
    demandProblems(good.replaceAll("170 búsquedas", "190 búsquedas")).includes(
      "lacks 170 al mes",
    ),
  );
  assert.ok(
    demandProblems(good.replaceAll("la demanda no se sostiene", "ok")).includes(
      "the demand line does not say it does not hold",
    ),
  );
  assert.ok(
    demandProblems(good.replaceAll("pico mensual 1600", "pico 12")).includes(
      "lacks the peak of 1600",
    ),
  );
});

test("AC8 SCchatgpt-guide-post-2 the warning was sent in NRD-517 before the draft", () => {
  assert.deepEqual(toldBeforeProblems(read(temaPath), read(esquemaPath)), []);
  const esquema = "- Borrador: aprobado automáticamente (2026-12-26)\n";
  assert.deepEqual(
    toldBeforeProblems("- Aviso enviado: 2026-12-26 (NRD-517)\n", esquema),
    [],
  );
  assert.deepEqual(
    toldBeforeProblems("- Aviso enviado: 2026-12-27 (NRD-517)\n", esquema),
    ["warning 2026-12-27 is later than draft 2026-12-26"],
  );
  assert.deepEqual(toldBeforeProblems("- Estado: aprobado\n", esquema), [
    "tema.md has no «Aviso enviado» line",
  ]);
  assert.deepEqual(
    toldBeforeProblems("- Aviso enviado: 2026-12-26 (NRD-517)\n", ""),
    ["esquema.md has no automatic approval of the draft"],
  );
});

// ---- AC1: each step says it was approved automatically, with its date ----

const auto = (label) =>
  new RegExp(
    `^- ${label}: .*aprobad[oa] automáticamente \\(\\d{4}-\\d{2}-\\d{2}\\)\\s*$`,
    "m",
  );

/** Names of the steps that lack an automatic approval with a date. */
export function missingAutoApprovals({ tema, esquema }) {
  const missing = [];
  if (!auto("Estado").test(tema)) missing.push("tema");
  if (!auto("Estado").test(esquema)) missing.push("esquema");
  if (!auto("Portada").test(esquema)) missing.push("portada");
  if (!auto("Borrador").test(esquema)) missing.push("borrador");
  return missing;
}

test("AC1 SCchatgpt-guide-post-3 topic, outline, cover and draft carry an automatic approval, never the owner's", () => {
  const tema = read(temaPath);
  const esquema = read(esquemaPath);
  assert.deepEqual(missingAutoApprovals({ tema, esquema }), []);
  const ok = {
    tema: "- Estado: aprobado automáticamente (2026-12-26)\n",
    esquema: [
      "- Estado: aprobado automáticamente (2026-12-26)",
      "- Portada: a.jpg | alt: x | aprobada automáticamente (2026-12-26)",
      "- Borrador: aprobado automáticamente (2026-12-26)",
      "",
    ].join("\n"),
  };
  assert.deepEqual(missingAutoApprovals(ok), []);
  assert.deepEqual(
    missingAutoApprovals({ ...ok, tema: "- Estado: aprobado (2026-12-26)\n" }),
    ["tema"],
  );
  assert.deepEqual(
    missingAutoApprovals({
      ...ok,
      esquema: ok.esquema
        .replace("Borrador: aprobado automáticamente", "Borrador: pendiente")
        .replace("aprobada automáticamente", "aprobada"),
    }),
    ["portada", "borrador"],
  );
  assert.deepEqual(
    missingAutoApprovals({
      ...ok,
      esquema: ok.esquema.replace(
        "Estado: aprobado automáticamente",
        "Estado: x",
      ),
    }),
    ["esquema"],
  );
});

// ---- AC2: answer first, five sections with their step ----

const JARGON =
  /\b(?:robots\.txt|rastreador|oai-searchbot|gptbot|datos estructurados|schema|llm|api|prompts?)\b/i;

/** Reasons the opening paragraph is not a plain answer about ChatGPT. */
export function openingFailures(opening) {
  const failures = [];
  const text = plainText(opening);
  if (!/ChatGPT/.test(text)) failures.push('lacks "ChatGPT"');
  const count = sentences(text).length;
  const words = wordCount(text);
  if (count < 1 || count > 2) failures.push(`${count} sentences`);
  if (words < 15 || words > 45) failures.push(`${words} words`);
  const jargon = text.match(JARGON);
  if (jargon) failures.push(`jargon "${jargon[0]}"`);
  return failures;
}

const opening = firstParagraph(body) || sections(body)[0]?.lead || "";

test("AC2 SCchatgpt-guide-post-4 the opening answers in plain words and Sevilla is in the title or the description", () => {
  assert.deepEqual(openingFailures(opening), []);
  assert.equal(sections(body)[0]?.heading, SHORT_ANSWER);
  assert.ok(isDirectAnswer(sections(body)[0]), "Respuesta corta is not direct");
  assert.match(`${data.title} ${data.description}`, /Sevilla/);
  const ok =
    "ChatGPT puede nombrar tu negocio si encuentra información clara sobre él. Nadie puede asegurarte que lo haga, pero puedes prepararlo.";
  assert.deepEqual(openingFailures(ok), []);
  assert.deepEqual(openingFailures(ok.replace("ChatGPT", "Un asistente")), [
    'lacks "ChatGPT"',
  ]);
  assert.deepEqual(openingFailures("ChatGPT puede nombrarte."), ["3 words"]);
  assert.ok(openingFailures(`${ok} Uno. Dos.`).includes("4 sentences"));
  assert.ok(
    openingFailures(`${ok} Mira tu robots.txt.`).includes(
      'jargon "robots.txt"',
    ),
  );
});

const FACTORS = [
  {
    name: "crawler",
    heading: /leer tu web/i,
    term: /rastreador/i,
    cue: /^rastreador, el programa que/i,
  },
  {
    name: "robots",
    heading: /leer tu web/i,
    term: /robots\.txt/i,
    cue: /archivo de texto que/i,
  },
  {
    name: "OAI-SearchBot",
    heading: /leer tu web/i,
    term: /OAI-SearchBot/,
    cue: /^OAI-SearchBot`?, el rastreador de búsqueda de ChatGPT/,
  },
  {
    name: "structured data",
    heading: /datos estructurados/i,
    term: /datos estructurados/i,
    cue: /son un código que/i,
  },
  {
    name: "mention",
    heading: /otros sitios/i,
    term: /menci[oó]n/i,
    cue: /^mención es una página ajena/i,
  },
];
const SECTIONS = [
  { name: "crawler", heading: /leer tu web/i },
  { name: "clear answers", heading: /responde claro/i },
  { name: "structured data", heading: /datos estructurados/i },
  { name: "mentions", heading: /otros sitios/i },
  { name: "monthly check", heading: /cada mes/i },
];

/** For each of the five sections: what is missing (section, direct answer, numbered step, explained term). */
export function sectionFailures(markdown) {
  const failures = [];
  const all = sections(markdown);
  for (const spec of SECTIONS) {
    const section = all.find((s) => spec.heading.test(s.heading));
    if (!section) {
      failures.push(`${spec.name}: no section`);
      continue;
    }
    if (!isDirectAnswer(section))
      failures.push(`${spec.name}: no direct answer`);
    if (!/^1\. /m.test(sectionText(markdown, section.heading)))
      failures.push(`${spec.name}: no numbered step`);
  }
  const plain = plainText(markdown);
  for (const factor of FACTORS) {
    const at = plain.search(factor.term);
    if (at === -1) {
      failures.push(`${factor.name}: never mentioned`);
      continue;
    }
    const here = all.find((s) => factor.heading.test(s.heading));
    const window = plain.slice(at, at + 400);
    const text = plain.slice(at).replace(/^`/, "");
    if (!factor.cue.test(window) && !factor.cue.test(text.slice(0, 400)))
      failures.push(`${factor.name}: not explained where it first appears`);
    if (
      here &&
      plain.indexOf(here.heading) > at &&
      factor.name !== "structured data"
    )
      failures.push(`${factor.name}: appears before its section`);
  }
  return failures;
}

test("AC2 SCchatgpt-guide-post-5 four factors and the monthly check each have a section with a direct answer, a numbered step and their term explained", () => {
  assert.deepEqual(sectionFailures(body), []);
});

test("AC2 SCchatgpt-guide-post-6 an incomplete section is named with what it lacks", () => {
  const dropSection = (text, heading) =>
    text.replace(
      new RegExp(`^## ${heading}[\\s\\S]*?(?=^## |(?![\\s\\S]))`, "m"),
      "",
    );
  assert.deepEqual(
    sectionFailures(dropSection(body, "Comprueba cada mes[^\\n]*")).filter(
      (f) => f.startsWith("monthly check"),
    ),
    ["monthly check: no section"],
  );
  const noStep = body.replace(
    /^## Consigue que otros sitios[^\n]*\n[\s\S]*?(?=^## )/m,
    (block) => block.replace(/^\d+\. .*$/gm, "- sin paso"),
  );
  assert.ok(
    sectionFailures(noStep).includes("mentions: no numbered step"),
    "a section without a numbered step is reported",
  );
  const noCue = body.replace(/son un código que/gi, "son algo que");
  assert.ok(
    sectionFailures(noCue).includes(
      "structured data: not explained where it first appears",
    ),
  );
  const noAnswer = body.replace(
    /^## Responde claro[^\n]*\n\n[^\n]*\n/m,
    (head) => `${head.split("\n")[0]}\n\n- Una lista no es una respuesta.\n`,
  );
  assert.ok(
    sectionFailures(noAnswer).includes("clear answers: no direct answer"),
  );
});

// ---- AC3: no competition with other pages ----

/** Titles and headings that repeat a service FAQ question, hold an owned search or ask what GEO is. */
export function competitionFailures({ title, headings, faqs, owned }) {
  const failures = [];
  const faq = faqs.map((q) => normaliseTerm(q));
  for (const text of [title, ...headings]) {
    const normalised = normaliseTerm(text);
    const hit = owned.find((term) => normalised.includes(term));
    if (hit) failures.push(`"${text}" targets "${hit}"`);
    if (faq.includes(normalised)) failures.push(`"${text}" repeats an FAQ`);
  }
  if (/\bgeo\b/.test(normaliseTerm(title))) failures.push("title has GEO");
  for (const text of headings)
    if (/que es (?:el )?geo\b/.test(normaliseTerm(text)))
      failures.push(`"${text}" asks what GEO is`);
  return failures;
}

const headingsOf = (markdown) =>
  (markdown.match(/^#{2,6} .+$/gm) ?? []).map((h) => h.replace(/^#+ /, ""));
const ownedTerms = keywordOwners
  .filter((o) => o.url !== POST_PATH)
  .map((o) => normaliseTerm(o.keyword));

test("AC3 SCchatgpt-guide-post-7 title, headings and questions repeat no FAQ question and hold no owned search", () => {
  const faqs = seoParaIa.faqs.map((f) => f.q);
  assert.deepEqual(
    competitionFailures({
      title: data.title,
      headings: headingsOf(body),
      faqs,
      owned: ownedTerms,
    }),
    [],
  );
  const base = {
    title: "Cómo aparecer en ChatGPT",
    headings: [],
    faqs,
    owned: ownedTerms,
  };
  assert.deepEqual(
    competitionFailures({
      ...base,
      title: "¿Cómo hago que ChatGPT recomiende mi negocio?",
    }),
    ['"¿Cómo hago que ChatGPT recomiende mi negocio?" repeats an FAQ'],
  );
  assert.ok(
    competitionFailures({ ...base, headings: ["SEO local Sevilla"] }).some(
      (f) => /targets/.test(f),
    ),
  );
  assert.deepEqual(competitionFailures({ ...base, title: "Qué es el GEO" }), [
    "title has GEO",
  ]);
  assert.equal(keywordOwners.filter((o) => o.url === POST_PATH).length, 0);
  assert.equal(intentMatrix.filter((r) => r.url === POST_PATH).length, 0);
  assert.equal(
    reciprocalLinks.filter(
      (p) => p.source === POST_PATH || p.target === POST_PATH,
    ).length,
    0,
  );
});

/** Reasons the body does not leave the definition to the GEO guide. */
export function geoLinkFailures(markdown) {
  const failures = [];
  if (!markdown.includes(`](${GEO_GUIDE})`))
    failures.push("no link to the GEO guide");
  for (const text of headingsOf(markdown))
    if (/que es (?:el )?geo\b/.test(normaliseTerm(text)))
      failures.push(`"${text}" asks what GEO is`);
  return failures;
}

test("AC3 SCchatgpt-guide-post-8 the body links to the GEO guide for the definition and no heading asks what GEO is", () => {
  assert.deepEqual(geoLinkFailures(body), []);
  assert.deepEqual(geoLinkFailures("Sin enlace."), [
    "no link to the GEO guide",
  ]);
  assert.deepEqual(
    geoLinkFailures(`[qué es el GEO](${GEO_GUIDE})\n\n## ¿Qué es el GEO?\n`),
    ['"¿Qué es el GEO?" asks what GEO is'],
  );
});

// ---- AC6: no promises, sourced figures, structured data not a requirement ----

const PROMISE =
  /garantiz|(?:conseguir|tendr|recibir|aument|ahorr|multiplic|duplic)\w*[^.]*\d[\d.,]*\s*(?:%|clientes|ventas|pedidos|reservas|horas|€|euros)|(?:chatgpt|gemini|perplexity|copilot|claude|la ia|las ia|una ia|un asistente de ia|los asistentes de ia)[^.]*\brecomend\w+|(?:saldr|aparecer[eé]s|primer[oa]? (?:puesto|posici[oó]n|resultado))|asegur\w+[^.]*(?:salg|apar|nombr|recomi)/i;
const NEGATION = /\b(?:no|ninguna|ningún|nadie|nada|sin|nunca)\b/i;

/** Sentences that promise a recommendation, a position or a result. */
export function promises(text) {
  return sentences(plainText(text)).filter(
    (s) => PROMISE.test(s) && !NEGATION.test(s),
  );
}

/** Forms of "usted" in a text. */
export function usted(text) {
  return normaliseTerm(plainText(text)).match(/\busted(?:es)?\b/g) ?? [];
}

test("AC6 SCchatgpt-guide-post-9 no promise of a recommendation or a position, and no usted", () => {
  for (const [label, text] of [
    ["body", body],
    ["description", data.description],
  ]) {
    assert.deepEqual(promises(text), [], label);
    assert.deepEqual(usted(text), [], label);
  }
  assert.deepEqual(promises("ChatGPT te recomendará a ti."), [
    "ChatGPT te recomendará a ti.",
  ]);
  assert.equal(promises("Saldrás el primero en ChatGPT.").length, 1);
  assert.equal(promises("Te garantizo que saldrás.").length, 1);
  assert.equal(promises("Te aseguro que ChatGPT te nombrará.").length, 1);
  assert.equal(promises("Nadie puede asegurarte que salgas.").length, 0);
  assert.equal(promises("ChatGPT no recomienda a nadie por ti.").length, 0);
  assert.deepEqual(usted("Usted puede probarlo."), ["usted"]);
  assert.deepEqual(usted("Puedes probarlo."), []);
});

const FIGURE =
  /\d[\d.,]*\s*%|\d[\d.,]*\s*(?:€|euros?\b)|\b\d+(?:\s*(?:a|-)\s*\d+)?\s*(?:minutos?|horas?|d[ií]as?|semanas?|meses)\b/i;

/** Lines with a percentage, an amount or a time stated as fact and no link AND date. */
export function unsourcedFigureLines(markdown) {
  return markdown
    .split(/\r?\n/)
    .filter((line) => line.trim() && !isHeading(line))
    .filter((line) => {
      const stripped = line.replace(/\]\([^)]*\)/g, "]");
      const hasLink = /\[[^\]]+\]\([^)]+\)/.test(line);
      const hasDate = /\b20\d{2}\b/.test(stripped);
      return FIGURE.test(stripped) && !(hasLink && hasDate);
    });
}

test("AC6 SCchatgpt-guide-post-10 a figure of a third party needs its link and its date", () => {
  assert.deepEqual(unsourcedFigureLines(body), []);
  const bare = "ChatGPT tarda 24 horas en notar un cambio.";
  assert.deepEqual(unsourcedFigureLines(bare), [bare]);
  const percent = "El 70 % de tus clientes ya busca con IA.";
  assert.deepEqual(unsourcedFigureLines(percent), [percent]);
  const onlyLink = "Tarda unas 24 horas ([OpenAI](https://example.com)).";
  assert.deepEqual(unsourcedFigureLines(onlyLink), [onlyLink]);
  const onlyDate = "Tarda unas 24 horas (OpenAI, 2026-12-26).";
  assert.deepEqual(unsourcedFigureLines(onlyDate), [onlyDate]);
  const inUrl = "Tarda unas 24 horas ([OpenAI](https://example.com/2026/x)).";
  assert.deepEqual(unsourcedFigureLines(inUrl), [inUrl]);
  assert.deepEqual(
    unsourcedFigureLines(
      "Tarda unas 24 horas ([OpenAI](https://example.com), abierta el 2026-12-26).",
    ),
    [],
  );
  assert.deepEqual(unsourcedFigureLines("Cobra 90 € al mes."), [
    "Cobra 90 € al mes.",
  ]);
});

/** Reasons the structured-data section sells them as a requirement. */
export function structuredDataFailures(markdown) {
  const heading = headingsOf(markdown).find((h) =>
    /datos estructurados/i.test(h),
  );
  if (!heading) return ["no section on structured data"];
  const text = plainText(sectionText(markdown, heading));
  const failures = [];
  if (!/no (?:es|son) (?:un )?requisito/i.test(text))
    failures.push("does not say they are not a requirement");
  if (/(?:es|son) (?:obligatori|imprescindible|necesari)/i.test(text))
    failures.push("calls them mandatory");
  return failures;
}

test("AC6 SCchatgpt-guide-post-11 structured data are not sold as a requirement to appear", () => {
  assert.deepEqual(structuredDataFailures(body), []);
  assert.deepEqual(
    structuredDataFailures(
      "## Describe tu negocio con datos estructurados\n\nSon obligatorios.",
    ),
    ["does not say they are not a requirement", "calls them mandatory"],
  );
  assert.deepEqual(
    structuredDataFailures(
      "## Describe tu negocio con datos estructurados\n\nNo son un requisito, pero son imprescindibles.",
    ),
    ["calls them mandatory"],
  );
  assert.deepEqual(structuredDataFailures("## Otra cosa\n\nTexto."), [
    "no section on structured data",
  ]);
});

// ---- AC4, AC5, AC7, AC9: draft state / published state ----

const POST_FILE = `src/content/blog/${SLUG}.md`;
const ALLOWED_REFERENCES = new Set([POST_FILE]);
const SCANNED_ROOTS = ["src", "public"];

/** Paths of the artifacts, other than the post itself, that contain the post URL. */
export function filesLinkingToPost(artifacts) {
  return artifacts
    .filter(({ path }) => !ALLOWED_REFERENCES.has(path))
    .filter(({ path }) => !/\.(?:jpe?g|png|webp|avif)$/i.test(path))
    .filter(({ path }) => !/(?:^|\/)credits\.json$/.test(path))
    .filter(({ content }) => content.includes(POST_PATH))
    .map(({ path }) => path);
}

const TEXT_FILE =
  /\.(?:astro|ts|tsx|js|mjs|md|mdx|json|txt|xml|html|css|svg|webmanifest)$/i;

function scanTree(root, out = []) {
  const base = new URL(`../${root}/`, import.meta.url);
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

test("AC4 SCchatgpt-guide-post-12 the link scan flags any artifact that carries the post URL", () => {
  const sample = [
    { path: POST_FILE, content: `canonical ${POST_PATH}` },
    { path: "src/assets/blog/credits.json", content: SLUG },
    { path: "src/pages/index.astro", content: "ok /blog/otro/" },
    { path: "src/components/Footer.astro", content: `<a href="${POST_PATH}">` },
    { path: "public/llms.txt", content: `${SITE}${POST_PATH}` },
  ];
  assert.deepEqual(filesLinkingToPost(sample), [
    "src/components/Footer.astro",
    "public/llms.txt",
  ]);
  assert.deepEqual(filesLinkingToPost(sample.slice(0, 3)), []);
});

test("AC4 SCchatgpt-guide-post-12 while a draft, no page or list links to or lists the post", () => {
  if (!isDraft) return;
  const files = SCANNED_ROOTS.flatMap((root) => scanTree(root));
  assert.ok(files.length > 0, "the scan found no files");
  assert.deepEqual(filesLinkingToPost(files), []);
  for (const [source, list] of Object.entries(internalLinksBySource)) {
    assert.ok(
      !list.some((r) => r.path === POST_PATH),
      `${source} links to the draft`,
    );
  }
  assert.ok(!(POST_PATH in internalLinksBySource), "the draft has link rows");
  assert.ok(!llms.includes(`${SITE}${POST_PATH}`), "llms.txt lists the draft");
  const sitemap = new URL("../dist/sitemap-0.xml", import.meta.url);
  if (existsSync(sitemap) && !process.env.BLOG_DRAFT_PREVIEW) {
    assert.ok(
      !readFileSync(sitemap, "utf8").includes(POST_PATH),
      "the sitemap lists the draft",
    );
  }
  assert.ok(!body.includes(`](${POST_PATH}`), "the post links to itself");
});

/** Reasons the two links are not in place once the post is published. */
export function bothLinksFailures({ rows, body: markdown }) {
  const failures = [];
  const service = rows[SERVICE] ?? [];
  const toPost = service.findIndex((r) => r.path === POST_PATH);
  if (toPost < 0) failures.push("the service page does not link to the post");
  else {
    if (service[toPost].anchor !== "guía para aparecer en ChatGPT")
      failures.push("the anchor to the post is not descriptive");
    if (toPost > service.findIndex((r) => r.kind === "conversion"))
      failures.push("the link to the post comes after the contact link");
  }
  if (!markdown.includes(`](${SERVICE})`))
    failures.push("the body does not link to the service page");
  const own = (rows[POST_PATH] ?? []).map((r) => r.path);
  if (
    JSON.stringify(own) !== JSON.stringify([SERVICE, GEO_GUIDE, "/contacto/"])
  )
    failures.push(`related links are ${own.join(", ")}`);
  return failures;
}

test("AC4 SCchatgpt-guide-post-13 once published, the body links to the service and the service links back before its contact link", () => {
  const good = {
    rows: {
      [SERVICE]: [
        { path: "/blog/otro/", anchor: "otro", kind: "contextual" },
        {
          path: POST_PATH,
          anchor: "guía para aparecer en ChatGPT",
          kind: "contextual",
        },
        { path: "/contacto/", anchor: "contacto", kind: "conversion" },
      ],
      [POST_PATH]: [
        { path: SERVICE },
        { path: GEO_GUIDE },
        { path: "/contacto/" },
      ],
    },
    body: `Mira [mi servicio de SEO para IA](${SERVICE}).`,
  };
  assert.deepEqual(bothLinksFailures(good), []);
  assert.deepEqual(bothLinksFailures({ ...good, body: "Sin enlace." }), [
    "the body does not link to the service page",
  ]);
  assert.deepEqual(bothLinksFailures({ ...good, rows: {} }), [
    "the service page does not link to the post",
    "related links are ",
  ]);
  const late = structuredClone(good);
  late.rows[SERVICE].reverse();
  assert.deepEqual(bothLinksFailures(late), [
    "the link to the post comes after the contact link",
  ]);
  if (isDraft) return;
  assert.deepEqual(
    bothLinksFailures({ rows: internalLinksBySource, body }),
    [],
  );
});

/** Reasons the llms.txt line of the post is missing or sells something. */
export function llmsLineFailures(text) {
  const line = text
    .split(/\r?\n/)
    .find((l) => l.includes(`${SITE}${POST_PATH}`));
  if (!line) return ["llms.txt has no line for the post"];
  const failures = [];
  if (/€|euros?\b/i.test(line)) failures.push("the line carries a price");
  if (PROMISE.test(line) && !NEGATION.test(line))
    failures.push("the line carries a promise");
  return failures;
}

/** Reasons the built page lacks Article and BreadcrumbList or declares FAQPage. */
export function structuredDataProblems(html) {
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

const ld = (types) =>
  `<script type="application/ld+json">${JSON.stringify({ "@graph": types.map((t) => ({ "@type": t })) })}</script>`;

test("AC5 AC7 SCchatgpt-guide-post-14 once published, llms.txt has one line without price or promise and the sitemap lists the post", () => {
  const line = `- [Cómo aparecer en ChatGPT](${SITE}${POST_PATH}): pasos para que ChatGPT pueda leer tu web.`;
  assert.deepEqual(llmsLineFailures(line), []);
  assert.deepEqual(llmsLineFailures("nada"), [
    "llms.txt has no line for the post",
  ]);
  assert.deepEqual(llmsLineFailures(`${line} Desde 399 €.`), [
    "the line carries a price",
  ]);
  assert.deepEqual(
    llmsLineFailures(`- [x](${SITE}${POST_PATH}): ChatGPT te recomendará.`),
    ["the line carries a promise"],
  );
  assert.deepEqual(
    structuredDataProblems(ld(["Article", "BreadcrumbList"])),
    [],
  );
  assert.deepEqual(structuredDataProblems(ld(["Article"])), [
    "lacks BreadcrumbList",
  ]);
  assert.deepEqual(
    structuredDataProblems(ld(["Article", "BreadcrumbList", "FAQPage"])),
    ["declares FAQPage"],
  );
  const questions =
    sectionText(body, "Preguntas frecuentes").match(/^### .+\?\s*$/gm) ?? [];
  assert.equal(
    questions.length,
    3,
    "the three questions are visible in the text",
  );
  if (isDraft) return;
  assert.deepEqual(llmsLineFailures(llms), []);
  const sitemap = new URL("../dist/sitemap-0.xml", import.meta.url);
  if (existsSync(sitemap))
    assert.ok(
      readFileSync(sitemap, "utf8").includes(POST_PATH),
      "not in the sitemap",
    );
});

test("AC4 AC5 SCchatgpt-guide-post-14 the built page has Article and BreadcrumbList and no FAQPage when dist/ holds it", () => {
  const page = new URL(`../dist/blog/${SLUG}/index.html`, import.meta.url);
  if (!existsSync(page)) return; // a draft is not built; nothing to read
  assert.deepEqual(structuredDataProblems(readFileSync(page, "utf8")), []);
});

const RATING_ROOM_MAX = 845;
const overRatingRoom = (html) => mainWordCount(html) > RATING_ROOM_MAX;
const mainOfWords = (n) => `<main>${"palabra ".repeat(n)}</main>`;

test("SCchatgpt-guide-post-15 the service page built without the reviews key has at most 845 visible words", () => {
  const page = new URL("../dist/seo-para-ia/index.html", import.meta.url);
  if (existsSync(page))
    assert.ok(
      !overRatingRoom(readFileSync(page, "utf8")),
      "no room left for the five words of the Google rating",
    );
  // failing sample: one word over the limit is caught; the limit itself passes
  assert.equal(overRatingRoom(mainOfWords(846)), true);
  assert.equal(overRatingRoom(mainOfWords(845)), false);
});

test("AC9 SCchatgpt-guide-post-16 a draft whose calendar entry is gone keeps no link and no date rule", () => {
  const calendar = parseCalendar(read("seo/contenido/calendario.md"));
  const entry = calendar.entries.find((e) => e.slug === SLUG);
  if (!isDraft || entry) return; // only a discarded draft: the post stays and nothing links to it
  assert.match(read(temaPath), /^- Descartado: 2027-02-02\s*$/m);
  assert.equal(
    topicOriginProblem({
      tema: read(temaPath),
      calendar,
      ideas: [],
      post: read(POST_FILE),
    }),
    null,
  );
  const files = SCANNED_ROOTS.flatMap((root) => scanTree(root));
  assert.deepEqual(filesLinkingToPost(files), []);
  assert.ok(!llms.includes(POST_PATH));
});

test("AC5 SCblog-pipeline-skill-7 a sample calendar without the slug (no topic, or another post in the slot) accepts the topic only once it records the discard", () => {
  const tema = read(temaPath).replace(/^- Descartado:.*\r?\n/m, "");
  const discarded = `${tema.trimEnd()}\n- Descartado: 2027-02-02\n`;
  const post = "---\ndraft: true\n---\n";
  const noTopic = {
    status: "aprobado",
    entries: [{ date: "2027-02-02", slug: null, noTopic: true }],
  };
  const taken = {
    status: "aprobado",
    entries: [{ date: "2027-02-02", slug: "otro-post" }],
  };
  for (const calendar of [noTopic, taken]) {
    assert.equal(
      topicOriginProblem({ tema: discarded, calendar, ideas: [], post }),
      null,
    );
    assert.match(
      topicOriginProblem({ tema, calendar, ideas: [], post }),
      /2027-02-02/,
      "without the recorded discard the origin fails",
    );
  }
  assert.match(discarded, /^- Origen: calendario 2027-02-02\s*$/m);
});

test("AC1 AC2 SCchatgpt-guide-post-4 the outline and the post agree on slug, title and sections", () => {
  assert.match(data.pubDate, /^\d{4}-\d{2}-\d{2}$/);
  const outline = parseOutline(read(esquemaPath));
  assert.equal(outline.slug, SLUG);
  assert.equal(outline.wordTarget, 1200);
  assert.equal(outline.h1[0], data.title);
  assert.deepEqual(
    sections(body).map((s) => s.heading),
    outline.h2,
  );
});
