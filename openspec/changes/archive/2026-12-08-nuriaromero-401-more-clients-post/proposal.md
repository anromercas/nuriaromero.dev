## Why

Story [NRD-401](https://nuriaromerodev.atlassian.net/browse/NRD-401). Buyer persona 1 (the owner of a neighbourhood business who needs more clients and does not know that what he needs is called SEO) never types "seo local sevilla", so he never reaches `/seo-local-sevilla/`. Search Console (2026-08-31 to 2026-11-26) shows impressions and zero clicks for his own words: "cómo mejorar la visibilidad de mi negocio en sevilla" (33), "vender sin tienda en sevilla" (37), "cómo conseguir más clientes en sevilla" (14), "cómo aumentar mi presencia online en sevilla" (11). The Google SERP for "cómo conseguir más clientes para mi negocio en sevilla" (mobile, Seville, 2026-11-29) shows guides and tip lists and no agency service page: the intent is informational, so it is won with a post, not with the service page.

## What Changes

- A new blog post `/blog/como-conseguir-mas-clientes-negocio-sevilla/`, created through `blog-pipeline` new-post mode (steps 1 to 5, ADR 0020) with the owner's approval at every stop, always as `draft: true` until her merge.
- Before writing, the search and its variants are measured with DataForSEO (Step 0, run by the orchestrator through `team-harness:seo-strategist`) and recorded in `tema.md` with source and date.
- The post answers in plain language how a Seville local business gets more clients from Google, mainly Google Maps, answers the three People Also Ask questions of the story, explains every technical term the first time, uses the client's words, names the job ("a esto se le llama SEO local") towards the end and links `/seo-local-sevilla/` with a descriptive anchor.
- New `tests/more-clients-post-intent.test.js` pins the structure, the late naming of SEO, the hub link, the PAA coverage, the non-competition with owned keywords, the "no promise" and "no unsourced figure" rules and the hypothetical example.

## Capabilities

### New Capabilities

- `more-clients-post`: what the plain-language "más clientes" post guarantees: measured demand behind it, direct answers, the Google questions answered, jargon explained and SEO named only towards the end, a descriptive link to `/seo-local-sevilla/`, no heading targeting another page's keyword, no promise of positions, calls or clients, no figure without source, an honest example, a real cover, and draft-only until the owner publishes.

### Modified Capabilities

None.

## Impact

- Pipeline files: `seo/contenido/como-conseguir-mas-clientes-negocio-sevilla/tema.md`, `esquema.md`.
- Content: new `src/content/blog/como-conseguir-mas-clientes-negocio-sevilla.md` (`draft: true`), new cover `src/assets/blog/como-conseguir-mas-clientes-negocio-sevilla.jpg`, a new entry in `src/assets/blog/credits.json`.
- Tests: new `tests/more-clients-post-intent.test.js`.
- No new dependency, component, layout, data module or structured data. No change to `/seo-local-sevilla/`. The publishing PR needs the owner's `publish-approved` label (ADR 0021). No radical change.

## Out of scope

- The hero (and any other part) of `/seo-local-sevilla/`: the owner prefers the current one.
- Registering the post in `keywordOwners`, `intentMatrix`, `internalLinksBySource`, `reciprocalLinks`, `public/llms.txt` or `seo.rankTracking`: these are follow-ups of the owner's publish commit (skill step 5); a `keywordOwners` row also needs a `seo.rankTracking` row (`tests/rank-tracking-keywords.test.js`), a PO/owner decision on the tracking budget.
- Adding the topic to `seo/contenido/ideas.json`: the topic comes from the owner's own story, not from the queue.
- "Vender sin tienda en sevilla" as the post's target: it is a different intent (selling online without a shop), recorded in `tema.md` as a measured variant only.
- A body diagram, `FAQPage` structured data, promises of positions, calls or clients, and any figure without source and date.
