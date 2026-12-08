## 1. Rates in the post's meta description

- [ ] 1.1 [NRD-467 app] Description with "desde 149 €" and "desde 399 €" via `scripts/blog-revise.mjs` (`--date 2026-12-03`), `public/llms.txt` line 29 with the same rates, regenerated `tests/fixtures/blog-posts.baseline.json`; tests: D3 tests (a), (b), (c) in `tests/price-post-intent.test.js` first (RED), then `node --test tests/*.test.js`, `pnpm build`, `node scripts/check-seo-18.mjs --write`, `pnpm check:seo:dist`; PR waits for `publish-approved`
