## Context

Story [NRD-484](https://nuriaromerodev.atlassian.net/browse/NRD-484), M1 (epic NRD-2), Sprint 33, branch `feat/NRD-484-long-text-zoom-reflow` cut from `develop` (1f36567). Second of the series NRD-478 → NRD-484 → NRD-485 (PO order, 2026-12-09); blocks NRD-485 and NRD-480.

**Series and edit surfaces.** No file of this change is edited by NRD-478 or NRD-485. Effect overlap only: NRD-478 D1 adds `overflow-wrap: break-word` to `.tpl-display` in `src/styles/template.css`, and the post title is `h1.tpl-display.post-title`; D3 still adds the rule to `.post-title` (see D3). QA of this story uses `scripts/reflow-sweep.mjs` from NRD-478, which merges first.

Code as it stands (`develop` 1f36567):

- `src/layouts/LegalLayout.astro:30-34`: H1 `text-3xl font-bold tracking-tight text-white sm:text-4xl mb-2` (the breadcrumb name), outside `.entry-content`; `:39-41` `<div class="entry-content"><slot /></div>`. Legal content styles are global in `src/components/EntryContentStyles.astro` (shared with blog posts), so the rule goes on the legal wrapper, not in that shared file. No `<table>` in the legal pages, only `h2`, `p`, `ul`.
- Long tokens in the legal pages: `{SITE.email}` as text (`src/pages/aviso-legal.astro:23`, `src/pages/privacidad.astro:25`) and as `mailto:` link (`aviso-legal.astro:73`, `privacidad.astro:97`, `cookies.astro:71`), `{SITE.url}` (`aviso-legal.astro:26`), headings such as `<h2>1. Datos identificativos</h2>`.
- `src/pages/contacto.astro:19-20` `const textLink = "rounded-sm text-sky-300 underline ..."`; `:68` one paragraph with the `mailto:` link and the LinkedIn link, both `class={textLink}`. `tests/contact-template.test.js:164` pins `mailto:${SITE.email}`.
- `src/layouts/BlogPostLayout.astro:83` `<h1 class="tpl-display post-title">`; `:198-203` `.post-title { max-width: 24ch; margin; font-size: clamp(2rem, 5vw, 2.75rem); line-height: 1.1 }`, no wrapping rule. Body text already breaks words (`:228-235`, NRD-442; `tests/blog-post-template.test.js:264-271` forbids `hyphens` on headings).
- Pattern: `src/components/Footer.astro:45` `[overflow-wrap:anywhere]` on the email, `tests/footer-reflow.test.js:30-34`.

## Goals / Non-Goals

**Goals:** legal emails, URL, headings and H1, the contact email and every post title fit 320 and 375 px with text at 200 %; nothing moves at 100 %; the post rule protects future posts.

**Non-Goals:** editing legal text or legal page files; editing post Markdown; the shared `EntryContentStyles.astro`; 768 px (NRD-480); template pieces (NRD-478) and sections (NRD-485).

## Decisions

### D1 Legal wrapping lives in LegalLayout, not in the legal pages

`LegalLayout.astro` adds the Tailwind utility `break-words` (`overflow-wrap: break-word`) to the H1 class list and to the `.entry-content` wrapper. The content is block flow (headings, paragraphs, lists, no table or flex), so `break-word` is enough and inherits to every email, URL and heading; it only breaks a token that does not fit, so at 100 % nothing moves (AC4). Editing the three legal page files was rejected: the text must not change (story notes) and a change to legal pages is on the radical list (PRD section 9); a layout rule keeps them untouched. `EntryContentStyles.astro` is not touched because posts share it and already have their own rule.

### D2 Only the contact email gets the break rule

The `mailto:` link of `contacto.astro:68` becomes `class:list={[textLink, "[overflow-wrap:anywhere]"]}`, the footer pattern. `anywhere` (not `break-word`) because the link is inline in a paragraph and the address has no break opportunity; it also lowers the link's min-content, which is harmless in block flow. The LinkedIn link keeps `class={textLink}`, so it cannot change (AC4, story note: shared class). `textLink` itself is not edited.

### D3 The post title rule lives in the post layout

`.post-title` gains `overflow-wrap: break-word` and no `hyphens`, so a word wider than the column breaks only where it overflows and the rest of the title wraps at spaces as today. NRD-478's `template.css` rule would already reach the title through `.tpl-display`, but the post layout owns this guarantee for every post present and future (AC6) and the story asks the test to check the post layout rule; the declaration is redundant in the cascade by design and costs nothing. Hyphenation of the whole title was rejected (story note: no syllable splitting of the title).

### D4 One test file, source rules, one test per cause

`tests/long-text-reflow.test.js` reads the three sources (pattern of `tests/footer-reflow.test.js`): the LegalLayout class lists, the contact links, the `.post-title` rule block. Real widths are proven by QA with the sweep, not in CI. No post Markdown is read: the title test is about the layout rule (story note).

**Files** (layer `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `src/layouts/LegalLayout.astro` | H1 class list, `.entry-content` wrapper class list |
| 1.1 | modify | `src/pages/contacto.astro` | `mailto:` link `class:list` |
| 1.1 | create | `tests/long-text-reflow.test.js` | legal and contact tests |
| 1.2 | modify | `src/layouts/BlogPostLayout.astro` | `.post-title` rule |
| 1.2 | modify | `tests/long-text-reflow.test.js` | post title test |

**Interfaces:** none (CSS and class lists only).

**Data:** none.

**Test plan (TDD order):**

1. Task 1.1, `tests/long-text-reflow.test.js` first (RED on the current sources): the `<h1` class list of `LegalLayout.astro` contains `break-words` (SClegal-pages-2, SClegal-pages-3, AC1); the `entry-content` wrapper class list contains `break-words` (SClegal-pages-1, SClegal-pages-3, AC1); the `mailto:` link of `contacto.astro` has `[overflow-wrap:anywhere]` and `textLink`, the LinkedIn link has `class={textLink}` unchanged (SCcontact-page-1, SCcontact-page-2, SCcontact-page-3, AC2, AC4).
2. Task 1.2, same file (RED): the `.post-title { ... }` block of `BlogPostLayout.astro` contains `overflow-wrap: break-word` and no `hyphens` (SCblog-post-layout-1, SCblog-post-layout-2, SCblog-post-layout-3, AC3, AC6).
3. Every task closes with `node --test tests/*.test.js` (including `contact-template`, `blog-post-template`), `pnpm build` and `pnpm check:seo:dist` (AC5). SClegal-pages-4, SCblog-post-layout-4 (AC4) are proven by QA.

**Real-browser / e2e checks** (QA, PR head build, `scripts/reflow-sweep.mjs` from NRD-478):

- `node scripts/reflow-sweep.mjs --only /aviso-legal/,/privacidad/,/cookies/,/contacto/` plus every `/blog/<slug>/`: no legal text, H1, contact email or `.post-title` among the offenders at 320 and 375 px (AC1, AC2, AC3). Remaining offenders from NRD-478 or NRD-485 causes are expected and named by the report.
- `diferencia-entre-seo-y-sem` at 320 px and `pagina-web-para-restaurantes-que-necesita` at 320 and 375 px with text at 200 %: the title breaks the long word and reads in full (AC3). AC6: temporarily inject a long word into a post title through DevTools (no file change) and check the same.
- Screenshots before/after at 1280 and 375 px with text at 100 % of the three legal pages, `/contacto/` and two posts: identical (AC4). `git diff develop -- src/pages/aviso-legal.astro src/pages/privacidad.astro src/pages/cookies.astro` is empty.

**ADRs relied on:** 0006 (node:test and TDD), 0002 (Tailwind utilities), 0003 (single app layer).

## Risks / Trade-offs

- `break-word` splits a too-long word at any character, not at a syllable; accepted (read in full, several lines if needed).
- If the legal content one day gets a table, `break-word` does not shrink table columns; out of scope, noted for NRD-480.
- `[overflow-wrap:anywhere]` is a Tailwind arbitrary property: it must appear literally in the source so the JIT emits it (it does, as in `Footer.astro`).

## UI spec

Scope: no new screen, component, copy or token. The change only decides where a token that does not fit its line may break, at 320 and 375 px with text at 200 %. At 100 % every page renders pixel-identical (AC4), because both `overflow-wrap` values used only act on a token wider than its line. Mode: Read (legal pages, posts) and Persuade (contact), unchanged.

### Shared wrapping rules (all three surfaces)

- Break order, from preferred to last resort: spaces and existing break opportunities (as today) → inside the one token that overflows. Nothing else in the line moves.
- No hyphen glyph is ever inserted: no `hyphens: auto`, no `&shy;`, no `<wbr>` in content. Assumption: the story forbids syllable splitting of the title and legal text must not change; a hyphen inserted into an email or URL would also misrepresent it (a reader could copy `nuria-romero.dev`).
- No `word-break: break-all` anywhere: it breaks words that would fit and changes layout at 100 %.
- No `text-overflow: ellipsis`, `overflow: hidden`, horizontal scroll container or font-size reduction as a fix: every character stays visible and the text size the user chose is respected (WCAG 1.4.4, 1.4.10).
- A broken email or URL keeps its link: one `<a>` with one focus ring that wraps across lines; underline, colour, hover and focus styles continue on every line fragment.

### Legal pages: `src/layouts/LegalLayout.astro` (`/aviso-legal/`, `/privacidad/`, `/cookies/`)

1. Screens and layout: unchanged. Order: breadcrumbs, H1, "Última actualización" line, `.entry-content`. Legal page files untouched.
2. Hierarchy: unchanged; H1 stays `text-3xl sm:text-4xl font-bold tracking-tight text-white`.
3. States: n/a (static text).
4. Copy: no change; the legal text, the email `nuriaromero.dev@gmail.com` and `https://nuriaromero.dev` render exactly as written.
5. Design system reuse: Tailwind utility `break-words` (`overflow-wrap: break-word`) added to the existing H1 class list and to the `.entry-content` wrapper `div`. Content styles stay in `src/components/EntryContentStyles.astro`, not edited (shared with posts). `break-word` inherits to `h2`, `p`, `li` and `a` inside the wrapper.
6. Responsive: 320 and 375 px at 200 %: the email breaks at the character where it reaches the column edge (for example `nuriaromero.dev@gmai` / `l.com`), on as many lines as needed; long headings such as "1. Datos identificativos" wrap at spaces first and break a word only if one word alone is wider than the column; the H1 behaves the same. At 640 px (`sm`) and up and at 100 % on every width: no visible change.
7. Interactions: `mailto:` links keep the current `.entry-content a` hover and focus; the focus outline follows the wrapped fragments.
8. Accessibility hand-off: no DOM or name change; screen readers read the email and URL unbroken because no characters are inserted.
9. GEO-ready content: n/a (no content change; the "Última actualización" date is the existing one, untouched).

### Contact page: `src/pages/contacto.astro`, "Datos de contacto" paragraph

1. Screens and layout: unchanged paragraph (`max-w-[65ch] text-base leading-relaxed text-slate-300`).
2. Hierarchy: n/a, no change.
3. States: n/a.
4. Copy: no change.
5. Design system reuse: only the `mailto:` link gains the arbitrary property `[overflow-wrap:anywhere]` next to `textLink`, the same pattern as the footer email in `src/components/Footer.astro:45`. `textLink` itself and the LinkedIn link stay exactly as they are.
6. Responsive: at 320 and 375 px with 200 % text the email starts on the line where it fits after "escribirme a" and, if still too wide, breaks at the column edge; the rest of the sentence ("o encontrarme en LinkedIn...") reflows after it as normal text. At 100 % on every width: identical.
7. Interactions: hover (`hover:text-white`) and `focus-visible` outline in `sky-400` apply to every fragment of the wrapped email. Assumption: a single outline box per fragment is the browser default for inline links and is accepted, as on the footer email.
8. Accessibility hand-off: accessible name stays the email text; no change to LinkedIn's "(se abre en una pestaña nueva)" sr-only suffix.
9. GEO-ready content: n/a.

### Blog post title: `src/layouts/BlogPostLayout.astro`, `h1.tpl-display.post-title`

1. Screens and layout: unchanged position (after the draft badge, before `.post-lede`).
2. Hierarchy: the title remains the display element; `max-width: 24ch`, `font-size: clamp(2rem, 5vw, 2.75rem)`, `line-height: 1.1` unchanged.
3. States: draft badge and its placement unchanged.
4. Copy: no post Markdown or title text changes.
5. Design system reuse: `.post-title` gains `overflow-wrap: break-word`, no `hyphens`. Same declaration the body already uses in `.post-prose` (`BlogPostLayout.astro:228-235`); `tests/blog-post-template.test.js` keeps forbidding `hyphens` on headings.
6. Responsive: at 320 and 375 px with 200 % text, titles wrap at spaces as today; only a word wider than the column (for example in `diferencia-entre-seo-y-sem` and `pagina-web-para-restaurantes-que-necesita`) breaks at the edge, without a hyphen, and the title can run to more lines. Line-height 1.1 stays: broken fragments sit as tight as other title lines. Assumption: a mid-word break without a hyphen is accepted over a smaller display size, because shrinking the type would defeat the 200 % text the reader chose. At 100 % on every width: identical.
7. Interactions: n/a (title is not interactive).
8. Accessibility hand-off: the H1 text and the page heading outline are unchanged.
9. GEO-ready content: n/a for this change; title text and brand string untouched.
