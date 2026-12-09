// CLI: node scripts/blog-ideas-weekly.mjs [--queue <file>] [--posts <dir>] [--dry-run]
// The team-harness SEO post-run command (seo.postRun.command, NRD-459). It reads
// SEO_RUN_DATE and SEO_EXPORTS_DIR, set by team-harness's seo-post-run.mjs.
//
// The weekly refresh day is the one where the SEO strategist saved
// client-questions.json in the day's exports folder (brief .claude/harness/seo.md,
// "Weekly blog idea refresh"). On other days it prints one line and changes
// nothing. On the weekly day it passes every export that is keyword data (plus
// client-questions.json) to blog-ideas-refresh.mjs, each ref-<id>.json as
// --seeds, and prints its "Ideas para el blog" section one heading level down
// (### instead of ##). Exports that are not
// keyword data (backlinks, AI mentions...) are skipped and listed.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { normaliseKeywordData } from "./lib/keyword-data.mjs";

const MARKER = "client-questions.json";

function fail(message) {
  console.error(`blog-ideas-weekly: ${message}`);
  process.exit(1);
}

const passThrough = [];
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--queue" || args[i] === "--posts") {
    if (args[i + 1] === undefined) fail(`${args[i]} needs a value`);
    passThrough.push(args[i], args[++i]);
  } else if (args[i] === "--dry-run") passThrough.push("--dry-run");
  else fail(`unknown option ${args[i]}`);
}

const date = process.env.SEO_RUN_DATE ?? "";
const exportsDir = process.env.SEO_EXPORTS_DIR ?? "";
if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !exportsDir)
  fail(
    "SEO_RUN_DATE (YYYY-MM-DD) and SEO_EXPORTS_DIR are required; team-harness seo-post-run.mjs sets them",
  );

if (!existsSync(join(exportsDir, MARKER))) {
  console.log(
    `Ideas para el blog: hoy no toca refrescar (no hay ${MARKER} en las exportaciones del ${date}).`,
  );
  process.exit(0);
}

const files = [];
const seeds = [];
const skipped = [];
for (const name of readdirSync(exportsDir).sort()) {
  if (!name.endsWith(".json")) continue;
  const path = join(exportsDir, name);
  if (name.startsWith("ref-")) {
    seeds.push(path);
    continue;
  }
  try {
    const data = normaliseKeywordData(JSON.parse(readFileSync(path, "utf8")), {
      date,
      file: name,
      folder: date,
    });
    if (data.items.length) files.push(path);
    else skipped.push(name);
  } catch {
    skipped.push(name);
  }
}

const result = spawnSync(
  process.execPath,
  [
    "scripts/blog-ideas-refresh.mjs",
    "--date",
    date,
    ...passThrough,
    ...seeds.flatMap((s) => ["--seeds", s]),
    ...files,
  ],
  { encoding: "utf8", cwd: fileURLToPath(new URL("..", import.meta.url)) },
);
// seo-post-run.mjs wraps this output in its own "## Post-run: ..." section and
// finds where that section ends by the next level-2 heading; a "## " line here
// would leave a copy behind on every re-run (NRD-472), so headings go one level down.
process.stdout.write((result.stdout ?? "").replace(/^(#{2,5}) /gm, "#$1 "));
process.stderr.write(result.stderr ?? "");
if (skipped.length)
  console.log(
    `\nExportaciones omitidas (no son datos de palabras clave): ${skipped.join(", ")}.`,
  );
process.exit(result.status ?? 1);
