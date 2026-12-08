## 1. Zones of Seville on the local SEO page

- [ ] 1.1 [NRD-470 app] `src/data/service-zones.ts` with `SERVICE_ZONES` (17 municipalities, 9 neighbourhoods) and `ZONES_NOT_SERVED` (11); tests: data tests in new `tests/seo-local-zones.test.js` first (RED), then `node --test tests/*.test.js`, `pnpm build`
- [ ] 1.2 [NRD-471 app] `SeoLocalZones.astro`, section in the `benefits` slot after the review bento, `zonas-title` key section, zones block in `scripts/check-seo-15.mjs`, freshness source, regenerated reference baseline; tests: composition tests and the `check-seo-15` zones block first (RED), then `node --test tests/*.test.js`, `pnpm build`, `node scripts/check-seo-16.mjs --write`, `pnpm check:seo:dist`
