## Why

Bug [NRD-589](https://nuriaromerodev.atlassian.net/browse/NRD-589), found by QA on story [NRD-554](https://nuriaromerodev.atlassian.net/browse/NRD-554) (AC3). `node scripts/reflow-sweep.mjs --header --pill` marks every blog post with `pill a.tpl-link "Nuria Romero Castillo"`. `PILL_MEASURE` collects controls with `header a, header button, header img`, which also matches the post's own `<header class="post-header">` (`src/layouts/BlogPostLayout.astro:76-90`), and that link always lies outside the box of `header nav`. The living requirement says "every rendered header control" without saying it means the site header only.

## What Changes

- `PILL_MEASURE` (`scripts/reflow-sweep.mjs`) measures only the controls of the site header: the `header` element that contains the pill `header nav` (`nav.closest("header")`), not every `header` on the page.
- `HEADER_MEASURE` (`--header` without `--pill`) is left as it is, so output without the new options stays identical (NRD-554 AC4).
- One added requirement in `reflow-sweep`, with scenario `SCreflow-sweep-24` (the next free id in the living spec, which already holds `SCreflow-sweep-1` to `-23`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `reflow-sweep`: the pill check judges only the site header.

## Impact

`scripts/reflow-sweep.mjs` (layer `app`) and its test in `tests/reflow-sweep-options.test.js`. No dependency, no CI change.

## Out of scope

- Changing `HEADER_MEASURE`'s selector (pre-existing `--header` behavior, kept identical by AC4); a follow-up can scope it the same way if a page header control ever leaves the window.
- Any change to `BlogPostLayout.astro`.

## Acceptance criteria

- AC1: `node scripts/reflow-sweep.mjs --header --pill --widths 320,375,768,1024,1280` on the real build lists no control from a `<header>` inside the page content (such as the blog post author link) as a pill offender.
- AC2: a control of the site header that passes the pill is still marked and named.
- AC3: `--header` without `--pill` gives the same rows, lines and exit code as before.
