## 1. Software price in the title

- [x] 1.1 [NRD-465 app] Export `SOFTWARE_FROM`, interpolate it in `desarrolloSoftware.seo.title` and `description`, add the rows to NRD-432's `PRICE_TITLES` and `PRICE_TITLE_PAGES`, replace the word-for-word title pins, pin "what the price covers" on the hero subtitle; tests: `PRICE_TITLES` row and `tests/software-medida-intent.test.js` expectations first (RED), then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`
