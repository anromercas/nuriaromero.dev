## Context

Story [NRD-441](https://nuriaromerodev.atlassian.net/browse/NRD-441), M3 (epic NRD-4), Sprint 33, branch `feat/NRD-441-web-price-meta` cut from `develop` (8fbe713). Last in the sprint's execution order, after the three price-in-title stories; independent of them in code.

Code as it stands:

- `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md:2-5`: title "¿Cuánto cuesta una página web en Sevilla? Qué influye en el precio"; description "Cuánto cuesta una página web en Sevilla: qué factores influyen en el precio, qué partidas comparar en cada presupuesto y qué preguntar antes de contratar." (154 chars, no figure); `pubDate: 2026-07-07`, `updatedDate: 2026-12-03`. Body opening paragraph and "Respuesta corta" table already give "desde 149 €" and "desde 399 €" dated "a 3 de diciembre de 2026".
- `tests/price-post-intent.test.js`: description works the term, at most 160 chars, contains the row's `descriptionSignal` "Cuánto cuesta una página web en Sevilla" (`src/data/seo-intents.ts:70`); the body table equals `disenoWeb.pricing.tiers` (`:22` of the test body section); every euro amount of the body comes from the tiers or `STORE_FROM`; the rate date in the text equals the long Spanish form of `updatedDate`.
- Tier source: `disenoWeb.pricing.tiers` in `src/data/services.ts:107-130` ("Landing de una página" 149 €, "Web completa (hasta 5 páginas)" 399 €); `LANDING_FROM`/`WEB_FROM` (`:12-13`) are not exported.
- Revision rules (ADR 0022): frontmatter changes only through `scripts/blog-revise.mjs` (needs the approved outline `seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/esquema.md`, `Estado: aprobado (2026-11-30)`; the date may equal the current `updatedDate`, `scripts/lib/post-revise.mjs:81`); the publish approval guard (`scripts/lib/publish-approval.mjs:28-29`) lists the post as `revised` and `verify` fails until `publish-approved`; the post baseline (`tests/fixtures/blog-posts.baseline.json`) is regenerated with `pnpm build && node scripts/check-seo-18.mjs --write`, and the post's `public/llms.txt` line is updated when the description changes.
- `public/llms.txt:29` (section "Contenido editorial"): "Qué factores influyen en el precio de una web para un negocio en Sevilla y qué revisar antes de comparar presupuestos." (no price). The price test of `tests/single-price-source.test.js` only parses "## Servicios", so a price in this line is not checked today.

## Goals / Non-Goals

**Goals:** the two published starting rates in the meta description and in the post's llms.txt line, both tied by a test to `disenoWeb.pricing.tiers`; owner approval before merge.

**Non-Goals:** title, body, cover, FAQ, `updatedDate`, sitemap `lastmod`, any price, `intentMatrix`, other llms.txt lines.

## Decisions

### D1 New description, written through blog-revise

Description: "Cuánto cuesta una página web en Sevilla: landing desde 149 € y web de hasta 5 páginas desde 399 €. Qué influye en el precio y qué preguntar antes de contratar." (159 chars). It opens with the `descriptionSignal`, gives both rates first (direct answer), keeps one of the two guide promises ("qué preguntar antes de contratar") and promises no result. Applied with `node scripts/blog-revise.mjs --slug cuanto-cuesta-una-pagina-web-en-sevilla --date 2026-12-03 --outline seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/esquema.md --description "<D1 text>" --write`; the developer may reword within AC3 (the tests decide).

### D2 updatedDate stays 2026-12-03

`--date` is passed equal to the current value, so `updatedDate`, "Actualizado el", `Article.dateModified` and the sitemap `lastmod` do not move: a meta-only edit is not a content update (ADR 0017; PO decision 2026-12-08). The existing rate-date test then keeps passing without touching "a 3 de diciembre de 2026" in the body.

### D3 Description and llms line tested against the tiers

Three new tests in `tests/price-post-intent.test.js`, reusing its `tiers` and `tierAmounts`: (a) for every tier, `data.description` includes `desde ${tier.from}`, and every euro amount in the description is a tier amount (so a tier change fails here, and the existing table test fails on the body: AC2); (b) the description matches no promise (`/garantiz|primeras posiciones|primera posición|más clientes|más ventas/i` unless negated, same negation rule as the body test); (c) the `public/llms.txt` line containing the post URL includes `desde ${tier.from}` for every tier. The 160-char and signal tests stay.

### D4 llms.txt line rewritten by hand, baseline regenerated

`public/llms.txt:29` keeps its link text and URL; its description becomes "Mis tarifas de diseño web: landing desde 149 € y web de hasta 5 páginas desde 399 €; qué influye en el precio y qué revisar antes de comparar presupuestos." llms.txt stays hand-written (generating it is out of scope). Then `pnpm build && node scripts/check-seo-18.mjs --write`; the baseline diff must touch only this post's description fields, which shows title, body and dates unchanged (AC4, AC6).

**Files** (layer `app`; `src/content/blog/**` and `public/llms.txt` are `app` paths):

| Task | Action | Path | What |
|---|---|---|---|
| 1.1 | modify | `tests/price-post-intent.test.js` | tests (a), (b), (c) of D3 |
| 1.1 | modify | `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md` | `description` via `blog-revise.mjs` |
| 1.1 | modify | `public/llms.txt` | line 29 |
| 1.1 | modify | `tests/fixtures/blog-posts.baseline.json` | regenerated |

**Interfaces.** None new. Uses `scripts/blog-revise.mjs` (CLI above), `readPost` from `tests/helpers/post-sections.js`, `disenoWeb` from `src/data/services.ts`.

**Data.** No schema or settings change. Frontmatter `description` changes; `updatedDate` does not.

**Test plan (TDD order).**

1. RED: add D3 tests (a) and (c) (AC1, AC2, AC7; SCweb-price-guide-post-1, SCweb-price-guide-post-2, SCweb-price-guide-post-4) and (b) (AC3; SCweb-price-guide-post-1); `node --test tests/price-post-intent.test.js` fails on the current description and llms line.
2. GREEN: D1 with `blog-revise.mjs`, D4 llms line.
3. `pnpm build && node scripts/check-seo-18.mjs --write`; inspect the baseline diff (AC4, AC6; SCweb-price-guide-post-3).
4. `node --test tests/*.test.js`, `pnpm check:seo:dist` (AC5; SCweb-price-guide-post-6).
5. PR: the publish approval guard reports the post as `revised`; `verify` stays red until the owner applies `publish-approved` (AC8; SCweb-price-guide-post-5).

**Real-browser / e2e checks (QA).** On the dev server, the post page: view source shows the new meta description and the same `og:description`; title, "Actualizado el 3 de diciembre de 2026", body and table unchanged; `/llms.txt` shows the new line. Visible UI: the `description` is also rendered as visible text, so QA checks at 375 px and desktop that the D1 text, with both prices, appears and wraps without overflow in the post lede under the H1 (`p.post-lede`, `src/layouts/BlogPostLayout.astro:84`) and in the post's row on `/blog/` (`p.post-text`, `src/pages/blog/index.astro:82`); no layout, component or style changes (see `## UI spec`).

**GEO page quality.** Freshness: `updatedDate` is not bumped for a meta-only change (no faked freshness). Direct answer first: the description gives the rates before the context. No keyword stuffing: one term, two prices. AI discovery: the llms.txt line agrees with the page; no ranking or citation weight is claimed for it. Brand, `Organization`, `sameAs`: unchanged.

**ADRs relied on.** 0005 (llms.txt consistency), 0017 (freshness), 0020, 0021, 0022 (revising published posts).

## Owner-account actions (executed by the orchestrator)

- `publish-approved` label on the PR and its merge - **hard limit**: owner-only approval of a published-post revision (ADR 0021/0022).
- Search Console URL inspection and "Request indexing" of the post after the next promotion to `main` - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued in `.claude/state/attended-actions.json`.

## Risks / Trade-offs

- `merge.auto` stops on this PR until the owner labels it; the story stays open meanwhile.
- If another revision of this post merges first, the baseline is regenerated again after it (ADR 0022).
- AC6 says "el texto visible del post no cambia", but the description is also the visible lede of the post and of its `/blog/` row, so changing it necessarily changes that line. The design reads AC6 as "the Markdown body does not change" (scenario SCweb-price-guide-post-3 checks body, title and date); the PO is asked to confirm that reading.
- Google may rewrite the snippet; the change makes the rates available, it cannot force them into the SERP.

## UI spec

### Post `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`, blog index row and `/llms.txt`

1. **Screens and layout**: no layout, region, order or component changes. Correction to "Visible UI: none" in the QA line above: the frontmatter `description` is also rendered as visible text in two places, so the new D1 text becomes visible there:
   - the post lede, `<p class="post-lede">` in `src/layouts/BlogPostLayout.astro:84`, right under the H1;
   - the post's row in the blog index, `<p class="post-text">` in `src/pages/blog/index.astro:82`.
   Everything else (H1, "Actualizado el 3 de diciembre de 2026", cover, body, table, FAQ) is unchanged.
2. **Hierarchy**: unchanged. The lede stays secondary to the H1 and now gives the direct answer (both starting rates) before the context, which suits its position.
3. **States**: n/a (static content).
4. **Copy** (fixed by the design; UX adds no new copy):
   - Meta description, `og:description`, post lede and blog index row: the D1 text, "Cuánto cuesta una página web en Sevilla: landing desde 149 € y web de hasta 5 páginas desde 399 €. Qué influye en el precio y qué preguntar antes de contratar." Any rewording allowed by D1 applies to all four surfaces at once (same field).
   - `/llms.txt` line of the post: the D4 text (not rendered on the site).
   - Browser tab and search-result title: unchanged.
   - Assumption: amounts keep the regular space before "€" used everywhere else on the site and in `disenoWeb.pricing.tiers` (no non-breaking space), because the D3 tests compare against `tier.from`; a line break between "149" and "€" in the lede is accepted as on the other pages.
5. **Design system reuse**: existing `.post-lede` (max 52ch, `--text-secondary`, 1.125rem) and `.post-text` (max 60ch, `--text-secondary`, 1rem) styles, untouched.
6. **Responsive**: at 159 characters the lede wraps to about 4-5 lines at 320 px and 3-4 lines from 768 px, similar to the current 154-character text; nothing stacks, hides or changes.
7. **Interactions**: n/a.
8. **Accessibility hand-off**: the document title is unchanged and stays meaningful. The lede is plain paragraph text read right after the H1; "€" is announced as "euros", no extra markup needed.
9. **GEO-ready content**: the lede, which is the first text under the H1, now opens with the direct answer (both rates) before the context. The visible "Actualizado el" date stays at the real last content change, 2026-12-03 (D2), not bumped for this edit. Brand: no brand string in the changed text. No keyword stuffing: one term, two prices.
