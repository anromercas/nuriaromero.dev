## Context

`tests/adr-design-links.test.js:155-171` reads the source of `scripts/lib/adr-design-links.mjs`, collects names with `/^(?:export )?function (\w+)/gm`, checks each against `globalThis` and then asserts that `escapeRegExp` is defined before its first use. A constant, class or import with a global name is not seen. Declaring twice a name of the file itself is already a syntax error.

The wrong-date case (`:95-116`) asserts `b.adr` and `b.cited` only. `brokenDesignLinks` also returns `archived` (the proposed path) and `message` (the line a person reads); the case at `:226-245` checks both for an ordinary archived link.

## Goals / Non-Goals

**Goals:** a module-level global name in any declaration form fails and is named; a wrong proposal for a wrong date fails.

**Non-Goals:** a general lint rule; changing the library.

## Decisions

### D1 A helper parses the source text with the TypeScript parser

`moduleGlobals(source)` in the test file receives code as text and returns the module-level names that are `in globalThis`, in source order. It walks `ts.createSourceFile("m.mjs", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)`: function and class declarations, `const`/`let`/`var` with nested object and array patterns, and the local names of default, namespace and named imports (`readFile as fetch` declares `fetch`). A `var` inside a block or loop also belongs to the module, so blocks are walked for `var` only and function bodies are not entered. `typescript` 5.3.3 is already in `dependencies`, so nothing is installed; a longer regex was rejected because it misses destructuring, renamed imports and several declarators in one line.

### D2 `in globalThis` stays as the definition of a global name

It is the test's rule today, needs no list to maintain and includes legacy names such as `escape` and `unescape`. Names that exist only in browsers are not reported; the file runs in Node only.

### D3 The order assertion goes away and the title says only what is checked

Function declarations are hoisted, so the order never breaks anything. The assertions on `source.indexOf` are deleted. To keep the test from passing on an empty list, it also asserts that the parser found `archivedPath` and `brokenDesignLinks`, two names the test file imports; it no longer depends on the private name `escapeRegExp`.

### D4 AC3 is observed failing on an altered temporary copy

The library is right, so the new assertions pass at first (accepted by the PO). The developer copies `tests/adr-design-links.test.js`, `scripts/lib/adr-design-links.mjs`, `docs/adr` and `openspec/changes` to a `mktemp -d` folder, links `node_modules`, and runs the wrong-date test there with two alterations, one at a time: `archivedPath` returns the cited path for an `archive/` citation, and the message uses `cited` instead of `archived`. Each must fail; both outputs go in the PR.

**Files** (layer `app`):

- modify `tests/adr-design-links.test.js`: `import ts from "typescript"`, helpers `moduleNames` and `moduleGlobals`, the test at `:155`, the case at `:95`.

**Interfaces** (local to the test file):

```js
moduleNames(source: string): string[]   // every name declared for the whole module
moduleGlobals(source: string): string[] // those already in globalThis
```

**Data:** none.

**Test plan (TDD order)** in `tests/adr-design-links.test.js`:

1. `NRD-682 AC1 moduleGlobals names a global declared in any form`: written first against a helper that keeps today's regex, so it is RED. Each source gives exactly the global it declares: `function escape(t) {}`, `export async function fetch() {}`, `const escape = (t) => t;`, `let a1 = 1, structuredClone = 2;`, `var URL;`, `class Map {}`, `const { x: escape } = o;`, `const [, ...escape] = o;`, `import escape from "node:path"`, `import * as escape from "node:path"`, `import { join as escape } from "node:path"`, `if (true) { var escape = 1; }`.
2. `NRD-682 AC1 moduleGlobals ignores names that are not declared for the whole file`: a parameter, a `const escape` inside a function, a `let escape` inside a block, a property `{ escape: 1 }`, a call `escape(x)` and the word in a comment or string give `[]`.
3. `NRD-682 AC2 a function declared below its first use passes`: `const a1 = tidy("x"); function tidy(t) { return t; }` gives `[]`. It is seen failing against a helper that keeps today's order assertion.
4. `NRD-662 AC4 NRD-682 AC1 AC2 no name declared for the whole module is a JavaScript global` (the test at `:155`, retitled): the real source gives `[]` and `moduleNames` includes `archivedPath` and `brokenDesignLinks`; the failure message lists the names.
5. `NRD-662 AC2 NRD-682 AC3` (the case at `:95`): add `b.archived === "openspec/changes/archive/2026-11-21-x-1/design.md"` and the whole line `docs/adr/0007-date.md: openspec/changes/archive/2026-01-01-x-1/design.md does not exist; use openspec/changes/archive/2026-11-21-x-1/design.md`.
6. AC4: the full suite passes with the previous tests plus the new ones. The file does not read the repository history and writes only in its `mkdtemp` folders; the working tree is clean after the run.

**Real-browser / e2e checks:** none.

**ADRs relied on:** 0006 (node:test and TDD). No new ADR.

## Risks / Trade-offs

- [A future Node version adds a global that the library already uses as a name] -> the test then fails and names it, which is its purpose; the fix is a rename.
- [Loading the TypeScript parser makes one test file slower to start] -> accepted; it is one import.
