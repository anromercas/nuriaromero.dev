## 1. Automation price in the title

- [x] 1.1 [NRD-466 app] `AUTOMATION_FROM` constant read by `automatizaciones.pricing.from`, `seo.title` and `seo.description`; intent and template tests by module import; rows in NRD-432's `PRICE_TITLES` (with `suffix`) and `PRICE_TITLE_PAGES`; tests: `PRICE_TITLES` row and the no-typed-149 assertions first (RED), then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`
