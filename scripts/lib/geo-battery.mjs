// Guard for the GEO question battery (seo.geo.questions in .claude/harness.json).
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { wasDraft } from "./blog-posts.mjs";

/** Every .md/.mdx source in `dir`, grouped by slug: Map<slug, {file, text}[]>. */
export async function readBlogSources(dir) {
  const names = (await readdir(dir))
    .filter((name) => /\.mdx?$/.test(name))
    .sort();
  const sources = new Map();
  for (const file of names) {
    const slug = file.replace(/\.mdx?$/, "");
    const text = await readFile(join(dir, file), "utf8");
    sources.set(slug, [...(sources.get(slug) ?? []), { file, text }]);
  }
  return sources;
}

/**
 * One message per failure, `«question» → page: reason`; [] when all is fine.
 * `blogSources` is the output of readBlogSources; `pageExists(name)` receives
 * the src/pages file name (`index.astro` for the home).
 */
export function geoBatteryFailures(questions, { blogSources, pageExists }) {
  const failures = [];
  for (const { question, page } of questions) {
    if (page === undefined) continue;
    const fail = (reason) =>
      failures.push(`«${question}» → ${page}: ${reason}`);
    if (!page.endsWith("/")) {
      fail("sin barra final");
      continue;
    }
    const slug = page.replace(/^\/|\/$/g, "");
    if (page.startsWith("/blog/")) {
      const files = blogSources.get(slug.slice(5)) ?? [];
      if (files.length === 0) fail("no existe en el sitio");
      else if (files.length > 1) {
        fail(
          `existe en dos ficheros fuente (${files.map((f) => f.file).join(", ")})`,
        );
      } else if (wasDraft(files[0].text)) {
        fail("es un post en borrador o sin marcar claramente como publicado");
      }
    } else if (!pageExists(`${slug === "" ? "index" : slug}.astro`)) {
      fail("no existe en el sitio");
    }
  }
  return failures;
}
