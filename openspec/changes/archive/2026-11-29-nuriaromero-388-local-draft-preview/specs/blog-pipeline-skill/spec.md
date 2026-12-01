## ADDED Requirements

### Requirement: The draft step opens the local preview

Step 4 (draft) of `.claude/skills/blog-pipeline/SKILL.md` SHALL tell the owner to run `pnpm dev:borradores` and open `/blog/<slug>/` on the local dev server to see the draft as it will be published, and SHALL state that the preview does not exist in production. `package.json` SHALL define `dev:borradores` as `BLOG_DRAFT_PREVIEW=1 astro dev`.

#### Scenario: Skill names the preview

- **WHEN** the skill test reads the text between `## Step 4` and `## Step 5` of `SKILL.md`
- **THEN** it finds `pnpm dev:borradores` and `/blog/<slug>/`

#### Scenario: Script defined

- **WHEN** the test reads `package.json`
- **THEN** `scripts["dev:borradores"]` is `BLOG_DRAFT_PREVIEW=1 astro dev`
