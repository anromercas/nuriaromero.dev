## 1. check-seo-28 guards the home term in the NAP direct answer

- [x] 1.1 [NRD-550 app] `NAP_HOME_TERM` and the NAP home-term rule in `napFailures` of `scripts/lib/seo-local-queries-contract.mjs`; tests: three new tests in `tests/check-seo-28.test.js` after the promise test (masculine and feminine forms fail naming the NAP section, RED first; home term outside the NAP answer passes), then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`
