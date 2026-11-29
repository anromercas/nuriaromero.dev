## 1. Body image guard

- [x] 1.1 [NRD-394 app] Pure contract `scripts/lib/blog-body-images.mjs` (`bodyImages`, `bodyImageFailures`, `DEFAULT_MAX_BYTES` 102400 with its reason in the header); tests: `tests/blog-body-images.test.js` first (RED): no alt, too heavy, correct, `<img>` without alt, missing and remote file, code block ignored, draft with bad image
- [x] 1.2 [NRD-395 app] `scripts/check-seo-26.mjs` over `src/content/blog/*.md` or given files with `--root`, `check:seo-26`, `check:seo-26:dist` and the `check:seo:dist` chain in `package.json`, step 4 of the blog-pipeline skill runs it (`.claude/` guard: edit only `SKILL.md`); tests: `tests/check-seo-26.test.js` and the step 4 assertion in `tests/blog-pipeline-skill.test.js` first (RED)
