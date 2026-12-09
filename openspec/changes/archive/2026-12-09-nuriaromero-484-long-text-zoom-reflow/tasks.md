## 1. Long content text reflow

- [x] 1.1 [NRD-491 app] `break-words` on the H1 and the `.entry-content` wrapper of `LegalLayout.astro`; `[overflow-wrap:anywhere]` on the contact `mailto:` link only (`contacto.astro:68`); tests: `tests/long-text-reflow.test.js` first (RED) for SClegal-pages-1..3, SCcontact-page-1..3, AC1, AC2, AC4, then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`
- [x] 1.2 [NRD-492 app] `overflow-wrap: break-word` (no `hyphens`) on `.post-title` in `BlogPostLayout.astro`; tests: the `.post-title` rule case first (RED) for SCblog-post-layout-1..3, AC3, AC6, then the full suite, `pnpm build`, `pnpm check:seo:dist`
