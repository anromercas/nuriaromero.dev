import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDraft } from "../scripts/lib/blog-posts.mjs";
import { revisePostFrontmatter } from "../scripts/lib/post-revise.mjs";

const SLUG = "que-es-una-ficha-de-google";
const BODY =
  "\nCuerpo del post.\n\n## Un título\n\nMás texto con «comillas».\n";
const withUpdated = [
  "---",
  'title: "Título original"',
  'description: "Descripción original."',
  "pubDate: 2026-07-07",
  "updatedDate: 2026-11-19",
  'tags: ["seo", "local"]',
  "cover:",
  '  src: "../../assets/blog/original.jpg"',
  '  alt: "Alt original"',
  "---",
].join("\n");
const source = withUpdated + "\n" + BODY;
const noUpdated = source.replace("updatedDate: 2026-11-19\n", "");

test("only the update date: a single line changes", () => {
  const { text, changed } = revisePostFrontmatter(source, {
    updatedDate: "2026-12-02",
  });
  assert.equal(text, source.replace("2026-11-19", "2026-12-02"));
  assert.deepEqual(changed, ["updatedDate"]);
});

test("post without updatedDate: inserted right after pubDate", () => {
  const { text } = revisePostFrontmatter(noUpdated, {
    updatedDate: "2026-12-02",
  });
  assert.equal(
    text,
    noUpdated.replace(
      "pubDate: 2026-07-07\n",
      "pubDate: 2026-07-07\nupdatedDate: 2026-12-02\n",
    ),
  );
  assert.ok(text.endsWith(BODY));
});

test("title, description and cover are replaced when given", () => {
  const { text, changed } = revisePostFrontmatter(source, {
    updatedDate: "2026-12-02",
    title: 'Nuevo "título"',
    description: "Nueva descripción.",
    cover: { file: "x.jpg", alt: "Texto alternativo" },
  });
  assert.ok(text.includes(`title: ${JSON.stringify('Nuevo "título"')}`));
  assert.ok(text.includes('description: "Nueva descripción."'));
  assert.ok(text.includes('  src: "../../assets/blog/x.jpg"'));
  assert.ok(text.includes('  alt: "Texto alternativo"'));
  assert.ok(text.includes("pubDate: 2026-07-07"));
  assert.ok(text.endsWith(BODY));
  assert.deepEqual(changed, [
    "updatedDate",
    "title",
    "description",
    "cover.src",
    "cover.alt",
  ]);
});

test("no draft line is written and the post stays published", () => {
  const { text } = revisePostFrontmatter(source, {
    updatedDate: "2026-12-02",
    title: "T",
    description: "D",
    cover: { file: "x.png", alt: "A" },
  });
  assert.doesNotMatch(text, /^draft/m);
  assert.equal(isDraft(text), false);
});

test("a draft is refused, ambiguous draft lines included", () => {
  for (const line of ["draft: true", "draft: True", 'draft: "true"']) {
    const draft = source.replace("pubDate:", `${line}\npubDate:`);
    assert.throws(
      () => revisePostFrontmatter(draft, { updatedDate: "2026-12-02" }),
      /draft.*step 4/s,
      line,
    );
  }
});

test("a date going back, invalid or before pubDate is refused", () => {
  assert.throws(
    () => revisePostFrontmatter(source, { updatedDate: "2026-11-01" }),
    /2026-11-19.*2026-11-01|2026-11-01.*2026-11-19/s,
  );
  assert.throws(
    () => revisePostFrontmatter(noUpdated, { updatedDate: "2026-06-01" }),
    /2026-07-07/,
  );
  for (const bad of ["2026-02-30", "02/12/2026", "", undefined]) {
    assert.throws(
      () => revisePostFrontmatter(source, { updatedDate: bad }),
      /updatedDate/,
      String(bad),
    );
  }
});

test("no frontmatter, blank title/description and bad cover throw", () => {
  const ok = { updatedDate: "2026-12-02" };
  assert.throws(
    () => revisePostFrontmatter("Sin frontmatter\n", ok),
    /frontmatter/,
  );
  assert.throws(
    () => revisePostFrontmatter(source, { ...ok, title: " " }),
    /title/,
  );
  assert.throws(
    () => revisePostFrontmatter(source, { ...ok, description: "" }),
    /description/,
  );
  for (const cover of [
    { file: "sub/a.jpg", alt: "x" },
    { file: "a.gif", alt: "x" },
    { file: "a", alt: "x" },
    { file: "a.jpg", alt: " " },
  ]) {
    assert.throws(
      () => revisePostFrontmatter(source, { ...ok, cover }),
      /cover/,
      JSON.stringify(cover),
    );
  }
});

// CLI
let root;
const outlineFixture = readFileSync(
  new URL("./fixtures/blog-pipeline/esquema-ok.md", import.meta.url),
  "utf8",
);
const approved = outlineFixture.replace(
  "pendiente de aprobación",
  "aprobado (2026-12-01)",
);
const postPath = () => join(root, "src/content/blog", `${SLUG}.md`);
const OUTLINE = `seo/contenido/${SLUG}/esquema.md`;

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "nrd-revise-"));
  await mkdir(join(root, "src/assets/blog"), { recursive: true });
  await mkdir(join(root, "src/content/blog"), { recursive: true });
  await mkdir(join(root, "seo/contenido", SLUG), { recursive: true });
  await writeFile(postPath(), source);
  await writeFile(join(root, OUTLINE), approved);
});
test.afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

const cli = (extra = []) =>
  spawnSync(process.execPath, [
    "scripts/blog-revise.mjs",
    "--slug",
    SLUG,
    "--date",
    "2026-12-02",
    "--outline",
    OUTLINE,
    "--root",
    root,
    ...extra,
  ]);
const err = (r) => r.stderr.toString();

test("CLI --write rewrites the post in place", async () => {
  const r = cli(["--write"]);
  assert.equal(r.status, 0, err(r));
  assert.equal(
    r.stdout.toString().trim(),
    `blog-revise: updated src/content/blog/${SLUG}.md (updatedDate)`,
  );
  assert.equal(
    await readFile(postPath(), "utf8"),
    source.replace("2026-11-19", "2026-12-02"),
  );
});

test("CLI --write with title and cover reports every changed key", async () => {
  await writeFile(join(root, "src/assets/blog/nueva.jpg"), "x");
  const r = cli([
    "--write",
    "--title",
    "Nuevo",
    "--cover",
    "nueva.jpg",
    "--alt",
    "Alt",
  ]);
  assert.equal(r.status, 0, err(r));
  assert.match(
    r.stdout.toString(),
    /\(updatedDate, title, cover\.src, cover\.alt\)/,
  );
});

test("CLI without --write prints the frontmatter and writes nothing", async () => {
  const r = cli();
  assert.equal(r.status, 0, err(r));
  const out = r.stdout.toString();
  assert.match(out, /^---\n/);
  assert.match(out, /updatedDate: 2026-12-02/);
  assert.doesNotMatch(out, /Cuerpo del post/);
  assert.equal(await readFile(postPath(), "utf8"), source);
});

test("CLI refuses a missing post and names blog-scaffold.mjs", async () => {
  await rm(postPath());
  const r = cli(["--write"]);
  assert.equal(r.status, 1);
  assert.match(err(r), /^blog-revise: /);
  assert.match(err(r), /blog-scaffold\.mjs/);
  assert.deepEqual(readdirSync(join(root, "src/content/blog")), []);
});

test("CLI refuses a draft and says to continue through step 4", async () => {
  await writeFile(
    postPath(),
    source.replace("pubDate:", "draft: true\npubDate:"),
  );
  const r = cli(["--write"]);
  assert.equal(r.status, 1);
  assert.match(err(r), /is a draft; continue it through the normal step 4/);
});

test("CLI refuses a pending outline and leaves the post untouched", async () => {
  await writeFile(join(root, OUTLINE), outlineFixture);
  const r = cli(["--write"]);
  assert.equal(r.status, 1);
  assert.match(
    err(r),
    /outline is not approved \(Estado: pendiente de aprobación\)/,
  );
  assert.equal(await readFile(postPath(), "utf8"), source);
});

test("CLI refuses a lint-failing outline and a slug mismatch", async () => {
  await writeFile(
    join(root, OUTLINE),
    approved.replace(/^## Fuentes[\s\S]*$/m, ""),
  );
  let r = cli(["--write"]);
  assert.equal(r.status, 1);
  assert.match(err(r), /Fuentes/);
  await writeFile(
    join(root, OUTLINE),
    approved.replace(`Slug: ${SLUG}`, "Slug: otro-slug"),
  );
  r = cli(["--write"]);
  assert.equal(r.status, 1);
  assert.match(err(r), /differs from --slug/);
  assert.equal(await readFile(postPath(), "utf8"), source);
});

test("CLI cover rules: path, missing --alt, missing file", async () => {
  let r = cli(["--write", "--cover", "src/assets/blog/a.jpg", "--alt", "x"]);
  assert.equal(r.status, 1);
  assert.match(err(r), /solo el nombre del fichero/);
  r = cli(["--write", "--cover", "a.jpg"]);
  assert.equal(r.status, 1);
  assert.match(err(r), /--cover and --alt/);
  r = cli(["--write", "--alt", "x"]);
  assert.equal(r.status, 1);
  assert.match(err(r), /--cover and --alt/);
  r = cli(["--write", "--cover", "falta.jpg", "--alt", "x"]);
  assert.equal(r.status, 1);
  assert.match(err(r), /cover not found: src\/assets\/blog\/falta\.jpg/);
  assert.equal(await readFile(postPath(), "utf8"), source);
});

test("CLI rejects unknown options and --draft", () => {
  assert.equal(cli(["--draft", "false"]).status, 1);
});

test("CLI --help prints the Spanish usage and exits 0", () => {
  const r = spawnSync(process.execPath, ["scripts/blog-revise.mjs", "--help"]);
  assert.equal(r.status, 0);
  assert.match(r.stdout.toString(), /^Uso: node scripts\/blog-revise\.mjs/);
  assert.match(r.stdout.toString(), /--outline/);
});

test("AC3 SCblog-pipeline-skill-4 CLI accepts an outline approved automatically with a date", async () => {
  await writeFile(
    join(root, OUTLINE),
    outlineFixture.replace(
      "pendiente de aprobación",
      "aprobado automáticamente (2027-01-20)",
    ),
  );
  const r = cli(["--write"]);
  assert.equal(r.status, 0, err(r));
});

test("AC3 SCblog-pipeline-skill-5 CLI refuses the automatic state without a date and leaves the post untouched", async () => {
  await writeFile(
    join(root, OUTLINE),
    outlineFixture.replace(
      "pendiente de aprobación",
      "aprobado automáticamente",
    ),
  );
  const r = cli(["--write"]);
  assert.equal(r.status, 1);
  assert.match(err(r), /outline is not approved/);
  assert.equal(await readFile(postPath(), "utf8"), source);
});
