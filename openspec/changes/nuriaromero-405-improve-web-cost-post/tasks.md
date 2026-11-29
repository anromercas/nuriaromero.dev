## 1. Topic (stop: Aprobación 1)

- [x] 1.1 [NRD-411 app] After Step 0 (orchestrator runs `team-harness:seo-strategist`, at most 6 DataForSEO calls, output `.claude/state/seo/2026-11-29-NRD-405-calls.md` and `.claude/state/seo/raw/2026-11-29-NRD-405/`), write `seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/tema.md` from `.claude/skills/blog-pipeline/templates/tema.md` with `- Modo: revisión` and `Estado: pendiente de aprobación`, every figure sourced to the calls file or "sin dato"; tests: none (pipeline artifact)

## 2. Outline (stop: Aprobación 2)

- [x] 2.1 [NRD-412 app] Write `esquema.md` with the ten-H2 outline of the design (diagram, illustrative case, FAQ, byte-exact signal headings) and dated sources; tests: `node scripts/blog-outline-lint.mjs` passes

## 3. Cover (stop: Aprobación 3)

- [ ] 3.1 [NRD-413 app] New 16:9 cover replacing `src/assets/blog/cuanto-cuesta-una-pagina-web-en-sevilla.jpg`, its `credits.json` entry and the `- Portada:` field; tests: `node --test tests/blog-covers-content.test.js`

## 4. Revised draft (stop: Aprobación 4)

- [ ] 4.1 [NRD-414 app] `blog-revise.mjs`, revised body, price diagram SVG, `public/llms.txt` line if needed and regenerated check-seo-18 baseline; tests: new and widened cases in `tests/price-post-intent.test.js` first (RED), then the five step 4 checks
