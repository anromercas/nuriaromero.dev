## Context

Story [NRD-387](https://nuriaromerodev.atlassian.net/browse/NRD-387).

- Cover guard: `scripts/check-seo-25.mjs` reads `dist/blog/*/index.html` and calls the pure `blogCoverFailures({ pages, fileSize, maxBytes = 102400 })` of `scripts/lib/blog-cover-contract.mjs`; `tests/check-seo-25.test.js` tests the contract with fake `fileSize`. That pattern (pure contract + thin CLI) is reused.
- Drafts are never built (`src/pages/blog/[slug].astro:7` filters `!data.draft`), so a build-time check cannot see them; the check must read `src/content/blog/*.md`.
- Only body image today: `src/content/blog/diferencia-entre-seo-y-sem.md:18`, inline Markdown image with Spanish alt pointing to `../../assets/blog/diferencia-entre-seo-y-sem-resultados.svg` (2.9 KB). No `<img>` tags in posts.
- Astro 4 optimises relative raster images in Markdown content at build; SVG is copied as is. So for SVG the source file is what ships; for raster images the source is an upper bound of what ships.
- `package.json` `check:seo:dist` chains `check-seo-02` ... `check-seo-25`; `.github/workflows/ci.yml:64` runs `pnpm check:seo:dist` in `verify`. Number 26 is free (no open PR uses it).

## Goals / Non-Goals

**Goals:** a deterministic, build-free guard for body images of every post, drafts included, in CI and in the pipeline's draft step.

**Non-Goals:** optimising images, checking dimensions, changing the cover guard.

## Decisions

**Approach.** New capability, separate script `check-seo-26` rather than extending `check-seo-25`: the cover check reads built HTML in `dist/`, this one reads source Markdown without a build, and mixing both would make `check-seo-25` need two inputs. The weight limit is the cover's 102400 bytes applied to the source file: it is the only number the owner already approved (NRD-328), it is exact for SVG (shipped as is) and strict but simple for raster images (the owner exports body images at their display size; a raster image over 100 KB at source is a signal to resize). The parser is line-based regex over the body with fenced blocks (``` and ~~~) blanked out, so line numbers stay true. Reference-style images are reported instead of resolved: no post uses them, and failing keeps the rule simple and deterministic. Messages are English, like the other `check-seo-*` scripts.

**Files (all layer `app`):**

| Action | Path | What |
|---|---|---|
| create | `scripts/lib/blog-body-images.mjs` | `DEFAULT_MAX_BYTES`, `bodyImages(text)`, `bodyImageFailures(input)` |
| create | `scripts/check-seo-26.mjs` | CLI: file args or all `src/content/blog/*.md`, `--root <dir>` for tests |
| modify | `package.json` | `check:seo-26`: `pnpm build && node scripts/check-seo-26.mjs` (the `pnpm build &&` prefix every `check:seo-NN` carries, required by `tests/package-scripts.test.js`); `check:seo-26:dist`: `node scripts/check-seo-26.mjs`; append `&& node scripts/check-seo-26.mjs` to `check:seo:dist`. The script itself needs no build |
| create | `tests/blog-body-images.test.js` | contract tests |
| create | `tests/check-seo-26.test.js` | CLI tests on a `mktemp`-style temp root and on the repo |
| modify | `.claude/skills/blog-pipeline/SKILL.md` | step 4 run list, first item (shared path routed to `app`) |
| modify | `tests/blog-pipeline-skill.test.js` | step 4 assertion |

**Interfaces.**

```js
// scripts/lib/blog-body-images.mjs
export const DEFAULT_MAX_BYTES = 102400; // same as blog-cover-contract.mjs; measured on the source file (see header comment)
/** @returns {{ line: number, src: string, alt: string | null, kind: "markdown" | "html" | "reference" }[]} */
export function bodyImages(markdownSource);
/**
 * @param {{ posts: { file: string, text: string }[],
 *           resolve: (postFile: string, src: string) => string,   // absolute path of the image file
 *           fileSize: (absolutePath: string) => number | undefined,
 *           maxBytes?: number }} input
 * @returns {{ failures: string[], images: number }}
 */
export function bodyImageFailures(input);
// failure strings: "<file>:<line>: image <src> has a missing or blank alt" | "... is remote; body images must be local files"
//   | "... is reference-style; use an inline image" | "... file not found" | "... is <n> bytes, over the <max> byte limit"
```

`check-seo-26.mjs`: `resolve` maps `src` starting with `/` to `<root>/public<src>`, otherwise `path.resolve(dirname(<root>/<file>), src)`; `fileSize` is `statSync(...).size` or `undefined`. Output `check-seo-26: <n> body images checked in <m> posts`.

**Data.** None.

**Test plan (TDD order).**

1. `tests/blog-body-images.test.js` (RED first), posts as strings with frontmatter, fake `resolve`/`fileSize`:
   - empty alt -> one failure with `alt` (scenario "Image without alt");
   - 150000-byte file -> failure naming size and `102400` (scenario "Image too heavy");
   - 2900-byte file with alt -> `{ failures: [], images: 1 }` (scenario "Correct image");
   - `<img src="...">` without alt -> failure (scenario "HTML img without alt");
   - missing file and `https://` image -> two failures (scenario "Missing or remote file");
   - image inside a fenced block -> no failure, `images: 0` (scenario "Image in a code block");
   - `draft: true` frontmatter with empty alt -> same failure (scenario "Draft with a bad image");
   - line number of the reported failure equals the source line.
2. `tests/check-seo-26.test.js`: temp root with `src/content/blog/borrador.md` (`draft: true`, empty alt) and `src/assets/blog/x.svg` -> `node scripts/check-seo-26.mjs --root <tmp> src/content/blog/borrador.md` exits 1 and stderr names the file (scenario "Draft checked before publishing"); fixed alt -> exit 0; no args on the repo -> exit 0 (scenario "Today's posts pass"); `package.json` `check:seo:dist` includes `node scripts/check-seo-26.mjs` (scenario "Part of the SEO checks"). Temp dirs from `mkdtemp(join(tmpdir(), ...))`, removed in `after`.
3. `tests/blog-pipeline-skill.test.js`: step 4 slice contains `scripts/check-seo-26.mjs` (skill scenario).

**Real-browser / e2e checks.** None (no site output change).

**ADRs relied on.** ADR 0019 (blog covers, 100 KB guard), ADR 0020 (pipeline).

## Risks / Trade-offs

- A future raster body image that Astro would compress under 100 KB still fails at source: deliberate, documented in the module; the owner resizes before adding it.
- Regex parsing misses exotic Markdown (nested brackets in alt). Acceptable for the blog's plain Markdown; a missed image is a false pass, so the tests pin the forms used today.
- `check:seo:dist` grows by one fast script (no build): negligible CI cost.

## UI spec

**No user-visible site UI changes.** The story adds a source-level check (`scripts/lib/blog-body-images.mjs`, `scripts/check-seo-26.mjs`), `package.json` scripts, tests and one line of the blog-pipeline skill; no page, component, layout, style or token changes, and the built site is identical. Nothing to design (screens, states, copy on the site, responsive, interactions, accessibility hand-off and GEO: n/a).

The check's indirect effect on readers (every body image has a non-blank alt and stays under 102400 bytes) is a guard, not a UI change; the alt text itself stays the post author's copy.

### CLI output of `check-seo-26.mjs` (developer/owner-facing, English)

- Keep the language and shape of the other `check-seo-*` scripts: English messages, one failure per line on stderr, each starting with `<file>:<line>:` so it is clickable in an editor terminal, then the summary line `check-seo-26: <n> body images checked in <m> posts` on success.
- Failure strings exactly as listed in Interfaces; each one states what is wrong and implies the fix (add an alt, make it local, use an inline image, add the file, reduce the size). In the size failure, print both numbers in bytes as the design specifies; no unit conversion. Assumption: consistency with `check-seo-25` matters more than friendlier units.
