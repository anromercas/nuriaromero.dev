// NRD-387: contract for the images inside blog post bodies. Pure string parsing
// over the post's source Markdown so it runs on drafts (never built) and on
// fixtures in tests; check-seo-26 is the thin CLI around it.
//
// Weight limit: 102400 bytes, the cover guard's number (NRD-328, ADR 0019),
// measured on the SOURCE file. That is exact for SVG (shipped as is) and an
// upper bound for raster images, which Astro optimises at build: a raster body
// image over 100 KB at source is a signal to resize it before adding it.

export const DEFAULT_MAX_BYTES = 102400;

/** Blank frontmatter and fenced code blocks, keeping every line break. */
function blankIgnored(text) {
  const lines = text.split("\n");
  let i = 0;
  if (/^---\s*$/.test(lines[0] ?? "")) {
    const end = lines.findIndex((l, n) => n > 0 && /^---\s*$/.test(l));
    if (end > 0) for (; i <= end; i += 1) lines[i] = "";
  }
  let fence = null;
  for (; i < lines.length; i += 1) {
    const m = /^ {0,3}(`{3,}|~{3,})/.exec(lines[i]);
    if (fence) {
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length)
        fence = null;
      lines[i] = "";
    } else if (m) {
      fence = m[1];
      lines[i] = "";
    }
  }
  return lines.join("\n");
}

const attr = (tag, name) => {
  const m = new RegExp(
    `\\s${name}(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+)))?(?=[\\s>/])`,
    "i",
  ).exec(tag);
  if (!m) return undefined;
  return m[1] ?? m[2] ?? m[3] ?? "";
};

/**
 * @param {string} markdownSource
 * @returns {{ line: number, src: string, alt: string | null, kind: "markdown" | "html" | "reference" }[]}
 */
export function bodyImages(markdownSource) {
  const body = blankIgnored(markdownSource);
  const lineAt = (index) => body.slice(0, index).split("\n").length;
  const found = [];

  for (const m of body.matchAll(
    /!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g,
  ))
    found.push({
      index: m.index,
      line: lineAt(m.index),
      src: m[2],
      alt: m[1],
      kind: "markdown",
    });

  for (const m of body.matchAll(/!\[([^\]]*)\]\[([^\]]*)\]/g))
    found.push({
      index: m.index,
      line: lineAt(m.index),
      src: m[2] || m[1],
      alt: m[1],
      kind: "reference",
    });

  for (const m of body.matchAll(/<img\b[^>]*>/gi))
    found.push({
      index: m.index,
      line: lineAt(m.index),
      src: attr(m[0], "src") ?? "",
      alt: attr(m[0], "alt") ?? null,
      kind: "html",
    });

  return found
    .sort((a, b) => a.index - b.index)
    .map(({ index, ...image }) => image);
}

const isRemote = (src) => /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(src);

/**
 * @param {{ posts: { file: string, text: string }[],
 *           resolve: (postFile: string, src: string) => string,
 *           fileSize: (absolutePath: string) => number | undefined,
 *           maxBytes?: number }} input
 * @returns {{ failures: string[], images: number }}
 */
export function bodyImageFailures({
  posts,
  resolve,
  fileSize,
  maxBytes = DEFAULT_MAX_BYTES,
}) {
  const failures = [];
  let images = 0;

  for (const { file, text } of posts) {
    for (const image of bodyImages(text)) {
      images += 1;
      const at = `${file}:${image.line}: image ${image.src}`;
      if (!(image.alt ?? "").trim())
        failures.push(`${at} has a missing or blank alt`);
      if (image.kind === "reference") {
        failures.push(`${at} is reference-style; use an inline image`);
        continue;
      }
      if (isRemote(image.src)) {
        failures.push(`${at} is remote; body images must be local files`);
        continue;
      }
      const size = fileSize(resolve(file, image.src));
      if (size === undefined) failures.push(`${at} file not found`);
      else if (size > maxBytes)
        failures.push(
          `${at} is ${size} bytes, over the ${maxBytes} byte limit`,
        );
    }
  }

  return { failures, images };
}
