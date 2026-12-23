// Text shaping for the weekly idea report: one line per cell, bounded length,
// vertical bar escaped. Always clip first, then cell: cutting after escaping
// could split `\|` and break the row.
export const MAX_REPORT_TEXT = 200;
const MARK = "… [recortado]";

/** Every run of white space (U+0085 included) becomes one space; trimmed. */
export function oneLine(text) {
  return String(text)
    .replace(/[\s\u0085]+/gu, " ")
    .trim();
}

/** `oneLine`, then the first `max` code points plus the cut mark when longer. */
export function clip(text, max = MAX_REPORT_TEXT) {
  const chars = [...oneLine(text)];
  return chars.length > max
    ? `${chars.slice(0, max).join("")}${MARK}`
    : chars.join("");
}

/** One-line table cell with the vertical bar escaped. */
export function cell(text) {
  return oneLine(text).replace(/\|/g, "\\|");
}
