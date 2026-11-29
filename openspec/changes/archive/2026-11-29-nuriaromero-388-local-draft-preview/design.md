## Context

Story [NRD-388](https://nuriaromerodev.atlassian.net/browse/NRD-388).

- Draft filters: `src/pages/blog/[slug].astro:7` (`getStaticPaths`), `src/pages/blog/index.astro:15`, `src/pages/rss.xml.ts:8`, all `!data.draft`; `src/lib/freshness.ts:76` skips drafts for dates. `public/llms.txt` is hand-kept (no draft link, tested).
- Sitemap: `@astrojs/sitemap` in `astro.config.mjs` lists every built page except the `filter`; the file already parses blog frontmatter with `readdirSync` (`getBlogLastmodBySlug`), the pattern reused for draft slugs.
- `Layout.astro:28-41` takes `noindex`; `SEO.astro:28-34` then writes `noindex, nofollow` and drops canonical and `og:url`.
- `BlogPostLayout.astro` header (`post-header`, `post-title`, `post-lede`, `post-meta`) renders title, lede and dates; the `.post-*` rules live in the layout's scoped `<style>` (`BlogPostLayout.astro:141-240`), while `src/styles/template.css` holds the shared `tpl-*` classes and tokens.
- Netlify sets `CONTEXT=production` on production builds; `src/lib/google-reviews.ts:79` already gates on `process.env.CONTEXT !== "production"`.
- `tests/helpers/isolated-build.mjs` copies `process.env` into the build child and merges `env`; `tests/blog-drafts.test.js` (NRD-327) uses it with no `env`.

## Goals / Non-Goals

**Goals:** the owner sees a draft locally at its real URL with the real template, marked "Borrador", never indexable, never listed, never in production.

**Non-Goals:** hosted previews, listing drafts, changing the drafts test.

## Decisions

**Approach.** One pure gate, `isDraftPreview(env)`, true only for `BLOG_DRAFT_PREVIEW === "1"` and `CONTEXT !== "production"`; the production guard lives in the gate itself so no caller can forget it. Only `getStaticPaths` of the post page uses it: the listing, RSS and freshness keep their `!data.draft` filters, so a preview cannot leak into lists. The layout derives `noindex` and the badge from `post.data.draft` (a draft page only exists in preview). The sitemap excludes draft slugs read from frontmatter in `astro.config.mjs` — a no-op in normal builds, a guard in preview builds. The switch also works in `astro build` (not only `astro dev`) so the behaviour is testable with the existing isolated build helper; a preview `dist/` is never deployed because Netlify builds only `main` with `CONTEXT=production` (ADR 0009). The helper drops an inherited `BLOG_DRAFT_PREVIEW` before merging `env`, so the unedited NRD-327 test cannot be flipped by the developer's shell. `dev:borradores` uses POSIX inline env (the owner and CI run macOS/Linux; no `cross-env` dependency).

**Files (all layer `app`):**

| Action | Path | What |
|---|---|---|
| create | `src/lib/draft-preview.ts` | `DRAFT_PREVIEW_VAR`, `isDraftPreview(env)`, `draftSlugsFromSources(files)` |
| modify | `src/pages/blog/[slug].astro` | filter `({ data }) => !data.draft \|\| isDraftPreview(process.env)` |
| modify | `src/layouts/BlogPostLayout.astro` | `const isDraft = post.data.draft === true`; `<Layout noindex={isDraft}>`; badge `<p class="post-draft-badge" data-draft-badge>Borrador · vista previa local, no publicado</p>` at the top of `post-header`; `.post-draft-badge` rule (per the `## UI spec`) in the layout's scoped `<style>`, next to `.post-header`, using the global tokens |
| modify | `astro.config.mjs` | `blogDraftPaths` from frontmatter (`/^draft:\s*true\s*$/m`) via `draftSlugsFromSources`; sitemap `filter` drops `/blog/<slug>/` in that set |
| modify | `package.json` | `"dev:borradores": "BLOG_DRAFT_PREVIEW=1 astro dev"` |
| modify | `tests/helpers/isolated-build.mjs` | `delete env.BLOG_DRAFT_PREVIEW` next to the `GOOGLE_*` deletions, before `Object.assign(env, extraEnv)` |
| create | `tests/blog-draft-preview.test.js` | unit + two isolated builds |
| modify | `.claude/skills/blog-pipeline/SKILL.md` | step 4 preview item (shared path routed to `app`) |
| modify | `tests/blog-pipeline-skill.test.js` | step 4 assertion |

**Interfaces.**

```ts
// src/lib/draft-preview.ts
export const DRAFT_PREVIEW_VAR = "BLOG_DRAFT_PREVIEW";
export function isDraftPreview(env: Record<string, string | undefined>): boolean;
/** Slugs whose frontmatter has `draft: true`; input is { name: "<slug>.md", text } per file. */
export function draftSlugsFromSources(files: { name: string; text: string }[]): Set<string>;
```

**Data.** None (no schema, no settings). New env var `BLOG_DRAFT_PREVIEW`: local only, not a secret, never set on Netlify; not added to any `.env*` file.

**Test plan (TDD order).** All in `tests/blog-draft-preview.test.js` unless noted; fixtures as in `tests/blog-drafts.test.js` (`borrador-de-prueba` draft, `publicado-de-prueba` control).

1. Unit `isDraftPreview`: `{BLOG_DRAFT_PREVIEW:"1"}` true; `{...,"CONTEXT":"production"}` false; `"true"`, `""`, missing false (scenario "Switch value other than 1"). Unit `draftSlugsFromSources`: draft vs published sources.
2. Isolated build A, `env: { BLOG_DRAFT_PREVIEW: "1", CONTEXT: "" }`: draft page exists, one `<h1>` with the title, `data-draft-badge` with "Borrador", `noindex, nofollow` meta, no `rel="canonical"` (scenario "Preview build renders the draft"); draft URL absent from sitemap files, `rss.xml`, `blog/index.html`, `llms.txt`, control present in sitemap (scenario "Preview build keeps the draft unlisted"). RED: before the change the page does not exist.
3. Isolated build B, `env: { BLOG_DRAFT_PREVIEW: "1", CONTEXT: "production" }`: draft page absent (scenario "Production build with the variable set"). Note: B passes before the change too; it pins the guard, the RED for the guard is the unit test of step 1.
4. `tests/blog-drafts.test.js`: unchanged; run it with `BLOG_DRAFT_PREVIEW=1 node --test tests/blog-drafts.test.js` to prove the helper change (scenario "Default build unchanged"; RED before the helper edit once the preview exists).
5. `package.json` `dev:borradores` value and the skill step 4 slice containing `pnpm dev:borradores` and `/blog/<slug>/` (`tests/blog-pipeline-skill.test.js`).

Before-hook timeouts `240_000` like the drafts test; both builds in one `before` to share the file.

**Real-browser / e2e checks (QA).**

- `pnpm dev:borradores`, open `/blog/<a draft slug>/` (create a throwaway draft fixture locally if none exists): same template as a published post, cover and body images render, the "Borrador" badge is visible above the title, readable contrast on the dark ground, no layout overflow at 375 px, focus order unchanged.
- View source of that page: `noindex, nofollow`, no canonical.
- `/blog/` on the same server does not list the draft.
- `pnpm dev` (no variable): the draft URL is a 404.

**ADRs relied on.** ADR 0009 (deploy budget, no previews), ADR 0019 (isolated fixture builds), ADR 0020 (pipeline).

## Risks / Trade-offs

- A preview `dist/` built locally contains draft pages; it is never deployed (Netlify builds `main` itself) and each page is `noindex`. Accepted.
- `check-seo-*` scripts run on a preview `dist/` may flag draft pages (for example missing internal links); they are only run on normal builds in CI. Documented in the skill line ("preview only, never run the SEO checks on it").
- Two extra isolated builds add about a minute to the unit suite.

## UI spec

One element changes: the draft badge in the post header of `src/layouts/BlogPostLayout.astro`. Everything else on the draft page (breadcrumbs, title, lede, meta line, cover, body, related links, closing band) is the published template, unchanged. A published post renders no badge and no trace of it (no empty or hidden element).

### Draft badge (`.post-draft-badge`, `[data-draft-badge]`)

1. **Screens and layout.** Only on `/blog/<slug>/` of a draft in a preview build (`post.data.draft === true`). It is the first child of `header.post-header`, above `h1.post-title`; the header keeps its padding, bottom hairline and order: badge, title, lede, meta.
2. **Hierarchy.** A status label, not a heading: it must be the first thing the owner sees in the header, but the `h1` stays the dominant element. Reading order: badge, title, lede, meta.
3. **States.** One static state (draft in preview). No loading, empty, error or disabled states: the element is server-rendered or absent.
4. **Copy.** Exact text, single line of markup, no extra spans: `Borrador · vista previa local, no publicado` (middle dot U+00B7 with one space on each side). Sentence case; the CSS never transforms it.
5. **Design system reuse.** A pill badge composed from the existing global tokens (defined for `src/styles/template.css`; the shape of the "Recomendado" badge in `src/components/seo-local/SeoLocalPlans.astro`, without its reserved yellow). Rule, added to the scoped `<style>` of `src/layouts/BlogPostLayout.astro` next to `.post-header` (decided by the Tech Lead: every `.post-*` rule lives there and the badge is used only by this layout):
   - `display: inline-block; max-width: 100%; margin: 0 0 1rem;`
   - `padding: 0.25rem 0.75rem; border: 1px solid var(--sky-signal); border-radius: 999px; background: var(--card-surface);`
   - `color: var(--text-body); font-size: 0.875rem; font-weight: 600; line-height: 1.4;` no `text-transform`, no `letter-spacing`.
   - Assumption: `sky-signal` border, the "this is the part that matters" stroke of DESIGN.md, marks the status; yellow is reserved (The Reserved Yellow Rule) and `status-error`/`status-success` are form feedback only.
   - Assumption: no icon or dot (DESIGN.md bans glyph icons; text plus border is enough for a local-only marker).
   - Assumption: `margin-bottom: 1rem` (between the label sizes and the 1.25rem title margin) keeps the badge visually attached to the title.
6. **Responsive.** 320 px and up, same markup. The string does not fit on one line at 320-479 px (content width 288 px), so it wraps:
   - `@media (max-width: 479px) { .post-draft-badge { border-radius: 0.5rem; } }` so a two-line badge reads as a tag, not a stretched pill. Assumption: 0.5rem is the existing "interactive rows" radius of DESIGN.md Shapes; 479 px is the breakpoint the post prose already uses.
   - No horizontal overflow at any width (`max-width: 100%`, normal wrapping).
7. **Interactions.** None: not a link or control, not focusable, no hover, no transition, no animation.
8. **Accessibility hand-off.** Plain `<p>`, no `role`, no `aria-live` (static content), not `aria-hidden` (screen-reader users must hear it is a draft). It comes before the `h1` in the DOM, so it is read first; the page still has exactly one `h1` and no new heading. Contrast: `text-body` (#e2e8f0) on `card-surface` (#080f20) is far above 4.5:1; the `sky-signal` border is above 3:1 on `ink-ground`. Focus order of the page is unchanged.
9. **GEO-ready content.** n/a: the page exists only in local preview builds and is `noindex, nofollow`.
