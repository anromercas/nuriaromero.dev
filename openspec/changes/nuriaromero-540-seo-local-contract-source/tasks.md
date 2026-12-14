## 1. One source for the /seo-local-sevilla/ guards and depth-aware section reading

- [x] 1.1 [NRD-551 app] Depth-aware `readSection` in `scripts/lib/seo-local-queries-contract.mjs` (nested sections read whole, container ignored, missing close fails naming `#precios` or `nap-title`); tests: six new tests appended to `tests/check-seo-28.test.js` (nested and unclosed RED first; container guards), then `node --test tests/check-seo-28.test.js`
- [ ] 1.2 [NRD-552 app] `tests/seo-local-faq.test.js` imports `PROMISE`, `tests/seo-local-queries-ac.test.js` asserts the `[B, B + 180]` rule from `templatePages`; tests: new `tests/seo-local-contract-source.test.js` first (RED on both copies), then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`
