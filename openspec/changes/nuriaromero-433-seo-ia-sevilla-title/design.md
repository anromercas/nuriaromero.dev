## Context

Story [NRD-433](https://nuriaromerodev.atlassian.net/browse/NRD-433), M2 (epic NRD-3), Sprint 33, branch `feat/NRD-433-seo-ia-sevilla-title` cut from `develop` (864b86d). It **blocks NRD-453** (both edit `src/data/services.ts`; WIP 1, in series, this one first).

Code as it stands:

- `src/data/services.ts:675-684` `seoParaIa`: title "SEO para IA y GEO: que la IA entienda tu negocio" (48 chars), description "SEO para IA (GEO): preparo ... puedan citarla. Sin promesas." (158), H1 "SEO para IA: que ChatGPT, Gemini y Google entiendan tu negocio", `ownOffer: false`.
- Head path: `src/pages/seo-para-ia.astro` -> `src/layouts/ServiceLayout.astro:37` (`<Layout title={page.seo.title}>`, Service `name: page.hero.h1` at `:42`) -> `src/layouts/Layout.astro:38-46` (WebPage node `name: title`, only when `dateModified` is provable, ADR 0017) -> `src/components/seo/SEO.astro` (`<title>{brandedTitle(title)}</title>`, `og:title`/`twitter:title` = `title` without brand). So AC4 already holds by construction: one source, three surfaces.
- Intent row `src/data/seo-intents.ts:40-53` (intent "..., national scope; does not target Seville-qualified queries"; `titleSignal` "SEO para IA", `descriptionSignal` "ChatGPT, Gemini"); `keywordOwners` `:184-185`.
- Tests that forbid the change: `tests/seo-para-ia.test.js:170-184` (title at most 60, no "Sevilla" in title, description, H1), `tests/seo-para-ia-links.test.js:105-132` (intent row `deepEqual`).
- `scripts/lib/seo-para-ia-contract.mjs` (`check-seo-21`): one "consultor" across main, title, meta and own JSON-LD (`:110-118`); `PROMISE_PATTERN` on title and meta (`:7-8`, `:128-137`); nothing on brand, length or city. `scripts/check-seo-15.mjs` only reads `/seo-local-sevilla/`; `tests/seo-meta-titles.test.js` does not cover this meta.
- Living spec `seo-para-ia-page`: "The page has a national "SEO para IA" placement" (title at most 60, no "Sevilla") and "The page is registered as the national GEO owner" (intent without Seville-qualified queries). ADR 0013, "Overlap with `intentMatrix`": Seville commercial GEO (GEO-2) belongs to `/seo-local-sevilla/`.

## Goals / Non-Goals

**Goals:** Sevilla in title and meta within ADR 0016 limits; registry and ADR say the truth about the page; `check-seo-21` guards the head on the build.

**Non-Goals:** price or plan (D1, owner), H1, hero, body copy, `keywordOwners`, rank tracking, `llms.txt`, the GEO post.

## Decisions

### D1 Title names the city after the service, not the informational question

Title "SEO para IA y GEO en Sevilla: que la IA entienda tu negocio" (59 chars): keeps the `titleSignal` "SEO para IA" first and the existing promise-free benefit clause, adds "en Sevilla" after the service name (commercial intent, AC3), and has no "qué es", "SEO local", "agencia", "consultor/a" or price. The brand comes only from `brandedTitle()`.

### D2 Meta description says "desde Sevilla" and keeps "Sin promesas"

"SEO para IA (GEO) desde Sevilla: preparo la información de tu negocio para que ChatGPT, Gemini y los resúmenes con IA de Google la entiendan. Sin promesas." (155 chars, within the existing 140-160 rule). "desde Sevilla" answers where Nuria works; "y puedan citarla" leaves to make room (no promise lost; "Sin promesas" stays). Keeps `descriptionSignal` "ChatGPT, Gemini"; no "consultor", no `PROMISE_PATTERN` word.

### D3 Registry and ADR 0013 amended, ownership unchanged

The intent row text becomes "Commercial: contract SEO for AI answers (GEO/AEO), national scope from a Seville base; owns no Seville-qualified keyword (those stay with /seo-local-sevilla/)"; signals and `keywordOwners` do not change, GEO-2 stays with `/seo-local-sevilla/`. ADR 0013 is amended in place (its practice for small amendments): status line and the "Overlap with `intentMatrix`" bullet (written with this design). The living spec requirements are MODIFIED accordingly.

### D4 check-seo-21 grows head rules, pure and fixture-tested

`pageFailures` in `scripts/lib/seo-para-ia-contract.mjs` adds, on the built HTML: `<title>` ends with ` | ${SITE.name}` (import `SITE` from `src/data/site.ts`, as `scripts/check-seo-02.mjs:5` does) and its page-owned part is at most 65 chars; title and meta contain "Sevilla"; meta at most 160 chars; `og:title`, `twitter:title` and, when a WebPage node exists, its `name` equal the page-owned title (HTML entities decoded like the existing `visibleText`). One failure line per rule, never throws. This is the new failing test of AC6 on build output.

**Files** (layer `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `src/data/services.ts` | `seoParaIa.seo.title`, `seoParaIa.seo.description` |
| 1.1 | modify | `src/data/seo-intents.ts` | `intentMatrix` row `/seo-para-ia/` `intent` |
| 1.1 | modify | `scripts/lib/seo-para-ia-contract.mjs` | `pageFailures` head rules |
| 1.1 | modify | `tests/seo-para-ia-check.test.js` | valid fixture (branded title, Sevilla, og/twitter/WebPage); one failing case per rule |
| 1.1 | modify | `tests/seo-para-ia.test.js` | placement test (Sevilla in title and description, not H1; title at most 65; no price) |
| 1.1 | modify | `tests/seo-para-ia-links.test.js` | intent row `deepEqual` |
| design | modify | `docs/adr/0013-seo-site-architecture.md` | status line; "Overlap with `intentMatrix`" (written by the tech lead with this design) |

**Interfaces.** No new export. `seoParaIaFailures({ html, sitemap, llms })` keeps its signature and returns more failure strings.

**Data.** No schema, storage or settings change. Page freshness sources already include `services.ts` (ADR 0017), so `dateModified` moves with the real commit.

**Test plan (TDD order).**

1. RED: `tests/seo-para-ia-check.test.js` new cases (no brand suffix, 66-char page-owned title, title or meta without "Sevilla", 161-char meta, `og:title`/`twitter:title`/WebPage `name` differing) fail against the current contract (AC6; SCseo-para-ia-page-10); update the valid fixture to the new head (SCseo-para-ia-page-9). `tests/seo-para-ia.test.js` placement test with "Sevilla" in title and description fails on the current data (AC1, AC2; SCseo-para-ia-page-1). `tests/seo-para-ia-links.test.js` intent row with the new text fails (SCseo-para-ia-page-8).
2. GREEN: D1, D2 in `services.ts`; D3 row in `seo-intents.ts`; D4 rules in the contract.
3. Keep green: "no term" test with "SEO local", "agencia SEO" and "qué es" (AC3; SCseo-para-ia-page-2), no price in title or meta (AC5; SCseo-para-ia-page-4), existing ownership and local-row tests (AC3; SCseo-para-ia-page-5, SCseo-para-ia-page-6, SCseo-para-ia-page-7).
4. Full: `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` (`check-seo-21` on the build covers AC4 and AC6; SCseo-para-ia-page-3, SCseo-para-ia-page-9, SCseo-para-ia-page-11).

**Real-browser / e2e checks (QA).** `/seo-para-ia/` on the dev server: tab title "SEO para IA y GEO en Sevilla: que la IA entienda tu negocio | Nuria Romero"; view source: `og:title` and `twitter:title` without brand, meta description per D2, WebPage `name` equal to `og:title`, Service `name` equal to the H1, no `offers`; `<main>` unchanged (one H1, one "consultor").

**GEO page quality.** One brand string through `brandedTitle()`; freshness from git (ADR 0017), not bumped by hand; no keyword stuffing (one "Sevilla" in each of title and meta); `/ai/summary.json` reads the description and follows it from the build; no `Organization` or `sameAs` change.

**ADRs relied on.** 0004, 0012, 0013 (amended here), 0016, 0017.

## Owner-account actions (executed by the orchestrator)

- Search Console URL inspection and "Request indexing" of `/seo-para-ia/` after the next promotion to `main` - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued in `.claude/state/attended-actions.json`.

## Risks / Trade-offs

- Cannibalization pressure with `/seo-local-sevilla/` on Seville GEO queries (GEO-2, "agencia geo sevilla"): mitigated by no "agencia/consultor/SEO local" in the title and unchanged ownership; watch both pages for GEO-2 impressions in the next inventory (NRD-452 method) and NRD-261.
- The intent change reverses part of an owner-accepted page decision (P1, ADR 0013); the PO accepted the candidate within its rights (PRD section 9), recorded here for the owner's visibility.
- The WebPage node exists only when the page's freshness is provable; the contract compares its `name` only when present, so a build without git history does not fail for that reason.

## UI spec

**No visible UI change.** The story only touches the page head of `/seo-para-ia/`; nothing inside `<body>` changes. This section states that boundary so the developer and `ux-review` can check it.

### `/seo-para-ia/` head (search result, browser tab, social card)

1. **Screens and layout**: none change. `src/pages/seo-para-ia.astro`, `src/layouts/ServiceLayout.astro` and the components they render keep their markup, order and classes. The H1 "SEO para IA: que ChatGPT, Gemini y Google entiendan tu negocio", hero, body copy, NAP block and pricing section stay unchanged.
2. **Hierarchy**: unchanged on the page. The only surfaces that change sit outside the page canvas: the browser tab and bookmark title, the Google result title and snippet, and the Open Graph/Twitter card title.
3. **States**: n/a (static head, no data-driven element).
4. **Copy** (fixed by D1 and D2; no new UX copy):
   - Tab / `<title>`: "SEO para IA y GEO en Sevilla: que la IA entienda tu negocio | Nuria Romero" (brand suffix only from `brandedTitle()` in `src/lib/seo-title.ts`).
   - `og:title` and `twitter:title`: "SEO para IA y GEO en Sevilla: que la IA entienda tu negocio" (no brand).
   - Meta description: the D2 string, verbatim, through the existing wiring in `src/components/seo/SEO.astro`.
   - The service name leads the title, so a truncated SERP title (around 60 visible chars) still shows "SEO para IA y GEO en Sevilla"; Google may cut the brand suffix, as on the other service pages.
5. **Design system reuse**: n/a; no token, component or style is touched. The social card keeps its existing OG image.
6. **Responsive**: n/a.
7. **Interactions**: n/a.
8. **Accessibility hand-off**: the document `<title>` is announced by screen readers on page load; it still opens with the page topic and keeps the brand last, matching the site pattern. No other impact.
9. **GEO-ready content**: the brand appears only as `SITE.name` through `brandedTitle()`; "Sevilla" appears once in the title and once in the meta (no stuffing); no visible "updated" date is added; freshness stays from git (ADR 0017).
