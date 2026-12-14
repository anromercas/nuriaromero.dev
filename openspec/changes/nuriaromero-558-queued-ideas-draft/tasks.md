## 1. Covered queued proposals

- [ ] 1.1 [NRD-575 app] Add `coveredProposals` to `scripts/lib/topic-dedup.mjs` and use it in `scripts/blog-ideas-refresh.mjs` to leave covered `propuesta` ideas out of the proposals, list them under «Ideas de la cola que salen de pendientes» and explain a short list, storing nothing; tests: `tests/queued-ideas-covered.test.js` first (RED), Test plan items 1-2 (AC1, AC2, AC3, AC4, AC5, AC6, SCblog-topic-dedup-4 to SCblog-topic-dedup-11), then `node --test tests/*.test.js` and `pnpm build`
