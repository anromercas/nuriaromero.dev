## 1. AI price in the title

- [ ] 1.1 [NRD-476 app] Export `AI_FROM` and interpolate it in `inteligenciaArtificial.seo.title`; rows in NRD-432's `PRICE_TITLES` and `PRICE_TITLE_PAGES`; IA tests updated (export regex, title, source interpolation); tests: `PRICE_TITLES` row and the `desde ${AI_FROM}` source assertion first (RED), then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`
