## 1. Store price in the title

- [x] 1.1 [NRD-463 app] Tests read `seo.title`/`seo.description` by importing `services.ts` and `niches.ts` (remove `extractSeoBlocks`; `tests/tienda-online-retarget.test.js` reads the imported `tiendaOnline`), same assertions; tests: `node --test tests/seo-meta-titles.test.js tests/tienda-online-retarget.test.js` green before and after (refactor, no RED)
- [x] 1.2 [NRD-464 app] `tiendaOnline.seo.title` and `description` interpolate `STORE_FROM`, `PRICE_TITLES` unit table, price FAQ asked once, `PRICE_TITLE_PAGES` build check in `scripts/check-seo-02.mjs`; tests: the `PRICE_TITLES` and description tests first (RED on the current title), then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`
