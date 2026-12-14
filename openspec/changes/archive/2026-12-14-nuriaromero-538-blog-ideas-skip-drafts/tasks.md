## 1. Drafts drop blog idea candidates with their repository file

- [x] 1.1 [NRD-548 app] `readPosts` returns `source` and a `wasDraft` flag, `dedupeCandidates` drops draft-covered candidates with `draft-post` («Ya tiene un borrador en <path>») after published posts and before the queue, fixtures moved per D5; tests: `tests/blog-topic-dedup.test.js`, `tests/blog-shortlist-dedup.test.js`, `tests/blog-idea-queue.test.js`, `tests/blog-ideas-refresh.test.js` first (RED), then `node --test tests/*.test.js` and `pnpm build`
