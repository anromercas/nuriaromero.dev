## ADDED Requirements

### Requirement: The draft step checks the body images

Step 4 (draft) of `.claude/skills/blog-pipeline/SKILL.md` SHALL run `node scripts/check-seo-26.mjs src/content/blog/<slug>.md` after writing the body and before the build, and SHALL fix any failure before asking for "Aprobación 4 (borrador)".

#### Scenario: Skill runs the check in the draft step

- **WHEN** the skill test reads the text between `## Step 4` and `## Step 5` of `SKILL.md`
- **THEN** it finds `scripts/check-seo-26.mjs`
