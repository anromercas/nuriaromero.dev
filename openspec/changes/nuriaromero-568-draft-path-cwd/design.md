## Context

- `scripts/blog-ideas-refresh.mjs:45-47` and `scripts/blog-shortlist.mjs:32-33` default to `src/content/blog`, `DEFAULT_QUEUE_PATH` (`scripts/lib/idea-queue.mjs:16`) and `DEFAULT_REFERENCES_PATH` (`scripts/lib/reference-seeds.mjs:11`), all relative to the launch folder.
- `readIdeaQueue` returns an empty queue when the file does not exist, so a wrong folder is silent.
- `readPosts(dir, { root = process.cwd() })` (`scripts/lib/blog-posts.mjs:51-72`) sets `source` with `path.relative`: `../` outside the root and `\` on Windows. `topic-dedup.mjs:58` and `:104` print it as it is.
- `scripts/blog-ideas-weekly.mjs` already launches the refresh with the repository as its folder.
- `tests/blog-topic-dedup.test.js:97-153` expects paths relative to the launch folder; `tests/blog-shortlist.test.js:239` spawns `scripts/blog-shortlist.mjs` with a relative path; `tests/queued-ideas-covered.test.js:138` expects a `../` path.

## Goals / Non-Goals

**Goals:** the same result from any folder; a path the owner can open.

**Non-Goals:** changing what covers an idea, the queue format or the options.

## Decisions

### D1 The repository root comes from the script's own location, in one module

`scripts/lib/repo-root.mjs` exports `REPO_ROOT`, computed from `import.meta.url`, as several check scripts do on their own today. Asking the version control tool for the root was rejected: that also depends on the launch folder.

### D2 The default path constants become absolute

`DEFAULT_QUEUE_PATH`, `DEFAULT_REFERENCES_PATH` and a new `DEFAULT_POSTS_DIR` (`blog-posts.mjs`) are joined to `REPO_ROOT`. The two commands use them as defaults; an option value is passed on untouched, so Node resolves it from the launch folder. `scripts/blog-idea-status.mjs` imports the same queue constant and is fixed with no edit. No message prints these constants.

### D3 One pure function decides how a file is named

`repoPath(file, root, api = path)` returns the path relative to `root` when the file is inside, else the file itself, with `api.sep` replaced by `/`. "Outside" means that the relative path is `..`, starts with `..` plus the separator, or is absolute (what `path.win32.relative` returns between drives); a folder called `..x` is inside. Taking the `path` flavour as an argument lets the tests pass `path.win32` on any machine. `readPosts` uses it, with `REPO_ROOT` as the default `root`; the `root` option stays for the tests that use it.

**Files** (layer `app`):

- create `scripts/lib/repo-root.mjs`: `REPO_ROOT`, `repoPath`.
- modify `scripts/lib/blog-posts.mjs` (`DEFAULT_POSTS_DIR`, `readPosts`, its comment), `scripts/lib/idea-queue.mjs`, `scripts/lib/reference-seeds.mjs` (constants), `scripts/blog-ideas-refresh.mjs`, `scripts/blog-shortlist.mjs` (defaults, and one sentence in the header comment: defaults come from the repository root, typed paths from the launch folder).
- create `tests/nrd-568-launch-folder.test.js`.
- modify `tests/blog-shortlist.test.js:239` (absolute script path), `tests/queued-ideas-covered.test.js:138` (the full path of the draft). `tests/blog-topic-dedup.test.js` should need no edit once the default root is fixed.

**Interfaces:**

```js
// scripts/lib/repo-root.mjs
export const REPO_ROOT: string; // absolute, no trailing separator
export function repoPath(file: string, root?: string, api?: typeof path): string;
// scripts/lib/blog-posts.mjs
export const DEFAULT_POSTS_DIR: string;
export async function readPosts(dir, { root = REPO_ROOT } = {});
```

**Data:** none. `source` is never stored in the queue.

**Test plan (TDD order)** in `tests/nrd-568-launch-folder.test.js` unless another file is named. Tests that write use a copy of `scripts/`, `src/data/`, `src/content/blog/*.md` and `seo/contenido/` in a `mkdtemp` folder (`realpathSync` it: macOS links `/var`), with its own draft and queue, and remove it afterwards; the repository's queue is never written.

1. `NRD-568 AC3 SCblog-topic-dedup-7`: `repoPath` with `path.win32` for the three files of the scenario, plus `C:\repo\..x\a.md` -> `..x/a.md`. RED first with a `repoPath` that is today's expression (`api.relative(root, file)`).
2. `NRD-568 AC2 SCblog-topic-dedup-6`: `repoPath` with POSIX paths, inside, outside and a sibling that shares the prefix (`/repo-2/a.md` with root `/repo`).
3. `NRD-568 AC2 SCblog-topic-dedup-1 SCblog-topic-dedup-6`: the refresh and the shortlist with `--posts <temp>/posts` name `<temp>/posts/borrador.md`. Also the changed case in `tests/queued-ideas-covered.test.js`.
4. `NRD-568 AC1 SCblog-topic-dedup-5`: in the copy, refresh and shortlist launched from another folder without path options exit 0 and name `src/content/blog/borrador.md`.
5. `NRD-568 AC5 SCblog-idea-queue-1`: two identical copies, one run from its root and one from another folder: same stdout, same queue content, no new file in the launch folder.
6. `NRD-568 AC5 SCblog-idea-queue-2`: the same with `--dry-run`: queue byte-identical.
7. `NRD-568 AC1 SCblog-idea-queue-3`: `--posts posts --queue ideas.json` from a temporary folder uses that folder.
8. `NRD-568 AC4 SCblog-idea-queue-4`: `node --test <both files>` spawned from a temporary folder, without `NODE_TEST_CONTEXT` in its environment, exits 0.

Existing tests keep SCblog-topic-dedup-1 to SCblog-topic-dedup-4 covered (`tests/blog-topic-dedup.test.js`, `tests/blog-shortlist.test.js`, `tests/blog-ideas-refresh.test.js`).

**Real-browser / e2e checks:** none. QA runs `node <repo>/scripts/blog-ideas-refresh.mjs --date <today> --dry-run` from `/tmp` and from the root and compares both outputs.

**ADRs relied on:** 0020 (blog pipeline), 0006. No new ADR.

## Risks / Trade-offs

- [A posts folder reached through a symbolic link into the repository counts as outside and is named with its full path] -> it still opens; not worth resolving links.
- [NRD-582 edits the same command and `tests/queued-ideas-covered.test.js` in other lines] -> the second to merge resolves a small conflict; the two deltas touch different requirements.
