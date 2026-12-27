import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "astro/zod";
import { blogSchema } from "../src/content/blog-schema.ts";
import {
  buildPostFrontmatter,
  COVER_EXTENSIONS,
} from "../scripts/lib/post-frontmatter.mjs";

const schema = blogSchema(() => z.string());
const input = {
  slug: "que-es-una-ficha-de-google",
  title: '¿Qué es una ficha de Google: guía "completa"?',
  description: "Qué es, para qué sirve y cómo se completa.",
  pubDate: "2026-11-24",
  tags: ["seo local", "google"],
  cover: {
    file: "que-es-una-ficha-de-google.jpg",
    alt: "Ficha de Google en un móvil",
  },
};

test("data validates against blogSchema and cover points to assets/blog", () => {
  const { data } = buildPostFrontmatter(input);
  const parsed = schema.parse(data);
  assert.equal(parsed.draft, true);
  assert.equal(
    parsed.cover.src,
    "../../assets/blog/que-es-una-ficha-de-google.jpg",
  );
  assert.deepEqual(parsed.tags, ["seo local", "google"]);
});

test("text always has draft true and never draft false", () => {
  const { text } = buildPostFrontmatter(input);
  assert.match(text, /^draft: true$/m);
  assert.doesNotMatch(text, /draft:\s*false/);
  assert.ok(text.startsWith("---\n") && text.endsWith("---\n"));
  assert.match(
    text,
    /^cover:\n {2}src: "\.\.\/\.\.\/assets\/blog\/.+"\n {2}alt: ".+"$/m,
  );
});

test("titles with quotes and colons stay valid double-quoted scalars", () => {
  const { text } = buildPostFrontmatter(input);
  assert.ok(text.includes(`title: ${JSON.stringify(input.title)}`));
});

test("tags default to an empty list", () => {
  const { data, text } = buildPostFrontmatter({ ...input, tags: undefined });
  assert.deepEqual(data.tags, []);
  assert.match(text, /^tags: \[\]$/m);
});

test("any draft key throws", () => {
  assert.throws(
    () => buildPostFrontmatter({ ...input, draft: false }),
    /draft/,
  );
  assert.throws(() => buildPostFrontmatter({ ...input, draft: true }), /draft/);
});

test("invalid inputs throw", () => {
  const bad = [
    { slug: "Slug Malo" },
    { slug: "-a" },
    { title: "  " },
    { description: "" },
    { pubDate: "24/11/2026" },
    { pubDate: "2026-02-30" },
    { cover: undefined },
    { cover: { file: "a.gif", alt: "x" } },
    { cover: { file: "sub/a.jpg", alt: "x" } },
    { cover: { file: "a.jpg", alt: " " } },
  ];
  for (const override of bad) {
    assert.throws(
      () => buildPostFrontmatter({ ...input, ...override }),
      Error,
      JSON.stringify(override),
    );
  }
});

test("supported cover extensions", () => {
  assert.deepEqual(
    [...COVER_EXTENSIONS],
    ["jpg", "jpeg", "png", "webp", "avif"],
  );
});

let root;
test.before(async () => {
  root = await mkdtemp(join(tmpdir(), "nrd-blog-"));
  await mkdir(join(root, "src/assets/blog"), { recursive: true });
  await mkdir(join(root, "src/content/blog"), { recursive: true });
});
test.after(async () => {
  await rm(root, { recursive: true, force: true });
});

const cli = (extra = []) =>
  spawnSync(process.execPath, [
    "scripts/blog-scaffold.mjs",
    "--slug",
    input.slug,
    "--title",
    input.title,
    "--description",
    input.description,
    "--date",
    input.pubDate,
    "--cover",
    input.cover.file,
    "--alt",
    input.cover.alt,
    "--tags",
    "seo local,google",
    "--root",
    root,
    ...extra,
  ]);
const postPath = () => join(root, "src/content/blog", `${input.slug}.md`);

test("CLI without --write prints the frontmatter and writes nothing", () => {
  const r = cli();
  assert.equal(r.status, 0);
  assert.equal(r.stdout.toString(), buildPostFrontmatter(input).text + "\n");
  assert.equal(existsSync(postPath()), false);
});

const outlineFixture = readFileSync(
  new URL("./fixtures/blog-pipeline/esquema-ok.md", import.meta.url),
  "utf8",
);
const approved = outlineFixture.replace(
  "pendiente de aprobación",
  "aprobado (2026-11-24)",
);
const writeOutline = async (text, name = "esquema.md") => {
  await mkdir(join(root, "seo/contenido", input.slug), { recursive: true });
  await writeFile(join(root, "seo/contenido", input.slug, name), text);
  return `seo/contenido/${input.slug}/${name}`;
};

test("CLI --write without --outline fails and writes nothing", async () => {
  await writeFile(join(root, "src/assets/blog", input.cover.file), "x");
  const r = cli(["--write"]);
  assert.equal(r.status, 1);
  assert.match(r.stderr.toString(), /--write needs --outline/);
  assert.equal(existsSync(postPath()), false);
});

test("CLI --write with a pending outline fails and writes nothing", async () => {
  const outline = await writeOutline(outlineFixture);
  const r = cli(["--write", "--outline", outline]);
  assert.equal(r.status, 1);
  assert.match(
    r.stderr.toString(),
    /outline is not approved \(Estado: pendiente de aprobación\)/,
  );
  assert.equal(existsSync(postPath()), false);
});

test("CLI --write with a lint-failing outline fails and writes nothing", async () => {
  const outline = await writeOutline(
    approved.replace(/^## Fuentes[\s\S]*$/m, ""),
  );
  const r = cli(["--write", "--outline", outline]);
  assert.equal(r.status, 1);
  assert.match(r.stderr.toString(), /Fuentes/);
  assert.equal(existsSync(postPath()), false);
});

test("CLI --write with a different slug in the outline fails", async () => {
  const outline = await writeOutline(
    approved.replace(`Slug: ${input.slug}`, "Slug: otro-slug"),
  );
  const r = cli(["--write", "--outline", outline]);
  assert.equal(r.status, 1);
  assert.match(r.stderr.toString(), /differs from --slug/);
  assert.equal(existsSync(postPath()), false);
});

test("CLI --write fails when the cover is missing", async () => {
  const outline = await writeOutline(approved);
  await rm(join(root, "src/assets/blog", input.cover.file), { force: true });
  const r = cli(["--write", "--outline", outline]);
  assert.equal(r.status, 1);
  assert.equal(existsSync(postPath()), false);
});

test("CLI --write creates the post, then refuses to overwrite it", async () => {
  const outline = await writeOutline(approved);
  await writeFile(join(root, "src/assets/blog", input.cover.file), "x");
  const first = cli(["--write", "--outline", outline]);
  assert.equal(first.status, 0);
  assert.equal(
    first.stdout.toString().trim(),
    `blog-scaffold: wrote src/content/blog/${input.slug}.md`,
  );
  const written = readFileSync(postPath(), "utf8");
  assert.equal(written, buildPostFrontmatter(input).text + "\n");
  assert.match(written, /^draft: true$/m);
  const second = cli(["--write", "--outline", outline]);
  assert.equal(second.status, 1);
  assert.equal(readFileSync(postPath(), "utf8"), written);
});

test("CLI rejects --draft", () => {
  const r = cli(["--draft", "false"]);
  assert.equal(r.status, 1);
});

test("CLI rejects a path in --cover with a Spanish message and writes nothing", async () => {
  const r = cli(["--cover", "src/assets/blog/mi-tema.jpg"]);
  assert.equal(r.status, 1);
  assert.equal(r.stdout.toString(), "");
  assert.match(r.stderr.toString(), /solo el nombre del fichero/);
  assert.match(r.stderr.toString(), /src\/assets\/blog\//);
  const outline = await writeOutline(approved);
  await rm(postPath(), { force: true });
  const w = cli([
    "--cover",
    "src/assets/blog/mi-tema.jpg",
    "--write",
    "--outline",
    outline,
  ]);
  assert.equal(w.status, 1);
  assert.match(w.stderr.toString(), /solo el nombre del fichero/);
  assert.equal(existsSync(postPath()), false);
});

test("CLI rejects a Windows-style path in --cover", () => {
  const r = cli(["--cover", "assets\\mi-tema.jpg"]);
  assert.equal(r.status, 1);
  assert.equal(r.stdout.toString(), "");
  assert.match(r.stderr.toString(), /solo el nombre del fichero/);
});

test("CLI --help documents --cover as the file name only", () => {
  const r = spawnSync(process.execPath, [
    "scripts/blog-scaffold.mjs",
    "--help",
  ]);
  assert.equal(r.status, 0);
  assert.match(r.stdout.toString(), /^Uso: node scripts\/blog-scaffold\.mjs/);
  assert.match(r.stdout.toString(), /--cover/);
  assert.match(r.stdout.toString(), /src\/assets\/blog\//);
});

test("AC3 SCblog-pipeline-skill-3 CLI --write accepts an outline approved automatically with a date", async () => {
  const outline = await writeOutline(
    outlineFixture.replace(
      "pendiente de aprobación",
      "aprobado automáticamente (2027-01-20)",
    ),
  );
  await writeFile(join(root, "src/assets/blog", input.cover.file), "x");
  const r = cli(["--write", "--outline", outline]);
  assert.equal(r.status, 0, r.stderr.toString());
  assert.match(readFileSync(postPath(), "utf8"), /^draft: true$/m);
  await rm(postPath());
});

test("AC3 SCblog-pipeline-skill-3 CLI --write rejects the automatic state without a date", async () => {
  const outline = await writeOutline(
    outlineFixture.replace(
      "pendiente de aprobación",
      "aprobado automáticamente",
    ),
  );
  await writeFile(join(root, "src/assets/blog", input.cover.file), "x");
  const r = cli(["--write", "--outline", outline]);
  assert.equal(r.status, 1);
  assert.match(r.stderr.toString(), /outline is not approved/);
  assert.equal(existsSync(postPath()), false);
});
