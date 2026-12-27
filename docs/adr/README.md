# Architecture Decision Records

Short records of the technical decisions this site relies on. ADRs 0001-0010 were written at team-harness adoption and document decisions already visible in the code ("Accepted (retroactive)"), with file-path evidence.

A new ADR is needed for a cross-cutting decision: a new shared module or pattern, a convention change, or anything listed as radical in `.claude/harness/invariants.md` (those also need the user's approval first).

## Design links

An ADR that cites a design under `openspec/changes/` or `docs/designs/` must cite a path that exists. Closing a story moves its design to `openspec/changes/archive/<date>-<name>/`, so the ADR path is corrected in the same commit that archives the change. `tests/adr-design-links.test.js` fails otherwise, naming the ADR, the cited path and the archived path to use. Paths written as patterns (`{KEY}`, `<name>`, `*`) are not checked.

## Template

Copy into `docs/adr/NNNN-kebab-title.md`, using the next free number (check `develop` and open PRs).

```markdown
# NNNN. Title

- Status: Proposed | Accepted | Accepted (retroactive) | Superseded by NNNN
- Date: YYYY-MM-DD

## Context

What forces are at play and why a decision is needed.

## Decision

What we do, stated as a rule.

## Consequences

What becomes easier, what becomes harder, what designs and reviews must check.

## Evidence

Paths and symbols in the repository that show or enforce the decision.
```

## Index

| ADR                                                     | Title                                                                                            | Status                                |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------- |
| [0001](0001-static-astro-on-netlify.md)                 | Static Astro 4 output on Netlify, configured from `public/`                                      | Accepted (retroactive)                |
| [0002](0002-tailwind-and-typescript.md)                 | Tailwind CSS 3 and strict TypeScript                                                             | Accepted (retroactive)                |
| [0003](0003-single-app-layer-and-src-data.md)           | Single `app` layer with `src/data` as the single source of truth                                 | Accepted (retroactive)                |
| [0004](0004-seo-head-and-structured-data.md)            | SEO head and JSON-LD through `src/components/seo` and `src/lib/schema.ts`                        | Accepted (retroactive)                |
| [0005](0005-sitemap-robots-llms-and-seo-checks.md)      | Sitemap, robots, llms.txt and build-time SEO checks                                              | Accepted (retroactive)                |
| [0006](0006-testing-node-test-and-tdd.md)               | Testing with node:test and TDD (amended by NRD-606)                                              | Accepted (retroactive)                |
| [0007](0007-contact-form-analytics-consent-csp.md)      | Formspree contact form, GA4 after consent, CSP in `public/_headers`                              | Accepted (retroactive)                |
| [0008](0008-spanish-copy-english-code.md)               | Spanish copy, English code                                                                       | Accepted (retroactive)                |
| [0009](0009-branch-flow-and-production-deploys.md)      | Branch flow and budgeted production deploys from `main`                                          | Accepted (retroactive)                |
| [0010](0010-markdown-designs.md)                        | Markdown designs in `docs/designs/`                                                              | Accepted                              |
| [0011](0011-ci-verify-workflow.md)                      | CI `verify` workflow on GitHub Actions (amended by NRD-311, NRD-496, NRD-553, NRD-736, NRD-737)  | Accepted                              |
| [0012](0012-keyword-ownership-registry.md)              | Keyword ownership registry in `src/data/seo-intents.ts`                                          | Accepted                              |
| [0013](0013-seo-site-architecture.md)                   | SEO site architecture: one owner page per keyword cluster                                        | Accepted                              |
| [0014](0014-template-section-components.md)             | Template section components and shared ink tokens                                                | Accepted                              |
| [0015](0015-word-budget-owner-text.md)                  | Word budgets measure owner-controlled text                                                       | Accepted                              |
| [0016](0016-title-brand-suffix.md)                      | Canonical brand as the only title suffix                                                         | Accepted                              |
| [0017](0017-build-derived-freshness.md)                 | Build-derived page freshness from git history                                                    | Accepted                              |
| [0018](0018-build-time-endpoints.md)                    | Prerendered endpoints for build-time files                                                       | Accepted                              |
| [0019](0019-blog-covers-and-isolated-fixture-builds.md) | Blog covers through astro:assets, tested with isolated fixture builds                            | Accepted                              |
| [0020](0020-blog-content-pipeline.md)                   | Blog content pipeline: tracked working folder, deterministic scripts, project skill, owner gates | Accepted (amended by 0024)            |
| [0021](0021-publish-approval-label-guard.md)            | Owner-only `publish-approved` label gates publishing a blog post                                 | Accepted (amended by 0022, 0024)      |
| [0022](0022-revising-published-posts.md)                | Revising a published post: revise script, same owner stops, guard on revisions                   | Accepted (amended by 0024)            |
| [0023](0023-build-time-body-text-pass.md)               | Build-time text pass over the page body for typographic rules                                    | Accepted                              |
| [0024](0024-single-owner-approval-per-post.md)          | One owner approval per blog post, on the finished post                                           | Accepted (provisional, until NRD-621) |
