## ADDED Requirements

### Requirement: The scaffold CLI takes only the cover's file name

`scripts/blog-scaffold.mjs` SHALL accept in `--cover` only the bare file name of an image stored in `src/assets/blog/`. When the value contains `/` or `\`, the CLI SHALL exit 1 before printing or writing anything, with a message in Spanish on stderr that says it expects only the file name, names `src/assets/blog/` and gives an example. It SHALL NOT normalise a path to its file name. `--help` SHALL print the usage, including this rule, and exit 0. A bare file name SHALL behave exactly as before.

#### Scenario: Path in --cover

- **WHEN** the CLI runs with `--cover src/assets/blog/mi-tema.jpg` (with or without `--write`)
- **THEN** it exits 1, stderr contains "solo el nombre del fichero" and "src/assets/blog/", stdout is empty and no post file exists

#### Scenario: Windows-style path in --cover

- **WHEN** the CLI runs with `--cover assets\mi-tema.jpg`
- **THEN** it exits 1 with the same Spanish message

#### Scenario: Help documents the rule

- **WHEN** the CLI runs with `--help`
- **THEN** it exits 0 and stdout documents `--cover` as the file name only, inside `src/assets/blog/`

#### Scenario: Bare file name unchanged

- **WHEN** the CLI runs with `--cover mi-tema.jpg` and no `--write`
- **THEN** it exits 0 and prints the same frontmatter as `buildPostFrontmatter` for that input
