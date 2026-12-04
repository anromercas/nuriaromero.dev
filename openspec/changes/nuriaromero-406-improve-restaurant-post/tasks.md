## 1. Topic (stop: Aprobación 1)

- [x] 1.1 [NRD-428 app] After Step 0 (orchestrator runs `team-harness:seo-strategist`, at most 6 DataForSEO calls plus the platform pricing pages, output `.claude/state/seo/<date>-NRD-406-calls.md` and `.claude/state/seo/raw/<date>-NRD-406/`), write `seo/contenido/pagina-web-para-restaurantes-que-necesita/tema.md` from `.claude/skills/blog-pipeline/templates/tema.md` with `- Modo: revisión (publicado el 2026-06-24)`, `Estado: pendiente de aprobación`, `Pilar: web`, `Página destino: /diseno-web-sevilla/`, the keyword chosen by the design's keyword rule (recorded only, no `keywordOwners` row) and every figure sourced to the calls file or "sin dato"; tests: none (pipeline artifact)

## 2. Outline (stop: Aprobación 2)

- [ ] 2.1 [NRD-429 app] Write `esquema.md` with the seven-H2 outline of the design (journey diagram in "Respuesta corta", own-web-versus-platforms table, Triana example, FAQ from the measured PAA, closing renamed without "web para restaurantes" and keeping its two links) and dated sources; tests: `node scripts/blog-outline-lint.mjs` passes

## 3. Cover (stop: Aprobación 3)

- [ ] 3.1 [NRD-430 app] New 16:9 restaurant cover replacing `src/assets/blog/pagina-web-para-restaurantes-que-necesita.jpg`, its `credits.json` entry and the `- Portada:` field; tests: `node --test tests/blog-covers-content.test.js`

## 4. Revised draft (stop: Aprobación 4)

- [ ] 4.1 [NRD-431 app] `blog-revise.mjs`, revised body, journey diagram SVG, `public/llms.txt` line if needed and regenerated check-seo-18 baseline; tests: new `tests/restaurant-post-intent.test.js` first (RED), then the six step 4 checks
