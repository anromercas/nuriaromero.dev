## 1. Topic (stop: Aprobación 1)

- [x] 1.1 [NRD-424 app] After Step 0 (orchestrator runs `team-harness:seo-strategist`, at most 6 DataForSEO calls, output `.claude/state/seo/<date>-NRD-401-calls.md` and `.claude/state/seo/raw/<date>-NRD-401/`), run `blog-shortlist.mjs` read-only on those exports and write `seo/contenido/como-conseguir-mas-clientes-negocio-sevilla/tema.md` from `.claude/skills/blog-pipeline/templates/tema.md` with `Estado: pendiente de aprobación`, the keyword chosen by the design's keyword rule (no `keywordOwners` term), every variant's volume sourced to the calls file or "sin dato", the PAA and the story's Search Console figures; tests: none (pipeline artifact)

## 2. Outline (stop: Aprobación 2)

- [x] 2.1 [NRD-425 app] Write `esquema.md` with the eight-H2 outline of the design ("Respuesta corta" first, the three Google questions as headings, the Triana example, the naming section with the `/seo-local-sevilla/` link in the last third, "Preguntas frecuentes" last, no owned term in any heading), writing notes and dated sources; tests: `node scripts/blog-outline-lint.mjs` passes

## 3. Cover (stop: Aprobación 3)

- [x] 3.1 [NRD-426 app] New 16:9 cover `src/assets/blog/como-conseguir-mas-clientes-negocio-sevilla.jpg` from `social/mediateca` (else `team-harness:flow-media`), its `credits.json` entry and the `- Portada:` field; tests: `node --test tests/blog-covers-content.test.js`

## 4. Draft (stop: Aprobación 4)

- [ ] 4.1 [NRD-427 app] `blog-scaffold.mjs --write` (`draft: true`) and the body by hand following the approved outline and `docs/blog-voice.md`; tests: new `tests/more-clients-post-intent.test.js` first (RED, post missing), then the five step 4 checks and the voice checklist
