## Context

Story [NRD-353](https://nuriaromerodev.atlassian.net/browse/NRD-353), M2 (epic NRD-3), Sprint 33, branch `feat/NRD-353-preferred-source-link` cut from `develop` (e7d7a87). Follow-up of the NRD-326 research (`docs/research/NRD-326-google-preferred-sources.md`, sections 1, 3 and 9): Google documents a deeplink `https://www.google.com/preferences/source?q=<domain>` as an alternative to its JavaScript button. Owner decision of 2026-12-09: deeplink only. Blocks NRD-498 (4-week measurement).

Code as it stands:

- `src/layouts/BlogPostLayout.astro:74-129`: `<article>` with header, optional cover and `<div class="post-prose" data-post-body><slot /></div>` (`:126-128`). Related links render outside the article and only when `relatedLinks.length > 0` (`:132-136`); the closing band follows.
- `scripts/lib/post-contract.mjs:41-47` reads only the inner HTML of `[data-post-body]`, so a link placed after that element leaves the post body baseline unchanged.
- External-link pattern with a hidden new-tab notice: `src/components/ContactForm.astro:153` and `src/pages/contacto.astro:68` (`target="_blank" rel="noopener noreferrer"` plus `<span class="sr-only"> (se abre en una pestaña nueva)</span>`). Shared text link style: `.tpl-link` in `src/styles/template.css:100-116` (underline, hover, `:focus-visible` outline 2px `--sky-signal`).
- Analytics: `src/scripts/analytics-consent.js:30-36` `analyticsEventForLink` maps only booking, `tel:`, `mailto:` and `wa.me` links to events; any other href returns `null`.
- Build checks over `dist/`: pure contract in `scripts/lib/*.mjs`, thin runner `scripts/check-seo-NN.mjs`, fixture test `tests/check-seo-NN.test.js` (pattern of `check-seo-25`). Numbers 25 and 26 are taken; 27 is free on `develop` and in open PRs (#237 of NRD-321 only adds an `seo:indexnow` script but edits the same `package.json` region).
- Drafts carry `data-draft-badge` (`BlogPostLayout.astro:76-82`) and only exist in local preview builds.

## Goals / Non-Goals

**Goals:** one marked, accessible, script-free link on every published post right after the body; a template test and a build check that keep it there and keep the Google button library out.

**Non-Goals:** the JavaScript button, any CSP change, analytics for the link, the link outside blog posts, measuring its effect (NRD-498).

## Decisions

### D1 The URL is site data built from the domain

`src/data/site.ts` exports `preferredSourceUrl`, a template literal joining `https://www.google.com/preferences/source?q=` and `new URL(SITE.url).hostname`. Site facts live in `src/data` (invariant "Data lives in src/data"), the domain is not typed twice, and tests, layout and check import the same constant. The `/preferences/source` form is kept even though Google redirects it to `/preferences/favorites`: it is the documented URL (owner check, 2026-12-09).

### D2 Inline link in the layout, inside the article, after the body

The link is a `<p class="post-preferred-source">` holding one `<a data-preferred-source>` placed between the closing `</div>` of `[data-post-body]` and `</article>`, outside any `relatedLinks` condition, so posts with no related links still show it (AC2) and the body baseline is untouched. No new component: it is one element only used by this layout, and the template test already reads the layout source. `data-preferred-source` is the stable hook that tests and the check count; other body links to the same URL are not counted.

### D3 Same external-link treatment as the rest of the site

`target="_blank" rel="noopener noreferrer"`, class `tpl-link` (visible focus outline from the shared style) and `<span class="sr-only"> (se abre en una pestaña nueva)</span>`, exactly as the contact form review link. Plain text link: no Google logo or button image (AC5), so nothing is fetched from Google and `public/_headers` stays as is. `analyticsEventForLink` already returns `null` for this href; a test pins it instead of changing the script.

### D4 Build guard check-seo-27 over the whole dist

`scripts/lib/preferred-source-contract.mjs` exports a pure `preferredSourceFailures({ pages, url })`; `scripts/check-seo-27.mjs` walks every `index.html` under `dist/`, passes `preferredSourceUrl`, and is appended to `check:seo:dist`. For `/blog/<slug>/` pages without `data-draft-badge` it requires exactly one `a[data-preferred-source]` whose `href` equals the URL; for every page it fails on `news.google.com/swg` or on a `script`, `iframe` or `img` whose `src` points to `news.google.com` or `www.google.com/preferences`. The blog index `/blog/` is not a post and is only scanned for the forbidden patterns. If number 27 is taken when the branch is merged, use the next free number in file, scripts and messages.

**Files** (layer `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `src/data/site.ts` | `export const preferredSourceUrl` |
| 1.1 | modify | `src/layouts/BlogPostLayout.astro` | import; `p.post-preferred-source > a[data-preferred-source]`; `.post-preferred-source` styles |
| 1.1 | modify | `tests/blog-post-template.test.js` | source tests for the link; built-post assertion |
| 1.1 | modify | `tests/analytics-consent.test.js` | `analyticsEventForLink` returns `null` for `preferredSourceUrl` |
| 2.1 | create | `scripts/lib/preferred-source-contract.mjs` | `preferredSourceFailures` |
| 2.1 | create | `scripts/check-seo-27.mjs` | runner |
| 2.1 | create | `tests/check-seo-27.test.js` | fixture tests |
| 2.1 | modify | `package.json` | `check:seo-27`, `check:seo-27:dist`, `check:seo:dist` |

**Interfaces.**

```ts
// src/data/site.ts
export const preferredSourceUrl: string // "https://www.google.com/preferences/source?q=nuriaromero.dev"
```

```js
// scripts/lib/preferred-source-contract.mjs
/** @param {{ pages: { route: string, html: string }[], url: string }} input
 *  @returns {{ failures: string[], posts: number }} */
export function preferredSourceFailures({ pages, url })
```

Runner output: `check-seo-27: <failure>` lines and exit 1, or `check-seo-27: <posts> posts checked, <pages> pages scanned` and exit 0.

**Data.** No schema, storage, settings or migration. One new constant in `src/data/site.ts`.

**Test plan (TDD order).**

1. RED (task 1.1), `tests/blog-post-template.test.js`: `preferredSourceUrl` equals `https://www.google.com/preferences/source?q=nuriaromero.dev` and the layout `article` source holds exactly one `data-preferred-source` with `href={preferredSourceUrl}` and the exact text (AC1, AC6; SCblog-post-layout-1, SCblog-post-layout-7); its index lies after the closing of `data-post-body` and before `</article>`, so it is outside the `relatedLinks.length > 0` block (AC2; SCblog-post-layout-2); it has `target="_blank"`, the `sr-only` " (se abre en una pestaña nueva)" and class `tpl-link` (AC3; SCblog-post-layout-3) and `rel="noopener noreferrer"` (AC4; SCblog-post-layout-4); the `p.post-preferred-source` element holds no `<img`, `<script` or `<iframe` (AC5; SCblog-post-layout-5). With `dist/`, every built post has one `a[data-preferred-source]` with that `href` (AC1). Existing post-contract tests keep passing (SCblog-post-layout-6).
2. RED (task 1.1), `tests/analytics-consent.test.js`: `analyticsEventForLink({ href: preferredSourceUrl, placement: "main", bookingUrl })` is `null` (AC5; SCblog-post-layout-5). This one passes on the current script once the constant exists; it pins behavior.
3. GREEN (task 1.1): D1, D2, D3; `node --test tests/*.test.js`, `pnpm build`.
4. RED (task 2.1), `tests/check-seo-27.test.js` with fixture pages: valid post passes and counts 1 (AC7; SCblog-post-layout-13); post without the link (AC7; SCblog-post-layout-8); two links, count 2 (AC7; SCblog-post-layout-9); wrong `href` (AC7; SCblog-post-layout-10); `news.google.com/swg` on a non-blog page (AC7; SCblog-post-layout-11); `img` with `src` on `www.google.com/preferences` fails (AC5; SCblog-post-layout-5); draft with `data-draft-badge` and no link neither fails nor counts (AC7; SCblog-post-layout-12).
5. GREEN (task 2.1): D4; `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` (AC8; SCblog-post-layout-13).

**Real-browser / e2e checks (QA).** On the dev server, at 375 px and desktop, on a post with related links and on one without (a local fixture or draft is fine): the link sits right after the last paragraph, inside the article, before the related links; Tab reaches it with a visible outline; Enter opens `https://www.google.com/preferences/source?q=nuriaromero.dev` in a new tab; the accessibility tree name ends with "(se abre en una pestaña nueva)"; in the opened tab `window.opener` is `null` and no referrer is sent; DevTools Network shows no request to any Google host caused by the link (before and after accepting analytics), no CSP violation in the console, and no `dataLayer` event when clicking it after consent; text contrast AA, no horizontal overflow.

**GEO page quality.** No freshness, brand, `Organization`, `sameAs` or AI discovery file change; Article `dateModified` untouched (no post Markdown edited). The link text is a plain call to action, no keywords added.

**ADRs relied on.** 0001 (static, headers in `public/_headers`), 0008 (Spanish copy, English code). Check pattern of NRD-328 (`check-seo-25`).

## Owner-account actions (executed by the orchestrator)

- Search Console check that nuriaromero.dev is included in Search generative AI features, before dev-done (refinement P5; original condition: if it fails, the story closes without shipping) - **executable owner action**: configured Search Console API first if it exposes the setting, else her signed-in Chrome in an attended session, else queued in `.claude/state/attended-actions.json`. If the setting turns out to be one the owner must change, that change is a **hard limit** (provider/site setting) and goes back to her.

## Risks / Trade-offs

- The benefit is undocumented in size and only applies to readers who opt in; accepted by the owner, measured in NRD-498.
- Google may change or retire the deeplink format; the check only pins our own URL, so a dead Google page would not be detected by CI. NRD-498 re-checks it.
- `package.json` conflict with PR #237 on the `check:seo:dist` line: resolve by keeping both changes; renumber if 27 is taken first.
- Posts built in a preview with drafts are skipped by the check; drafts still render the link because they share the layout.

## UI spec

Surface mode: Read (blog post). Reference direction: `DESIGN.md` (ink world, `src/styles/template.css` tokens). One element changes; no new component, no new token, no new color.

### Preferred source link (`src/layouts/BlogPostLayout.astro`)

1. **Screens and layout.** Every blog post page (`/blog/<slug>/`, drafts included because they share the layout). Order inside `<article>`: `header.post-header`, optional `figure.post-cover`, `div.post-prose[data-post-body]`, then the new `p.post-preferred-source` as the last child of `<article>`. Outside the article nothing moves: the optional `SeoLocalRelated` section and the `SeoLocalClosing` band follow as today, with the existing `space-y-24` gap. Markup, on one line so no stray whitespace enters the accessible name:
   `<p class="post-preferred-source"><a href={preferredSourceUrl} target="_blank" rel="noopener noreferrer" class="tpl-link" data-preferred-source>Añádenos como fuente preferida en Google<span class="sr-only"> (se abre en una pestaña nueva)</span></a></p>`
2. **Hierarchy.** Secondary, end-of-article note: it must read as the closing line of the article, below the prose in weight, and never compete with the booking button of the closing band (the single filled control, `DESIGN.md` "Buttons"). No icon, no Google logo, no button, no pill, no card (AC5; a pill would also look like the related-links row that follows).
   - Assumption: the paragraph holds only the link, with no lead sentence; the acceptance criteria fix only the link text and an extra claim about Top Stories or AI Mode would need the owner's copy.
3. **States.** Static link, no data-driven states: no loading, empty, error, partial or disabled state. Always rendered (with and without related links, AC2).
4. **Copy (es).** Visible: `Añádenos como fuente preferida en Google` (exact, from AC1). Visually hidden suffix: ` (se abre en una pestaña nueva)` with the leading space, as in `src/components/ContactForm.astro:153` (AC3). No `title` attribute, no `aria-label` (the accessible name is the visible text plus the hidden suffix).
5. **Design system reuse.**
   - Link: `.tpl-link` from `src/styles/template.css:100-116` as is (`--text-body` text, underline `rgb(var(--sky-signal-rgb) / 0.7)` at 0.3em offset, hover `--sky-accent`, `:focus-visible` 2px `--sky-signal` outline at 4px offset, 0.25rem radius). Do not restyle the link in the scoped CSS.
   - Hidden notice: Tailwind `sr-only`, as in `src/pages/contacto.astro:68`.
   - Paragraph, scoped `<style>` in the layout (values taken from the existing post styles):
     - `margin: 3rem 0 0;` (same step as `.post-prose h2` top margin)
     - `padding-top: 1.5rem;`
     - `border-top: 1px solid var(--hairline);` (same rule as `.post-header` bottom border, so the article closes the way it opens)
     - `max-width: 68ch;` (prose measure)
     - `color: var(--text-secondary);` `font-size: 1rem;` `line-height: 1.6;` `overflow-wrap: break-word;` (no `hyphens: auto`: the call to action must not break mid-word)
   - Assumption: the hairline rule and 3rem gap are my call; they separate the note from the last paragraph without a new surface (Hairline Depth Rule) and stay inside the layout file listed in Files.
6. **Responsive.** Same at every width from 320 px: the paragraph spans the article column up to 68ch and the link wraps naturally (at 320 px it takes two lines; the underline follows each line). Nothing stacks, hides or changes; no horizontal overflow.
7. **Interactions.** Hover: color to `--sky-accent` (from `.tpl-link`, 0.2s `--ease-out`). Focus: `:focus-visible` outline from `.tpl-link`. Pressed/visited: no extra style (browser default color is overridden by `.tpl-link`). Click/Enter opens Google in a new tab; the blog tab stays put. No confirmation, no analytics event, no script.
   - Add to the scoped style: `@media (prefers-reduced-motion: reduce) { .post-preferred-source a { transition: none; } }`, mirroring the existing `.post-prose a` rule (`.tpl-link` itself has no reduced-motion rule).
8. **Accessibility hand-off.** Focus order: after the last focusable element of the post body, before the related-links pills (or the closing band booking button when there are none); it follows DOM order, no `tabindex`. Accessible name: "Añádenos como fuente preferida en Google (se abre en una pestaña nueva)". No live announcement needed. The inline line box at 1rem/1.6 is about 25.6 px tall, above the 24 px target-size minimum; do not reduce the font size or line height.
9. **GEO-ready content.** n/a for new sections: the link adds no section, no date and no brand string; it is plain call-to-action text with no keywords.
