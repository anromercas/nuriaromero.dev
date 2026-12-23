# 0023. Build-time text pass over the page body for typographic rules

- Status: Accepted
- Date: 2026-12-14 (updated 2026-12-22, NRD-592: blog posts are included; NRD-611: which responses are changed; NRD-640: where tags and code end)

## Context

Prices come from `src/data/*.ts` (invariant "Data lives in `src/data`") and reach the page through dozens of fields: plan cards, FAQ answers, direct answers, notes, subtitles. They are written with an ordinary space (`499 €`), so a narrow window or enlarged text can leave `€` alone on the next line (NRD-579). Putting a no-break space in the data would change the title, meta description, Open Graph tags, JSON-LD and `llms.txt`, which must keep their text. Applying a helper in every component that prints a price would miss the next field or component that prints one. `SectionHeading.astro:28` already applies the rule to one field by hand.

## Decision

Typographic rules that apply to every visible text of the site run once, at render time, in Astro middleware (`src/middleware.ts`) over the HTML of each page:

- Only the text nodes after `<body` are changed; the `<head>`, tag attributes and the contents of `<script>`, `<style>`, `<textarea>`, `<code>` and `<pre>` are left as they are. A run of text and inline tags (`<strong>`, `<a>`, `<span>`...) counts as one text, so a price whose figure is in bold is joined too.
- A tag ends at its first `>` outside a quoted attribute value, and a quote that never closes is an ordinary character. A `<code>` or `<pre>` counts as code only when it closes before another one of the same name opens (NRD-640).
- The build check reads the page with its own code and its own list of inline tags, never the pass's, so a mistake in the pass cannot hide itself. Tests that read visible prices use the check's reader, `visibleBodyText`, instead of another regex.
- The rules are pure functions in `src/lib/price-text.ts`, tested on strings; the middleware only wires them. Components that need the same rule on a string reuse those functions instead of their own regex.
- Blog post pages (`/blog/<slug>/`) go through the same pass (NRD-592; NRD-579 excluded them at first). A rehype plugin was rejected: it only sees the markdown body, not the H1 and lede the layout prints, and it would be a second text pass.
- The middleware changes only responses that have content and declare `text/html`; it returns any other response as it came. A changed page keeps its status and headers, and a declared size is corrected to the new content (NRD-611). Tests run the real middleware through `tests/helpers/load-middleware.mjs` instead of reading its source.
- The output stays fully static: Astro runs the middleware at build time for prerendered pages (and in the dev server), with no adapter and no runtime.

The first rule is "keep a price figure and its euro sign on one line" (a figure, ordinary white space, `€` becomes figure, U+00A0, `€`).

## Consequences

- A new price in `src/data` is kept together on any page without anyone marking it.
- Visible text in the build contains U+00A0 inside prices. Checks and tests that compare visible text must normalise white space (`\s` already matches U+00A0 in JavaScript); a comparison with a literal ordinary space is a bug to fix in the extractor, not in the data.
- Any further body-wide text rule goes into `src/lib/price-text.ts` (or a sibling module) and this middleware, with a test on strings and a build test; designs must not add a second middleware for text.
- Head, structured data, `llms.txt` and endpoints (`rss.xml`, `/ai/*.json`) are out of reach of the pass by construction.

## Evidence

- `src/middleware.ts`, `src/lib/price-text.ts` (NRD-579).
- `src/components/seo-local/SectionHeading.astro` (uses `keepPricesTogether`).
- `tests/nrd-579-price-no-wrap.test.js`, `tests/nrd-592-blog-price-no-wrap.test.js`, `tests/nrd-611-price-middleware.test.js`, `tests/helpers/load-middleware.mjs`, `tests/nrd-640-price-markup.test.js`.
- `scripts/check-seo-29.mjs` (fails when a built blog price can break), `scripts/lib/blog-price-contract.mjs` (`visibleBodyText`).
