import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { normaliseTerm } from "../scripts/lib/keyword-ownership.mjs";
import {
  PUBLISH_LABEL,
  checkPublishApproval,
} from "../scripts/lib/publish-approval.mjs";
import { mainWordCount } from "../scripts/lib/page-contract.mjs";
import {
  firstParagraph,
  isDirectAnswer,
  plainText,
  readPost,
  sectionText,
  sections,
  sentences,
} from "./helpers/post-sections.js";

// NRD-455: intent test of the post "Qué es un agente de IA". Two states (design D7):
// the rules on the text always run; with `draft: true` nothing may link to or list the
// post, and without it the links, the llms.txt line and the approvals are asserted.
const SLUG = "que-es-un-agente-de-ia";
const POST_PATH = `/blog/${SLUG}/`;
const SERVICE = "/inteligencia-artificial/";
const SHORT_ANSWER = "Respuesta corta";
const SITE = "https://nuriaromero.dev";

const { AI_FROM, inteligenciaArtificial } = await import(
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
const read = (relative) =>
  readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");
const temaPath = `seo/contenido/${SLUG}/tema.md`;
const esquemaPath = `seo/contenido/${SLUG}/esquema.md`;

const { data, body } = readPost(SLUG);
const isDraft = data.draft === "true";

const isHeading = (line) => /^#{1,6} /.test(line);
const wordCount = (text) => text.split(/\s+/).filter(Boolean).length;

// ---- AC3: definition first, examples and limits ----

const JARGON = /\b(?:llm|api|apis|prompts?)\b/i;

/** Reasons the opening paragraph does not define an AI agent in plain language. */
export function definitionFailures(opening) {
  const failures = [];
  const text = plainText(opening);
  if (!/agente de IA/.test(text)) failures.push('lacks "agente de IA"');
  const count = sentences(text).length;
  const words = wordCount(text);
  if (count < 1 || count > 2) failures.push(`${count} sentences`);
  if (words < 15 || words > 45) failures.push(`${words} words`);
  const jargon = text.match(JARGON);
  if (jargon) failures.push(`jargon "${jargon[0]}"`);
  return failures;
}

test("AC3 SCai-agent-post-3 the first paragraph defines an AI agent before any H2", () => {
  assert.deepEqual(definitionFailures(firstParagraph(body)), []);
  const all = sections(body);
  assert.equal(
    all[0]?.heading,
    SHORT_ANSWER,
    "first H2 is not Respuesta corta",
  );
  assert.ok(
    isDirectAnswer(all[0]),
    "Respuesta corta does not open with a direct answer",
  );
  assert.ok(
    !body.slice(0, body.indexOf("\n## ")).match(/^#{1,6} /m),
    "a heading comes before the first H2",
  );
});

test("AC3 SCai-agent-post-3 bad definitions fail", () => {
  const ok =
    "Un agente de IA es un programa que entiende lo que le escribe un cliente y, además de contestar, completa una tarea por ti: apunta una cita o toma un pedido.";
  assert.deepEqual(definitionFailures(ok), []);
  assert.deepEqual(definitionFailures("Un agente de IA es un programa."), [
    "7 words",
  ]);
  assert.ok(
    definitionFailures(ok.replace("agente de IA", "asistente")).includes(
      'lacks "agente de IA"',
    ),
  );
  assert.ok(
    definitionFailures(`${ok} Usa un LLM por detrás.`).includes('jargon "LLM"'),
  );
  assert.ok(definitionFailures(`${ok} Uno. Dos.`).includes("3 sentences"));
});

test("AC3 SCai-agent-post-4 examples and limits are covered", () => {
  const all = sections(body);
  const examples = all.find((s) =>
    normaliseTerm(s.heading).includes("puede hacer"),
  );
  assert.ok(examples, "no H2 on what the agent can do");
  assert.ok(isDirectAnswer(examples));
  const text = normaliseTerm(sectionText(body, examples.heading));
  for (const word of ["atender", "reservar", "pedidos"]) {
    assert.ok(text.includes(word), `examples lack "${word}"`);
  }
  assert.ok(
    /pongamos que/i.test(sectionText(body, examples.heading)),
    "examples are not hypothetical",
  );
  const limits = all.find((s) => /no debe hacer/i.test(s.heading));
  assert.ok(limits, "no H2 on what the agent must not do");
  assert.ok(isDirectAnswer(limits));
  const items =
    sectionText(body, limits.heading).match(/^(?:[-*]|\d+\.) /gm) ?? [];
  assert.ok(items.length >= 3, `${items.length} limit items`);
});

test("AC3 SCai-agent-post-4 every H2 opens with a direct answer and the FAQ holds three questions", () => {
  const failing = sections(body)
    .filter((s) => !isDirectAnswer(s))
    .map((s) => s.heading);
  assert.deepEqual(failing, []);
  const questions =
    sectionText(body, "Preguntas frecuentes").match(/^### .+\?\s*$/gm) ?? [];
  assert.equal(questions.length, 3);
});

test("AC2 SCai-agent-post-1 the topic keeps the saved measurement and its notice", () => {
  const tema = read(temaPath);
  assert.match(tema, /agente de ia para empresas/);
  assert.match(tema, /110 búsquedas al mes/);
  assert.match(tema, /DataForSEO Labs/);
  assert.match(tema, /2026-12-12/);
  assert.match(tema, /2026-11-15/);
  assert.match(tema, /No se ha repetido la medición/);
});

// ---- AC6: price ----

const pilotTime = inteligenciaArtificial.faqs
  .map((f) => f.a.match(/de \d+ a \d+ semanas/)?.[0])
  .find(Boolean);

const AMOUNT = /\d[\d.,]*\s*(?:-\s*\d[\d.,]*\s*)?(?:€|euros?\b)/i;
const TIME = /\b\d+(?:\s*(?:a|-)\s*\d+)?\s*(?:d[ií]as?|semanas?|meses|mes)\b/i;

const normaliseSpaces = (text) =>
  text.replace(/\*\*/g, "").replace(/&nbsp;| /g, " ");

/** Lines with a euro amount other than the published price, or a time other than the pilot, and no link AND date (AC6 needs both). */
export function unsourcedFigureLines(
  markdown,
  { price = AI_FROM, pilot = pilotTime } = {},
) {
  return markdown
    .split(/\r?\n/)
    .filter((line) => line.trim() && !isHeading(line))
    .filter((line) => {
      let rest = normaliseSpaces(line).replace(/\]\([^)]*\)/g, "]");
      rest = rest.split(price).join("");
      if (pilot) rest = rest.split(pilot).join("");
      const hasFigure = AMOUNT.test(rest) || TIME.test(rest);
      const hasLink = /\[[^\]]+\]\([^)]+\)/.test(line);
      // The date must be outside the URL.
      const hasDate = /\b20\d{2}\b/.test(line.replace(/\]\([^)]*\)/g, "]"));
      return hasFigure && !(hasLink && hasDate);
    });
}

/** Reasons the post does not use the published chatbot price as the only own price. */
export function priceFailures(markdown, price = AI_FROM) {
  const text = normaliseSpaces(markdown);
  const failures = [];
  const sentence = `Un chatbot con la información de tu negocio cuesta desde ${price} + IVA; un agente que además reserva o toma pedidos se presupuesta según el caso.`;
  if (!text.includes(sentence))
    failures.push("price sentence differs from the published price");
  const amounts = [
    ...new Set(
      [...text.matchAll(new RegExp(AMOUNT, "gi"))].map((m) => m[0].trim()),
    ),
  ];
  for (const amount of amounts) {
    if (amount !== price) failures.push(`foreign amount ${amount}`);
  }
  if (/agente[^.;|\n]*cuesta desde/i.test(text))
    failures.push("an agent price is stated");
  return failures;
}

test("AC6 SCai-agent-post-5 the price is the published one and drift fails", () => {
  assert.match(AI_FROM, /^\d+ €$/);
  assert.deepEqual(priceFailures(body), []);
  // AI_FROM changes and the post does not: the test fails.
  assert.deepEqual(priceFailures(body, "449 €"), [
    "price sentence differs from the published price",
    "foreign amount 399 €",
  ]);
  assert.deepEqual(
    priceFailures(`${body}\nUn agente cuesta desde ${AI_FROM}.`),
    ["an agent price is stated"],
  );
  for (const field of ["title", "description"]) {
    assert.ok(!/€|euros?\b/i.test(data[field] ?? ""), `${field} holds a price`);
  }
});

test("AC6 SCai-agent-post-5 every own price says it is plus VAT (owner decision 2026-12-29)", () => {
  const prices = body.match(new RegExp(`${AI_FROM}(?! \\+ IVA)`, "g")) ?? [];
  assert.deepEqual(prices, []);
  assert.ok(body.includes(`${AI_FROM} + IVA`));
});

test("AC6 SCai-agent-post-6 unsourced euro amount or time fails", () => {
  assert.deepEqual(unsourcedFigureLines(body), []);
  assert.deepEqual(
    unsourcedFigureLines("Otras agencias cobran 1.200 € al mes."),
    ["Otras agencias cobran 1.200 € al mes."],
  );
  assert.deepEqual(
    unsourcedFigureLines("Un agente tarda 3 meses en estar listo."),
    ["Un agente tarda 3 meses en estar listo."],
  );
  assert.deepEqual(
    unsourcedFigureLines(
      "Una consultora cobra 900 € ([fuente](https://example.com), 2026-12-01).",
    ),
    [],
  );
  // Source AND date are both required: link only or date only still fails.
  const onlyLink =
    "Otras agencias tardan 3 semanas ([fuente](https://example.com)).";
  const onlyDate =
    "Otras agencias tardan 3 semanas (según un estudio de 2026).";
  assert.deepEqual(unsourcedFigureLines(onlyLink), [onlyLink]);
  assert.deepEqual(unsourcedFigureLines(onlyDate), [onlyDate]);
  // A year inside the URL is not a date.
  const dateInUrl =
    "Otras agencias tardan 3 semanas ([fuente](https://example.com/2026/x)).";
  assert.deepEqual(unsourcedFigureLines(dateInUrl), [dateInUrl]);
  assert.deepEqual(
    unsourcedFigureLines(
      "Otras agencias tardan 3 semanas ([fuente](https://example.com), 2026-12-01).",
    ),
    [],
  );
  assert.deepEqual(unsourcedFigureLines(`Desde ${AI_FROM}.`), []);
  assert.deepEqual(unsourcedFigureLines(`El piloto tarda ${pilotTime}.`), []);
  assert.deepEqual(unsourcedFigureLines("El piloto tarda 3 semanas."), [
    "El piloto tarda 3 semanas.",
  ]);
});

// ---- AC7: no competition with the service page ----

test("AC7 SCai-agent-post-7 title and headings clear of owned terms and FAQ questions", () => {
  const owned = keywordOwners
    .filter((o) => o.url !== POST_PATH)
    .map((o) => normaliseTerm(o.keyword));
  const faqQuestions = inteligenciaArtificial.faqs.map((f) =>
    normaliseTerm(f.q),
  );
  const headings = body.match(/^#{1,6} .+$/gm) ?? [];
  for (const text of [
    data.title,
    ...headings.map((h) => h.replace(/^#+ /, "")),
  ]) {
    const normalised = normaliseTerm(text);
    const hit = owned.find((term) => normalised.includes(term));
    assert.equal(hit, undefined, `"${text}" targets "${hit}"`);
    assert.ok(
      !faqQuestions.includes(normalised),
      `"${text}" repeats a service FAQ question`,
    );
  }
  assert.ok(
    !normaliseTerm(data.title).includes(
      "inteligencia artificial para empresas sevilla",
    ),
  );
  assert.equal(keywordOwners.filter((o) => o.url === POST_PATH).length, 0);
  assert.equal(intentMatrix.filter((r) => r.url === POST_PATH).length, 0);
  assert.equal(
    reciprocalLinks.filter(
      (p) => p.source === POST_PATH || p.target === POST_PATH,
    ).length,
    0,
  );
  const tracked = harness.seo.rankTracking.keywords.filter(
    (k) => k.page === POST_PATH,
  );
  assert.equal(tracked.length, 0);
});

// ---- AC4, AC9: draft state / published state ----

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

test("AC4 SCai-agent-post-8 the link scan flags any artifact that carries the post URL", () => {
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

test("AC4 SCai-agent-post-8 while a draft, no file under src/ or public/ links to the post", () => {
  if (!isDraft) return;
  const files = SCANNED_ROOTS.flatMap((root) => scanTree(root));
  assert.ok(files.length > 0, "the scan found no files");
  assert.deepEqual(filesLinkingToPost(files), []);
});

test("AC4 AC9 SCai-agent-post-8 a draft is linked and listed nowhere; a published post is linked both ways", () => {
  const rows = (path) => internalLinksBySource[path] ?? [];
  if (isDraft) {
    for (const [source, list] of Object.entries(internalLinksBySource)) {
      assert.ok(
        !list.some((r) => r.path === POST_PATH),
        `${source} links to the draft`,
      );
    }
    assert.ok(
      !(POST_PATH in internalLinksBySource),
      "the draft has its own link rows",
    );
    assert.ok(
      !llms.includes(`${SITE}${POST_PATH}`),
      "llms.txt lists the draft",
    );
    const sitemap = new URL("../dist/sitemap-0.xml", import.meta.url);
    if (existsSync(sitemap) && !process.env.BLOG_DRAFT_PREVIEW) {
      assert.ok(
        !readFileSync(sitemap, "utf8").includes(POST_PATH),
        "the sitemap lists the draft",
      );
    }
    assert.ok(!body.includes(`](${POST_PATH}`), "the post links to itself");
    return;
  }
  const service = rows(SERVICE);
  const toPost = service.findIndex((r) => r.path === POST_PATH);
  assert.ok(toPost >= 0, "the service page does not link to the post");
  assert.equal(service[toPost].anchor, "guía sobre agentes de IA");
  assert.ok(toPost < service.findIndex((r) => r.kind === "conversion"));
  const own = rows(POST_PATH);
  assert.deepEqual(
    own.map((r) => r.path),
    [SERVICE, "/automatizaciones/", "/contacto/"],
  );
  assert.ok(
    body.includes(`](${SERVICE})`),
    "the body does not link to the service page",
  );
  const line = llms
    .split(/\r?\n/)
    .find((l) => l.includes(`${SITE}${POST_PATH}`));
  assert.ok(line, "llms.txt has no line for the post");
  assert.ok(!/€|euros?\b/i.test(line), "the llms.txt line carries a price");
});

// ---- AC10: voice and promises ----

const PROMISE =
  /garantiz|(?:conseguir|tendr|recibir|aument|ahorr|multiplic|duplic)\w*[^.]*\d[\d.,]*\s*(?:%|clientes|ventas|pedidos|reservas|horas|€|euros)|(?:chatgpt|gemini|perplexity|copilot|claude|la ia|las ia|una ia|un asistente de ia|los asistentes de ia)[^.]*\brecomend\w+/i;
const NEGATION = /\b(?:no|ninguna|ningún|nadie|nada|sin|nunca)\b/i;

/** Sentences that promise a result, a number of clients or sales, or an AI recommendation. */
export function promises(text) {
  return sentences(plainText(text)).filter(
    (s) => PROMISE.test(s) && !NEGATION.test(s),
  );
}

/** Forms of "usted" in a text. */
export function usted(text) {
  return normaliseTerm(plainText(text)).match(/\busted(?:es)?\b/g) ?? [];
}

test("AC10 SCai-agent-post-13 no promise, no usted, tú present", () => {
  for (const [label, text] of [
    ["body", body],
    ["description", data.description],
  ]) {
    assert.deepEqual(promises(text), [], label);
    assert.deepEqual(usted(text), [], label);
  }
  const all = normaliseTerm(`${plainText(body)} ${data.description}`);
  assert.ok(/\b(?:tu|tus|te|tienes|puedes)\b/.test(all), "no tú form found");
  assert.deepEqual(promises("Te garantizo clientes."), [
    "Te garantizo clientes.",
  ]);
  assert.equal(promises("Nadie puede garantizarte una posición.").length, 0);
  assert.equal(promises("Conseguirás 30 clientes más al mes.").length, 1);
  assert.equal(promises("Ahorrarás 10 horas a la semana.").length, 1);
  assert.equal(promises("ChatGPT te recomendará a ti.").length, 1);
  assert.equal(promises("Una IA no recomienda a nadie por ti.").length, 0);
  assert.deepEqual(usted("Usted puede probarlo."), ["usted"]);
  assert.deepEqual(usted("Puedes probarlo."), []);
  assert.match(data.description, /agente de IA/);
});

// ---- AC11: approvals ----

const approved = /^- Estado: aprobado \(\d{4}-\d{2}-\d{2}\)\s*$/m;
const coverApproved = /^- Portada: .+ \| aprobada \(\d{4}-\d{2}-\d{2}\)\s*$/m;

/** Names of the approvals missing in the artifacts of a post that is not a draft. */
export function missingApprovals({ draft, tema, esquema }) {
  if (draft) return [];
  const missing = [];
  if (!approved.test(tema)) missing.push("Aprobación 1 (tema)");
  if (!approved.test(esquema)) missing.push("Aprobación 2 (esquema)");
  if (!coverApproved.test(esquema)) missing.push("Aprobación 3 (portada)");
  return missing;
}

test("AC11 SCai-agent-post-14 a published post needs every approval in the files", () => {
  const ok = {
    tema: "- Estado: aprobado (2026-12-23)\n",
    esquema:
      "- Estado: aprobado (2026-12-25)\n- Portada: a.jpg | alt: x | aprobada (2026-12-25)\n",
  };
  assert.deepEqual(missingApprovals({ draft: false, ...ok }), []);
  assert.deepEqual(
    missingApprovals({ draft: false, ...ok, tema: "- Estado: propuesto\n" }),
    ["Aprobación 1 (tema)"],
  );
  assert.deepEqual(
    missingApprovals({
      draft: false,
      ...ok,
      esquema: "- Estado: propuesto\n- Portada: a.jpg | alt: x | propuesta\n",
    }),
    ["Aprobación 2 (esquema)", "Aprobación 3 (portada)"],
  );
  assert.deepEqual(
    missingApprovals({
      draft: false,
      ...ok,
      esquema:
        "- Estado: aprobado (2026-12-25)\n- Portada: a.jpg | alt: x | propuesta\n",
    }),
    ["Aprobación 3 (portada)"],
  );
  assert.deepEqual(
    missingApprovals({ draft: true, tema: "", esquema: "" }),
    [],
  );
  assert.deepEqual(
    missingApprovals({
      draft: isDraft,
      tema: read(temaPath),
      esquema: read(esquemaPath),
    }),
    [],
  );
});

test("AC11 SCai-agent-post-14 the publication date is a plain date", () => {
  assert.match(data.pubDate, /^\d{4}-\d{2}-\d{2}$/);
});

// ---- AC11: Aprobación 4 in the calendar entry ----

const CALENDAR_DATE = "2027-01-19";

/** Approvals the calendar entry of a date still lists as pending (`Último día de cada aprobación pendiente`). */
export function pendingApprovalsInCalendar(calendar, date) {
  const start = calendar.indexOf(`### ${date}`);
  if (start < 0) return [];
  const rest = calendar.slice(start + 4);
  const end = rest.search(/^### /m);
  const entry = end < 0 ? rest : rest.slice(0, end);
  return [...entry.matchAll(/^\s*- (Aprobación \d+[^:\n]*):/gm)].map(
    (m) => m[1],
  );
}

/** Approvals still listed as pending that a published post must not have (everything before 5). */
export function staleApprovals({ draft, calendar, date }) {
  if (draft) return [];
  if (!calendar.includes(`### ${date}`))
    return [`no calendar entry for ${date}`];
  return pendingApprovalsInCalendar(calendar, date).filter(
    (a) => !/^Aprobación 5\b/.test(a),
  );
}

test("AC11 SCai-agent-post-16 a published post cannot list Aprobación 4 as pending in the calendar", () => {
  const entry = (lines) =>
    `### 2027-01-19, 10:00: X\n\n- Último día de cada aprobación pendiente:\n${lines}\n- Fusión: x\n\n### 2027-02-02, 10:00: Y\n  - Aprobación 4 (borrador): 2027-01-14\n`;
  const listed = entry(
    "  - Aprobación 4 (borrador): 2027-01-14\n  - Aprobación 5 (publicación): 2027-01-18",
  );
  assert.deepEqual(pendingApprovalsInCalendar(listed, CALENDAR_DATE), [
    "Aprobación 4 (borrador)",
    "Aprobación 5 (publicación)",
  ]);
  assert.deepEqual(
    staleApprovals({ draft: false, calendar: listed, date: CALENDAR_DATE }),
    ["Aprobación 4 (borrador)"],
  );
  assert.deepEqual(
    staleApprovals({ draft: true, calendar: listed, date: CALENDAR_DATE }),
    [],
  );
  assert.deepEqual(
    staleApprovals({
      draft: false,
      calendar: "### 2027-02-02, 10:00: Y\n",
      date: CALENDAR_DATE,
    }),
    ["no calendar entry for 2027-01-19"],
  );
  assert.deepEqual(
    staleApprovals({
      draft: false,
      calendar: entry("  - Aprobación 5 (publicación): 2027-01-18"),
      date: CALENDAR_DATE,
    }),
    [],
  );
  assert.deepEqual(
    staleApprovals({
      draft: isDraft,
      calendar: read("seo/contenido/calendario.md"),
      date: CALENDAR_DATE,
    }),
    [],
  );
});

// ---- AC4, AC5, AC8, AC9: the built site ----

const distFile = (relative) => new URL(`../dist/${relative}`, import.meta.url);
const built = existsSync(distFile("inteligencia-artificial/index.html"));
const builtPublished =
  built && !isDraft && existsSync(distFile(`blog/${SLUG}/index.html`));
const mainLinks = (html) =>
  [
    ...(/<main[\s\S]*<\/main>/.exec(html)?.[0] ?? "").matchAll(
      /href="([^"]+)"/g,
    ),
  ].map((m) => m[1]);

test(
  "AC4 SCai-agent-post-9 the built service page links to the post before its conversion link and the post links back",
  { skip: !builtPublished },
  () => {
    const service = mainLinks(
      readFileSync(distFile("inteligencia-artificial/index.html"), "utf8"),
    );
    const toPost = service.indexOf(POST_PATH);
    assert.ok(toPost >= 0, "the built service page does not link to the post");
    assert.ok(toPost < service.lastIndexOf("/contacto/"));
    const post = mainLinks(
      readFileSync(distFile(`blog/${SLUG}/index.html`), "utf8"),
    );
    assert.ok(
      post.filter((h) => h === SERVICE).length >= 2,
      "text and related",
    );
  },
);

test(
  "AC5 SCai-agent-post-10 the built service page keeps at most 845 words without the rating",
  { skip: !builtPublished },
  () => {
    const html = readFileSync(
      distFile("inteligencia-artificial/index.html"),
      "utf8",
    );
    if (/5,0 en Google/.test(html)) return; // built with the reviews key
    assert.ok(mainWordCount(html) <= 845, `${mainWordCount(html)} words`);
  },
);

test("AC5 SCai-agent-post-10 the service page text keeps the two cut answers", () => {
  const page = read("src/pages/inteligencia-artificial.astro");
  if (isDraft) return;
  assert.ok(
    page.includes(
      "Trabajo en cuatro pasos: caso de uso, piloto, ajuste con casos reales y conexión a tu canal.",
    ),
  );
  assert.ok(
    page.includes(
      "Para redactar te basta ChatGPT; para atender a tus clientes compensa una solución con tu información.",
    ),
  );
});

// The before/after of each cut sentence is a step of the PR body (the owner reads it
// there); this test only pins the result in the page and never reads the repository history.
test("AC5 SCai-agent-post-11 the cut shows in the page: new answers in, old longer wording out, price, headlines and FAQ untouched", () => {
  if (isDraft) return;
  const page = read("src/pages/inteligencia-artificial.astro");
  const answers = [...page.matchAll(/answer="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(
    answers.includes(
      "Trabajo en cuatro pasos: caso de uso, piloto, ajuste con casos reales y conexión a tu canal.",
    ),
  );
  assert.ok(
    answers.includes(
      "Para redactar te basta ChatGPT; para atender a tus clientes compensa una solución con tu información.",
    ),
  );
  assert.ok(!page.includes("piloto con tus datos, ajuste"));
  assert.ok(!page.includes("Para redactar o buscar ideas te basta"));
  assert.ok(
    page.includes("cuesta desde ${inteligenciaArtificial.pricing.from}"),
    "price is read from the published source",
  );
  assert.equal(inteligenciaArtificial.pricing.from, AI_FROM);
  assert.ok(page.includes("faqs={inteligenciaArtificial.faqs}"));
  assert.ok(page.includes("inteligenciaArtificial.hero.subtitle"));
});

test(
  "AC8 AC9 SCai-agent-post-12 the post has only Article and BreadcrumbList, is in the sitemap and in llms.txt",
  { skip: !builtPublished },
  () => {
    const baseline = JSON.parse(
      read("tests/fixtures/blog-posts.baseline.json"),
    );
    const entry = baseline[SLUG];
    assert.ok(entry, "the baseline has no entry for the post");
    assert.deepEqual(entry.jsonld.map((n) => n["@type"]).sort(), [
      "Article",
      "BreadcrumbList",
    ]);
    const sitemap = readFileSync(distFile("sitemap-0.xml"), "utf8");
    assert.ok(
      sitemap.includes(POST_PATH),
      "the sitemap does not list the post",
    );
    const lines = llms
      .split(/\r?\n/)
      .filter((l) => l.includes(`${SITE}${POST_PATH}`));
    assert.equal(lines.length, 1);
    assert.ok(!/€|euros?\b/i.test(lines[0]));
  },
);

// ---- AC2: a discarded topic writes nothing ----

test("AC2 SCai-agent-post-2 a discarded topic writes no post and the calendar has its rule for a dropped post", () => {
  const skill = read(".claude/skills/blog-pipeline/SKILL.md");
  const topic = skill.slice(
    skill.indexOf("## Step 1"),
    skill.indexOf("## Step 2"),
  );
  assert.match(topic, /discards the topic, do not write the post/);
  const calendar = read("seo/contenido/calendario.md");
  assert.match(calendar, /^## Si un post se cae$/m);
  assert.match(calendar, /Si la dueña descarta un post/);
});

// ---- AC11: the publish label ----

test("AC11 SCai-agent-post-15 a PR that publishes the post without the publish-approved label is blocked", () => {
  const changes = [
    {
      path: POST_FILE,
      before: "---\ntitle: A\ndraft: true\n---\nBody\n",
      after: "---\ntitle: A\n---\nBody\n",
    },
  ];
  const blocked = checkPublishApproval({ changes, labels: ["pr-approved"] });
  assert.equal(blocked.ok, false);
  assert.ok(blocked.message.includes(POST_FILE));
  assert.ok(blocked.message.includes(PUBLISH_LABEL));
});
