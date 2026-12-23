import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { parseIdeaQueue } from "../scripts/lib/idea-queue.mjs";
import {
  coveredProposals,
  dedupeCandidates,
  groupNearDuplicates,
} from "../scripts/lib/topic-dedup.mjs";

const root = new URL("..", import.meta.url).pathname;

const idea = (id, question, status = "propuesta", score = 0.5) => ({
  id,
  question,
  keyword: question.replace(/[¿?]/g, "").toLowerCase(),
  intent: "informacional",
  volume: 100,
  difficulty: 20,
  target: "/blog/",
  pillar: "web",
  score,
  source: { name: "paa", date: "2026-11-09" },
  status,
  added: "2026-11-09",
});
const hosting = idea("elegir-hosting", "¿Cómo elegir un hosting para mi web?");
const draftPost = {
  slug: "borrador",
  title: "Cómo elegir hosting para una web pequeña",
  draft: true,
  source: "src/content/blog/borrador.md",
};
const publishedPost = { ...draftPost, slug: "hosting", draft: false };

test("AC1, SCblog-topic-dedup-5: a propuesta idea covered by a draft is set aside with its source", () => {
  const out = coveredProposals([hosting], [draftPost]);
  assert.equal(out.length, 1);
  assert.equal(out[0].idea, hosting);
  assert.equal(out[0].reason.kind, "draft-post");
  assert.equal(out[0].reason.ref, "src/content/blog/borrador.md");
});

test("AC2, SCblog-topic-dedup-6: an idea no post covers gives nothing", () => {
  const other = { ...draftPost, title: "Qué es el SEO local en Sevilla" };
  assert.deepEqual(coveredProposals([hosting], [other]), []);
});

test("AC3, SCblog-topic-dedup-7: ideas with another status are never covered", () => {
  for (const status of ["aprobada", "rechazada", "en curso", "publicada"])
    assert.deepEqual(
      coveredProposals([{ ...hosting, status }], [draftPost]),
      [],
      status,
    );
});

test("AC5, SCblog-topic-dedup-9: a published post wins over a draft", () => {
  const out = coveredProposals([hosting], [draftPost, publishedPost]);
  assert.equal(out[0].reason.kind, "published-post");
  assert.equal(out[0].reason.ref, "/blog/hosting/");
});

test("SCblog-topic-dedup-4: a member covered by a draft is not kept as a variant", () => {
  const cand = (question, volume) => ({
    question,
    keyword: question.toLowerCase(),
    volume,
    sources: [],
  });
  const { kept, dropped } = dedupeCandidates(
    [
      cand("diferencia entre seo y sem", 590),
      cand("que es el seo y el sem", 90),
    ],
    {
      owners: [],
      intents: [],
      posts: [{ ...draftPost, title: "que es el seo y el sem" }],
    },
  );
  assert.equal(dropped.length, 1);
  assert.equal(dropped[0].candidate.question, "que es el seo y el sem");
  assert.equal(dropped[0].reason.kind, "draft-post");
  const groups = groupNearDuplicates(kept);
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].variants ?? [], []);
});

function workspace(t, ideas) {
  const dir = mkdtempSync(join(tmpdir(), "covered-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const posts = join(dir, "posts");
  mkdirSync(posts);
  const queue = join(dir, "ideas.json");
  writeFileSync(queue, JSON.stringify({ version: 1, ideas }, null, 2));
  return { dir, posts, queue };
}
const refresh = (ws) =>
  spawnSync(
    "node",
    [
      "scripts/blog-ideas-refresh.mjs",
      "--date",
      "2026-12-14",
      "--queue",
      ws.queue,
      "--posts",
      ws.posts,
    ],
    { cwd: root, encoding: "utf8" },
  );
const writeDraft = (ws, name = "borrador.md", draft = "draft: true\n") => {
  const file = join(ws.posts, name);
  writeFileSync(file, `---\ntitle: ${draftPost.title}\n${draft}---\ncuerpo\n`);
  return file;
};
const SECTION = "### Ideas de la cola que salen de pendientes";
const rows = (out) => out.split("\n").filter((l) => /^\| \d+ \|/.test(l));

test("AC1, SCblog-topic-dedup-5: refresh lists the covered idea with the draft path and stores nothing", (t) => {
  const ws = workspace(t, [hosting]);
  const file = writeDraft(ws);
  const before = readFileSync(ws.queue, "utf8");
  const result = refresh(ws);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(SECTION));
  assert.ok(
    result.stdout.includes(`Ya tiene un borrador en ${relative(root, file)}`),
  );
  assert.equal(rows(result.stdout).length, 0);
  const saved = parseIdeaQueue(JSON.parse(readFileSync(ws.queue, "utf8")));
  assert.equal(saved.ideas[0].status, "propuesta");
  assert.equal(
    JSON.stringify(saved.ideas),
    JSON.stringify(JSON.parse(before).ideas),
  );
});

test("AC4, SCblog-topic-dedup-8: the idea returns when the draft is gone", (t) => {
  const ws = workspace(t, [hosting]);
  const file = writeDraft(ws);
  assert.ok(refresh(ws).stdout.includes(SECTION));
  rmSync(file);
  const again = refresh(ws);
  assert.ok(!again.stdout.includes(SECTION));
  assert.equal(rows(again.stdout).length, 1);
  assert.ok(again.stdout.includes("elegir-hosting"));
});

test("AC5, SCblog-topic-dedup-9: a published post gives the published reason in the report", (t) => {
  const ws = workspace(t, [hosting]);
  writeDraft(ws, "hosting.md", "");
  const out = refresh(ws).stdout;
  assert.ok(out.includes(SECTION));
  assert.ok(out.includes("Ya respondida por el post publicado /blog/hosting/"));
});

test("AC6, SCblog-topic-dedup-10: a short list says how many remain and how many leave", (t) => {
  const ws = workspace(t, [
    hosting,
    idea("otra", "¿Qué es un chatbot para una clínica?", "propuesta", 0.4),
    idea(
      "dos",
      "¿Cómo elegir un hosting para mi web pequeña?",
      "propuesta",
      0.3,
    ),
  ]);
  writeDraft(ws);
  const out = refresh(ws).stdout;
  assert.match(out, /Solo hay 1 idea con datos; no se inventa ninguna\./);
  assert.match(out, /2 ideas de la cola salen de pendientes/);
});

const GOLDEN = [
  "## Ideas para el blog (2026-12-14)",
  "",
  "| # | Pregunta | Pilar | Volumen | Página destino | Fuente |",
  "| --- | --- | --- | --- | --- | --- |",
  "| 1 | ¿Cómo elegir un hosting para mi web? (`a`) | Diseño web y tiendas online | 100 | /blog/ | paa (2026-11-09) |",
  "| 2 | ¿Qué es un chatbot para una clínica? (`b`) | Inteligencia artificial | 100 | /blog/ | paa (2026-11-09) |",
  "| 3 | ¿Qué es el SEO local en Sevilla? (`d`) | SEO local y GEO | 100 | /blog/ | paa (2026-11-09) |",
  "| 4 | ¿Cómo automatizar facturas con Odoo? (`e`) | Software a medida y automatizaciones | 100 | /blog/ | paa (2026-11-09) |",
  "",
  "Nuevas esta semana: 0. Descartadas: 0.",
  "",
].join("\n");

test("SCblog-topic-dedup-11: with no covered idea the report equals the output of the code before this change", (t) => {
  // GOLDEN was captured from scripts/blog-ideas-refresh.mjs at the base commit
  // for this exact queue and confirmed byte-identical with this implementation.
  const ws = workspace(t, [
    idea("a", "¿Cómo elegir un hosting para mi web?", "propuesta", 0.9),
    {
      ...idea("b", "¿Qué es un chatbot para una clínica?", "propuesta", 0.8),
      pillar: "ia",
    },
    idea("c", "¿Cuánto cuesta una tienda online?", "propuesta", 0.7),
    {
      ...idea("d", "¿Qué es el SEO local en Sevilla?", "propuesta", 0.6),
      pillar: "seo",
    },
    {
      ...idea("e", "¿Cómo automatizar facturas con Odoo?", "propuesta", 0.5),
      pillar: "servicios",
    },
  ]);
  const out = refresh(ws).stdout;
  assert.equal(out, GOLDEN);
});

test("AC2, SCblog-topic-dedup-6: an uncovered idea stays among the proposals in the report", (t) => {
  const ws = workspace(t, [hosting]);
  writeFileSync(
    join(ws.posts, "otro.md"),
    "---\ntitle: Qué es el SEO local\ndraft: true\n---\n",
  );
  const out = refresh(ws).stdout;
  assert.ok(!out.includes(SECTION));
  assert.equal(rows(out).length, 1);
});

test("AC3, SCblog-topic-dedup-7: refresh keeps approved and settled ideas out of the section", (t) => {
  const ideas = ["aprobada", "rechazada", "en curso", "publicada"].map(
    (status, i) =>
      idea(`h-${i}`, "¿Cómo elegir un hosting para mi web?", status),
  );
  const ws = workspace(t, ideas);
  writeDraft(ws);
  const out = refresh(ws).stdout;
  assert.ok(!out.includes(SECTION));
  const saved = parseIdeaQueue(JSON.parse(readFileSync(ws.queue, "utf8")));
  assert.deepEqual(saved.ideas.map((i) => i.status).sort(), [
    "aprobada",
    "en curso",
    "publicada",
    "rechazada",
  ]);
});
