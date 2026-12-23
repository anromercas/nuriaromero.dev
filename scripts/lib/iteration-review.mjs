// iteration-review.mjs - pure checks of an iteration review of docs/seo-audit/measurement-seo.md
// against the saved output of scripts/seo-review-window.mjs (NRD-563). No I/O: every *Problems
// function returns a list of problems in Spanish (empty = fine), each starting with the review
// date and, for a page, its URL.

const HEADING =
  /^## Línea base (\d{4}-\d{2}-\d{2}) \(revisión de iteración\)\s*$/;
const DATE = /\d{4}-\d{2}-\d{2}/g;
const LABELS = ["Qué se medirá:", "Fuente:", "Por qué está pendiente:"];
const QUEUE_ID = /\b[A-Z][A-Z0-9]*-\d+-\d{8}-\d+\b/g;

/** @param {string} markdown @returns {{ date: string, body: string }[]} */
export function reviewSections(markdown) {
  const sections = [];
  const parts = markdown.split(/^(?=## )/m);
  for (const part of parts) {
    const match = HEADING.exec(part.split("\n", 1)[0]);
    if (match) sections.push({ date: match[1], body: part });
  }
  return sections;
}

const PAGE_HEADING = /^### `(\/(?:[a-z0-9-]+\/)*)`[ \t]*$/;

/** Parts of a review that start with a line of exactly three "#" (with or without a space). */
function headingParts(body) {
  return body.split(/^(?=###(?!#))/m).filter((t) => /^###(?!#)/.test(t));
}

/** @param {string} body @returns {{ url: string, text: string }[]} */
export function pageParts(body) {
  return headingParts(body)
    .map((text) => ({ text, match: PAGE_HEADING.exec(text.split("\n", 1)[0]) }))
    .filter((p) => p.match)
    .map((p) => ({ url: p.match[1], text: p.text }));
}

/** No readable page, or a third-level heading that is not a page address (AC3, AC9). */
export function pageProblems(section) {
  const problems = [];
  for (const text of headingParts(section.body)) {
    const heading = text.split("\n", 1)[0].trimEnd();
    if (!PAGE_HEADING.test(heading))
      problems.push(
        `${section.date}: el título «${heading}» no es la dirección de una página (### \`/ruta/\`)`,
      );
  }
  if (pageParts(section.body).length === 0)
    problems.push(`${section.date}: no se ha comprobado ninguna página`);
  return problems;
}

/** @param {string} body */
export function reviewWindow(body) {
  const m =
    /^\*\*Ventana de Search Console:\*\* (\d{4}-\d{2}-\d{2}) a (\d{4}-\d{2}-\d{2}) \(último día con datos finales: (\d{4}-\d{2}-\d{2})\)\. Ventana pedida: (\d+) días\. Días con datos devueltos: (\d+)\./m.exec(
      body,
    );
  if (!m) return null;
  return {
    from: m[1],
    to: m[2],
    lastFinalDay: m[3],
    requestedDays: Number(m[4]),
    daysReturned: Number(m[5]),
  };
}

function figuresFrom(m) {
  return {
    kind: "figures",
    impressions: m[1],
    clicks: m[2],
    ctr: m[3],
    position: m[4],
  };
}

const FIGURES =
  "(\\d+) impresi(?:ón|ones), (\\d+) clics?, CTR (\\d+(?:,\\d+)?) %, posición (\\d+(?:,\\d+)?)";

/**
 * Review-window figures of the "Search Console, 28 días" line of a page.
 * @param {string} text
 * @param {{ from: string, to: string } | null} window
 */
export function pageFigures(text, window) {
  const line = /^- \*\*Search Console, 28 días:\*\* (.*)$/m.exec(text);
  if (!line) return null;
  const content = line[1];
  const review = new RegExp(`revisión ${FIGURES}`).exec(content);
  if (review) return figuresFrom(review);
  if (window) {
    const own = new RegExp(
      `ventana ${window.from} a ${window.to}, ${FIGURES}`,
    ).exec(content);
    if (own) return figuresFrom(own);
    // Half-written figures of the review's own window are unreadable, not "no figures".
    if (content.includes(`ventana ${window.from} a ${window.to}, `)) {
      const after = content.split(`ventana ${window.from} a ${window.to}, `)[1];
      if (/^\d/.test(after)) return null;
    }
  }
  if (/revisión \d/.test(content)) return null;
  if (/revisión sin impresiones/.test(content)) return { kind: "none" };
  if (/sin línea base ni captura/.test(content)) return { kind: "uncaptured" };
  return null;
}

/** Position with one decimal and CTR with up to two, decimal comma, from integers. */
export function expectedFigures(page) {
  if (!page || !(page.impressions > 0)) return { kind: "none" };
  const tenths = Math.round(Math.round(page.position * 100) / 10);
  const ctr = Math.round(page.ctr * 100) / 100;
  return {
    kind: "figures",
    impressions: String(page.impressions),
    clicks: String(page.clicks),
    ctr: String(ctr).replace(".", ","),
    position: `${Math.trunc(tenths / 10)},${tenths % 10}`,
  };
}

const METRICS = [
  ["impressions", "impresiones"],
  ["clicks", "clics"],
  ["ctr", "CTR"],
  ["position", "posición"],
];

/** Window, returned days and per-page figures against the saved output (AC1, AC2). */
export function outputProblems(section, output) {
  const problems = [];
  const at = section.date;
  const window = reviewWindow(section.body);
  if (!window) {
    problems.push(`${at} ventana: no se puede leer la línea de la ventana`);
  } else {
    const pairs = [
      ["inicio de la ventana", window.from, output.window?.from],
      ["fin de la ventana", window.to, output.window?.to],
      [
        "último día con datos finales",
        window.lastFinalDay,
        output.lastFinalDay,
      ],
      ["ventana pedida (días)", window.requestedDays, output.requestedDays],
      ["días con datos devueltos", window.daysReturned, output.daysReturned],
    ];
    for (const [name, doc, saved] of pairs) {
      if (doc !== saved)
        problems.push(
          `${at} ventana: ${name} ${doc} en el documento, ${saved} en la salida guardada`,
        );
    }
  }

  for (const { url, text } of pageParts(section.body)) {
    const found = pageFigures(text, window);
    if (!found) {
      problems.push(
        `${at} ${url}: no se puede leer la línea «Search Console, 28 días»`,
      );
      continue;
    }
    if (found.kind === "uncaptured") continue;
    const page = output.pages?.[url];
    const expected = expectedFigures(page);
    if (found.kind === "none" && expected.kind === "figures") {
      problems.push(
        `${at} ${url}: el documento dice «sin impresiones», la salida guardada tiene ${expected.impressions} impresiones`,
      );
    } else if (found.kind === "figures" && expected.kind === "none") {
      problems.push(
        `${at} ${url}: el documento da cifras (${found.impressions} impresiones), la salida guardada no tiene impresiones`,
      );
    } else if (found.kind === "figures") {
      for (const [key, name] of METRICS) {
        if (found[key] !== expected[key])
          problems.push(
            `${at} ${url}: ${name} ${found[key]} en el documento, ${expected[key]} en la salida guardada`,
          );
      }
    }
  }
  return problems;
}

function addDays(date, n) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000)
    .toISOString()
    .slice(0, 10);
}

/** Pages kept for "cambio en ventana" are reviewed 28 days after the latest cited promotion (AC6). */
export function reviewDateProblems(section) {
  const problems = [];
  for (const { url, text } of pageParts(section.body)) {
    if (!/Decisión:\*\* mantener, motivo «cambio en ventana»/.test(text))
      continue;
    const at = `${section.date} ${url}`;
    const promo = /^- \*\*Promoción que mide la ventana:\*\* (.*)$/m.exec(text);
    const dates = promo ? (promo[1].match(DATE) ?? []) : [];
    const review = /revisar a partir del (\d{4}-\d{2}-\d{2})/.exec(text);
    if (dates.length === 0) {
      problems.push(`${at}: la línea de promoción no tiene ninguna fecha`);
      continue;
    }
    if (!review) {
      problems.push(`${at}: falta «revisar a partir del AAAA-MM-DD»`);
      continue;
    }
    const last = dates.reduce((a, b) => (a > b ? a : b));
    const expected = addDays(last, 28);
    if (review[1] !== expected)
      problems.push(
        `${at}: revisar a partir del ${review[1]}, debe ser ${expected} (28 días después de la promoción del ${last})`,
      );
  }
  return problems;
}

/** Pending measurements say what, source and why, and no local queue id is cited (AC3). */
export function pendingProblems(section) {
  const problems = [];
  const entries = section.body.matchAll(
    /^- \*\*Pendiente: ([^*]*?)\*\*(.*(?:\n(?![-#\n]).*)*)/gm,
  );
  for (const [, name, rest] of entries) {
    const label = name.replace(/\.$/, "");
    const positions = LABELS.map((l) => rest.indexOf(l));
    LABELS.forEach((l, i) => {
      if (positions[i] === -1) {
        problems.push(`${section.date} pendiente «${label}»: falta «${l}»`);
        return;
      }
      const start = positions[i] + l.length;
      const next = positions.filter((p) => p > positions[i]);
      const end = next.length ? Math.min(...next) : rest.length;
      if (!/[\p{L}\p{N}]/u.test(rest.slice(start, end)))
        problems.push(
          `${section.date} pendiente «${label}»: «${l}» está vacío`,
        );
    });
  }
  for (const id of new Set(section.body.match(QUEUE_ID) ?? []))
    problems.push(
      `${section.date}: cita el identificador de la cola local ${id}`,
    );
  return problems;
}

const normalize = (text) =>
  text.replace(/\.$/, "").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Reasons to keep a page and admitted «Pendiente:» entries per measurement line, read from the
 * routine `## Revisión de iteración` of the document (NRD-658 D1, D2).
 * @param {string} markdown
 * @returns {{ reasons: string[], pending: Map<string, string[]> }}
 */
export function reviewRules(markdown) {
  const start = markdown.search(/^## Revisión de iteración\s*$/m);
  const rest = start === -1 ? "" : markdown.slice(start + 1);
  const next = rest.search(/^## /m);
  const routine = next === -1 ? rest : rest.slice(0, next);
  const reasons = [...routine.matchAll(/^- «([^»]+)»:/gm)].map((m) => m[1]);
  const pending = new Map();
  const table =
    /^\| Línea de la página\s*\| Entradas «Pendiente:» que valen\s*\|[ \t]*\n((?:\|.*\n?)*)/m.exec(
      routine,
    );
  if (table) {
    for (const row of table[1].split("\n")) {
      const cells = row
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim());
      if (cells.length !== 2 || /^-+$/.test(cells[0])) continue;
      pending.set(cells[0], cells[1].split(";").map(normalize).filter(Boolean));
    }
  }
  return { reasons, pending };
}

const DECISIONS = ["mantener", "ajustar", "escalar"];

/**
 * Every page has exactly one decision; «mantener» needs a reason of the routine (AC1, AC2).
 * @param {{ date: string, body: string }} section
 * @param {{ reasons: string[] }} rules
 */
export function decisionProblems(section, rules) {
  const problems = [];
  for (const { url, text } of pageParts(section.body)) {
    const at = `${section.date} ${url}`;
    const lines = [...text.matchAll(/^- \*\*Decisión:\*\* (.*)$/gm)].map(
      (m) => m[1],
    );
    if (lines.length === 0) {
      problems.push(`${at}: falta la decisión (mantener, ajustar o escalar)`);
      continue;
    }
    if (lines.length > 1) {
      problems.push(
        `${at}: tiene ${lines.length} líneas de decisión y debe tener una`,
      );
      continue;
    }
    const value = lines[0];
    const word = DECISIONS.find((d) => new RegExp(`^${d}\\b`).test(value));
    if (!word) {
      problems.push(
        `${at}: la decisión «${value}» no es mantener, ajustar o escalar`,
      );
      continue;
    }
    if (word !== "mantener") continue;
    const reason = /^mantener, motivo «([^»]*)»/.exec(value);
    const listed = rules.reasons.map((r) => `«${r}»`).join(", ");
    if (!reason || !rules.reasons.includes(reason[1]))
      problems.push(
        `${at}: «mantener» sin un motivo admitido${reason ? ` («${reason[1]}»)` : ""}. Motivos admitidos: ${listed}`,
      );
  }
  return problems;
}

const HUECO = /\bHuecos?(?:\*\*)?:/i;
const UNCHECKED_LABELS =
  /^(?:Decisión|Promoción que mide la ventana|Corrección.*)$/;

/**
 * «Hueco:» is not used, and a line that gives its measurement as pending needs one of the
 * «Pendiente:» entries the routine admits for it (AC4, AC5).
 * @param {{ date: string, body: string }} section
 * @param {{ pending: Map<string, string[]> }} rules
 */
export function pendingLineProblems(section, rules) {
  const problems = [];
  if (HUECO.test(section.body))
    problems.push(
      `${section.date}: «Hueco:» no se comprueba; anótalo como «Pendiente:» con qué se medirá, la fuente y el motivo`,
    );
  const entries = new Set(
    [...section.body.matchAll(/^- \*\*Pendiente: ([^*]*?)\*\*/gm)].map((m) =>
      normalize(m[1]),
    ),
  );
  for (const { url, text } of pageParts(section.body)) {
    const at = `${section.date} ${url}`;
    for (const bullet of text
      .split(/^(?=- )/m)
      .filter((b) => b.startsWith("- "))) {
      if (/^- \*\*Pendiente: /.test(bullet)) continue;
      if (!/\bpendientes?\b/i.test(bullet)) continue;
      const label = /^- \*\*([^*]+?):\*\*/.exec(bullet)?.[1];
      if (label === undefined) {
        problems.push(
          `${at}: una línea dice «pendiente» y no tiene etiqueta «**Línea:**»`,
        );
        continue;
      }
      if (UNCHECKED_LABELS.test(label)) continue;
      const admitted = rules.pending.get(label);
      if (!admitted) {
        problems.push(
          `${at}: «${label}» está pendiente y no figura en la tabla de mediciones de la rutina`,
        );
      } else if (!admitted.some((entry) => entries.has(entry))) {
        problems.push(
          `${at}: «${label}» está pendiente y la revisión no tiene ninguna de estas entradas «Pendiente:»: ${admitted.join("; ")}`,
        );
      }
    }
  }
  return problems;
}
