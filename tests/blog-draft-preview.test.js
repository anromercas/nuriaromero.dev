import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { isolatedBuild } from "./helpers/isolated-build.mjs";

const { isDraftPreview, draftSlugsFromSources } =
  await import("../src/lib/draft-preview.ts").catch(() => ({}));

const DRAFT = "borrador-de-prueba";
const CONTROL = "publicado-de-prueba";
const BODY = "## Seccion\n\nTexto neutro del post de prueba.";
const base = {
  description: "Descripcion de prueba",
  pubDate: "2026-11-20",
  tags: [],
};
const posts = [
  {
    slug: DRAFT,
    frontmatter: {
      ...base,
      title: "Borrador de prueba",
      pubDate: "2026-11-21",
      draft: true,
    },
    body: BODY,
  },
  {
    slug: CONTROL,
    frontmatter: { ...base, title: "Publicado de prueba", draft: false },
    body: BODY,
  },
];

const exists = (file) =>
  access(file).then(
    () => true,
    () => false,
  );
const url = (slug) => `/blog/${slug}/`;

describe("isDraftPreview gate", () => {
  test("on only with BLOG_DRAFT_PREVIEW=1 outside production", () => {
    assert.equal(isDraftPreview({ BLOG_DRAFT_PREVIEW: "1" }), true);
    assert.equal(
      isDraftPreview({ BLOG_DRAFT_PREVIEW: "1", CONTEXT: "deploy-preview" }),
      true,
    );
  });
  test("off in production even with the switch", () => {
    assert.equal(
      isDraftPreview({ BLOG_DRAFT_PREVIEW: "1", CONTEXT: "production" }),
      false,
    );
  });
  test("off for any value other than 1", () => {
    for (const value of ["true", "", "0", undefined]) {
      assert.equal(isDraftPreview({ BLOG_DRAFT_PREVIEW: value }), false);
    }
    assert.equal(isDraftPreview({}), false);
  });
});

describe("draftSlugsFromSources", () => {
  test("returns only slugs whose frontmatter has draft: true", () => {
    const slugs = draftSlugsFromSources([
      { name: "a.md", text: "---\ntitle: A\ndraft: true\n---\n\nbody" },
      { name: "b.md", text: "---\ntitle: B\ndraft: false\n---\n\nbody" },
      { name: "c.md", text: "---\ntitle: C\n---\n\ndraft: true in body" },
      { name: "d.mdx", text: "---\r\ndraft: true\r\n---\r\n" },
    ]);
    assert.deepEqual([...slugs].sort(), ["a", "d"]);
  });
});

describe("preview build (BLOG_DRAFT_PREVIEW=1, CONTEXT empty)", () => {
  let site;
  let page;
  let sitemaps;
  let rss;
  let listing;
  let llms;

  before(
    async () => {
      site = await isolatedBuild({
        posts,
        env: { BLOG_DRAFT_PREVIEW: "1", CONTEXT: "" },
      });
      page = await readFile(
        join(site.dist, "blog", DRAFT, "index.html"),
        "utf8",
      ).catch(() => "");
      const names = (await readdir(site.dist)).filter((n) =>
        /^sitemap-.*\.xml$/.test(n),
      );
      sitemaps = (
        await Promise.all(
          names.map((n) => readFile(join(site.dist, n), "utf8")),
        )
      ).join("\n");
      rss = await readFile(join(site.dist, "rss.xml"), "utf8");
      listing = await readFile(join(site.dist, "blog/index.html"), "utf8");
      llms = await readFile(join(site.dist, "llms.txt"), "utf8");
    },
    { timeout: 240_000 },
  );
  after(async () => {
    await site?.cleanup();
  });

  test("renders the draft with one h1 and the badge", () => {
    assert.ok(page.length > 0, "draft page missing");
    assert.equal((page.match(/<h1[\s>]/g) ?? []).length, 1);
    assert.ok(page.includes("Borrador de prueba"));
    const badge = /<p[^>]*data-draft-badge[^>]*>([^<]*)<\/p>/.exec(page);
    assert.ok(badge, "badge missing");
    assert.equal(badge[1], "Borrador · vista previa local, no publicado");
  });
  test("is noindex, nofollow with no canonical", () => {
    assert.ok(/<meta name="robots" content="noindex, nofollow"/.test(page));
    assert.ok(!page.includes('rel="canonical"'));
  });
  test("the published control has no badge", async () => {
    const control = await readFile(
      join(site.dist, "blog", CONTROL, "index.html"),
      "utf8",
    );
    assert.ok(!control.includes("data-draft-badge"));
  });
  test("draft stays out of sitemap, rss, listing and llms.txt", () => {
    assert.ok(!sitemaps.includes(url(DRAFT)));
    assert.ok(!rss.includes(url(DRAFT)));
    assert.ok(!listing.includes(`href="${url(DRAFT)}"`));
    assert.ok(!llms.includes(url(DRAFT)));
    assert.ok(sitemaps.includes(url(CONTROL)));
  });
});

describe("production build with the switch set", () => {
  let site;
  before(
    async () => {
      site = await isolatedBuild({
        posts,
        env: { BLOG_DRAFT_PREVIEW: "1", CONTEXT: "production" },
      });
    },
    { timeout: 240_000 },
  );
  after(async () => {
    await site?.cleanup();
  });

  test("builds no draft page", async () => {
    assert.equal(
      await exists(join(site.dist, "blog", DRAFT, "index.html")),
      false,
    );
  });
});

describe("dev:borradores script", () => {
  test("starts astro dev with the preview switch", async () => {
    const pkg = JSON.parse(
      await readFile(new URL("../package.json", import.meta.url), "utf8"),
    );
    assert.equal(
      pkg.scripts["dev:borradores"],
      "BLOG_DRAFT_PREVIEW=1 astro dev",
    );
  });
});
