import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

import {
  publishDates,
  approvalDeadlines,
  singleApprovalDeadline,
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

test("NRD-384 AC2 SCblog-calendar-4: a date that does not exist is a problem naming the date, never an exception", () => {
  for (const bad of ["2027-13-05", "2027-02-30"]) {
    const markdown = change(
      "### 2027-02-02, 10:00: sin tema",
      `### ${bad}, 10:00: sin tema`,
    );
    let found;
    assert.doesNotThrow(() => {
      found = problemsOf(markdown);
    });
    assert.ok(
      found.some((p) => p.startsWith(bad) && p.includes("not a real date")),
      `${bad} reported: ${found}`,
    );
  }
  const badDay = change("2027-01-28 | Instagram", "2027-02-30 | Instagram");
  assert.ok(
    problemsOf(badDay).some(
      (p) => p.startsWith("post-dos") && p.includes("2027-02-30"),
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

  // Owned intents of the matrix and post titles also count; the own post does not.
  const withIntents = {
    ...CONTEXT,
    intents: [{ topic: "agente de ia para empresas", url: "/ia/" }],
  };
  assert.ok(
    problemsOf(SYNTHETIC, withIntents).some(
      (p) => p.startsWith("2027-01-19") && p.includes("/ia/"),
    ),
  );
  const withTitles = {
    ...CONTEXT,
    posts: [{ slug: "otro", title: "Agente de IA para empresas: guía" }],
  };
  assert.ok(
    problemsOf(SYNTHETIC, withTitles).some(
      (p) => p.startsWith("2027-01-19") && p.includes("post title otro"),
    ),
  );
  const ownTitle = {
    ...CONTEXT,
    posts: [{ slug: "agente", title: "Agente de IA para empresas: guía" }],
  };
  assert.deepEqual(
    problemsOf(
      change(
        "- Slug: sin definir (se fija en la Aprobación 1)",
        "- Slug: agente",
      ),
      ownTitle,
    ),
    [],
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
- Aprobación única (post terminado): 2027-01-28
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

test("NRD-384 AC6 SCblog-calendar-11: a published post is in the table or has an entry", () => {
  const missing = {
    ...CONTEXT,
    publishedSlugs: ["post-uno", "post-dos", "post-tres"],
  };
  assert.ok(
    problemsOf(SYNTHETIC, missing).some(
      (p) => p.startsWith("post-tres") && p.includes("missing"),
    ),
  );
  const withEntry = change(
    "- Slug: sin definir (se fija en la Aprobación 1)",
    "- Slug: post-tres",
  );
  assert.deepEqual(problemsOf(withEntry, missing), []);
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

  const draftPiece = change(
    "(publicada) | - | - | - |",
    "(borrador) | - | - | - |",
  );
  assert.ok(
    problemsOf(draftPiece).some(
      (p) => p.startsWith("post-uno") && p.includes("publicada or programada"),
    ),
  );
  const scheduled = change(
    "(publicada) | - | - | - |",
    "(programada) | - | - | - |",
  );
  assert.deepEqual(problemsOf(scheduled), []);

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

// --------------------------------------------------------------- real files

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const CUTOFF = "2026-12-22";

const intents = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);

function realContext() {
  const topics = readdirSync(new URL("../seo/contenido", import.meta.url), {
    withFileTypes: true,
  })
    .filter(
      (d) =>
        d.isDirectory() &&
        existsSync(
          new URL(`../seo/contenido/${d.name}/tema.md`, import.meta.url),
        ),
    )
    .map((d) => {
      const text = read(`seo/contenido/${d.name}/tema.md`);
      return {
        slug: /^- Slug: (.+)$/m.exec(text)?.[1].trim() ?? d.name,
        keyword: /^- Palabra clave: (.+)$/m.exec(text)?.[1].trim(),
      };
    })
    .filter((t) => t.keyword);
  const posts = readdirSync(new URL("../src/content/blog", import.meta.url))
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const text = read(`src/content/blog/${f}`);
      return {
        slug: f.replace(/\.md$/, ""),
        title: /^title:\s*["']?(.+?)["']?\s*$/m.exec(text)?.[1],
        draft: /^draft: true$/m.test(text),
        pubDate: /^pubDate: (\d{4}-\d{2}-\d{2})/m.exec(text)?.[1],
      };
    });
  const harness = JSON.parse(read(".claude/harness.json"));
  return {
    posts,
    context: {
      owners: intents.keywordOwners,
      topics,
      intents: intents.intentMatrix,
      posts,
      publishedSlugs: posts.filter((p) => !p.draft).map((p) => p.slug),
      serviceRoutes: intents.serviceRoutes,
      monthlyQuota: harness.social.publishing.monthlyQuota,
    },
  };
}

const calendarPath = "seo/contenido/calendario.md";
const real = existsSync(new URL(`../${calendarPath}`, import.meta.url))
  ? parseCalendar(read(calendarPath))
  : parseCalendar("");
const { posts, context } = realContext();

test("NRD-384 AC1 AC2 AC3 AC4 AC9 SCblog-calendar-1 SCblog-calendar-3 SCblog-calendar-16: the real calendar has the six dates and no problems", () => {
  assert.deepEqual(
    real.entries.map((e) => `${e.date} ${e.time}`),
    publishDates("2027-01-19", 6).map((d) => `${d} 10:00`),
  );
  assert.deepEqual(calendarProblems(real, context), []);
});

test("NRD-384 AC6 SCblog-calendar-11: every published post is in the table or has an entry, and the table lists only published posts", () => {
  const published = posts.filter((p) => !p.draft).map((p) => p.slug);
  const inTable = real.published.map((r) => r.slug);
  for (const slug of published)
    assert.ok(
      inTable.includes(slug) || real.entries.some((e) => e.slug === slug),
      `${slug} is in the table or has an entry`,
    );
  for (const slug of inTable)
    assert.ok(published.includes(slug), `${slug} is a published post`);
  for (const row of real.published)
    assert.ok(["difundido", "sin difundir"].includes(row.status), row.slug);
});

test("NRD-384 NRD-517 AC8 AC10 SCblog-calendar-15: a draft with an entry is in step 4 or 5 with its approvals pending, or with the single approval at D-5", () => {
  for (const post of posts.filter((p) => p.draft)) {
    const entry = real.entries.find((e) => e.slug === post.slug);
    if (!entry) continue; // AC10: a post that falls loses its date
    assert.ok([4, 5].includes(entry.step), `${post.slug} is in step 4 or 5`);
    if (entry.singleApproval) {
      // NRD-517: a post with the single approval lists no numbered approvals.
      assert.deepEqual(entry.approvals, {}, post.slug);
      assert.equal(
        entry.singleApproval,
        singleApprovalDeadline(entry.date),
        post.slug,
      );
    } else {
      const pending = entry.step === 4 ? ["4", "5"] : ["5"];
      assert.deepEqual(Object.keys(entry.approvals), pending, post.slug);
    }
    if (!entry.story) assert.match(entry.storyText, /no tiene una historia/);
  }
});

test("NRD-384 AC8 SCblog-calendar-15: while the NRD-401 draft is a draft it has the 2027-04-06 date and only approval 5 pending", () => {
  const slug = "como-conseguir-mas-clientes-negocio-sevilla";
  const draft = posts.find((p) => p.slug === slug);
  if (!draft?.draft) return; // once published, these checks no longer apply
  const entry = real.entries.find((e) => e.date === "2027-04-06");
  assert.equal(entry.slug, slug);
  assert.equal(entry.approvals[5], "2027-04-05");
  assert.match(entry.storyText, /no tiene una historia/);
});

test("NRD-384 AC5 SCblog-calendar-10: a new post and a review go out the same day, Facebook always", () => {
  const rules = real.distributionRules;
  assert.match(
    rules,
    /Un post nuevo y una revisión de un post salen el mismo día en que aparecen en la web pública/,
  );
  assert.match(
    rules,
    /Instagram, Facebook, TikTok, X y Threads; Facebook está siempre/,
  );
});

test("NRD-384 AC5 SCblog-calendar-10: no piece goes out before the public web shows the post", () => {
  const rules = real.distributionRules;
  assert.match(
    rules,
    /Antes de programar o publicar cualquier pieza se comprueba que la URL pública del post, o su revisión, se ve en la web pública/,
  );
  assert.match(rules, /si no se ve, la pieza espera/);
});

test("NRD-384 AC5 SCblog-calendar-10: merging does not publish", () => {
  assert.match(real.distributionRules, /Fusionar en `develop` no publica/);
});

test("NRD-384 AC10 SCblog-calendar-17: a dropped post is replaced by the next one, else «sin tema», and no other date moves", () => {
  const rules = real.dropRules;
  assert.match(
    rules,
    /Ocupa el hueco el siguiente post que ya tenga sus aprobaciones/,
  );
  assert.match(rules, /la fecha queda «sin tema»/);
  assert.match(rules, /Las demás fechas no se mueven/);
});

test("NRD-384 AC7 SCblog-calendar-13: the approved calendar names its date and the chosen option B", () => {
  const text = read(calendarPath);
  assert.equal(real.status, "aprobado");
  assert.match(text, /^- Estado: aprobado \(2026-12-22\)$/m);
  assert.equal(real.decision, "elegida");
  assert.match(text, /^- Estado: elegida \(B\), por la dueña el 2026-12-22$/m);
  assert.match(text, /Opción A/);
  assert.match(text, /Opción B/);
});

test("NRD-384 AC7 SCblog-calendar-13: the TikTok table matches the computed figures", () => {
  assert.deepEqual(
    real.tiktok.map((r) => [r.month, r.base, r.add, r.move]),
    [
      ["2027-01", 17, 18, 17],
      ["2027-02", 16, 18, 16],
      ["2027-03", 18, 20, 18],
      ["2027-04", 18, 19, 18],
    ],
  );
});

test("NRD-384 SCblog-calendar-2: the README names calendario.md and the fields that change", () => {
  const readme = read("seo/contenido/README.md");
  assert.match(readme, /calendario\.md/);
  assert.match(readme, /slug/i);
  assert.match(readme, /aprobaciones pendientes/i);
});

// ------------------------------------------------- NRD-755: one approval

const NEW_ENTRY = `### 2027-02-02, 10:00: Otro
- Historia: NRD-1
- Slug: sin definir (x)
- Tema: otro
- Búsqueda principal: automatizar mensajes whatsapp
- Volumen: 20 al mes en España (Labs, medición 2026-12-12)
- Página de servicio: /inteligencia-artificial/
- Paso del pipeline: 1 (tema), sin empezar
- Aprobación única (post terminado): 2027-01-28
- Fusión: como muy tarde el 2027-02-01 a las 10:00
- Difusión: 2027-02-02 en Facebook; si a las 10:00 no se ve, espera
`;
const WITH_NEW = change(
  "### 2027-02-02, 10:00: sin tema\n\n- Motivo: no hay un tema con volumen medido\n",
  NEW_ENTRY,
);
const forEntry = (problems) =>
  problems.filter((p) => p.startsWith("2027-02-02"));

test("NRD-755 AC9 SCblog-calendar-1 SCblog-calendar-3: singleApprovalDeadline is five days before the date", () => {
  assert.equal(singleApprovalDeadline("2027-02-02"), "2027-01-28");
  assert.equal(singleApprovalDeadline("2027-02-16"), "2027-02-11");
  assert.equal(singleApprovalDeadline("2027-03-02"), "2027-02-25");
  assert.equal(singleApprovalDeadline("2027-03-16"), "2027-03-11");
  assert.equal(approvalDeadlines("2027-01-19")[5], "2027-01-18");
});

test("NRD-755 AC9 SCblog-calendar-1: an entry with only the single approval at D-5 passes and is parsed", () => {
  assert.deepEqual(forEntry(problemsOf(WITH_NEW)), []);
  const entry = parseCalendar(WITH_NEW).entries.find(
    (e) => e.date === "2027-02-02",
  );
  assert.equal(entry.singleApproval, "2027-01-28");
  assert.deepEqual(entry.approvals, {});
  const legacy = parseCalendar(WITH_NEW).entries.find(
    (e) => e.date === "2027-01-19",
  );
  assert.equal(legacy.singleApproval, null);
});

test("NRD-755 AC9 SCblog-calendar-3: a wrong last day for the single approval is reported with the date and the field", () => {
  const found = forEntry(
    problemsOf(
      change(
        "(post terminado): 2027-01-28",
        "(post terminado): 2027-01-29",
        WITH_NEW,
      ),
    ),
  );
  assert.ok(
    found.some(
      (p) => p.includes("single approval") && p.includes("2027-01-28"),
    ),
  );
});

test("NRD-755 AC9 SCblog-calendar-3: an entry that lacks the single approval or lists numbered ones is reported", () => {
  const lacks = forEntry(
    problemsOf(
      change("- Aprobación única (post terminado): 2027-01-28\n", "", WITH_NEW),
    ),
  );
  assert.ok(lacks.some((p) => p.includes("single approval")));
  const numbered = forEntry(
    problemsOf(
      change(
        "- Aprobación única (post terminado): 2027-01-28\n",
        "- Aprobación única (post terminado): 2027-01-28\n- Último día de cada aprobación pendiente:\n  - Aprobación 5 (publicación): 2027-02-01, antes de las 10:00\n",
        WITH_NEW,
      ),
    ),
  );
  assert.ok(numbered.some((p) => p.includes("numbered approvals")));
});

test("NRD-755 AC14 SCblog-calendar-5: the merge deadline stays one day before the date", () => {
  const found = forEntry(
    problemsOf(
      change(
        "el 2027-02-01 a las 10:00",
        "el 2027-01-31 a las 10:00",
        WITH_NEW,
      ),
    ),
  );
  assert.ok(found.some((p) => p.includes("merge")));
});

test("NRD-755 AC9 AC14 SCblog-calendar-2 SCblog-calendar-4: the real entries use the single approval except the two under way", () => {
  for (const entry of real.entries) {
    if (entry.noTopic) continue;
    if (["2027-01-19", "2027-04-06"].includes(entry.date)) {
      assert.equal(entry.singleApproval, null, entry.date);
      assert.deepEqual(Object.keys(entry.approvals), ["5"], entry.date);
      assert.equal(
        entry.approvals[5],
        approvalDeadlines(entry.date)[5],
        entry.date,
      );
    } else {
      assert.equal(
        entry.singleApproval,
        singleApprovalDeadline(entry.date),
        entry.date,
      );
      assert.deepEqual(entry.approvals, {}, entry.date);
    }
  }
  assert.deepEqual(
    real.entries
      .filter((e) => !e.noTopic && e.singleApproval)
      .map((e) => e.singleApproval),
    ["2027-01-28", "2027-02-11", "2027-02-25", "2027-03-11"],
  );
  assert.deepEqual(calendarProblems(real, context), []);
});

test("NRD-755 AC14 SCblog-calendar-6: the rules say that a late approval keeps the date when the merge is in time", () => {
  assert.match(
    real.rules,
    /aprobado después del último día de su aprobación conserva su fecha si se fusiona a tiempo/,
  );
});

test("NRD-517 AC10 SCchatgpt-guide-post-17: the warning of the ChatGPT guide entry uses the saved measurement, with its date and no new spend", () => {
  const entry = real.entries.find((e) => e.slug === "como-aparecer-en-chatgpt");
  if (!entry) return; // a discarded post loses its entry and this rule no longer applies
  assert.match(entry.warning, /2026-12-12/);
  assert.match(entry.warning, /medición guardada/);
  assert.match(entry.warning, /sin gasto nuevo/);
  assert.doesNotMatch(entry.warning, /se mide de nuevo/);
});
