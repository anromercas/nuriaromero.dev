import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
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
import {
  COST_EXCLUSION_SENTENCE,
  costExclusionFailures,
  costInclusionSentences,
  externalLinkFailures,
  filesContaining,
  llmsLineFailures,
  promiseSentences,
  servicePriceFailures,
  structuredDataFailures,
} from "./helpers/post-intent.js";

// NRD-456: intent test of the post "Cómo automatizar los mensajes de WhatsApp de tu
// negocio" (design D11). Two states: the rules on the text and on the files always run;
// with `draft: true` nothing may link to or list the post, and without it the links,
// the sitemap, the llms.txt line and the structured data are asserted. The published
// checks also run on samples while the post is a draft.
const SLUG = "como-automatizar-mensajes-whatsapp";
const POST_PATH = `/blog/${SLUG}/`;
const SERVICE = "/automatizaciones/";
const AI_POST_SLUG = "que-es-un-agente-de-ia";
const AI_POST_PATH = `/blog/${AI_POST_SLUG}/`;
const SITE = "https://nuriaromero.dev";
const OFFICIAL_HOSTS = [
  "whatsappbusiness.com",
  "business.whatsapp.com",
  "www.boe.es",
  "www.aepd.es",
  "n8n.io",
  "docs.n8n.io",
  "www.make.com",
];
// Tools the post may name; each one named needs its own dated cost sentence (AC14).
const TOOLS = ["n8n", "Make", "Zapier", "Twilio", "Chatwoot", "Botpress"];

const { AUTOMATION_FROM, automatizaciones } = await import(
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

const wordCount = (text) => text.split(/\s+/).filter(Boolean).length;
const headingsOf = (markdown) =>
  (markdown.match(/^#{2,6} .+$/gm) ?? []).map((h) => h.replace(/^#+ /, ""));
const headingMatching = (markdown, pattern) =>
  headingsOf(markdown).find((h) => pattern.test(h));
const sectionOf = (markdown, pattern) => {
  const heading = headingMatching(markdown, pattern);
  return heading ? sectionText(markdown, heading) : "";
};

// ---- AC10: the owner knows the demand before the post is written ----

/** Reasons a topic file does not carry the saved measurement and its warning. */
export function demandProblems(tema) {
  const problems = [];
  if (!/^- Origen: calendario 2027-02-16\s*$/m.test(tema))
    problems.push("origin is not calendario 2027-02-16");
  if (!/70 búsquedas al mes/.test(tema)) problems.push("lacks 70 al mes");
  if (!/medición del 2026-11-16/.test(tema))
    problems.push("lacks the measurement date 2026-11-16");
  if (!/No se ha repetido la medición/.test(tema))
    problems.push("does not say the measurement was not repeated");
  if (!/^- Aviso de demanda: no hay datos mensuales/m.test(tema))
    problems.push("the demand line does not say there are no monthly data");
  return problems;
}

/** Date on which the warning was sent in the story, or null. */
export const warningDate = (tema) =>
  /^- Aviso enviado: (\d{4}-\d{2}-\d{2}) \(NRD-456\)\s*$/m.exec(tema)?.[1] ??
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

test("AC10 SCwhatsapp-automation-post-1 the topic gives the saved 70 a month, its date and that there are no monthly data", () => {
  const good = read(temaPath);
  assert.deepEqual(demandProblems(good), []);
  assert.ok(
    demandProblems(good.replaceAll("calendario 2027-02-16", "idea x")).some(
      (p) => /origin/.test(p),
    ),
  );
  assert.deepEqual(
    demandProblems(good.replaceAll("70 búsquedas", "90 búsquedas")),
    ["lacks 70 al mes"],
  );
  assert.deepEqual(
    demandProblems(good.replaceAll("medición del 2026-11-16", "medición x")),
    ["lacks the measurement date 2026-11-16"],
  );
  assert.deepEqual(
    demandProblems(
      good.replaceAll("No se ha repetido la medición", "Medido de nuevo"),
    ),
    ["does not say the measurement was not repeated"],
  );
  assert.deepEqual(
    demandProblems(
      good.replace(/^- Aviso de demanda: .*$/m, "- Aviso de demanda: ok"),
    ),
    ["the demand line does not say there are no monthly data"],
  );
});

test("AC10 SCwhatsapp-automation-post-2 the warning was sent in NRD-456 before the draft", () => {
  assert.deepEqual(toldBeforeProblems(read(temaPath), read(esquemaPath)), []);
  const esquema = "- Borrador: aprobado automáticamente (2026-12-26)\n";
  assert.deepEqual(
    toldBeforeProblems("- Aviso enviado: 2026-12-26 (NRD-456)\n", esquema),
    [],
  );
  assert.deepEqual(
    toldBeforeProblems("- Aviso enviado: 2026-12-27 (NRD-456)\n", esquema),
    ["warning 2026-12-27 is later than draft 2026-12-26"],
  );
  assert.deepEqual(toldBeforeProblems("- Estado: aprobado\n", esquema), [
    "tema.md has no «Aviso enviado» line",
  ]);
  assert.deepEqual(
    toldBeforeProblems("- Aviso enviado: 2026-12-26 (NRD-456)\n", ""),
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

test("AC1 SCwhatsapp-automation-post-3 topic, outline, cover and draft carry an automatic approval, never the owner's", () => {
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

// ---- AC2: answer first, the app apart from the connection ----

const JARGON = /\b(?:api|webhooks?|opt-?in|llm|prompts?|plantillas?)\b/i;

/** Reasons the opening paragraph does not split the app from the connection in plain words. */
export function openingFailures(opening) {
  const failures = [];
  const text = plainText(opening);
  if (!/WhatsApp Business/.test(text))
    failures.push('lacks "WhatsApp Business"');
  if (!/respuestas guardadas/i.test(text))
    failures.push('lacks "respuestas guardadas"');
  if (!/mensajes de ausencia/i.test(text))
    failures.push('lacks "mensajes de ausencia"');
  if (!/recordatorios/i.test(text)) failures.push('lacks "recordatorios"');
  if (!/otra herramienta/i.test(text))
    failures.push('lacks "otra herramienta"');
  const count = sentences(text).length;
  const words = wordCount(text);
  if (count < 1 || count > 2) failures.push(`${count} sentences`);
  if (words < 15 || words > 45) failures.push(`${words} words`);
  const jargon = text.match(JARGON);
  if (jargon) failures.push(`jargon "${jargon[0]}"`);
  return failures;
}

const opening = firstParagraph(body) || sections(body)[0]?.lead || "";

test("AC2 SCwhatsapp-automation-post-4 the opening splits what the app does from what needs another tool, in plain words", () => {
  assert.deepEqual(openingFailures(opening), []);
  assert.equal(sections(body)[0]?.heading, "Respuesta corta");
  for (const section of sections(body))
    assert.ok(isDirectAnswer(section), `${section.heading} is not direct`);
  const ok =
    "En WhatsApp Business preparas tú respuestas guardadas y mensajes de ausencia. Los recordatorios de cita se montan conectando WhatsApp con otra herramienta.";
  assert.deepEqual(openingFailures(ok), []);
  assert.deepEqual(
    openingFailures(ok.replace("respuestas guardadas", "chats")),
    ['lacks "respuestas guardadas"'],
  );
  assert.deepEqual(openingFailures(ok.replace("otra herramienta", "n8n")), [
    'lacks "otra herramienta"',
  ]);
  assert.deepEqual(openingFailures(ok.replace("recordatorios", "avisos")), [
    'lacks "recordatorios"',
  ]);
  assert.ok(openingFailures(`${ok} Uno. Dos.`).includes("4 sentences"));
  assert.ok(openingFailures(`${ok} Usa la API.`).includes('jargon "API"'));
  assert.ok(openingFailures("WhatsApp Business.").some((f) => /words/.test(f)));
});

const dated = (line) =>
  /\[[^\]]+\]\(https?:\/\/[^)\s]+\)/.test(line) &&
  /\b20\d{2}\b/.test(line.replace(/\]\([^)]*\)/g, "]"));

/** Lines of a section with a link to the given host (and path) and a date outside the URL. */
const datedLinkLines = (text, host, path = "") =>
  text
    .split(/\r?\n/)
    .filter(
      (line) =>
        line.includes(`](https://${host}${path}`) &&
        /\b20\d{2}\b/.test(line.replace(/\]\([^)]*\)/g, "]")),
    );

/** Reasons the section on the app does not name its functions with an official dated link. */
export function appSectionFailures(markdown) {
  const text = sectionOf(markdown, /Qué puedes automatizar tú/);
  const failures = [];
  if (!text) return ["no section on what the app does"];
  if (!/respuestas rápidas/i.test(text))
    failures.push("lacks respuestas rápidas");
  if (!/mensaje de ausencia/i.test(text))
    failures.push("lacks mensaje de ausencia");
  if (!datedLinkLines(text, "whatsappbusiness.com").length)
    failures.push("no dated link to the official WhatsApp page");
  return failures;
}

test("AC2 SCwhatsapp-automation-post-5 the app section names saved replies and away messages with the official page and its date", () => {
  assert.deepEqual(appSectionFailures(body), []);
  const good = body;
  assert.deepEqual(
    appSectionFailures(good.replaceAll("respuestas rápidas", "atajos")),
    ["lacks respuestas rápidas"],
  );
  assert.deepEqual(
    appSectionFailures(good.replaceAll("mensaje de ausencia", "aviso")),
    ["lacks mensaje de ausencia"],
  );
  assert.deepEqual(
    appSectionFailures(
      good.replaceAll(
        "(https://whatsappbusiness.com/",
        "(https://example.com/",
      ),
    ),
    ["no dated link to the official WhatsApp page"],
  );
  assert.deepEqual(appSectionFailures("## Otra cosa\n\nTexto."), [
    "no section on what the app does",
  ]);
});

// ---- AC3: what the connection asks for, bulk messages, official sources ----

/** Reasons the section on the official connection lacks permission, templates, the 24 hours or the policy link. */
export function connectionFailures(markdown) {
  const text = sectionOf(markdown, /conexión oficial de WhatsApp/);
  if (!text) return ["no section on the official connection"];
  const failures = [];
  if (!/permiso/i.test(text)) failures.push("lacks the permission");
  if (!/plantilla/i.test(text)) failures.push("lacks the templates");
  if (!/24 horas/.test(text)) failures.push("lacks the 24 hours");
  if (!datedLinkLines(text, "whatsappbusiness.com", "/es-la/policy").length)
    failures.push("no dated link to the WhatsApp policy");
  return failures;
}

test("AC3 SCwhatsapp-automation-post-6 the official connection asks for permission, approved templates and the 24-hour window, with the policy and its date", () => {
  assert.deepEqual(connectionFailures(body), []);
  assert.deepEqual(connectionFailures(body.replaceAll("24 horas", "un día")), [
    "lacks the 24 hours",
  ]);
  assert.ok(
    connectionFailures(body.replace(/plantilla/gi, "modelo")).includes(
      "lacks the templates",
    ),
  );
  assert.ok(
    connectionFailures(body.replace(/permiso/gi, "visto bueno")).includes(
      "lacks the permission",
    ),
  );
  assert.ok(
    connectionFailures(
      body.replaceAll(
        "(https://whatsappbusiness.com/es-la/policy",
        "(https://x.es/",
      ),
    ).includes("no dated link to the WhatsApp policy"),
  );
});

/** Reasons the section on bulk messages lacks the law, its BOE link or the warning that WhatsApp can limit access. */
export function bulkFailures(markdown) {
  const text = sectionOf(markdown, /mensajes masivos/);
  if (!text) return ["no section on bulk messages"];
  const failures = [];
  if (!/artículo 21/.test(text) || !/Ley 34\/2002/.test(text))
    failures.push("lacks article 21 of Ley 34/2002");
  if (!datedLinkLines(text, "www.boe.es").length)
    failures.push("no dated link to the BOE");
  if (!/limitar o retirar/i.test(text))
    failures.push("does not say WhatsApp can limit or remove access");
  return failures;
}

test("AC3 SCwhatsapp-automation-post-7 bulk messages cite article 21 of Ley 34/2002 with the BOE and its date, and say WhatsApp can limit or remove access", () => {
  assert.deepEqual(bulkFailures(body), []);
  assert.deepEqual(bulkFailures(body.replaceAll("artículo 21", "una norma")), [
    "lacks article 21 of Ley 34/2002",
  ]);
  assert.deepEqual(
    bulkFailures(
      body.replaceAll("https://www.boe.es/", "https://example.com/"),
    ),
    ["no dated link to the BOE"],
  );
  assert.deepEqual(
    bulkFailures(body.replaceAll("limitar o retirar", "vigilar")),
    ["does not say WhatsApp can limit or remove access"],
  );
});

test("AC3 SCwhatsapp-automation-post-8 every external link goes to an official host and has a date next to it", () => {
  assert.deepEqual(externalLinkFailures(body, { hosts: OFFICIAL_HOSTS }), []);
  const official =
    "Mira ([WhatsApp](https://whatsappbusiness.com/products/x/), consultada el 26 de diciembre de 2026).";
  assert.deepEqual(
    externalLinkFailures(official, { hosts: OFFICIAL_HOSTS }),
    [],
  );
  const blog = "Mira ([un blog](https://blog.example.com/x), 2026).";
  assert.deepEqual(externalLinkFailures(blog, { hosts: OFFICIAL_HOSTS }), [
    blog,
  ]);
  const undated = "Mira [WhatsApp](https://whatsappbusiness.com/2026/x/).";
  assert.deepEqual(externalLinkFailures(undated, { hosts: OFFICIAL_HOSTS }), [
    undated,
  ]);
  assert.deepEqual(
    externalLinkFailures("Mira [servicio](/automatizaciones/).", {
      hosts: OFFICIAL_HOSTS,
    }),
    [],
  );
});

// ---- AC12: reminders, permission and health data ----

/** Reasons the reminders section lacks the permission, the health data or its two dated sources. */
export function reminderFailures(markdown) {
  const text = sectionOf(markdown, /Recordatorios de cita/);
  if (!text) return ["no section on reminders"];
  const failures = [];
  if (!/permiso/i.test(text)) failures.push("lacks the permission");
  if (!/datos de salud/i.test(text)) failures.push("lacks the health data");
  if (!datedLinkLines(text, "whatsappbusiness.com", "/es-la/policy").length)
    failures.push("no dated link to the WhatsApp policy");
  if (!datedLinkLines(text, "www.aepd.es").length)
    failures.push("no dated link to the AEPD");
  return failures;
}

test("AC12 SCwhatsapp-automation-post-9 the reminders section names the customer's permission and the health data to leave out, with the WhatsApp policy and the AEPD, dated", () => {
  assert.deepEqual(reminderFailures(body), []);
  assert.deepEqual(
    reminderFailures(body.replaceAll("datos de salud", "datos")),
    ["lacks the health data"],
  );
  assert.deepEqual(
    reminderFailures(
      body.replaceAll("https://www.aepd.es/", "https://example.com/"),
    ),
    ["no dated link to the AEPD"],
  );
  assert.ok(
    reminderFailures(body.replaceAll("permiso", "visto bueno")).includes(
      "lacks the permission",
    ),
  );
  assert.deepEqual(reminderFailures("## Otra cosa\n\nTexto."), [
    "no section on reminders",
  ]);
});

// ---- AC5: the price is the published one ----

test("AC5 AC15 SCwhatsapp-automation-post-10 the service price is the published one plus VAT and appears in no title, description or other amount", () => {
  assert.deepEqual(servicePriceFailures(body, AUTOMATION_FROM), []);
  assert.doesNotMatch(data.title, /€|euros?\b/i);
  assert.doesNotMatch(data.description, /€|euros?\b/i);
  // price drift: the data changes and the post does not
  assert.equal(
    servicePriceFailures(body, "199 €")[0],
    'lacks the sentence "Cada automatización cuesta desde 199 € + IVA."',
  );
  const sentence = "Cada automatización cuesta desde 149 € + IVA.";
  const extra = `${body}\nTambién hay un pack de 300 € al mes.\n`;
  assert.deepEqual(servicePriceFailures(extra, AUTOMATION_FROM), [
    "También hay un pack de 300 € al mes.",
  ]);
  // the amount without VAT apart fails, even next to a dated link
  const bare = "Son 149 € en total ([precio](/automatizaciones/), 2026).";
  assert.deepEqual(servicePriceFailures(`${sentence}\n${bare}`, "149 €"), [
    `gives "149 €" without "+ IVA": ${bare}`,
  ]);
  assert.ok(
    servicePriceFailures("Cada automatización cuesta desde 149 €.", "149 €")
      .length > 0,
  );
  const sourced =
    "WhatsApp cobra 0,05 € ([precios](https://whatsappbusiness.com/products/platform-pricing/), 2026).";
  assert.deepEqual(
    servicePriceFailures(`${sentence}\n${sourced}`, "149 €"),
    [],
  );
});

// ---- AC14: who charges for use; the price leaves those costs out ----

/** Names of the tools the text names, WhatsApp always counted. */
const namedTools = (markdown) => [
  "WhatsApp",
  ...TOOLS.filter((tool) =>
    new RegExp(`(?<![\\wÀ-ÿ])${tool}(?![\\wÀ-ÿ])`).test(plainText(markdown)),
  ),
];

/** Tools (WhatsApp included) that have no sentence in the cost section with a dated official link. */
export function costSentenceFailures(markdown) {
  const text = sectionOf(markdown, /Cuánto cobran/);
  if (!text) return ["no section on costs"];
  const lines = text.split(/\r?\n/);
  return namedTools(markdown)
    .filter(
      (tool) =>
        !lines.some(
          (line) =>
            new RegExp(`(?<![\\wÀ-ÿ])${tool}(?![\\wÀ-ÿ])`).test(
              plainText(line),
            ) &&
            /\bcobra/i.test(line) &&
            dated(line) &&
            externalLinkFailures(line, { hosts: OFFICIAL_HOSTS }).length === 0,
        ),
    )
    .map((tool) => `${tool}: no dated sentence on whether it charges`);
}

test("AC14 SCwhatsapp-automation-post-11 WhatsApp and each tool the post names have a dated official sentence on whether they charge", () => {
  assert.deepEqual(costSentenceFailures(body), []);
  assert.ok(namedTools(body).includes("n8n"), "the post names n8n");
  assert.ok(namedTools(body).includes("Make"), "the post names Make");
  const withZapier = body.replace(
    "## Por dónde empezar",
    "Con Zapier también se monta.\n\n## Por dónde empezar",
  );
  assert.deepEqual(costSentenceFailures(withZapier), [
    "Zapier: no dated sentence on whether it charges",
  ]);
  const undated = body.replaceAll(
    ", consultados el 26 de diciembre de 2026",
    "",
  );
  assert.ok(
    costSentenceFailures(undated).includes(
      "WhatsApp: no dated sentence on whether it charges",
    ),
  );
  assert.deepEqual(costSentenceFailures("## Otra cosa\n\nTexto."), [
    "no section on costs",
  ]);
});

test("AC14 SCwhatsapp-automation-post-12 the post says the service price does not include what WhatsApp and the tools charge, and never that it does", () => {
  assert.deepEqual(costExclusionFailures(body), []);
  assert.deepEqual(
    costExclusionFailures(body.replace(COST_EXCLUSION_SENTENCE, "")),
    ["lacks the exclusion sentence"],
  );
  for (const sample of [
    "Mi precio incluye los costes de WhatsApp.",
    "El precio del servicio cubre las tarifas de la plataforma, sin extras.",
    "Además, mi servicio paga las herramientas.",
    "El presupuesto incluye lo que cobra WhatsApp.",
    "Las tarifas de Make están incluidas.",
  ])
    assert.deepEqual(
      costExclusionFailures(`${COST_EXCLUSION_SENTENCE}\n\n${sample}`),
      [sample],
      sample,
    );
  assert.deepEqual(
    costInclusionSentences("WhatsApp cobra por mensaje entregado."),
    [],
  );
});

// ---- AC13: fixed rules and an AI, told apart ----

/** Reasons the answer on AI is not 1 or 2 sentences that name the fixed rules and the AI. */
export function aiAnswerFailures(markdown) {
  const heading = headingMatching(markdown, /IA a contestar/);
  if (!heading) return ["no question on AI"];
  const answer = plainText(sectionTextOfQuestion(markdown, heading));
  const failures = [];
  const count = sentences(answer).length;
  if (count < 1 || count > 2) failures.push(`${count} sentences`);
  if (!/reglas fijas/i.test(answer)) failures.push("lacks the fixed rules");
  if (!/\bIA\b|inteligencia artificial/i.test(answer))
    failures.push("lacks the AI");
  return failures;
}

/** Text under an H3 heading, up to the next heading. */
function sectionTextOfQuestion(markdown, heading) {
  const start = markdown.indexOf(`### ${heading}`);
  if (start === -1) return "";
  return markdown
    .slice(start + `### ${heading}`.length)
    .split(/^#{2,3} /m)[0]
    .trim();
}

test("AC13 SCwhatsapp-automation-post-13 the answer on AI names fixed rules and the AI in 1 or 2 sentences, and links to the AI agent post only when it is published", () => {
  assert.deepEqual(aiAnswerFailures(body), []);
  const q = "### ¿Es lo mismo que poner una IA a contestar?\n\n";
  assert.deepEqual(
    aiAnswerFailures(
      `${q}Un mensaje sigue reglas fijas. Una IA redacta. Otra frase.`,
    ),
    ["3 sentences"],
  );
  assert.deepEqual(aiAnswerFailures(`${q}Una IA redacta cada respuesta.`), [
    "lacks the fixed rules",
  ]);
  assert.deepEqual(
    aiAnswerFailures(`${q}Un mensaje sigue reglas fijas y envía lo mismo.`),
    ["lacks the AI"],
  );
  assert.deepEqual(aiAnswerFailures("Sin pregunta."), ["no question on AI"]);
  const aiPostIsDraft = readPost(AI_POST_SLUG).data.draft === "true";
  if (aiPostIsDraft) {
    assert.ok(!body.includes(AI_POST_PATH), "the body links to a draft post");
    assert.ok(
      !(internalLinksBySource[POST_PATH] ?? []).some(
        (row) => row.path === AI_POST_PATH,
      ),
      "the related links point to a draft post",
    );
  }
});

// ---- AC6: no competition with other pages ----

/** Titles and headings that repeat an FAQ question of the service page or hold an owned search. */
export function competitionFailures({ title, headings, faqs, owned }) {
  const failures = [];
  const faq = faqs.map((q) => normaliseTerm(q));
  for (const text of [title, ...headings]) {
    const normalised = normaliseTerm(text);
    const hit = owned.find((term) => normalised.includes(term));
    if (hit) failures.push(`"${text}" targets "${hit}"`);
    if (faq.includes(normalised)) failures.push(`"${text}" repeats an FAQ`);
  }
  return failures;
}

const ownedTerms = keywordOwners
  .filter((o) => o.url !== POST_PATH)
  .map((o) => normaliseTerm(o.keyword));

test("AC6 SCwhatsapp-automation-post-14 title and headings repeat no FAQ of /automatizaciones/ and hold no owned search, and the owned list has no row for the post", () => {
  const faqs = automatizaciones.faqs.map((f) => f.q);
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
    title: "Cómo automatizar WhatsApp",
    headings: [],
    faqs,
    owned: ownedTerms,
  };
  assert.deepEqual(
    competitionFailures({
      ...base,
      title: "¿Cómo se automatizan los mensajes de WhatsApp?",
    }),
    ['"¿Cómo se automatizan los mensajes de WhatsApp?" repeats an FAQ'],
  );
  assert.ok(
    competitionFailures({ ...base, headings: ["SEO local Sevilla"] }).some(
      (f) => /targets/.test(f),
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
});

// ---- AC9: no promises, tú, and a cover with its text and credits ----

/** Forms of "usted" in a text. */
export function usted(text) {
  return normaliseTerm(plainText(text)).match(/\busted(?:es)?\b/g) ?? [];
}

test("AC9 SCwhatsapp-automation-post-15 title, description and body promise no result, saving or sale and never say usted", () => {
  for (const [label, text] of [
    ["title", data.title],
    ["description", data.description],
    ["body", body],
  ]) {
    assert.deepEqual(promiseSentences(text), [], label);
    assert.deepEqual(usted(text), [], label);
  }
  assert.equal(promiseSentences("Te garantizo más clientes.").length, 1);
  assert.equal(promiseSentences("Ahorra horas cada semana.").length, 1);
  assert.equal(promiseSentences("Así vas a vender más.").length, 1);
  assert.equal(promiseSentences("Tendrás más ventas.").length, 1);
  assert.equal(promiseSentences("No garantizo más ventas.").length, 0);
  assert.equal(promiseSentences("Nadie puede garantizarte nada.").length, 0);
  assert.deepEqual(usted("Usted puede probarlo."), ["usted"]);
  assert.deepEqual(usted("Puedes probarlo."), []);
});

test("AC9 SCwhatsapp-automation-post-16 the cover has Spanish alternative text and an entry in the credits file", () => {
  const block = read(`src/content/blog/${SLUG}.md`).match(
    /^cover:\n((?:[ \t]+.*\n?)+)/m,
  );
  assert.ok(block, "the post sets cover");
  const src = /src:\s*"([^"]+)"/.exec(block[1])?.[1];
  const alt = /alt:\s*"([^"]+)"/.exec(block[1])?.[1];
  assert.equal(src, `../../assets/blog/${SLUG}.jpg`);
  assert.ok(
    existsSync(new URL(`../src/assets/blog/${SLUG}.jpg`, import.meta.url)),
  );
  assert.ok(alt && alt.trim(), "alt is not blank");
  const words = wordCount(alt);
  assert.ok(words >= 5 && words <= 20, `alt has ${words} words`);
  assert.notEqual(alt, data.title);
  assert.doesNotMatch(alt, /^imagen de/i);
  const credits = JSON.parse(read("src/assets/blog/credits.json"));
  const entries = credits.files[`${SLUG}.jpg`];
  assert.equal(entries?.length, 1, "one credits entry");
  for (const key of ["origin", "libraryId", "source", "generatedAt"])
    assert.ok(entries[0][key], `credits.${key}`);
});

// ---- AC8: draft state / published state ----

const POST_FILE = `src/content/blog/${SLUG}.md`;
const SCANNED_ROOTS = ["src", "public"];
const IMAGE = /\.(?:jpe?g|png|webp|avif)$/i;

const filesLinkingToPost = (artifacts) =>
  filesContaining(POST_PATH, {
    roots: SCANNED_ROOTS,
    except: [POST_FILE],
    artifacts: artifacts.filter(({ path }) => !IMAGE.test(path)),
  });

test("AC8 SCwhatsapp-automation-post-17 the link scan flags any artifact that carries the post URL", () => {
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

test("AC8 SCwhatsapp-automation-post-17 while a draft, no page or list links to or lists the post", () => {
  if (!isDraft) return;
  assert.deepEqual(
    filesContaining(POST_PATH, { roots: SCANNED_ROOTS, except: [POST_FILE] }),
    [],
  );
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
    if (
      service[toPost].anchor !==
      "guía para automatizar los mensajes de WhatsApp"
    )
      failures.push("the anchor to the post is not descriptive");
    if (toPost > service.findIndex((r) => r.kind === "conversion"))
      failures.push("the link to the post comes after the contact link");
  }
  if (!markdown.includes(`](${SERVICE})`))
    failures.push("the body does not link to the service page");
  const own = (rows[POST_PATH] ?? []).map((r) => r.path);
  if (JSON.stringify(own) !== JSON.stringify([SERVICE, "/contacto/"]))
    failures.push(`related links are ${own.join(", ")}`);
  return failures;
}

test("AC4 SCwhatsapp-automation-post-18 once published, the body links to the service and the service links back before its contact link", () => {
  const good = {
    rows: {
      [SERVICE]: [
        {
          path: POST_PATH,
          anchor: "guía para automatizar los mensajes de WhatsApp",
          kind: "contextual",
        },
        { path: "/contacto/", anchor: "contacto", kind: "conversion" },
      ],
      [POST_PATH]: [{ path: SERVICE }, { path: "/contacto/" }],
    },
    body: `Mira [mis automatizaciones](${SERVICE}).`,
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

const ld = (types) =>
  `<script type="application/ld+json">${JSON.stringify({ "@graph": types.map((t) => ({ "@type": t })) })}</script>`;

test("AC7 AC8 SCwhatsapp-automation-post-19 once published, llms.txt has one line without price or promise, the sitemap lists the post and its questions are visible", () => {
  const line = `- [Cómo automatizar los mensajes de WhatsApp](${SITE}${POST_PATH}): qué puedes preparar tú y qué necesita conectarse.`;
  assert.deepEqual(llmsLineFailures(line, POST_PATH), []);
  assert.deepEqual(llmsLineFailures("nada", POST_PATH), [
    "llms.txt has no line for the post",
  ]);
  assert.deepEqual(llmsLineFailures(`${line} Desde 149 €.`, POST_PATH), [
    "the line carries a price",
  ]);
  assert.deepEqual(
    llmsLineFailures(
      `- [x](${SITE}${POST_PATH}): garantizo más ventas.`,
      POST_PATH,
    ),
    ["the line carries a promise"],
  );
  assert.deepEqual(
    structuredDataFailures(ld(["Article", "BreadcrumbList"])),
    [],
  );
  assert.deepEqual(structuredDataFailures(ld(["Article"])), [
    "lacks BreadcrumbList",
  ]);
  assert.deepEqual(
    structuredDataFailures(ld(["Article", "BreadcrumbList", "FAQPage"])),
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
  assert.deepEqual(llmsLineFailures(llms, POST_PATH), []);
  const sitemap = new URL("../dist/sitemap-0.xml", import.meta.url);
  if (existsSync(sitemap))
    assert.ok(
      readFileSync(sitemap, "utf8").includes(POST_PATH),
      "not in the sitemap",
    );
  const page = new URL(`../dist/blog/${SLUG}/index.html`, import.meta.url);
  if (existsSync(page))
    assert.deepEqual(structuredDataFailures(readFileSync(page, "utf8")), []);
});

// ---- AC11: a discarded post stays a draft ----

test("AC11 SCwhatsapp-automation-post-20 a draft whose calendar entry is gone keeps no link and no date rule", () => {
  const calendar = parseCalendar(read("seo/contenido/calendario.md"));
  const entry = calendar.entries.find((e) => e.slug === SLUG);
  if (!isDraft || entry) return; // only a discarded draft: the post stays and nothing links to it
  assert.match(read(temaPath), /^- Descartado: 2027-02-16\s*$/m);
  assert.equal(
    topicOriginProblem({
      tema: read(temaPath),
      calendar,
      ideas: [],
      post: read(POST_FILE),
    }),
    null,
  );
  assert.deepEqual(
    filesContaining(POST_PATH, { roots: SCANNED_ROOTS, except: [POST_FILE] }),
    [],
  );
  assert.ok(!llms.includes(POST_PATH));
});

test("AC11 SCwhatsapp-automation-post-20 a sample calendar without the slug (no topic, or another post in the slot) still accepts the topic once it records the drop", () => {
  const tema = read(temaPath).replace(/^- Descartado:.*\r?\n/m, "");
  const dropped = `${tema.trimEnd()}\n- Descartado: 2027-02-16\n`;
  const post = "---\ndraft: true\n---\n";
  const noTopic = {
    status: "aprobado",
    entries: [{ date: "2027-02-16", slug: null, noTopic: true }],
  };
  const taken = {
    status: "aprobado",
    entries: [{ date: "2027-02-16", slug: "otro-post" }],
  };
  for (const calendar of [noTopic, taken]) {
    assert.equal(
      topicOriginProblem({ tema: dropped, calendar, ideas: [], post }),
      null,
    );
    assert.match(
      topicOriginProblem({ tema, calendar, ideas: [], post }),
      /2027-02-16/,
      "without the recorded drop the origin fails",
    );
  }
  // the origin and the state stay as AC10 and AC1 require
  assert.match(dropped, /^- Origen: calendario 2027-02-16\s*$/m);
  assert.match(dropped, /^- Estado: aprobado automáticamente/m);
});

test("AC1 AC2 SCwhatsapp-automation-post-4 the outline and the post agree on slug, title, description and sections", () => {
  assert.match(data.pubDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(data.pubDate, "2027-02-16");
  assert.ok(data.description.length <= 160, "description fits 160 characters");
  const outline = parseOutline(read(esquemaPath));
  assert.equal(outline.slug, SLUG);
  assert.equal(outline.wordTarget, 1200);
  assert.equal(outline.h1[0], data.title);
  assert.deepEqual(
    sections(body).map((s) => s.heading),
    outline.h2,
  );
});
