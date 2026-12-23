// One reader of the header's CSS: its two viewport bands, the container
// thresholds inside them and the narrowest window that shows the bar (NRD-615).
// Used by the reflow sweep and by the header tests. Pure: it reads strings.

// Body of the first `{ ... }` block whose opening matches `open`.
export function cssBlock(source, open) {
  const start = source.search(open);
  if (start < 0) throw new Error(`header CSS: no block matches ${open}`);
  const brace = source.indexOf("{", start);
  let depth = 0;
  for (let i = brace; i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}" && --depth === 0) return source.slice(brace + 1, i);
  }
  throw new Error(`header CSS: unclosed block ${open}`);
}

export function headerStyle(headerSource) {
  const from = headerSource.indexOf("<style>");
  const to = headerSource.indexOf("</style>");
  if (from < 0 || to < from)
    throw new Error("header source: no <style> element");
  return headerSource.slice(from, to);
}

const BAND_MEDIA = {
  tablet: {
    open: /@media \(width >= 768px\) and \(width < 1024px\)\s*\{/,
    from: 768,
    to: 1024,
    prefix: "md",
  },
  desktop: {
    open: /@media \(min-width: 1024px\)\s*\{/,
    from: 1024,
    to: Infinity,
    prefix: "lg",
  },
};

const QUERY = /@container site-header/;
const THRESHOLD = /@container site-header \(min-width: (\d+(?:\.\d+)?)rem\)/;

// Side padding of the header in a band, in rem, from its `md:px-N` / `lg:px-N`
// utility (Tailwind step N is N * 0.25rem).
function sideRem(headerSource, prefix) {
  const tag = headerSource.match(/<header class="([^"]*)"/)?.[1];
  const step = tag?.match(
    new RegExp(`(?:^|\\s)${prefix}:px-(\\d+(?:\\.\\d+)?)(?=\\s|$)`),
  );
  if (!step) throw new Error(`header markup: no ${prefix}:px-N on <header>`);
  return Number(step[1]) * 0.25;
}

export function headerBands(headerSource) {
  const style = headerStyle(headerSource);
  const out = {};
  for (const [name, def] of Object.entries(BAND_MEDIA)) {
    const media = cssBlock(style, def.open);
    const inner = cssBlock(media, QUERY);
    const threshold = Number(media.match(THRESHOLD)?.[1]);
    if (Number.isNaN(threshold))
      throw new Error(`header CSS: no container threshold in the ${name} band`);
    out[name] = {
      from: def.from,
      to: def.to,
      threshold,
      sideRem: sideRem(headerSource, def.prefix),
      inner,
      outer: media.replace(inner, ""),
    };
  }
  return out;
}

export function rootFontPercent(layoutSource) {
  const n = Number(layoutSource.match(/font-size:\s*(\d+(?:\.\d+)?)%/)?.[1]);
  if (Number.isNaN(n)) throw new Error("layout source: no root font-size %");
  return n;
}

// Narrowest whole window width of the band that shows the bar at `text` percent
// (the text size of the visitor's browser), or null when no window of the band does.
export function narrowestBar({ header, layout, band, text }) {
  const def = headerBands(header)[band];
  if (!def) throw new Error(`unknown header band ${band}`);
  const rootPx = ((16 * text) / 100) * (rootFontPercent(layout) / 100);
  const needed = Math.ceil(
    Number(((def.threshold + 2 * def.sideRem) * rootPx).toFixed(6)),
  );
  const width = Math.max(def.from, needed);
  return width >= def.to ? null : width;
}
