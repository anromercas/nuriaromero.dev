## 1. Topic (stop: Aprobación 1)

- [x] 1.1 [NRD-525 app] After Step 0 (orchestrator, `team-harness:seo-strategist`, at most 6 DataForSEO calls), run `blog-shortlist.mjs` read-only on the exports and write `seo/contenido/precio-seo-local-sevilla/tema.md` with `Estado: pendiente de aprobación`, the main query chosen by D2 and every volume sourced or "sin dato"; tests: none (pipeline artifact; SCseo-local-price-post-1 by commit order)

## 2. Outline (stop: Aprobación 2)

- [x] 2.1 [NRD-526 app] Write `esquema.md` with the D3 outline (price answer first paragraph, "Respuesta corta" with the plans table, factors section, FAQ last, no service-page query in any heading), writing notes and dated sources; tests: `node scripts/blog-outline-lint.mjs` passes

## 3. Cover (stop: Aprobación 3)

- [x] 3.1 [NRD-527 app] New 16:9 cover `src/assets/blog/precio-seo-local-sevilla.jpg` (D4), its `credits.json` entry and the `- Portada:` field; tests: `node --test tests/blog-covers-content.test.js`

## 4. Draft (stop: Aprobación 4)

- [x] 4.1 [NRD-528 app] `blog-scaffold.mjs --write` (`draft: true`) and the body by hand following the approved outline and `docs/blog-voice.md`; draft PR merged into `develop`; tests: new `tests/seo-local-price-post-intent.test.js` first (RED, post missing; AC2, AC3, AC4, AC5, AC7, SCseo-local-price-post-3 to -11, -18, -19), then the five step 4 checks and the voice checklist

## 5. Publication (stop: Aprobación 5)

- [x] 5.1 [NRD-529 app] After the owner's own commit removes `draft: true` on `feat/NRD-438-publish-seo-local-price-post`: `keywordOwners`, `seo.rankTracking` row, `intentMatrix`, `reciprocalLinks`, `internalLinksBySource` both ways, `public/llms.txt` line, post baseline and newest-post date; tests: extend the intent test first (RED; AC3, AC5, AC6, SCseo-local-price-post-12 to -17, SCblog-index-1, `PRICE_REVISIONS`), then suite, build, `check-seo-18 --write` once and `pnpm check:seo:dist`
