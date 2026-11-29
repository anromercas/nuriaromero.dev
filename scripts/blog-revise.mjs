// CLI: node scripts/blog-revise.mjs --slug <s> --date <YYYY-MM-DD> --outline <esquema.md>
//        [--title <t>] [--description <d>] [--cover <file> --alt <text>] [--root <dir>] [--write]
// Revises the frontmatter of a published post (ADR 0022): sets updatedDate and,
// when given, title, description and cover. Prints the resulting frontmatter;
// only --write rewrites src/content/blog/<slug>.md in place, and it requires an
// approved, lint-clean --outline with the same slug. The body, pubDate, slug and
// draft flag are never touched. --help prints the usage.
import { existsSync, readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { isApproved, lintOutline, parseOutline } from "./lib/outline-lint.mjs";
import { revisePostFrontmatter } from "./lib/post-revise.mjs";

function fail(message) {
  console.error(`blog-revise: ${message}`);
  process.exit(1);
}

const USAGE = `Uso: node scripts/blog-revise.mjs [opciones]

  --slug <slug>         slug del post publicado
  --date <AAAA-MM-DD>   fecha de la revisión (pasa a updatedDate)
  --outline <fichero>   esquema.md aprobado (obligatorio)
  --title <texto>       título nuevo (opcional)
  --description <texto> descripción nueva (opcional)
  --cover <fichero>     solo el nombre del fichero de la portada, que debe estar en src/assets/blog/ (sin ruta), p. ej. diferencia-entre-seo-y-sem.jpg (opcional, con --alt)
  --alt <texto>         texto alternativo de la portada nueva
  --root <directorio>   raíz del repositorio (por defecto, el directorio actual)
  --write               reescribe el frontmatter de src/content/blog/<slug>.md
  --help                muestra esta ayuda
`;

const coverPathMessage = (value) =>
  `--cover espera solo el nombre del fichero de la portada, que debe estar en src/assets/blog/ (por ejemplo --cover "diferencia-entre-seo-y-sem.jpg"), no una ruta: ${value}`;

const VALUE_FLAGS = new Set([
  "slug",
  "title",
  "description",
  "date",
  "cover",
  "alt",
  "root",
  "outline",
]);
const opts = {};
let write = false;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  const name = args[i].replace(/^--/, "");
  if (!args[i].startsWith("--")) fail(`unexpected argument ${args[i]}`);
  if (name === "help") {
    process.stdout.write(USAGE);
    process.exit(0);
  } else if (name === "write") write = true;
  else if (VALUE_FLAGS.has(name)) {
    if (args[i + 1] === undefined) fail(`--${name} needs a value`);
    opts[name] = args[++i];
  } else fail(`unknown option --${name}`);
}

if (!opts.slug) fail("--slug is required");
if (!opts.outline) fail("--outline <esquema.md> is required");
if (/[/\\]/.test(opts.cover ?? "")) fail(coverPathMessage(opts.cover));
if ((opts.cover === undefined) !== (opts.alt === undefined))
  fail("--cover and --alt go together: pass both or neither");

const root = opts.root ?? process.cwd();
const relative = `src/content/blog/${opts.slug}.md`;
const target = join(root, relative);
if (!existsSync(target))
  fail(
    `${relative} does not exist; new posts go through scripts/blog-scaffold.mjs`,
  );

const outlinePath = resolve(root, opts.outline);
if (!existsSync(outlinePath)) fail(`outline not found: ${opts.outline}`);
const outlineText = readFileSync(outlinePath, "utf8");
const lint = lintOutline(outlineText);
if (!lint.ok) fail(`outline lint failed:\n- ${lint.errors.join("\n- ")}`);
const outline = parseOutline(outlineText);
if (!isApproved(outline))
  fail(`outline is not approved (Estado: ${outline.status})`);
if (outline.slug !== opts.slug)
  fail(`outline slug ${outline.slug} differs from --slug ${opts.slug}`);
if (
  opts.cover !== undefined &&
  !existsSync(join(root, "src/assets/blog", opts.cover))
)
  fail(`cover not found: src/assets/blog/${opts.cover}`);

let revised;
try {
  revised = revisePostFrontmatter(readFileSync(target, "utf8"), {
    updatedDate: opts.date,
    title: opts.title,
    description: opts.description,
    cover:
      opts.cover === undefined
        ? undefined
        : { file: opts.cover, alt: opts.alt },
  });
} catch (error) {
  if (/is a draft/.test(error.message))
    fail(`${relative} ${error.message.replace(/^the post /, "")}`);
  fail(error.message);
}

if (!write) {
  const end = revised.text.indexOf("\n---", 4);
  process.stdout.write(`${revised.text.slice(0, end + 4)}\n`);
} else {
  await writeFile(target, revised.text);
  console.log(
    `blog-revise: updated ${relative} (${revised.changed.join(", ")})`,
  );
}
