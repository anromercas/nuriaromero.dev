## Context

NRD-480 was split from NRD-478 when the 768 px overflow had a different cause from 320/375 px. Since then NRD-478, NRD-484, NRD-485, NRD-542 (service pages at 768/1024/1280 px), NRD-543 (header bands), NRD-546 and NRD-547 have merged into `develop`. The refinement asked the design to measure again on `develop` before designing and to fix the exact QA command.

Measurement, 2026-12-14, `origin/develop` at `a838603`, `pnpm astro build --outDir <scratch>`, then `scripts/reflow-sweep.mjs --dist <scratch> --widths 768`:

| Run | Pages | Overflow rows | Exit |
| --- | --- | --- | --- |
| `--font root` (default, `html { font-size: 200% }`) | 27 (26 sitemap + `/404.html`) | 0 | 0 |
| `--font browser` (Chrome default font size 32 px) | 27 | 0 | 0 |
| `--header` (header controls and «Servicios» links) | 27 | 0 | 0 |

Every page, the parked ones included, reports `768/768`. No `overflow-x: hidden` on `html`, `body` or a layout wrapper masks the measure (`src/layouts/Layout.astro`, `src/styles/` have none). So AC1, AC4 and AC5 already hold on `develop`, and AC2 holds trivially if no site file changes. The open gap is regression protection: `parseArgs` in `scripts/lib/reflow-sweep.mjs:10` defaults the page sweep to `[320, 375]`, so the sweep QA runs on every text-zoom story never looks at 768 px unless asked.

## Goals / Non-Goals

**Goals:**

- Make 768 px part of the default reflow sweep, so every later text-zoom story re-checks it without anyone remembering a flag.
- Record the 768 px, 404 and browser-font promise in the `page-template` living spec.
- Give QA the exact commands that prove AC1, AC4 and AC5.

**Non-Goals:**

- Any change to pages, layouts, components, styles, copy or data (nothing overflows).
- Running the sweep in CI (needs a local Chrome; `reflow-sweep` spec says it SHALL NOT run in CI).
- Extending the promise to parked pages (NRD-486).

## Decisions

### D1 Guard instead of fix

The measurement shows no overflow at 768 px by either method, so there is nothing to fix in the site; inventing a CSS change to have something to test would risk AC2 for no gain. The story's lasting value is that 768 px stays covered, so the deliverable is the guard plus the spec, and the new test pins the guard.

### D2 768 px joins the default page widths

`parseArgs` defaults `widths` to `[320, 375, 768]`. 768 px is the tablet width of the story and the first `md` breakpoint of Tailwind, where the layout changes most; 1024 and 1280 px stay opt-in through `--widths` or `--header`. `--header` keeps its own default (`[768, 1024, 1280]`) and an explicit `--widths` still wins, so no existing invocation changes meaning except the bare default.

### D3 The new test is a unit test of `parseArgs`

AC3 asks for a new test that fails before the change. A layout measurement cannot run under `node --test` without Chrome, so the failing test pins the default of the pure helper (`parseArgs([])` and `parseArgs(["--json"])` both give `[320, 375, 768]`). The layout itself is proved by the sweep rows QA attaches, as on NRD-478, NRD-542 and NRD-543.

### D4 Parked pages stay excluded from the promise

The `page-template` requirement keeps excluding the four `web-para-*-sevilla` pages and `/seo-para-clinicas-capilares-sevilla/` (owner decision, NRD-486), even though they also fit at 768 px today. The sweep still measures them; QA reads their rows as information, not as a pass/fail criterion.

## Files

Layer `app` (the only layer):

- modify `scripts/lib/reflow-sweep.mjs`: `parseArgs` default `widths` (line 10).
- modify `scripts/reflow-sweep.mjs`: usage string `[--widths 320,375]` in `main()` (line 203) becomes `[--widths 320,375,768]`.
- modify `tests/reflow-sweep.test.js`: new AC3 test; the expected array in the existing `SCreflow-sweep-2 parseArgs returns the defaults` test (line 20).

No file under `src/`, `public/`, `.github/` or `package.json` changes.

## Interfaces

`parseArgs(argv: string[]) => { dist: string, widths: number[], json: boolean, only: string[], header: boolean, font: "root" | "browser" }`: signature unchanged; only the default `widths` changes from `[320, 375]` to `[320, 375, 768]`.

CLI: `node scripts/reflow-sweep.mjs [--dist dir] [--widths 320,375,768] [--only /a/,/b/] [--json] [--header] [--font root|browser]`.

## Data

None: no schema, storage, settings or content change. No migration.

## Test plan (TDD order)

1. `tests/reflow-sweep.test.js` (RED first):
   - new `AC3 SCreflow-sweep-1 the default sweep covers 320, 375 and 768 px`: `parseArgs([]).widths` and `parseArgs(["--json"]).widths` deep-equal `[320, 375, 768]`. Fails on the current source (`[320, 375]`).
   - update `SCreflow-sweep-2 parseArgs returns the defaults`: expected `widths: [320, 375, 768]`.
   - unchanged and still green: `SCreflow-sweep-6 ... --header defaults the widths to 768, 1024, 1280 and --widths wins` (no regression of D2), `SCreflow-sweep-5 ... reads --widths`.
2. GREEN: change the default in `parseArgs` and the usage string.
3. Full checks (AC3): `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`.

Traceability (ids of this change's deltas): AC1 -> SCpage-template-1; AC2 -> SCpage-template-2; AC3 -> SCreflow-sweep-1 (unit test above); AC4 -> SCpage-template-3; AC5 -> SCpage-template-4. SCreflow-sweep-2 to SCreflow-sweep-5 are unchanged and keep their existing tests.

No fakes or fixtures needed: `parseArgs` is pure.

## Real-browser / e2e checks

On the PR head, after `pnpm build` (attach the outputs to the QA comment):

- `node scripts/reflow-sweep.mjs`: rows at 320, 375 and 768 px for every page; every non-parked page and `/404.html` OK; exit 0 (SCpage-template-1, SCreflow-sweep-1, AC1).
- `node scripts/reflow-sweep.mjs --widths 768 --only /404.html`: exit 0 (SCpage-template-3, AC4).
- `node scripts/reflow-sweep.mjs --widths 768 --font browser`: exit 0 (SCpage-template-4, AC5).
- AC2: confirm with `git diff --stat origin/develop...HEAD` that no file under `src/` or `public/` changed; a before/after visual check at 1280, 768 and 375 px with text at 100 % on `/`, `/seo-local-sevilla/` and `/diseno-web-sevilla/` is then a formality (SCpage-template-2).
- Parked pages: their rows are informative only (D4).

## ADRs

None new. Relies on ADR 0001 (static site, Netlify config in `public/`) only indirectly; the sweep stays a local QA tool per the `reflow-sweep` spec.

## Risks / Trade-offs

- [No CI guard at 768 px] -> the sweep needs Chrome and stays out of CI; a regression is caught when QA runs the default sweep on the next text-zoom or layout story, not on every PR.
- [Longer default sweep] -> 81 page loads instead of 54 (about 50 % more time); acceptable for a QA-only tool, and `--widths` narrows it.
- [Story size] -> the work is about 1 point, not 3; reported to the PO, points unchanged by the TL.
