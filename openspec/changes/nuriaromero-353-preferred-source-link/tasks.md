## 1. Preferred source link in the post layout

- [ ] 1.1 [NRD-499 app] Export `preferredSourceUrl` from `src/data/site.ts` and render the marked `data-preferred-source` link inside `<article>` right after `[data-post-body]` in `BlogPostLayout.astro` (new tab, `noopener noreferrer`, `sr-only` notice, `tpl-link`, UI spec styles); tests: `tests/blog-post-template.test.js` link source and built-post assertions and `tests/analytics-consent.test.js` null event first (RED), then `node --test tests/*.test.js`, `pnpm build`

## 2. Build guard

- [ ] 2.1 [NRD-500 app] Add `scripts/lib/preferred-source-contract.mjs` (`preferredSourceFailures`), `scripts/check-seo-27.mjs` and the `check:seo-27`, `check:seo-27:dist` and `check:seo:dist` entries in `package.json`; tests: `tests/check-seo-27.test.js` fixture cases first (RED), then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`
