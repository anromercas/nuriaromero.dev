## 1. Revise script

- [x] 1.1 [NRD-408 app] `scripts/lib/post-revise.mjs` `revisePostFrontmatter` and CLI `scripts/blog-revise.mjs` (gates: existing published post, approved lint-clean outline with the same slug, bare cover file that exists, `--cover` with `--alt`; Spanish `--help`); tests: `tests/blog-revise.test.js` helper and CLI scenarios first (RED)

## 2. Publish guard

- [x] 2.1 [NRD-409 app] `publishedPosts` lists a content change to a published post with reason `revised` and `checkPublishApproval` prints its message; no workflow change; tests: revised unit and CLI cases in `tests/publish-approval.test.js` first (RED)

## 3. Skill revise mode

- [ ] 3.1 [NRD-410 app] `## Revise mode (published post)` in `.claude/skills/blog-pipeline/SKILL.md` with the marked `blog-pipeline:revise` block, the amended write rule and the resume rule (`.claude/` guard: edit only `SKILL.md`, keep the scaffold block byte-identical), and the "Revisar un post publicado" section in `seo/contenido/README.md`; tests: revise section, marked revise block run in a temporary root and README assertions in `tests/blog-pipeline-skill.test.js` first (RED)
