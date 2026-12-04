## Why

Story [NRD-407](https://nuriaromerodev.atlassian.net/browse/NRD-407). `/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/` (published 2026-09-21, never updated) is below the SEO vs SEM reference: 778 words against 1,345, no internal link inside the text (only the "Contenido relacionado" block), no diagram, no FAQ, no neighbourhood example, no `tema.md`/`esquema.md`, no `updatedDate`, and a cover (an empty hair salon) that says nothing about AI or assistants. Most H2 leads are also longer than the 15-45 word direct-answer rule the other revised posts follow.

## What Changes

- The post goes through `blog-pipeline` revise mode (NRD-403, ADR 0022): `tema.md` and `esquema.md` in `seo/contenido/que-es-geo-posicionamiento-ia-negocios-sevilla/`, a new cover and a revised body, with the owner's approval at every stop.
- The body gains two in-text internal links (`/seo-para-ia/` and the Google Maps guide), an original diagram of where an AI assistant gets a business's data (website, Google profile, directories, reviews), an illustrative Nervión example built on a real-sounding question to an assistant ("¿dónde corto el pelo en Nervión?") and a "Preguntas frecuentes" section from the measured People Also Ask; every H2 opens with a direct answer.
- New `tests/geo-post-intent.test.js` pins the structure, the links, the non-competition with `/seo-para-ia/` and the "no promised recommendation" rule.
- The post's measured informational term is registered in `keywordOwners` (ADR 0012), so revise mode's "the post owns its keyword" holds and `check-seo-07` guards it.
- URL and `pubDate` stay; `updatedDate` becomes the revision date; `public/llms.txt` and the check-seo-18 baseline follow.

## Capabilities

### New Capabilities

- `geo-guide-post`: what the GEO guide guarantees: intent signals, direct answers, in-text links to `/seo-para-ia/` and the Maps guide, no competition with `/seo-para-ia/`, the sources diagram, the neighbourhood example, the FAQ, no promised recommendation, sourced figures, a topic-related cover and a real update date, all backed by recorded evidence.

### Modified Capabilities

None.

## Impact

- Content: `src/content/blog/que-es-geo-posicionamiento-ia-negocios-sevilla.md`, `src/assets/blog/que-es-geo-posicionamiento-ia-negocios-sevilla.jpg` (replaced), new `src/assets/blog/que-es-geo-posicionamiento-ia-negocios-sevilla-fuentes.svg`, `src/assets/blog/credits.json`, `public/llms.txt`.
- Data: one row in `keywordOwners` (`src/data/seo-intents.ts`).
- Pipeline files: `seo/contenido/que-es-geo-posicionamiento-ia-negocios-sevilla/tema.md`, `esquema.md`.
- Tests: new `tests/geo-post-intent.test.js`; `tests/keyword-ownership.test.js`, `tests/fixtures/blog-posts.baseline.json`.
- No new dependency, component, layout or structured data. The PR needs the owner's `publish-approved` label (ADR 0022). No radical change.

## Out of scope

- Any real assistant interface, screenshot, brand or logo (ChatGPT, Gemini, Perplexity, Google) in the diagram or the cover.
- Promises that an AI will recommend, cite or mention the business; any figure without source and date.
- `FAQPage` structured data, the `/seo-para-ia/` page, the `intentMatrix` row of the post, `internalLinksBySource` and `reciprocalLinks` (unchanged), and the other posts (NRD-404, NRD-405).
- Changing the URL, `pubDate` or title signal "Qué es el GEO"; adding the term to `seo.rankTracking` (harness config, PO decision).
