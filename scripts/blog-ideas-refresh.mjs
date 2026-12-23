// CLI: node scripts/blog-ideas-refresh.mjs --date YYYY-MM-DD [--queue seo/contenido/ideas.json]
//   [--posts src/content/blog] [--references seo/contenido/referencias.json]
//   [--seeds <file>]... [--dry-run] [export.json...]
// Merges new question ideas from saved exports into the idea queue (never
// calls an API), rewrites the queue file unless --dry-run, and prints the
// "Ideas para el blog" report section. Without path options the files come
// from the repository root; a typed path is relative to the launch folder.
import { readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { normaliseKeywordData } from "./lib/keyword-data.mjs";
import { shortlistTopics } from "./lib/topic-shortlist.mjs";
import {
  DEFAULT_REFERENCES_PATH,
  matchSeeds,
  parseSeedFile,
  readReferences,
} from "./lib/reference-seeds.mjs";
import { describeExclusion } from "./lib/topic-intent.mjs";
import {
  coveredProposals,
  dedupeCandidates,
  describeReason,
} from "./lib/topic-dedup.mjs";
import { cell, clip } from "./lib/report-text.mjs";
import { PILLARS } from "./lib/blog-pillars.mjs";
import { DEFAULT_POSTS_DIR, readPosts } from "./lib/blog-posts.mjs";
import {
  DEFAULT_QUEUE_PATH,
  IDEA_STATUSES,
  mergeIdeas,
  pickProposals,
  readIdeaQueue,
  serializeQueue,
} from "./lib/idea-queue.mjs";
import { keywordOwners, intentMatrix } from "../src/data/seo-intents.ts";

const TOP = 4;

function fail(message) {
  console.error(`blog-ideas-refresh: ${message}`);
  process.exit(1);
}

const files = [];
let date;
let queuePath = DEFAULT_QUEUE_PATH;
let postsDir = DEFAULT_POSTS_DIR;
let referencesPath = DEFAULT_REFERENCES_PATH;
const seedFiles = [];
let dryRun = false;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--date") date = args[++i];
  else if (args[i] === "--queue")
    queuePath = args[++i] ?? fail("--queue needs a value");
  else if (args[i] === "--posts")
    postsDir = args[++i] ?? fail("--posts needs a value");
  else if (args[i] === "--references")
    referencesPath = args[++i] ?? fail("--references needs a value");
  else if (args[i] === "--seeds")
    seedFiles.push(args[++i] ?? fail("--seeds needs a value"));
  else if (args[i] === "--dry-run") dryRun = true;
  else if (args[i].startsWith("--")) fail(`unknown option ${args[i]}`);
  else files.push(args[i]);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? ""))
  fail("--date YYYY-MM-DD is required");

const datasets = [];
for (const file of files) {
  try {
    datasets.push(
      normaliseKeywordData(JSON.parse(readFileSync(file, "utf8")), {
        date,
        file: basename(file),
        folder: basename(dirname(resolve(file))),
      }),
    );
    const notice = datasets.at(-1).notice;
    if (notice) console.error(`blog-ideas-refresh: ${notice}`);
  } catch (error) {
    fail(`${file}: ${error.message}`);
  }
}

let result;
let queuedCovered = [];
let seedRows = [];
const rejectedRows = [];
try {
  const queue = await readIdeaQueue(queuePath);
  const pool = shortlistTopics(datasets, { limit: Infinity }).candidates;
  const posts = await readPosts(postsDir);
  const context = {
    date,
    owners: keywordOwners,
    intents: intentMatrix,
    posts,
  };
  let seeds = [];
  if (seedFiles.length > 0) {
    const references = await readReferences(referencesPath);
    for (const file of seedFiles) {
      let json;
      try {
        json = JSON.parse(readFileSync(file, "utf8"));
      } catch (error) {
        throw new Error(`${file}: ${error.message}`);
      }
      const parsed = parseSeedFile(json, references, file);
      seeds.push(...parsed.seeds);
      rejectedRows.push(...parsed.rejected);
    }
  }
  const { measured, pending, excluded } = matchSeeds(seeds, datasets);
  for (const { candidate } of measured) {
    const same = pool.find((c) => c.key === candidate.key);
    if (same) same.reference ??= candidate.reference;
    else pool.push(candidate);
  }
  result = mergeIdeas(queue, pool, context);
  queuedCovered = coveredProposals(result.queue.ideas, posts);
  if (seedFiles.length > 0) {
    const covered = dedupeCandidates(
      pending.map(({ seed }) => ({
        seed,
        question: seed.keyword ?? "",
        keyword: seed.keyword ?? "",
      })),
      { ...context, queue, blockingStatuses: IDEA_STATUSES },
    );
    const reasons = new Map(
      covered.dropped.map(({ candidate, reason }) => [candidate.seed, reason]),
    );
    const ideasByUrl = new Map(
      result.added.filter((i) => i.reference).map((i) => [i.reference.url, i]),
    );
    const measuredStatus = new Map(
      measured.map(({ seed, candidate }) => {
        const added = ideasByUrl.get(seed.url);
        if (added) return [seed, `añadida como ${added.id}`];
        const drop = result.dropped.find(
          (d) => d.candidate.reference?.url === seed.url,
        );
        if (drop?.reason.kind === "no-pillar")
          return [seed, "descartada: sin pilar del blog"];
        if (drop) return [seed, `descartada: ${describeReason(drop.reason)}`];
        return [seed, `ya en la cola de ideas (${candidate.question})`];
      }),
    );
    const excludedStatus = new Map(
      excluded.map(({ seed, reason }) => [
        seed,
        `descartada: ${describeExclusion(reason)}`,
      ]),
    );
    seedRows = seeds.map((seed) => ({
      seed,
      status:
        measuredStatus.get(seed) ??
        excludedStatus.get(seed) ??
        (reasons.has(seed)
          ? `descartada: ${describeReason(reasons.get(seed))}`
          : "pendiente de medir"),
    }));
  }
} catch (error) {
  fail(error.message);
}

if (!dryRun) await writeFile(queuePath, serializeQueue(result.queue));

const label = Object.fromEntries(PILLARS.map((p) => [p.id, p.label]));
const coveredIds = new Set(queuedCovered.map(({ idea }) => idea.id));
const picked = pickProposals(
  result.queue.ideas.filter((i) => !coveredIds.has(i.id)),
  TOP,
);
const lines = [`## Ideas para el blog (${date})`, ""];
if (picked.length === 0) {
  lines.push(
    "Sin ideas propuestas con datos: no hay nada que aprobar y no se inventa ninguna.",
  );
} else {
  lines.push(
    "| # | Pregunta | Pilar | Volumen | Página destino | Fuente |",
    "| --- | --- | --- | --- | --- | --- |",
  );
  picked.forEach((idea, index) => {
    lines.push(
      `| ${[
        index + 1,
        `${cell(idea.question)} (\`${idea.id}\`)`,
        label[idea.pillar],
        idea.volume === null ? "sin dato" : idea.volume,
        idea.target,
        cell(`${idea.source.name} (${idea.source.date})`),
      ].join(" | ")} |`,
    );
  });
  if (picked.length < TOP)
    lines.push(
      "",
      `Solo hay ${picked.length} ${picked.length === 1 ? "idea" : "ideas"} con datos; no se inventa ninguna.`,
    );
}
if (queuedCovered.length > 0) {
  lines.push(
    "",
    "### Ideas de la cola que salen de pendientes",
    "",
    "| Pregunta | Motivo |",
    "| --- | --- |",
  );
  for (const { idea, reason } of queuedCovered)
    lines.push(
      `| ${cell(idea.question)} (\`${idea.id}\`) | ${cell(describeReason(reason))} |`,
    );
  if (picked.length < TOP) {
    const k = queuedCovered.length;
    lines.push(
      "",
      k === 1
        ? "1 idea de la cola sale de pendientes porque ya la cubre un borrador o un post publicado."
        : `${k} ideas de la cola salen de pendientes porque ya las cubre un borrador o un post publicado.`,
    );
  }
}
if (seedFiles.length > 0) {
  lines.push("", "### Semillas de blogs de referencia", "");
  if (seedRows.length === 0 && rejectedRows.length === 0) lines.push("Ninguna");
  else {
    lines.push("| Título | URL | Estado |", "| --- | --- | --- |");
    for (const { seed, status } of seedRows)
      lines.push(
        `| ${[cell(clip(seed.title)), cell(clip(seed.url)), cell(status)].join(" | ")} |`,
      );
    for (const { title, url, reason } of rejectedRows)
      lines.push(
        `| ${[
          cell(clip(title ?? "")),
          cell(clip(url ?? "sin dirección")),
          cell(`descartada: ${reason}`),
        ].join(" | ")} |`,
      );
  }
}
lines.push(
  "",
  `Nuevas esta semana: ${result.added.length}. Descartadas: ${result.dropped.length}.`,
);
console.log(lines.join("\n"));
