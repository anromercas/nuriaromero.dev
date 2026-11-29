// Local-only switch to render blog drafts (`draft: true`) for preview.
// Never active on Netlify production builds (CONTEXT=production), even when
// the variable is set there (ADR 0009: no hosted previews).
export const DRAFT_PREVIEW_VAR = "BLOG_DRAFT_PREVIEW";

export function isDraftPreview(
  env: Record<string, string | undefined>,
): boolean {
  return env[DRAFT_PREVIEW_VAR] === "1" && env.CONTEXT !== "production";
}

/** Slugs whose frontmatter has `draft: true`; input is { name: "<slug>.md", text } per file. */
export function draftSlugsFromSources(
  files: { name: string; text: string }[],
): Set<string> {
  const slugs = new Set<string>();
  for (const { name, text } of files) {
    const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? "";
    if (/^draft:\s*true\s*$/m.test(front)) {
      slugs.add(name.replace(/\.mdx?$/, ""));
    }
  }
  return slugs;
}
