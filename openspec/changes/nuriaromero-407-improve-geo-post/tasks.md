## 1. Topic (stop: Aprobación 1)

- [x] 1.1 [NRD-419 app] After Step 0 (orchestrator runs `team-harness:seo-strategist`, at most 6 DataForSEO calls, output `.claude/state/seo/<date>-NRD-407-calls.md` and `.claude/state/seo/raw/<date>-NRD-407/`), write `seo/contenido/que-es-geo-posicionamiento-ia-negocios-sevilla/tema.md` from `.claude/skills/blog-pipeline/templates/tema.md` with `- Modo: revisión (publicado el 2026-09-21)`, `Estado: pendiente de aprobación`, the keyword chosen by the design's keyword rule (never `seo para ia` or `posicionamiento en ia`) and every figure sourced to the calls file or "sin dato"; tests: none (pipeline artifact)

## 2. Outline (stop: Aprobación 2)

- [ ] 2.1 [NRD-420 app] Write `esquema.md` with the nine-H2 outline of the design (sources diagram in the GEO section, Nervión example, FAQ from the measured PAA, byte-exact signal headings, offer last, placement and anchors of the two in-text links) and dated sources; tests: `node scripts/blog-outline-lint.mjs` passes

## 3. Cover (stop: Aprobación 3)

- [ ] 3.1 [NRD-421 app] New 16:9 AI-related cover replacing `src/assets/blog/que-es-geo-posicionamiento-ia-negocios-sevilla.jpg`, its `credits.json` entry and the `- Portada:` field; tests: `node --test tests/blog-covers-content.test.js`

## 4. Revised draft (stop: Aprobación 4)

- [ ] 4.1 [NRD-422 app] `blog-revise.mjs`, revised body, sources diagram SVG, `keywordOwners` row for the approved term, `public/llms.txt` line if needed and regenerated check-seo-18 baseline; tests: new `tests/geo-post-intent.test.js` and the new row in `tests/keyword-ownership.test.js` first (RED), then the six step 4 checks
