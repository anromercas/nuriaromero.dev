## Why

Story [NRD-441](https://nuriaromerodev.atlassian.net/browse/NRD-441) (M3, epic NRD-4). Six of the nine organic results for "cuanto cuesta una pagina web en sevilla" show a figure or "desde X €" in their title or snippet (S-2026-12-08-1, `.claude/state/seo/2026-12-08.md`), while the post `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/` has no figure in its meta description although its body publishes my rates (149 € and 399 €, owner decision of 2026-11-19, NRD-298). The post has no position on 2026-11-27, 2026-12-04 or 2026-12-08.

## What Changes

- The post's meta description is rewritten, through `scripts/blog-revise.mjs`, to give the published starting rates: landing "desde 149 €" and web of up to 5 pages "desde 399 €", keeping "Cuánto cuesta una página web en Sevilla" and at most 160 characters.
- `updatedDate` stays 2026-12-03 (a meta-only change is not a content update, ADR 0017); title and body do not change.
- `tests/price-post-intent.test.js` checks the description against `disenoWeb.pricing.tiers` (and so against the post's rates table, which the same file already compares with the tiers) and checks the post's `public/llms.txt` line.
- The post's line in `public/llms.txt` gets the same two starting prices; `tests/fixtures/blog-posts.baseline.json` is regenerated (ADR 0022).
- It is a revision of a published post: the publish approval guard keeps `verify` red until the owner labels the PR `publish-approved`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-price-guide-post`: one ADDED requirement (the meta description and the llms.txt entry give my published starting rates from the single price source).

## Impact

- Files: `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md` (frontmatter `description` only), `tests/price-post-intent.test.js`, `public/llms.txt` (line 29), `tests/fixtures/blog-posts.baseline.json`. Layer `app`.
- No price change (prices already published), no data, schema, URL or dependency change. Not radical.
- Merge: `merge.auto` stops on this PR until the owner applies `publish-approved` (ADR 0021/0022).

## Out of scope

- The post title (whether it should carry a price stays an open question for an attended session).
- Any body, cover, FAQ or date change; prices of any service.

## Acceptance criteria

AC1: Dado que el post «¿Cuánto cuesta una página web en Sevilla?» está publicado, cuando un buscador o una IA lee su meta description, entonces esta indica los precios de partida publicados: landing «desde 149 €» y web de hasta 5 páginas «desde 399 €».
AC2: Dado que las tarifas publicadas de diseño web cambian en la fuente única del sitio, cuando se ejecutan los tests, entonces fallan si los precios de la meta description del post no coinciden con esas tarifas ni con la tabla del cuerpo del post.
AC3: Dado que se edita la meta description, cuando se revisa el post, entonces sigue trabajando el término «cuánto cuesta una página web en Sevilla», tiene 160 caracteres como máximo y no promete posiciones ni resultados; puede reescribirse entera para que quepan los dos precios.
AC4: Dado que se edita la meta description, cuando se revisa el title del post, entonces el title no cambia.
AC5: Dado que el cambio está terminado, cuando se valida el sitio antes de publicarlo, entonces todas las comprobaciones automáticas del sitio pasan.
AC6: Dado que solo cambia la meta description, cuando se revisa el post, entonces su fecha de actualización sigue siendo el 3 de diciembre de 2026 y el texto visible del post no cambia.
AC7: Dado que se edita la meta description, cuando un asistente de IA lee la entrada del post en el resumen del sitio (llms.txt), entonces esa entrada indica los mismos precios de partida «desde 149 €» y «desde 399 €».
AC8: Dado que el post ya está publicado, cuando se revisa el cambio antes de incorporarlo al sitio, entonces no se incorpora sin la aprobación de la dueña.
