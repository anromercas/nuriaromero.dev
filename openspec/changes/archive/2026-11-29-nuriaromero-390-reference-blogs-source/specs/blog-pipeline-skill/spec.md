## ADDED Requirements

### Requirement: Step 0 explains the reference blogs

Step 0 of `.claude/skills/blog-pipeline/SKILL.md` and `seo/contenido/README.md` SHALL say that `seo/contenido/referencias.json` lists the reference blogs, how the owner adds one, that only the topic is taken (title and URL, never their text), and that a seed becomes a proposal only once its volume is measured. The weekly refresh of `.claude/harness/seo.md` SHALL say how the seed file is saved within the fetch budget and passed with `--seeds`.

#### Scenario: Docs name the list

- **WHEN** the skill test reads step 0 of `SKILL.md`, `seo/contenido/README.md` and `.claude/harness/seo.md`
- **THEN** all three name `seo/contenido/referencias.json`, and the SEO brief names `--seeds`
