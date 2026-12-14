## 1. Reference seeds on the blog's site

- [x] 1.1 [NRD-572 app] Accept post URLs on the reference blog's site (`sameSite`), return `{ seeds, rejected }` from `parseSeedFile`, list rejected posts with URL and reason in the «Semillas de blogs de referencia» table, add the 2026-12-14 fixtures and the README sentence; tests: Test plan items 1-3 first (RED) in `tests/reference-seeds.test.js`, `tests/blog-ideas-refresh.test.js` and `tests/blog-ideas-weekly.test.js` (AC1, AC2, AC3, AC4, SCblog-idea-queue-1 to SCblog-idea-queue-10), then `node --test tests/*.test.js` and `pnpm build`
