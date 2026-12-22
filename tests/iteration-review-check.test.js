import test from "node:test";
import assert from "node:assert/strict";

import {
  reviewSections,
  pageParts,
  reviewWindow,
  pageFigures,
  expectedFigures,
  outputProblems,
  reviewDateProblems,
  pendingProblems,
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
