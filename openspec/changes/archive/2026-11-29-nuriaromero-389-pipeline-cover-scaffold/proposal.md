## Why

Story [NRD-389](https://nuriaromerodev.atlassian.net/browse/NRD-389) (split from NRD-386, point 3). `scripts/blog-scaffold.mjs --cover` takes only the cover's file name (it builds `../../assets/blog/<file>` and checks `src/assets/blog/<file>`), but the blog-pipeline skill shows `--cover "<cover>"` right after a cover step that talks about `src/assets/blog/<slug>.<ext>`, so in the real run of NRD-383 a path was passed and had to be fixed by hand. Today a path fails with the English library message `cover.file must be a basename: <value>`, which does not say what to pass.

## What Changes

- `scripts/blog-scaffold.mjs` rejects a `--cover` value that contains `/` or `\` before building anything: exit 1, nothing written, and a Spanish message that says it expects only the file name that lives in `src/assets/blog/`, with an example. Chosen over normalising: stripping a path could silently pick a different file than the one the owner approved.
- `scripts/blog-scaffold.mjs --help` prints the usage, documenting that rule (exit 0). The header comment says the same.
- The skill's cover step says the `- Portada:` value is the bare file name, and the draft step says `--cover` takes exactly that name, with the real example `diferencia-entre-seo-y-sem.jpg`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `blog-pipeline-scripts`: the scaffold's CLI rejects a path in `--cover` with a Spanish message and documents the rule in `--help`.
- `blog-pipeline-skill`: the skill states what `--cover` expects and where the file lives.

## Impact

- Files: `scripts/blog-scaffold.mjs`, `tests/blog-scaffold.test.js`, `.claude/skills/blog-pipeline/SKILL.md` (steps 3 and 4), `tests/blog-pipeline-skill.test.js`.
- No site output change, no dependency, no data change.
- **Overlaps with the other stories of the NRD-386 split** (merge order NRD-389 -> NRD-387 -> NRD-388 -> NRD-386 -> NRD-390):
  - `.claude/skills/blog-pipeline/SKILL.md` step 4: also edited by NRD-387 (adds `check-seo-26` to the run list) and NRD-388 (preview line). This story edits only the cover sentence of step 3 and adds one paragraph right after the marked scaffold block; it merges first.
  - `tests/blog-pipeline-skill.test.js`: NRD-386, NRD-387, NRD-388 and NRD-390 append tests too. Append new tests at the end of the file; later stories rebase and append after.
- No radical change.

## Out of scope

- Normalising a path to its file name.
- Changing `buildPostFrontmatter` or its English error messages (other tests rely on them).
- Changing the placeholder names of the marked scaffold block (the skill test fills them from a fixed sample).
