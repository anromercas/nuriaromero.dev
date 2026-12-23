import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
  reviewSections,
  pageParts,
  reviewWindow,
  pageFigures,
  expectedFigures,
  outputProblems,
  reviewDateProblems,
  pendingProblems,
  reviewRules,
  pageProblems,
  decisionProblems,
  pendingLineProblems,
} from "../scripts/lib/iteration-review.mjs";

const WINDOW = { from: "2026-11-14", to: "2026-12-11" };

function windowLine(days = 28) {
  return `**Ventana de Search Console:** ${WINDOW.from} a ${WINDOW.to} (último día con datos finales: ${WINDOW.to}). Ventana pedida: 28 días. Días con datos devueltos: ${days}.`;
}

function section({ days = 28, pages = [] } = {}) {
  const body = [
    "## Línea base 2026-12-14 (revisión de iteración)",
    "",
    windowLine(days),
    "",
    ...pages.map(
      ({ url, sc, promo, decision }) =>
        `### \`${url}\`\n\n- **Search Console, 28 días:** ${sc}\n- **Promoción que mide la ventana:** ${promo ?? "2026-12-09 (x)"}; 5 días.\n- **Decisión:** ${decision ?? "mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-06"}.\n`,
    ),
  ].join("\n");
  const [parsed] = reviewSections(body);
  return parsed;
}

const OUTPUT = {
  requestedDays: 28,
  lastFinalDay: WINDOW.to,
  window: WINDOW,
  daysReturned: 28,
  pages: {
    "/a/": { clicks: 2, impressions: 41, ctr: 4.88, position: 16.02 },
    "/b/": { clicks: 0, impressions: 35, ctr: 0, position: 14.15 },
    "/c/": { clicks: 0, impressions: 0, ctr: null, position: 0 },
  },
};

const A_OK =
  "línea base 29 impresiones; revisión 41 impresiones, 2 clics, CTR 4,88 %, posición 16,0";

test("NRD-563 AC1 SCseo-iteration-review-1: returned days, window and last final day must equal the saved output", () => {
  const bad = outputProblems(section({ days: 27 }), OUTPUT);
  assert.equal(bad.length, 1);
  assert.match(bad[0], /27/);
  assert.match(bad[0], /28/);
  assert.match(bad[0], /^2026-12-14 /);

  assert.deepEqual(outputProblems(section(), OUTPUT), []);

  const otherWindow = {
    ...OUTPUT,
    window: { from: "2026-11-13", to: "2026-12-10" },
  };
  assert.ok(outputProblems(section(), otherWindow).length >= 1);
  const otherLast = { ...OUTPUT, lastFinalDay: "2026-12-10" };
  assert.ok(outputProblems(section(), otherLast).length >= 1);

  assert.deepEqual(reviewWindow(section().body), {
    from: WINDOW.from,
    to: WINDOW.to,
    lastFinalDay: WINDOW.to,
    requestedDays: 28,
    daysReturned: 28,
  });
});

test("NRD-563 AC2 SCseo-iteration-review-2: a changed figure names the page, the metric and both values", () => {
  const cases = [
    [
      "impresiones",
      "revisión 42 impresiones, 2 clics, CTR 4,88 %, posición 16,0",
      "42",
      "41",
    ],
    [
      "clics",
      "revisión 41 impresiones, 3 clics, CTR 4,88 %, posición 16,0",
      "3",
      "2",
    ],
    [
      "CTR",
      "revisión 41 impresiones, 2 clics, CTR 4,9 %, posición 16,0",
      "4,9",
      "4,88",
    ],
    [
      "posición",
      "revisión 41 impresiones, 2 clics, CTR 4,88 %, posición 16,1",
      "16,1",
      "16,0",
    ],
  ];
  for (const [metric, sc, doc, saved] of cases) {
    const problems = outputProblems(
      section({ pages: [{ url: "/a/", sc }] }),
      OUTPUT,
    );
    assert.equal(problems.length, 1, metric);
    assert.match(problems[0], /^2026-12-14 \/a\/: /);
    assert.ok(problems[0].includes(metric), problems[0]);
    assert.ok(
      problems[0].includes(doc) && problems[0].includes(saved),
      problems[0],
    );
  }

  // The "ventana" form of pages without a baseline.
  const ventana = (impr) =>
    `N/D: sin línea base. Primera captura: ventana ${WINDOW.from} a ${WINDOW.to}, ${impr} impresiones, 0 clics, CTR 0 %, posición 14,2; ventana previa 0`;
  assert.deepEqual(
    outputProblems(
      section({ pages: [{ url: "/b/", sc: ventana(35) }] }),
      OUTPUT,
    ).length,
    0,
  );
  const wrong = outputProblems(
    section({ pages: [{ url: "/b/", sc: ventana(36) }] }),
    OUTPUT,
  );
  assert.equal(wrong.length, 1);
  assert.match(wrong[0], /^2026-12-14 \/b\/: impresiones 36 .*35/);

  // Rounding: 16.02 -> 16,0, 14.15 -> 14,2, CTR 4.88 -> 4,88 and not 4,9.
  assert.deepEqual(expectedFigures(OUTPUT.pages["/a/"]), {
    kind: "figures",
    impressions: "41",
    clicks: "2",
    ctr: "4,88",
    position: "16,0",
  });
  assert.equal(expectedFigures(OUTPUT.pages["/b/"]).position, "14,2");
  assert.equal(expectedFigures(OUTPUT.pages["/b/"]).ctr, "0");
  assert.deepEqual(
    outputProblems(section({ pages: [{ url: "/a/", sc: A_OK }] }), OUTPUT),
    [],
  );

  // Singulars and unreadable lines.
  assert.deepEqual(
    pageFigures(
      "- **Search Console, 28 días:** revisión 1 impresión, 1 clic, CTR 100 %, posición 3,0",
      WINDOW,
    ),
    {
      kind: "figures",
      impressions: "1",
      clicks: "1",
      ctr: "100",
      position: "3,0",
    },
  );
  const unreadable = outputProblems(
    section({ pages: [{ url: "/a/", sc: "cifras por ahí" }] }),
    OUTPUT,
  );
  assert.equal(unreadable.length, 1);
  assert.match(unreadable[0], /^2026-12-14 \/a\//);
});

test("NRD-563 AC2 SCseo-iteration-review-3: pages without impressions read 'sin impresiones' and nothing else", () => {
  const none =
    "línea base sin impresiones en la ventana; ventana previa y revisión sin impresiones devueltas por la instantánea.";
  for (const url of ["/c/", "/missing/"]) {
    assert.deepEqual(
      outputProblems(section({ pages: [{ url, sc: none }] }), OUTPUT),
      [],
      url,
    );
    const withFigures = outputProblems(
      section({ pages: [{ url, sc: A_OK }] }),
      OUTPUT,
    );
    assert.equal(withFigures.length, 1, url);
    assert.match(withFigures[0], new RegExp(`^2026-12-14 ${url}: `));
  }
  assert.deepEqual(expectedFigures(undefined), { kind: "none" });

  const against35 = outputProblems(
    section({ pages: [{ url: "/b/", sc: none }] }),
    OUTPUT,
  );
  assert.equal(against35.length, 1);
  assert.match(against35[0], /^2026-12-14 \/b\/: .*35/);
});

test("NRD-563 AC2 SCseo-iteration-review-4: 'sin línea base ni captura' is not compared", () => {
  const sc =
    "N/D: sin línea base ni captura; el post se publica el 2026-12-20.";
  assert.deepEqual(
    pageFigures(`- **Search Console, 28 días:** ${sc}`, WINDOW),
    {
      kind: "uncaptured",
    },
  );
  for (const url of ["/b/", "/missing/"]) {
    assert.deepEqual(
      outputProblems(section({ pages: [{ url, sc }] }), OUTPUT),
      [],
    );
  }
});

test("NRD-563 AC6 SCseo-iteration-review-6: review date is 28 days after the latest cited promotion", () => {
  const page = (promo, decision) => ({
    url: "/a/",
    sc: A_OK,
    promo,
    decision,
  });
  const wrong = reviewDateProblems(
    section({
      pages: [
        page(
          "2026-12-10 (fb91103); antes, 2026-12-09 (e94d19d)",
          "mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-06",
        ),
      ],
    }),
  );
  assert.equal(wrong.length, 1);
  assert.match(wrong[0], /^2026-12-14 \/a\//);
  assert.match(wrong[0], /2027-01-07/);
  assert.match(wrong[0], /2027-01-06/);

  assert.deepEqual(
    reviewDateProblems(
      section({
        pages: [
          page(
            "2026-12-09 (a); 2026-12-10 (b)",
            "mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-07",
          ),
        ],
      }),
    ),
    [],
  );

  const missing = reviewDateProblems(
    section({
      pages: [page("2026-12-10 (b)", "mantener, motivo «cambio en ventana»")],
    }),
  );
  assert.equal(missing.length, 1);
  assert.match(missing[0], /^2026-12-14 \/a\//);

  const noPromo = reviewDateProblems(
    section({
      pages: [
        page(
          "sin fecha",
          "mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-07",
        ),
      ],
    }),
  );
  assert.equal(noPromo.length, 1);

  // A page kept for another reason is ignored.
  assert.deepEqual(
    reviewDateProblems(
      section({ pages: [page("2026-12-10", "mantener, motivo «otro»")] }),
    ),
    [],
  );
  assert.equal(
    pageParts(section({ pages: [page("x", "y")] }).body)[0].url,
    "/a/",
  );
});

test("NRD-563 AC3 SCseo-iteration-review-8: pending entries need what, source and why, and no local queue ids", () => {
  const entry = (text) => ({
    date: "2026-12-14",
    body: `## Línea base 2026-12-14 (revisión de iteración)\n\n${text}\n`,
  });
  const good =
    "- **Pendiente: citas.** Qué se medirá: las citas. Fuente: DataForSEO. Por qué está pendiente: sin presupuesto.";
  assert.deepEqual(pendingProblems(entry(good)), []);

  for (const label of [
    "Qué se medirá:",
    "Fuente:",
    "Por qué está pendiente:",
  ]) {
    const missing = good.replace(label, "Otra cosa:");
    assert.equal(pendingProblems(entry(missing)).length, 1, label);
    assert.ok(pendingProblems(entry(missing))[0].includes(label));
  }
  const empty = good.replace("Fuente: DataForSEO.", "Fuente:");
  assert.equal(pendingProblems(entry(empty)).length, 1);

  const withId = pendingProblems(
    entry(`${good}\n- **Otra:** lectura encolada (NRD-78-20261214-1).`),
  );
  assert.equal(withId.length, 1);
  assert.match(withId[0], /NRD-78-20261214-1/);
});

// ---- Real document (task 1.2) ----

const doc = await readFile(
  new URL("../docs/seo-audit/measurement-seo.md", import.meta.url),
  "utf8",
);
const sections = reviewSections(doc);
const review = sections.find((s) => s.date === "2026-12-14");

async function savedOutput(date) {
  const url = new URL(
    `../docs/seo-audit/iteration-review-${date}.json`,
    import.meta.url,
  );
  return JSON.parse(await readFile(url, "utf8"));
}

test("NRD-563 AC1 AC2 SCseo-iteration-review-1 SCseo-iteration-review-2: every review matches its saved script output", async () => {
  assert.ok(review, "falta la revisión 2026-12-14");
  for (const s of sections) {
    const output = await savedOutput(s.date);
    assert.deepEqual(outputProblems(s, output), [], s.date);
  }
  const output = await savedOutput("2026-12-14");
  assert.equal(output.window.from, "2026-11-14");
  assert.equal(output.window.to, "2026-12-11");
});

test("NRD-563 AC3 AC6 SCseo-iteration-review-6 SCseo-iteration-review-8: review dates and pending entries of every review are sound", () => {
  assert.ok(sections.length > 0);
  for (const s of sections) {
    assert.deepEqual(reviewDateProblems(s), [], s.date);
    assert.deepEqual(pendingProblems(s), [], s.date);
  }
});

test("NRD-563 AC5 SCseo-iteration-review-9: GA4 contacts are recorded and only the AI citations stay pending", () => {
  const body = review.body;
  const bullet = body.match(/^- \*\*Contactos de GA4\*\*.*$/m);
  assert.ok(bullet, "falta el apartado «Contactos de GA4»");
  const text = bullet[0];
  assert.match(text, /13 eventos de 3 usuarios/);
  assert.match(text, /leída el 2026-12-20/);
  assert.match(text, /no se pueden separar las reservas/);
  const counts = {
    "/": 4,
    "/diseno-web-sevilla/": 3,
    "/sobre-mi/": 3,
    "/contacto/": 2,
    "/seo-local-sevilla/": 1,
  };
  let total = 0;
  for (const [url, n] of Object.entries(counts)) {
    assert.ok(text.includes(`\`${url}\` ${n}`), `${url} ${n}`);
    total += n;
  }
  assert.equal(total, 13);

  const expectedLine = {
    "/": /\*\*Contactos GA4:\*\* 4 eventos de 1 usuario /,
    "/diseno-web-sevilla/": /\*\*Contactos GA4:\*\* 3 eventos de 1 usuario /,
    "/seo-local-sevilla/": /\*\*Contactos GA4:\*\* 1 evento de 1 usuario /,
  };
  for (const { url, text: part } of pageParts(body)) {
    if (url === "/blog/precio-seo-local-sevilla/") {
      assert.match(part, /\*\*Reservas GA4:\*\* N\/D/);
      continue;
    }
    assert.match(
      part,
      expectedLine[url] ?? /\*\*Contactos GA4:\*\* ningún evento /,
      url,
    );
    assert.match(part, /\*\*Citas en IA:\*\* pendientes;/, url);
  }

  const pending = [...body.matchAll(/^- \*\*Pendiente: ([^*]+)\*\*/gm)].map(
    (m) => m[1],
  );
  assert.deepEqual(pending, [
    "citas en el AI Overview de Google.",
    "citas en ChatGPT y Perplexity.",
  ]);
  assert.doesNotMatch(body, /credenciales/i);
});

test("NRD-563 AC4 SCseo-iteration-review-7: the price post cites its production date and a review 28 days later", () => {
  const post = pageParts(review.body).find(
    (p) => p.url === "/blog/precio-seo-local-sevilla/",
  );
  assert.ok(post);
  assert.match(
    post.text,
    /^- \*\*Promoción que mide la ventana:\*\* 2026-12-20/m,
  );
  assert.match(post.text, /revisar a partir del 2027-01-17/);
  assert.match(
    review.body,
    /precio-seo-local-sevilla\/`, se publicó el 2026-12-20/,
  );
});

test("NRD-563 AC7 SCseo-iteration-review-5: the comparison with the saved output is dated and records any correction", () => {
  const line = review.body.match(
    /^\*\*Contraste con la salida guardada \((\d{4}-\d{2}-\d{2})\):\*\*.*$/m,
  );
  assert.ok(line, "falta la línea de contraste con la salida guardada");
  assert.match(line[0], /iteration-review-2026-12-14\.json/);
  assert.match(line[0], /--today 2026-12-11/);
  const corrections = [
    ...review.body.matchAll(
      /^- \*\*Corrección \d{4}-\d{2}-\d{2}:\*\* .*antes, .*$/gm,
    ),
  ];
  if (/ninguna cifra cambia/.test(line[0])) {
    assert.doesNotMatch(review.body, /Corrección \d{4}-\d{2}-\d{2}/);
  } else {
    assert.match(line[0], /cifras corregidas en su página\.$/);
    assert.ok(corrections.length >= 1);
  }
});

// ---- Pages and decisions (NRD-658, task 1.2) ----

const RULES = reviewRules(doc);

function raw(...lines) {
  return {
    date: "2026-12-14",
    body: [
      "## Línea base 2026-12-14 (revisión de iteración)",
      "",
      ...lines,
    ].join("\n"),
  };
}

function decisionOf(value) {
  return raw("### `/a/`", "", `- **Decisión:** ${value}`, "");
}

test("NRD-658 AC1 SCseo-iteration-review-12: a page needs exactly one decision of mantener, ajustar or escalar", () => {
  for (const bad of ["observar.", "Mantener, motivo «sin empeorar»."]) {
    const problems = decisionProblems(decisionOf(bad), RULES);
    assert.equal(problems.length, 1, bad);
    assert.match(problems[0], /^2026-12-14 \/a\/: /);
  }
  const none = decisionProblems(
    raw("### `/a/`", "", "- **Otro:** x", ""),
    RULES,
  );
  assert.equal(none.length, 1);
  assert.match(none[0], /^2026-12-14 \/a\/: falta la decisión/);

  const two = decisionProblems(
    raw(
      "### `/a/`",
      "",
      "- **Decisión:** ajustar.",
      "- **Decisión:** escalar.",
      "",
    ),
    RULES,
  );
  assert.equal(two.length, 1);

  assert.deepEqual(
    decisionProblems(decisionOf("ajustar, nueva historia."), RULES),
    [],
  );
  assert.deepEqual(decisionProblems(decisionOf("escalar al PO."), RULES), []);
});

test("NRD-658 AC2 SCseo-iteration-review-13: mantener needs a reason listed in the routine", () => {
  for (const bad of [
    "mantener.",
    "mantener por prudencia.",
    "mantener, motivo «prudencia».",
  ]) {
    const problems = decisionProblems(decisionOf(bad), RULES);
    assert.equal(problems.length, 1, bad);
    assert.match(problems[0], /\/a\//);
    for (const reason of RULES.reasons) assert.ok(problems[0].includes(reason));
  }
  for (const reason of RULES.reasons)
    assert.deepEqual(
      decisionProblems(decisionOf(`mantener, motivo «${reason}».`), RULES),
      [],
      reason,
    );

  const noDate = raw(
    "### `/a/`",
    "",
    "- **Promoción que mide la ventana:** 2026-12-09 (x); 5 días.",
    "- **Decisión:** mantener, motivo «cambio en ventana».",
    "",
  );
  assert.equal(reviewDateProblems(noDate).length, 1);
});

test("NRD-658 AC3 SCseo-iteration-review-15: a review without readable pages checked no page", () => {
  const problems = pageProblems(raw("Texto sin páginas.", ""));
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^2026-12-14: no se ha comprobado ninguna página/);
});

test("NRD-658 AC9 SCseo-iteration-review-16: a third-level heading must be a page address in backticks", () => {
  const bads = ["### /a/", "### `a/`", "### `/a`", "###`/a/`", "### Notas"];
  for (const heading of bads) {
    const problems = pageProblems(raw("### `/ok/`", "", heading, ""));
    assert.equal(problems.length, 1, heading);
    assert.match(problems[0], /^2026-12-14: /);
    assert.ok(problems[0].includes(heading), heading);
  }
  assert.deepEqual(
    pageProblems(raw("### `/`", "", "### `/blog/x-1/`", "")),
    [],
  );
});

test("NRD-658 AC8 SCseo-iteration-review-14: every review of the document has readable pages and decisions", () => {
  assert.ok(sections.length > 0);
  for (const s of sections) {
    assert.deepEqual(pageProblems(s), [], s.date);
    assert.deepEqual(decisionProblems(s, RULES), [], s.date);
  }
});

// ---- Figures first, Hueco and pending lines (NRD-658, task 1.3) ----

const FIG = "41 impresiones, 2 clics, CTR 4,88 %, posición 16,0";
const FIG_BAD = "41 impresiones, 2 clics, CTR 4,88 %, posición 17,0";

function one(sc) {
  return section({ pages: [{ url: "/a/", sc }] });
}

test("NRD-658 AC6 SCseo-iteration-review-7: figures are compared even when an expression without figures is also written", () => {
  const lines = [
    (f) => `revisión ${f}; revisión sin impresiones en otra ventana`,
    (f) => `sin línea base ni captura de la previa; revisión ${f}`,
    (f) => `revisión ${f}; sin línea base ni captura`,
    (f) =>
      `ventana ${WINDOW.from} a ${WINDOW.to}, ${f}; revisión sin impresiones`,
    (f) =>
      `sin línea base ni captura; ventana ${WINDOW.from} a ${WINDOW.to}, ${f}`,
  ];
  for (const build of lines) {
    assert.deepEqual(outputProblems(one(build(FIG)), OUTPUT), [], build(FIG));
    const bad = outputProblems(one(build(FIG_BAD)), OUTPUT);
    assert.equal(bad.length, 1, build(FIG_BAD));
    assert.match(bad[0], /posición 17,0 en el documento, 16,0/);
  }
  const half = outputProblems(
    one("revisión 41 impresiones; sin línea base ni captura"),
    OUTPUT,
  );
  assert.equal(half.length, 1);
  assert.match(half[0], /^2026-12-14 \/a\/: no se puede leer/);
});

test("NRD-658 AC6 SCseo-iteration-review-5 SCseo-iteration-review-4: without figures both expressions behave as before", () => {
  assert.deepEqual(
    pageFigures(
      "- **Search Console, 28 días:** revisión sin impresiones",
      WINDOW,
    ),
    { kind: "none" },
  );
  assert.deepEqual(
    pageFigures(
      "- **Search Console, 28 días:** sin línea base ni captura",
      WINDOW,
    ),
    { kind: "uncaptured" },
  );
});

test("NRD-658 AC4 SCseo-iteration-review-10: «Hueco:» fails and asks for «Pendiente:»", () => {
  for (const line of [
    "- **Hueco:** x",
    "Hueco: x",
    "- **Reservas GA4:** Hueco: x",
    "- **Reservas GA4:** N/D. Hueco: x",
    "- **Hueco**: x",
    "* Hueco: x",
  ]) {
    const problems = pendingLineProblems(raw("### `/a/`", "", line, ""), RULES);
    assert.equal(problems.length, 1, line);
    assert.match(problems[0], /^2026-12-14: «Hueco:»/);
    assert.match(problems[0], /«Pendiente:»/);
  }
  assert.deepEqual(
    pendingLineProblems(
      raw("**Contactos y huecos de toda la revisión:**", "", "### `/a/`", ""),
      RULES,
    ),
    [],
  );
});

test("NRD-658 AC5 SCseo-iteration-review-11: a «Pendiente:» entry after a page heading is not a pending line without label", () => {
  const entry =
    "- **Pendiente: citas en ChatGPT y Perplexity.** Qué se medirá: x. Fuente: y. Por qué está pendiente: z.";
  assert.deepEqual(
    pendingLineProblems(raw("### `/a/`", "", entry, ""), RULES),
    [],
  );
});

test("NRD-658 AC6 SCseo-iteration-review-4: half-written figures of the own window cannot be read", () => {
  assert.equal(
    pageFigures(
      `- **Search Console, 28 días:** ventana ${WINDOW.from} a ${WINDOW.to}, 41 impresiones; sin línea base ni captura`,
      WINDOW,
    ),
    null,
  );
  const half = outputProblems(
    one(
      `ventana ${WINDOW.from} a ${WINDOW.to}, 41 impresiones; sin línea base ni captura`,
    ),
    OUTPUT,
  );
  assert.equal(half.length, 1);
  assert.match(half[0], /no se puede leer/);
});

test("NRD-658 AC5 SCseo-iteration-review-11: a pending line needs one of the entries the routine admits", () => {
  const entry = (name) =>
    `- **Pendiente: ${name}.** Qué se medirá: x. Fuente: y. Por qué está pendiente: z.`;
  const page = (line) => ["### `/a/`", "", line, ""];
  const citas = "- **Citas en IA:** pendientes; ver el resumen.";

  for (const name of [
    "citas en el AI Overview de Google",
    "citas en ChatGPT y Perplexity",
  ])
    assert.deepEqual(
      pendingLineProblems(raw(entry(name), "", ...page(citas)), RULES),
      [],
      name,
    );

  const none = pendingLineProblems(raw(...page(citas)), RULES);
  assert.equal(none.length, 1);
  assert.match(none[0], /^2026-12-14 \/a\/: «Citas en IA»/);

  const other = pendingLineProblems(
    raw(
      entry("citas en el AI Overview de Google"),
      "",
      ...page("- **Cosa rara:** pendiente."),
    ),
    RULES,
  );
  assert.equal(other.length, 1);
  assert.match(other[0], /«Cosa rara»/);

  const unlabeled = pendingLineProblems(
    raw(...page("- Algo pendiente.")),
    RULES,
  );
  assert.equal(unlabeled.length, 1);

  assert.deepEqual(
    pendingLineProblems(
      raw(
        ...page(
          "- **Decisión:** mantener, motivo «historia abierta»; pendiente de la historia.",
        ),
      ),
      RULES,
    ),
    [],
  );
  assert.deepEqual(
    pendingLineProblems(
      raw(...page("- **Posiciones seguidas:** sin posición.")),
      RULES,
    ),
    [],
  );
});

test("NRD-658 AC8 SCseo-iteration-review-14: every review of the document has no Hueco and admitted pending entries", () => {
  for (const s of sections)
    assert.deepEqual(pendingLineProblems(s, RULES), [], s.date);
});
