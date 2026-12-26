import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  addedLinks,
  buildNotice,
  demandFor,
  diffProblem,
  missingSources,
  parseNotes,
  parseSources,
} from "../scripts/lib/approval-notice.mjs";
import { latestNotice } from "../scripts/lib/publish-approval.mjs";

const CLI = resolve("scripts/blog-approval-notice.mjs");
const SLUG = "post-de-prueba";
const POST = `src/content/blog/${SLUG}.md`;
const COVER = `src/assets/blog/${SLUG}.jpg`;
const HEAD40 = "a".repeat(40);

const TABLE = `| Dato o afirmación | Fuente | Abierta el | Resultado | Nota |
| --- | --- | --- | --- | --- |
| El 46 % usa móvil | https://example.com/estudio | 2026-12-26 | respalda | |
| Cifra sin enlace | informe interno | 2026-12-26 | no comprobada | No se pudo abrir el informe |
`;

// ------------------------------------------------------------- pure parts

test("AC5 SCblog-approval-notice-3 parseSources reads the rows of the table", () => {
  const { rows, problems } = parseSources(TABLE);
  assert.deepEqual(problems, []);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], {
    claim: "El 46 % usa móvil",
    source: "https://example.com/estudio",
    date: "2026-12-26",
    result: "respalda",
    note: "",
  });
  assert.equal(rows[1].result, "no comprobada");
  assert.equal(rows[1].note, "No se pudo abrir el informe");
});

test("AC5 SCblog-approval-notice-4 a row without a date or with another result is a problem that names it", () => {
  const bad =
    parseSources(`${TABLE}| Otra cifra | https://example.com/b | | respalda | |
| Más | https://example.com/c | 2026-12-26 | quizá | |
`);
  assert.equal(bad.problems.length, 2);
  assert.match(bad.problems[0], /Otra cifra/);
  assert.match(bad.problems[1], /Más/);
});

test("AC5 SCblog-approval-notice-4 missingSources names every added external link without a row", () => {
  const { rows } = parseSources(TABLE);
  assert.deepEqual(
    missingSources(
      [
        "https://example.com/estudio",
        "https://nuevo.example.org/x",
        "https://nuriaromero.dev/contacto/",
      ],
      rows,
    ),
    ["https://nuevo.example.org/x"],
  );
});

test("AC7 SCblog-approval-notice-5 parseNotes reads the two sections", () => {
  assert.deepEqual(
    parseNotes(
      "## Otras páginas\nsrc/pages/a.astro: enlace\n\n## Qué ha cambiado\nSe corrigió X\n",
    ),
    { others: "src/pages/a.astro: enlace", changes: "Se corrigió X" },
  );
  assert.deepEqual(parseNotes(""), { others: "", changes: "" });
});

const input = (extra = {}) => ({
  head: HEAD40,
  repo: "owner/repo",
  post: {
    slug: SLUG,
    title: "Post de prueba",
    pubDate: "2027-01-19",
    body: `Texto del post.\n\n![gráfico](../../assets/blog/${SLUG}-g.svg)\n`,
  },
  cover: { path: COVER, alt: "Una maceta sobre el mostrador" },
  sources: { ...parseSources(TABLE), required: true },
  otherPages: [],
  notes: { others: "", changes: "" },
  shots: { "movil.jpg": true, "escritorio.jpg": true },
  demand: "la demanda se sostiene: pico mensual 90 (medición del 2026-12-12).",
  revision: false,
  previous: null,
  ...extra,
});

test("AC4 AC15 SCblog-approval-notice-1 a complete notice has the marker and every part", () => {
  const { body, problems } = buildNotice(input());
  assert.deepEqual(problems, []);
  assert.equal(body.split("\n")[0], `<!-- post-approval head=${HEAD40} -->`);
  for (const part of [
    "Post de prueba",
    "2027-01-19",
    "Texto del post.",
    "Una maceta sobre el mostrador",
    "El 46 % usa móvil",
    "No se ha podido comprobar",
    "No se pudo abrir el informe",
    "la demanda se sostiene",
    "publish-approved",
    "responde a este comentario",
  ])
    assert.ok(body.includes(part), part);
  const raw = `https://raw.githubusercontent.com/owner/repo/${HEAD40}/`;
  assert.ok(body.includes(`${raw}${COVER}`));
  assert.ok(body.includes(`${raw}seo/contenido/${SLUG}/capturas/movil.jpg`));
  assert.ok(
    body.includes(`${raw}seo/contenido/${SLUG}/capturas/escritorio.jpg`),
  );
  // a relative image of the post points to the same commit
  assert.ok(body.includes(`${raw}src/assets/blog/${SLUG}-g.svg`));
  // the unchecked claim is not among the checked ones
  const checked = body.slice(
    body.indexOf("Fuentes comprobadas"),
    body.indexOf("No se ha podido comprobar"),
  );
  assert.ok(!checked.includes("Cifra sin enlace"));
});

test("AC4 SCblog-approval-notice-1 the marker of a built notice is read by the guard", () => {
  const { body } = buildNotice(input());
  assert.deepEqual(
    latestNotice([
      {
        body,
        author_association: "OWNER",
        created_at: "2026-12-26T10:00:00Z",
        updated_at: "2026-12-26T10:00:00Z",
      },
    ]),
    { head: HEAD40, at: "2026-12-26T10:00:00Z" },
  );
});

test("AC4 SCblog-approval-notice-2 a missing screenshot, an unexplained page, no alt or a comment over the limit is a problem", () => {
  const shot = buildNotice(
    input({ shots: { "movil.jpg": true, "escritorio.jpg": false } }),
  );
  assert.ok(shot.problems.some((p) => p.includes("escritorio.jpg")));
  const page = buildNotice(input({ otherPages: ["src/pages/a.astro"] }));
  assert.ok(page.problems.some((p) => p.includes("src/pages/a.astro")));
  const explained = buildNotice(
    input({
      otherPages: ["src/pages/a.astro"],
      notes: { others: "src/pages/a.astro: enlace nuevo al post", changes: "" },
    }),
  );
  assert.deepEqual(explained.problems, []);
  assert.ok(explained.body.includes("src/pages/a.astro"));
  const big = buildNotice(
    input({ post: { ...input().post, body: "x".repeat(70000) } }),
  );
  assert.ok(big.problems.some((p) => /65536/.test(p)));
  const noAlt = buildNotice(input({ cover: { path: COVER, alt: "" } }));
  assert.ok(noAlt.problems.some((p) => /alt/.test(p)));
});

test("AC5 SCblog-approval-notice-4 source problems and a required but missing table are problems", () => {
  const bad = buildNotice(
    input({
      sources: { rows: [], problems: ["row X has no date"], required: true },
    }),
  );
  assert.ok(bad.problems.includes("row X has no date"));
  const none = buildNotice(
    input({ sources: { rows: [], problems: [], required: true } }),
  );
  assert.ok(none.problems.some((p) => /fuentes\.md/.test(p)));
  const notNeeded = buildNotice(
    input({ sources: { rows: [], problems: [], required: false } }),
  );
  assert.deepEqual(notNeeded.problems, []);
  assert.match(notNeeded.body, /sin enlaces externos nuevos/);
});

test("AC7 SCblog-approval-notice-5 a second notice says what changed and needs the explanation", () => {
  const previous = {
    head: "b".repeat(40),
    at: "2026-12-26T09:00:00Z",
    changedFiles: [POST],
  };
  const without = buildNotice(input({ previous }));
  assert.ok(without.problems.some((p) => /Qué ha cambiado/.test(p)));
  const ok = buildNotice(
    input({
      previous,
      notes: { others: "", changes: "Se corrigió la cifra del 46 %" },
    }),
  );
  assert.deepEqual(ok.problems, []);
  assert.match(ok.body, /Qué ha cambiado desde el aviso anterior/);
  assert.ok(ok.body.includes("Se corrigió la cifra del 46 %"));
  assert.ok(ok.body.includes(POST));
  assert.doesNotMatch(
    buildNotice(input()).body,
    /Qué ha cambiado desde el aviso anterior/,
  );
});

test("AC12 SCblog-approval-notice-7 the notice repeats the demand line, and a post without it is a problem unless it is a revision", () => {
  const weak =
    "la demanda no se sostiene, el volumen sale de un solo mes: pico mensual 1600, media del resto 57, volumen 170 (medición del 2026-12-12).";
  assert.ok(buildNotice(input({ demand: weak })).body.includes(weak));
  const nodata =
    "no hay datos mensuales para comprobar la demanda (medición del 2026-12-12).";
  assert.ok(
    buildNotice(input({ demand: nodata })).body.includes(
      "no hay datos mensuales",
    ),
  );
  assert.ok(
    buildNotice(input({ demand: null })).problems.some((p) =>
      /Aviso de demanda/.test(p),
    ),
  );
  assert.deepEqual(
    buildNotice(input({ demand: null, revision: true })).problems,
    [],
  );
});

// -------------------------------------------------------------------- CLI

function sh(cwd, ...args) {
  const r = spawnSync(
    "git",
    ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args],
    { cwd, encoding: "utf8" },
  );
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}

const FRONT = (pub, draft = false) => `---
title: "Post de prueba"
description: "Descripción"
pubDate: ${pub}
cover:
  src: "../../assets/blog/${SLUG}.jpg"
  alt: "Una maceta sobre el mostrador"${draft ? "\ndraft: true" : ""}
---

Texto del post con un [enlace](https://example.com/estudio).
`;

const FAKE_GH = `#!/usr/bin/env node
const fs = require("fs");
const dir = process.env.GH_FIXTURES;
const args = process.argv.slice(2);
fs.appendFileSync(dir + "/calls.log", args.join(" ") + "\\n");
if (args[0] === "pr") {
  process.stdout.write(JSON.stringify({ headRefOid: process.env.GH_HEAD, url: "https://github.com/owner/repo/pull/7" }));
} else if (args[0] === "api" && args[1].endsWith("/comments")) {
  process.stdout.write(fs.readFileSync(dir + "/comments.json", "utf8"));
} else { console.error("gh: unexpected " + args.join(" ")); process.exit(1); }
`;

const DEMAND =
  "- Aviso de demanda: la demanda se sostiene: pico mensual 90 (medición del 2026-12-12).\n";

function setup({
  fuentes = TABLE,
  tema = DEMAND,
  withShots = true,
  draftOnMain = false,
} = {}) {
  const root = mkdtempSync(join(tmpdir(), "notice-"));
  sh(root, "init", "-q", "-b", "main");
  mkdirSync(join(root, "src/pages"), { recursive: true });
  writeFileSync(join(root, "src/pages/a.astro"), "a\n");
  if (draftOnMain) {
    // The first PR already merged the post as a draft (ADR 0024, D4).
    mkdirSync(join(root, "src/content/blog"), { recursive: true });
    mkdirSync(join(root, "src/assets/blog"), { recursive: true });
    writeFileSync(join(root, POST), FRONT("2027-01-19", true));
    writeFileSync(join(root, COVER), "cover");
  }
  sh(root, "add", "-A");
  sh(root, "commit", "-q", "-m", "base");
  sh(root, "checkout", "-q", "-b", "feature");
  mkdirSync(join(root, "src/content/blog"), { recursive: true });
  mkdirSync(join(root, "src/assets/blog"), { recursive: true });
  mkdirSync(join(root, `seo/contenido/${SLUG}/capturas`), { recursive: true });
  writeFileSync(join(root, POST), FRONT("2027-01-19"));
  writeFileSync(join(root, COVER), "cover");
  writeFileSync(
    join(root, `seo/contenido/${SLUG}/tema.md`),
    `# Tema\n\n- Slug: ${SLUG}\n${tema}- Estado: aprobado automáticamente (2026-12-26)\n`,
  );
  if (fuentes !== null)
    writeFileSync(join(root, `seo/contenido/${SLUG}/fuentes.md`), fuentes);
  if (withShots) {
    writeFileSync(join(root, `seo/contenido/${SLUG}/capturas/movil.jpg`), "m");
    writeFileSync(
      join(root, `seo/contenido/${SLUG}/capturas/escritorio.jpg`),
      "e",
    );
  }
  sh(root, "add", "-A");
  sh(root, "commit", "-q", "-m", "post");
  return { root, head: sh(root, "rev-parse", "HEAD") };
}

function run(
  root,
  head,
  { notes = "", comments = [], extra = [], prHead = head } = {},
) {
  const fx = mkdtempSync(join(tmpdir(), "notice-gh-"));
  try {
    writeFileSync(join(fx, "gh"), FAKE_GH);
    chmodSync(join(fx, "gh"), 0o755);
    writeFileSync(join(fx, "comments.json"), JSON.stringify(comments));
    const notesFile = join(fx, "notes.md");
    writeFileSync(notesFile, notes);
    const out = join(fx, "aviso.md");
    const r = spawnSync(
      process.execPath,
      [
        CLI,
        "--slug",
        SLUG,
        "--pr",
        "7",
        "--root",
        root,
        "--base",
        "main",
        "--notes",
        notesFile,
        "--out",
        out,
        ...extra,
      ],
      {
        encoding: "utf8",
        env: {
          ...process.env,
          PATH: `${fx}:${process.env.PATH}`,
          GH_FIXTURES: fx,
          GH_HEAD: prHead,
        },
      },
    );
    const calls = existsSync(join(fx, "calls.log"))
      ? readFileSync(join(fx, "calls.log"), "utf8")
      : "";
    return {
      ...r,
      out: existsSync(out) ? readFileSync(out, "utf8") : null,
      calls,
    };
  } finally {
    rmSync(fx, { recursive: true, force: true });
  }
}

const cleanup = (...roots) =>
  roots.forEach((root) => rmSync(root, { recursive: true, force: true }));

test("AC4 AC15 SCblog-approval-notice-1 the command writes the notice of a finished post and touches nothing on GitHub", () => {
  const { root, head } = setup();
  try {
    const r = run(root, head);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.out.startsWith(`<!-- post-approval head=${head} -->\n`));
    assert.ok(r.out.includes("Texto del post con un"));
    assert.ok(
      r.out.includes(
        `https://raw.githubusercontent.com/owner/repo/${head}/seo/contenido/${SLUG}/capturas/movil.jpg`,
      ),
    );
    assert.ok(r.out.includes("la demanda se sostiene"));
    assert.ok(!/labels|--add-label|pr comment|pr edit/.test(r.calls), r.calls);
  } finally {
    cleanup(root);
  }
});

test("AC4 SCblog-approval-notice-2 the command exits 1 and writes nothing when a screenshot is missing or the commit is not the head of the PR", () => {
  const noShots = setup({ withShots: false });
  const stale = setup();
  try {
    const a = run(noShots.root, noShots.head);
    assert.equal(a.status, 1);
    assert.match(a.stderr, /movil\.jpg/);
    assert.equal(a.out, null);
    const b = run(stale.root, stale.head, { prHead: "c".repeat(40) });
    assert.equal(b.status, 1);
    assert.match(b.stderr, /head of the PR/);
    assert.equal(b.out, null);
  } finally {
    cleanup(noShots.root, stale.root);
  }
});

test("AC5 SCblog-approval-notice-4 an added external link with no row in fuentes.md exits 1 naming the link", () => {
  const other = setup({
    fuentes: TABLE.replace(
      "https://example.com/estudio",
      "https://otra.example.org/x",
    ),
  });
  const none = setup({ fuentes: null });
  try {
    const r = run(other.root, other.head);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /https:\/\/example\.com\/estudio/);
    assert.equal(r.out, null);
    const n = run(none.root, none.head);
    assert.equal(n.status, 1);
    assert.match(n.stderr, /https:\/\/example\.com\/estudio/);
  } finally {
    cleanup(other.root, none.root);
  }
});

test("AC4 SCblog-approval-notice-2 a changed page that the notes do not explain exits 1; with the note it passes", () => {
  const { root } = setup();
  try {
    writeFileSync(join(root, "src/pages/a.astro"), "a changed\n");
    sh(root, "commit", "-q", "-am", "link");
    const head = sh(root, "rev-parse", "HEAD");
    const bad = run(root, head);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /src\/pages\/a\.astro/);
    const ok = run(root, head, {
      notes: "## Otras páginas\n\nsrc/pages/a.astro: enlace al post nuevo\n",
    });
    assert.equal(ok.status, 0, ok.stderr);
    assert.ok(ok.out.includes("src/pages/a.astro"));
  } finally {
    cleanup(root);
  }
});

test("AC7 SCblog-approval-notice-5 a PR that already has a notice gets what changed, and without the explanation exits 1", () => {
  const { root, head: first } = setup();
  try {
    writeFileSync(join(root, POST), FRONT("2027-01-19") + "\nPárrafo nuevo.\n");
    sh(root, "commit", "-q", "-am", "changes asked");
    const head = sh(root, "rev-parse", "HEAD");
    const comments = [
      {
        body: `<!-- post-approval head=${first} -->\nAviso`,
        author_association: "OWNER",
        created_at: "2026-12-26T10:00:00Z",
        updated_at: "2026-12-26T10:00:00Z",
      },
    ];
    const bad = run(root, head, { comments });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /Qué ha cambiado/);
    assert.equal(bad.out, null);
    const ok = run(root, head, {
      comments,
      notes: "## Qué ha cambiado\n\nSe añadió un párrafo\n",
    });
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.out, /Qué ha cambiado desde el aviso anterior/);
    assert.ok(ok.out.includes("Se añadió un párrafo"));
    assert.ok(ok.out.includes(POST));
  } finally {
    cleanup(root);
  }
});

test("AC12 SCblog-approval-notice-7 a topic without the demand line exits 1 unless it is a revision", () => {
  const plain = setup({ tema: "" });
  const rev = setup({ tema: "- Modo: revisión (publicado el 2026-07-07)\n" });
  try {
    const a = run(plain.root, plain.head);
    assert.equal(a.status, 1);
    assert.match(a.stderr, /Aviso de demanda/);
    const b = run(rev.root, rev.head);
    assert.equal(b.status, 0, b.stderr);
  } finally {
    cleanup(plain.root, rev.root);
  }
});

test("AC4 the command refuses an output file outside the temp folder with exit 2", () => {
  const { root, head } = setup();
  const outside = join(process.cwd(), "aviso-no-escribir.md");
  try {
    const r = run(root, head, { extra: ["--out", outside] });
    assert.equal(r.status, 2);
    assert.equal(existsSync(outside), false);
  } finally {
    cleanup(root);
  }
});

// ------------------------------------------------ NRD-761 security review

test("AC5 missingSources compares normalized URLs, not substrings", () => {
  const rows = parseSources(TABLE).rows;
  assert.deepEqual(
    missingSources(["https://example.com/estudio-falso"], rows),
    ["https://example.com/estudio-falso"],
  );
  assert.deepEqual(
    missingSources(
      ["https://example.com/estudio/", "HTTPS://EXAMPLE.com/estudio"],
      rows,
    ),
    ["https://example.com/estudio/"],
  );
  const protocolRelative = parseSources(
    "| a | b |\n| - | - |\n| x | //example.org/p y https://example.net/q | 2026-12-26 | respalda | |\n",
  );
  assert.deepEqual(
    missingSources(
      [
        "https://example.org/p",
        "https://example.net/q",
        "https://example.net/r",
      ],
      [{ ...protocolRelative.rows[0] }],
    ),
    ["https://example.net/r"],
  );
});

test("AC5 addedLinks reads only added lines after the first hunk header", () => {
  const diff = [
    "diff --git a/p.md b/p.md",
    "--- a/p.md",
    "+++ b/p.md",
    "@@ -1,0 +2,3 @@",
    "+texto https://a.example.org/uno.",
    "++++ https://b.example.org/dos",
    "-https://old.example.org/x",
    " https://context.example.org/x",
    "+[x](//c.example.org/tres)",
  ].join("\n");
  assert.deepEqual(addedLinks(diff).sort(), [
    "https://a.example.org/uno",
    "https://b.example.org/dos",
    "https://c.example.org/tres",
  ]);
});

test("AC4 the post is last, in a fence longer than any backtick run, and fields cannot inject markup", () => {
  const evil =
    "x\n```\n</details>\n<!-- post-approval head=" +
    "f".repeat(40) +
    " -->\n````\n<script>y</script>";
  const { body } = buildNotice(
    input({
      post: {
        ...input().post,
        title: "T <details><summary>x</summary>",
        body: evil,
      },
      cover: { path: COVER, alt: "a <b>alt</b> ![x](y)" },
    }),
  );
  const open = body.indexOf("`````");
  assert.ok(open > 0, "a fence of five backticks");
  const outside = body.slice(0, open);
  assert.ok(body.trimEnd().endsWith("`````"));
  assert.ok(
    !/<(?!!-- post-approval)/.test(
      outside.replace(/^<!-- post-approval[^\n]*\n/, ""),
    ),
    outside,
  );
  assert.ok(outside.includes("&lt;details&gt;"));
  assert.ok(body.slice(open).includes("<script>y</script>"));
  // the generated sections come before the post
  assert.ok(outside.includes("publish-approved"));
  assert.equal((outside.match(/^<!-- post-approval/gm) ?? []).length, 1);
});

test("AC4 a file whose name only starts with the slug is another page, and a referenced asset is not", () => {
  const { root } = setup();
  try {
    writeFileSync(join(root, "src/assets/blog/post-de-prueba-otro.jpg"), "x");
    sh(root, "add", "-A");
    sh(root, "commit", "-q", "-m", "another asset");
    const head = sh(root, "rev-parse", "HEAD");
    const bad = run(root, head);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /post-de-prueba-otro\.jpg/);
    // referenced by the post: it belongs to the post
    writeFileSync(
      join(root, POST),
      FRONT("2027-01-19") +
        "\n![x](../../assets/blog/post-de-prueba-otro.jpg)\n",
    );
    sh(root, "commit", "-q", "-am", "use it");
    const ok = run(root, sh(root, "rev-parse", "HEAD"));
    assert.equal(ok.status, 0, ok.stderr);
  } finally {
    cleanup(root);
  }
});

test("AC4 the notice describes the committed files, not the working tree", () => {
  const { root, head } = setup();
  try {
    writeFileSync(
      join(root, POST),
      FRONT("2027-01-19") + "\nTEXTO NO COMMITEADO\n",
    );
    const r = run(root, head);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!r.out.includes("TEXTO NO COMMITEADO"));
    assert.ok(r.out.includes("Texto del post con un"));
  } finally {
    cleanup(root);
  }
});

// ------------------------------------------------ NRD-761 eighth review

test("AC4 single-line fields escape the backslash and the other markdown characters", () => {
  const { body } = buildNotice(
    input({ post: { ...input().post, title: "a\\b *c* _d_ ~e~ #f" } }),
  );
  const title = body.split("\n").find((l) => l.startsWith("## Aviso"));
  assert.equal(
    title,
    "## Aviso de aprobación: a\\\\b \\*c\\* \\_d\\_ \\~e\\~ \\#f",
  );
});

test("AC4 raw URLs encode every path segment and a cover outside src/assets/blog is a problem", () => {
  const odd = buildNotice(
    input({ cover: { path: "src/assets/blog/a(b)!'*.jpg", alt: "x" } }),
  );
  assert.deepEqual(odd.problems, []);
  assert.ok(
    odd.body.includes(`/${HEAD40}/src/assets/blog/a%28b%29%21%27%2A.jpg`),
  );
  for (const path of [
    "src/content/blog/x.md",
    "src/assets/blog/../../../package.json",
    "src/assets/blog/x.txt",
    "../x.jpg",
  ]) {
    const bad = buildNotice(input({ cover: { path, alt: "x" } }));
    assert.ok(
      bad.problems.some((p) => /cover/.test(p)),
      path,
    );
  }
});

test("AC5 addedLinks reads inline, reference, html and autolink destinations, resolved against the site", () => {
  const diff = [
    "@@ -0,0 +1,6 @@",
    '+[a](https://a.example.org/uno "titulo") ![i](//b.example.org/dos.png)',
    "+[ref]: https://c.example.org/tres",
    "+<a href=\"https://d.example.org/cuatro\">x</a> <img src='//e.example.org/cinco.png'>",
    "+<https://f.example.org/seis> [rel](/contacto/) [bad](http://[oops)",
  ].join("\n");
  const links = addedLinks(diff);
  for (const href of [
    "https://a.example.org/uno",
    "https://b.example.org/dos.png",
    "https://c.example.org/tres",
    "https://d.example.org/cuatro",
    "https://e.example.org/cinco.png",
    "https://f.example.org/seis",
  ])
    assert.ok(links.includes(href), href);
  // a relative link resolves to the own site and needs no source
  assert.deepEqual(
    missingSources(["https://nuriaromero.dev/contacto/"], []),
    [],
  );
  // a destination that cannot be parsed is reported, not ignored
  assert.ok(links.some((l) => l.includes("[oops")));
  assert.ok(missingSources(links, []).some((l) => l.includes("[oops")));
});

test("AC5 diffProblem reports a diff with no hunk header", () => {
  assert.equal(diffProblem(""), null);
  assert.equal(diffProblem("@@ -1 +1 @@\n+x"), null);
  assert.match(diffProblem("Binary files a and b differ"), /hunk/);
});

test("AC4 a post with a NUL byte, or a cover that is not at the head, exits 1", () => {
  const { root } = setup();
  try {
    writeFileSync(join(root, POST), FRONT("2027-01-19") + "\0x\n");
    sh(root, "commit", "-q", "-am", "nul");
    const nul = run(root, sh(root, "rev-parse", "HEAD"));
    assert.equal(nul.status, 1);
    assert.match(nul.stderr, /NUL/);
    writeFileSync(join(root, POST), FRONT("2027-01-19"));
    sh(root, "rm", "-q", COVER);
    sh(root, "commit", "-q", "-am", "no cover file");
    const gone = run(root, sh(root, "rev-parse", "HEAD"));
    assert.equal(gone.status, 1);
    assert.match(gone.stderr, /cover/);
  } finally {
    cleanup(root);
  }
});

// ------------------------------------------------ NRD-761 ninth review

test("AC5 a destination that is not a plain https URL is reported, not decoded", () => {
  const forms = {
    ampersand: "https://a.example.org/x?a=1&b=2",
    entity: "https://a&#46;example.org/x",
    "named entity": "https://a.example.org/&amp;x",
    backslash: "https://b.example.org/p\\_q",
    "percent-encoded host": "https://a%2Eexample.org/x",
    userinfo: "https://user@c.example.org/x",
    "non-ascii host": "https://exámple.org/x",
    "other scheme": "javascript:alert(1)",
  };
  for (const [name, dest] of Object.entries(forms)) {
    const links = addedLinks(`@@ -0,0 +1 @@\n+[x](${dest})`);
    const missing = missingSources(links, [{ source: dest }]);
    assert.ok(missing.length > 0, `${name}: ${JSON.stringify(links)}`);
    assert.ok(
      missing.some((l) => l.startsWith("UNPARSABLE: ")),
      `${name}: ${JSON.stringify(missing)}`,
    );
  }
  // a plain URL, and a relative link to the own site, are fine
  const ok = addedLinks(
    "@@ -0,0 +1 @@\n+[x](https://ok.example.org/a/b-c_d.html?x=1#f) [r](/contacto/)",
  );
  assert.deepEqual(ok, ["https://ok.example.org/a/b-c_d.html?x=1#f"]);
});

test("AC5 a www. autolink is read as http://www... and compared with fuentes.md", () => {
  const diff = "@@ -0,0 +1 @@\n+mira www.autolink.example.org/p y listo";
  const links = addedLinks(diff);
  assert.deepEqual(links, ["http://www.autolink.example.org/p"]);
  assert.deepEqual(missingSources(links, []), links);
  assert.deepEqual(
    missingSources(links, [{ source: "http://www.autolink.example.org/p" }]),
    [],
  );
  assert.deepEqual(
    missingSources(links, [{ source: "www.autolink.example.org/p" }]),
    [],
  );
  // not an autolink when a letter, digit, dot or slash comes right before www.
  for (const text of [
    "xwww.example.org/a",
    "ñwww.example.org/a",
    "a.www.example.org/a",
    "/www.example.org/a",
  ])
    assert.deepEqual(addedLinks(`@@ -0,0 +1 @@\n+${text}`), [], text);
});

// ------------------------------------------------ NRD-755 adversarial review

test("AC5 SCblog-approval-notice-4 a post merged as a draft needs fuentes.md for all its links, not only the diff", () => {
  const none = setup({ draftOnMain: true, fuentes: null });
  const ok = setup({ draftOnMain: true });
  const other = setup({
    draftOnMain: true,
    fuentes: TABLE.replace(
      "https://example.com/estudio",
      "https://otra.example.org/x",
    ),
  });
  try {
    // the publication PR only removes `draft: true`: the diff has no link
    const diff = sh(
      none.root,
      "diff",
      "--unified=0",
      "main",
      "HEAD",
      "--",
      POST,
    );
    assert.ok(diff.includes("-draft: true"));
    assert.ok(!diff.includes("https://example.com/estudio"));
    const a = run(none.root, none.head);
    assert.equal(a.status, 1, a.stdout);
    assert.match(a.stderr, /fuentes\.md/);
    assert.match(a.stderr, /https:\/\/example\.com\/estudio/);
    assert.equal(a.out, null);
    const b = run(other.root, other.head);
    assert.equal(b.status, 1);
    assert.match(b.stderr, /https:\/\/example\.com\/estudio/);
    const c = run(ok.root, ok.head);
    assert.equal(c.status, 0, c.stderr);
  } finally {
    cleanup(none.root, ok.root, other.root);
  }
});

test("AC5 a post merged as a draft with no external links still needs fuentes.md", () => {
  const { root, head } = setup({ draftOnMain: true, fuentes: null });
  try {
    writeFileSync(
      join(root, POST),
      FRONT("2027-01-19").replace(/\[enlace\]\([^)]*\)/, "enlace"),
    );
    sh(root, "commit", "-q", "-am", "no links");
    const r = run(root, sh(root, "rev-parse", "HEAD"));
    assert.equal(r.status, 1);
    assert.match(r.stderr, /fuentes\.md/);
    void head;
  } finally {
    cleanup(root);
  }
});

test("AC12 SCblog-approval-notice-7 the real NRD-455 topic, approved before the demand line existed, gives no problem", () => {
  const tema = readFileSync(
    new URL("../seo/contenido/que-es-un-agente-de-ia/tema.md", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(tema, /Aviso de demanda/);
  const { demand, problem } = demandFor(tema);
  assert.equal(problem, null);
  assert.match(demand, /sin datos de demanda/);
  // everything that is not a strict owner approval fails closed
  for (const text of [
    "",
    undefined,
    "- Slug: x\n",
    "- Estado: pendiente\n",
    "- Estado: algo raro (2026-12-23)\n",
    "- Estado: aprobado\n",
    "- Estado: aprobado (2026-12-23) y más\n",
  ])
    assert.deepEqual(demandFor(text), {
      demand: null,
      problem: "tema.md has no «- Aviso de demanda:» line",
    });
  // a new topic (approved automatically) without the line is still a problem
  const fresh = demandFor("- Estado: aprobado automáticamente (2027-01-05)\n");
  assert.match(fresh.problem, /Aviso de demanda/);
  // a revision needs none
  assert.deepEqual(
    demandFor(
      "- Modo: revisión (publicado el 2026-07-07)\n- Estado: aprobado automáticamente (2027-01-05)\n",
    ),
    {
      demand: null,
      problem: null,
    },
  );
  assert.equal(
    demandFor(
      "- Aviso de demanda: ok.\n- Estado: aprobado automáticamente (2027-01-05)\n",
    ).demand,
    "ok.",
  );
});

test("AC4 SCblog-approval-notice-1 the notice shows the full frontmatter of the post inside the fence", () => {
  const frontmatter =
    'title: "Post de prueba"\ndescription: "Descripción <b>x</b>"\npubDate: 2027-01-19';
  const { body } = buildNotice(
    input({ post: { ...input().post, frontmatter } }),
  );
  const open = body.indexOf("```markdown");
  assert.ok(open > 0);
  const fenced = body.slice(open);
  assert.ok(fenced.includes('description: "Descripción <b>x</b>"'));
  assert.ok(!body.slice(0, open).includes("<b>"));
  const { rows } = parseSources(TABLE);
  assert.ok(rows.length);
});

test("AC4 the default base of the diff is origin/develop", () => {
  const source = readFileSync(CLI, "utf8");
  assert.match(source, /base: "origin\/develop"/);
});
