// NRD-805: the lines of the copy block of a docs/page-copy document, as the
// page must show them.
const COPY_BLOCK = /<!-- copy:start -->([\s\S]*?)<!-- copy:end -->/;
const OPTIONAL = /^>\s*Opcional \(P\d\)/;

/** Lines of the copy block without "Opcional" lines and Markdown markers. */
export function copyLines(markdown) {
  const block = markdown.match(COPY_BLOCK)?.[1];
  if (block === undefined)
    throw new Error("the copy block markers are missing");
  return block
    .split("\n")
    .filter((line) => !OPTIONAL.test(line))
    .map((line) =>
      line
        .replace(/^#+\s+|^-\s+/, "")
        .replace(/\*\*/g, "")
        .trim(),
    )
    .filter(Boolean);
}
