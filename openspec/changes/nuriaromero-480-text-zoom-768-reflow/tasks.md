## 1. 768 px in the default reflow sweep

- [ ] 1.1 [NRD-559 app] In `scripts/lib/reflow-sweep.mjs` default `parseArgs` widths to `[320, 375, 768]` and update the usage string in `scripts/reflow-sweep.mjs`; tests: `tests/reflow-sweep.test.js` first (RED) with the new AC3 SCreflow-sweep-1 test and the updated SCreflow-sweep-2 defaults test, then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`, and the sweep runs of the design (default, `--widths 768 --only /404.html`, `--widths 768 --font browser`) exit 0 for SCpage-template-1, SCpage-template-3, SCpage-template-4
