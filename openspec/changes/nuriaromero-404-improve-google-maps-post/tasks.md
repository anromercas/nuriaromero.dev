## 1. Topic (stop: Aprobación 1)

- [ ] 1.1 [NRD-415 app] After Step 0 (orchestrator runs `team-harness:seo-strategist`, at most 6 DataForSEO calls, output `.claude/state/seo/2026-11-29-NRD-404-calls.md` and `.claude/state/seo/raw/2026-11-29-NRD-404/`), write `seo/contenido/como-aparecer-en-google-maps-negocio-sevilla/tema.md` from `.claude/skills/blog-pipeline/templates/tema.md` with `- Modo: revisión` and `Estado: pendiente de aprobación`, every figure sourced to the calls file or "sin dato"; tests: none (pipeline artifact)

## 2. Outline (stop: Aprobación 2)

- [ ] 2.1 [NRD-416 app] Write `esquema.md` with the twelve-H2 outline of the design (diagram and "Antes de dar por buena tu ficha" checklist in the profile section, Nervión example, FAQ, byte-exact signal headings, offer last) and dated sources; tests: `node scripts/blog-outline-lint.mjs` passes

## 3. Cover (stop: Aprobación 3)

- [ ] 3.1 [NRD-417 app] New 16:9 cover replacing `src/assets/blog/como-aparecer-en-google-maps-negocio-sevilla.jpg`, its `credits.json` entry and the `- Portada:` field; tests: `node --test tests/blog-covers-content.test.js`

## 4. Revised draft (stop: Aprobación 4)

- [ ] 4.1 [NRD-418 app] `blog-revise.mjs`, revised body, profile diagram SVG, `public/llms.txt` line if needed and regenerated check-seo-18 baseline; tests: new cases in `tests/maps-post-intent.test.js` first (RED), then the five step 4 checks
