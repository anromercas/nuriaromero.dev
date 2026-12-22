import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

import {
  publishDates,
  approvalDeadlines,
  tiktokPieces,
  parseCalendar,
  calendarProblems,
} from "../scripts/lib/blog-calendar.mjs";

// ---------------------------------------------------------------- synthetic

const SYNTHETIC = `# Calendario de publicación del blog

- Estado: propuesta (2026-12-22), pendiente de la aprobación de la dueña

Nada se fusiona, se programa ni se publica antes de esa aprobación.

## Decisión abierta de la dueña

- Estado: abierta

| Mes     | Ritmo actual | A: añadir | B: mover |
| ------- | ------------ | --------- | -------- |
| 2027-01 | 17           | 18        | 17       |
| 2027-02 | 16           | 17        | 16       |

## Posts

### 2027-01-19, 10:00: Qué es un agente de IA

- Historia: NRD-455
- Slug: sin definir (se fija en la Aprobación 1)
- Tema: qué es un agente de IA
- Búsqueda principal: agente de ia para empresas
- Volumen: 110 al mes en España (DataForSEO Labs, medición 2026-12-12, dato 2026-11-15; \`.claude/state/seo/2026-12-12.md\`)
- Página de servicio: /inteligencia-artificial/
- Paso del pipeline: 1 (tema), sin empezar
- Último día de cada aprobación pendiente:
  - Aprobación 1 (tema): 2027-01-05
  - Aprobación 2 (esquema): 2027-01-08
  - Aprobación 3 (portada): 2027-01-11
  - Aprobación 4 (borrador): 2027-01-14
  - Aprobación 5 (publicación): 2027-01-18, antes de las 10:00
- Fusión: como muy tarde el 2027-01-18 a las 10:00, para que haya una promoción diaria antes de la fecha
- Difusión: 2027-01-19 en Instagram, Facebook, TikTok, X y Threads; si a las 10:00 el post no se ve en la web pública, espera

### 2027-02-02, 10:00: sin tema

- Motivo: no hay un tema con volumen medido

## Difusión

Un post nuevo y una revisión salen el mismo día en Instagram, Facebook, TikTok, X y Threads.

## Posts ya publicados (a 2026-12-22)

| Slug     | Estado       | Pieza que enlaza                        | Semana   | Día        | Redes                                  |
| -------- | ------------ | --------------------------------------- | -------- | ---------- | -------------------------------------- |
| post-uno | difundido | \`2026-12-04-carrusel-uno\` (publicada) | - | - | - |
| post-dos | sin difundir | - | 2027-W04 | 2027-01-28 | Instagram, Facebook, TikTok, X, Threads |

## Si un post se cae

Ocupa el hueco el siguiente post con sus aprobaciones; sin ninguno, «sin tema»; las demás fechas no se mueven.
`;

const CONTEXT = {
  owners: [
    { keyword: "seo local sevilla", url: "/seo-local-sevilla/" },
    { keyword: "que es geo", url: "/blog/que-es-geo/" },
  ],
  topics: [
    { slug: "post-uno", keyword: "diferencia entre seo y sem" },
    { slug: "post-dos", keyword: "precio seo mensual" },
  ],
  publishedSlugs: ["post-uno", "post-dos"],
  serviceRoutes: ["/inteligencia-artificial/", "/seo-local-sevilla/"],
  monthlyQuota: 20,
};

const problemsOf = (markdown, context = CONTEXT) =>
  calendarProblems(parseCalendar(markdown), context);
const change = (from, to, markdown = SYNTHETIC) => {
  assert.ok(markdown.includes(from), `fixture has «${from}»`);
  return markdown.replace(from, to);
};

test("NRD-384 AC1 SCblog-calendar-1: publishDates returns the first and third Tuesdays", () => {
  assert.deepEqual(publishDates("2027-01-19", 6), [
    "2027-01-19",
    "2027-02-02",
    "2027-02-16",
    "2027-03-02",
    "2027-03-16",
    "2027-04-06",
  ]);
  assert.deepEqual(publishDates("2027-01-20", 1), ["2027-02-02"]);
});

test("NRD-384 AC2 AC9 SCblog-calendar-3 SCblog-calendar-16: approvalDeadlines counts back from the date", () => {
  assert.deepEqual(approvalDeadlines("2027-01-19"), {
    1: "2027-01-05",
    2: "2027-01-08",
    3: "2027-01-11",
    4: "2027-01-14",
    5: "2027-01-18",
  });
  assert.deepEqual(approvalDeadlines("2027-04-06"), {
    1: "2027-03-23",
    2: "2027-03-26",
    3: "2027-03-29",
    4: "2027-04-01",
    5: "2027-04-05",
  });
});

test("NRD-384 AC7 SCblog-calendar-13: tiktokPieces gives the four rows of the table", () => {
  const dates = publishDates("2027-01-19", 6);
  const rows = ["2027-01", "2027-02", "2027-03", "2027-04"].map((month) => {
    const { base, add, move } = tiktokPieces(month, dates);
    return [month, base, add, move];
  });
  assert.deepEqual(rows, [
    ["2027-01", 17, 18, 17],
    ["2027-02", 16, 18, 16],
    ["2027-03", 18, 20, 18],
    ["2027-04", 18, 19, 18],
  ]);
});

test("NRD-384 AC2 SCblog-calendar-4: a valid calendar has no problems and each broken field names the date", () => {
  assert.deepEqual(problemsOf(SYNTHETIC), []);

  const lines = [
    "- Tema: qué es un agente de IA\n",
    "- Historia: NRD-455\n",
    "- Búsqueda principal: agente de ia para empresas\n",
    "- Página de servicio: /inteligencia-artificial/\n",
    "- Paso del pipeline: 1 (tema), sin empezar\n",
    "- Fusión: como muy tarde el 2027-01-18 a las 10:00, para que haya una promoción diaria antes de la fecha\n",
  ];
  for (const line of lines) {
    const found = problemsOf(change(line, ""));
    assert.ok(
      found.some((p) => p.startsWith("2027-01-19")),
      `missing «${line.trim()}» is reported with the date: ${found}`,
    );
  }

  assert.ok(
    problemsOf(
      change(
        "Página de servicio: /inteligencia-artificial/",
        "Página de servicio: /blog/",
      ),
    ).some((p) => p.startsWith("2027-01-19") && p.includes("service page")),
  );
  assert.ok(
    problemsOf(
      change(
        "Aprobación 2 (esquema): 2027-01-08",
        "Aprobación 2 (esquema): 2027-01-09",
      ),
    ).some((p) => p.startsWith("2027-01-19") && p.includes("approval 2")),
  );
  assert.ok(
    problemsOf(change("  - Aprobación 3 (portada): 2027-01-11\n", "")).some(
      (p) => p.startsWith("2027-01-19") && p.includes("approval 3"),
    ),
  );
});

test("NRD-384 AC3 SCblog-calendar-5 SCblog-calendar-6: a volume needs source and date; «sin tema» carries neither search nor volume", () => {
  assert.ok(
    problemsOf(
      change(", medición 2026-12-12, dato 2026-11-15", ", dato 2026-11-15"),
    ).some((p) => p.startsWith("2027-01-19") && p.includes("measurement date")),
  );
  assert.ok(
    problemsOf(
      change("(DataForSEO Labs, medición 2026-12-12", "(, medición 2026-12-12"),
    ).some((p) => p.startsWith("2027-01-19") && p.includes("source")),
  );
  assert.deepEqual(problemsOf(SYNTHETIC), []);
  const withSearch = change(
    "- Motivo: no hay un tema con volumen medido",
    "- Motivo: x\n- Búsqueda principal: como crear una web\n",
  );
  assert.ok(problemsOf(withSearch).some((p) => p.startsWith("2027-02-02")));
  const withVolume = change(
    "- Motivo: no hay un tema con volumen medido",
    "- Motivo: x\n- Volumen: 50 al mes en España (Labs, medición 2026-12-12)\n",
  );
  assert.ok(problemsOf(withVolume).some((p) => p.startsWith("2027-02-02")));
});

test("NRD-384 AC4 SCblog-calendar-7 SCblog-calendar-8: a repeated search fails, the own slug passes", () => {
  const fromOwner = change(
    "Búsqueda principal: agente de ia para empresas",
    "Búsqueda principal: seo local sevilla precios",
  );
  const found = problemsOf(fromOwner);
  assert.ok(
    found.some(
      (p) => p.startsWith("2027-01-19") && p.includes("/seo-local-sevilla/"),
    ),
  );

  const fromPost = change(
    "Búsqueda principal: agente de ia para empresas",
    "Búsqueda principal: precio seo mensual hoy",
  );
  assert.ok(
    problemsOf(fromPost).some(
      (p) => p.startsWith("2027-01-19") && p.includes("post-dos"),
    ),
  );

  // The same search with the entry's own slug passes.
  const own = change(
    "- Slug: sin definir (se fija en la Aprobación 1)",
    "- Slug: post-dos",
    fromPost,
  );
  assert.deepEqual(problemsOf(own), []);

  // Another entry.
  const twoEntries = change(
    "### 2027-02-02, 10:00: sin tema\n\n- Motivo: no hay un tema con volumen medido\n",
    `### 2027-02-02, 10:00: Otro
- Historia: NRD-1
- Slug: sin definir (x)
- Tema: otro
- Búsqueda principal: agente de ia para empresas pequenas
- Volumen: 20 al mes en España (Labs, medición 2026-12-12)
- Página de servicio: /inteligencia-artificial/
- Paso del pipeline: 1 (tema), sin empezar
- Último día de cada aprobación pendiente:
  - Aprobación 1 (tema): 2027-01-19
  - Aprobación 2 (esquema): 2027-01-22
  - Aprobación 3 (portada): 2027-01-25
  - Aprobación 4 (borrador): 2027-01-28
  - Aprobación 5 (publicación): 2027-02-01, antes de las 10:00
- Fusión: como muy tarde el 2027-02-01 a las 10:00
- Difusión: 2027-02-02 en Facebook; si a las 10:00 no se ve, espera
`,
  );
  const found2 = problemsOf(twoEntries);
  assert.ok(
    found2.some(
      (p) => p.startsWith("2027-01-19") && p.includes("entry 2027-02-02"),
    ),
  );
  assert.ok(
    found2.some(
      (p) => p.startsWith("2027-02-02") && p.includes("entry 2027-01-19"),
    ),
  );
});

test("NRD-384 AC5 AC6 SCblog-calendar-9 SCblog-calendar-12: distribution and the table of published posts", () => {
  assert.ok(
    problemsOf(
      change(
        "en Instagram, Facebook, TikTok, X y Threads;",
        "en Instagram, TikTok, X y Threads;",
      ),
    ).some((p) => p.startsWith("2027-01-19") && p.includes("Facebook")),
  );
  assert.ok(
    problemsOf(change("- Difusión: 2027-01-19", "- Difusión: 2027-01-20")).some(
      (p) => p.startsWith("2027-01-19") && p.includes("distribution date"),
    ),
  );

  const row = (week, day, networks) =>
    `| post-dos | sin difundir | - | ${week} | ${day} | ${networks} |`;
  const original = row(
    "2027-W04",
    "2027-01-28",
    "Instagram, Facebook, TikTok, X, Threads",
  );
  const swap = (replacement) => change(original, replacement);
  const full = "Instagram, Facebook, TikTok, X, Threads";
  assert.ok(
    problemsOf(swap(row("-", "2027-01-28", full))).some(
      (p) => p.startsWith("post-dos") && p.includes("week"),
    ),
  );
  assert.ok(
    problemsOf(swap(row("2027-W04", "2027-02-05", full))).some(
      (p) => p.startsWith("post-dos") && p.includes("not in week"),
    ),
  );
  assert.ok(
    problemsOf(swap(row("2027-W03", "2027-01-19", full))).some(
      (p) => p.startsWith("post-dos") && p.includes("date of a new post"),
    ),
  );
  assert.ok(
    problemsOf(swap(row("2027-W04", "2027-01-28", "Instagram, TikTok"))).some(
      (p) => p.startsWith("post-dos") && p.includes("Facebook"),
    ),
  );

  const noPiece = change("| `2026-12-04-carrusel-uno` (publicada) |", "| - |");
  assert.ok(
    problemsOf(noPiece).some(
      (p) => p.startsWith("post-uno") && p.includes("piece"),
    ),
  );
});

test("NRD-384 AC7 SCblog-calendar-14: approval needs the decision closed; the TikTok figures match and respect the limit", () => {
  const approved = change(
    "- Estado: propuesta (2026-12-22), pendiente de la aprobación de la dueña",
    "- Estado: aprobado (2027-01-02)",
  );
  assert.ok(
    problemsOf(approved).some((p) => p.includes("decision is still open")),
  );
  assert.deepEqual(
    problemsOf(change("- Estado: abierta", "- Estado: elegida (B)", approved)),
    [],
  );

  assert.ok(
    problemsOf(
      change(
        "| 2027-01 | 17           | 18        | 17       |",
        "| 2027-01 | 17           | 19        | 17       |",
      ),
    ).some((p) => p.startsWith("2027-01") && p.includes("add")),
  );
  assert.ok(
    problemsOf(SYNTHETIC, { ...CONTEXT, monthlyQuota: 17 }).some(
      (p) => p.startsWith("2027-01") && p.includes("limit of 17"),
    ),
  );
});
