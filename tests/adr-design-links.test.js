import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  readFileSync,
  readdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import {
  designPaths,
  archivedPath,
  archivedPaths,
  brokenDesignLinks,
} from "../scripts/lib/adr-design-links.mjs";

const root = new URL("../", import.meta.url).pathname;

// Every name declared for the whole module, in source order. Function bodies
// are not entered; blocks are walked for `var` only (it belongs to the module).
function moduleNames(source) {
  const file = ts.createSourceFile(
    "m.mjs",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  );
  const names = [];
  const bindings = (name) => {
    if (ts.isIdentifier(name)) names.push(name.text);
    else {
      for (const el of name.elements) {
        if (ts.isBindingElement(el)) bindings(el.name);
      }
    }
  };
  const declare = (node) => {
    if (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) {
      if (node.name) names.push(node.name.text);
    } else if (ts.isVariableStatement(node)) {
      for (const d of node.declarationList.declarations) bindings(d.name);
    } else if (ts.isImportDeclaration(node) && node.importClause) {
      const { name, namedBindings } = node.importClause;
      if (name) names.push(name.text);
      if (namedBindings && ts.isNamespaceImport(namedBindings)) {
        names.push(namedBindings.name.text);
      } else if (namedBindings) {
        for (const el of namedBindings.elements) names.push(el.name.text);
      }
    }
  };
  const visitVar = (node) => {
    if (ts.isFunctionLike(node) || ts.isClassLike(node)) return;
    if (
      ts.isVariableDeclarationList(node) &&
      !(node.flags & ts.NodeFlags.BlockScoped)
    ) {
      for (const d of node.declarations) bindings(d.name);
    }
    ts.forEachChild(node, visitVar);
  };
  for (const statement of file.statements) {
    declare(statement);
    if (!ts.isVariableStatement(statement)) {
      if (
        !ts.isFunctionDeclaration(statement) &&
        !ts.isClassDeclaration(statement)
      ) {
        ts.forEachChild(statement, visitVar);
      }
    } else {
      for (const d of statement.declarationList.declarations) {
        if (d.initializer) ts.forEachChild(d.initializer, visitVar);
      }
    }
  }
  return names;
}

function moduleGlobals(source) {
  return moduleNames(source).filter((name) => name in globalThis);
}

function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), "adr-links-"));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  return dir;
}

// Fail with the readable message lines, not an object dump.
function assertNoBrokenLinks(dir) {
  const lines = brokenDesignLinks(dir).map((b) => b.message);
  assert.ok(lines.length === 0, `\n${lines.join("\n")}`);
}

// Every archived link must be one of the archived paths that exist for its design.
function assertArchivedRoundTrip(dir) {
  const shape =
    /^openspec\/changes\/archive\/\d{4}-\d{2}-\d{2}-([^/]+)(?:\/(.*))?$/;
  const archived = [];
  const adrDir = join(dir, "docs/adr");
  for (const file of readdirSync(adrDir).filter((f) =>
    /^\d{4}-.*\.md$/.test(f),
  )) {
    const adr = `docs/adr/${file}`;
    for (const cited of designPaths(readFileSync(join(dir, adr), "utf8"))) {
      const m = cited.match(shape);
      if (!m) continue;
      const original = m[2]
        ? `openspec/changes/${m[1]}/${m[2]}`
        : `openspec/changes/${m[1]}/`;
      const sameFolder = (a, b) =>
        a.replace(/\/$/, "") === b.replace(/\/$/, "");
      assert.ok(
        archivedPaths(dir, original).some((p) => sameFolder(p, cited)),
        `${adr}: ${cited} does not exist`,
      );
      archived.push(cited);
    }
  }
  return archived;
}

test("NRD-639 AC1 every design cited by the real ADRs exists in the repository", () => {
  assertNoBrokenLinks(root);
});

test("NRD-662 AC1 the failure is the readable message line, with the archived path when there is one", () => {
  const dir = fixture({
    "docs/adr/0015-word.md": "Design `openspec/changes/x-622/design.md`.",
    "docs/adr/0016-gone.md": "Design `openspec/changes/gone-1/design.md`.",
    "openspec/changes/archive/2026-12-22-x-622/design.md": "new",
  });
  try {
    assert.throws(
      () => assertNoBrokenLinks(dir),
      (error) => {
        assert.equal(
          error.message,
          [
            "",
            "docs/adr/0015-word.md: openspec/changes/x-622/design.md does not exist; use openspec/changes/archive/2026-12-22-x-622/design.md",
            "docs/adr/0016-gone.md: openspec/changes/gone-1/design.md does not exist",
          ].join("\n"),
        );
        return true;
      },
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("NRD-662 AC2 NRD-682 AC3 a wrong archived date fails in both checks and names the ADR and the cited path", () => {
  const cited = "openspec/changes/archive/2026-01-01-x-1/design.md";
  const dir = fixture({
    "docs/adr/0007-date.md": `Design \`${cited}\`.`,
    "openspec/changes/archive/2026-11-21-x-1/design.md": "a",
  });
  try {
    const [b] = brokenDesignLinks(dir);
    assert.equal(b.adr, "docs/adr/0007-date.md");
    assert.equal(b.cited, cited);
    const proposed = "openspec/changes/archive/2026-11-21-x-1/design.md";
    assert.equal(b.archived, proposed);
    assert.equal(
      b.message,
      `docs/adr/0007-date.md: ${cited} does not exist; use ${proposed}`,
    );
    assert.throws(
      () => assertArchivedRoundTrip(dir),
      (error) => {
        assert.match(error.message, /docs\/adr\/0007-date\.md/);
        assert.ok(error.message.includes(cited));
        return true;
      },
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("NRD-662 AC3 a design archived twice passes citing either file, and archivedPath still proposes the newest", () => {
  const old = "openspec/changes/archive/2026-12-01-x-1/design.md";
  const recent = "openspec/changes/archive/2026-12-22-x-1/design.md";
  const files = { [old]: "old", [recent]: "new" };
  for (const cited of [old, recent]) {
    const dir = fixture({
      ...files,
      "docs/adr/0008-twice.md": `Design \`${cited}\`.`,
    });
    try {
      assert.deepEqual(archivedPaths(dir, "openspec/changes/x-1/design.md"), [
        old,
        recent,
      ]);
      assert.equal(archivedPath(dir, "openspec/changes/x-1/design.md"), recent);
      assert.deepEqual(assertArchivedRoundTrip(dir), [cited]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("NRD-662 AC3 an archived folder cited without the trailing slash does not crash the round trip", () => {
  const dir = fixture({
    "docs/adr/0009-folder.md":
      "Design `openspec/changes/archive/2026-11-21-x-1`.",
    "openspec/changes/archive/2026-11-21-x-1/design.md": "a",
  });
  try {
    assert.deepEqual(assertArchivedRoundTrip(dir), [
      "openspec/changes/archive/2026-11-21-x-1",
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("NRD-682 AC1 moduleGlobals names a global declared in any form", () => {
  const cases = [
    ["function escape(t) {}", "escape"],
    ["export async function fetch() {}", "fetch"],
    ["const escape = (t) => t;", "escape"],
    ["let a1 = 1, structuredClone = 2;", "structuredClone"],
    ["var URL;", "URL"],
    ["class Map {}", "Map"],
    ["const { x: escape } = o;", "escape"],
    ["const [, ...escape] = o;", "escape"],
    ['import escape from "node:path"', "escape"],
    ['import * as escape from "node:path"', "escape"],
    ['import { join as escape } from "node:path"', "escape"],
    ["if (true) { var escape = 1; }", "escape"],
  ];
  for (const [source, name] of cases) {
    assert.deepEqual(moduleGlobals(source), [name], source);
  }
});

test("NRD-682 AC1 moduleGlobals ignores names that are not declared for the whole file", () => {
  const sources = [
    "function f(escape) { return escape; }",
    "function f() { const escape = 1; return escape; }",
    "{ let escape = 1; }",
    "const o = { escape: 1 };",
    "escape(x);",
    '// escape\nconst s = "escape";',
  ];
  for (const source of sources) {
    assert.deepEqual(moduleGlobals(source), [], source);
  }
});

test("NRD-682 AC2 a function declared below its first use passes", () => {
  assert.deepEqual(
    moduleGlobals('const a1 = tidy("x"); function tidy(t) { return t; }'),
    [],
  );
});

test("NRD-662 AC4 NRD-682 AC1 AC2 no name declared for the whole module is a JavaScript global", () => {
  const source = readFileSync(
    new URL("../scripts/lib/adr-design-links.mjs", import.meta.url),
    "utf8",
  );
  const names = moduleNames(source);
  assert.ok(names.includes("archivedPath"));
  assert.ok(names.includes("brokenDesignLinks"));
  const globals = moduleGlobals(source);
  assert.deepEqual(
    globals,
    [],
    `declared names that are JavaScript globals: ${globals.join(", ")}`,
  );
});

test("NRD-639 AC2 designPaths finds openspec and docs/designs paths and normalizes relative forms", () => {
  const md = [
    "Design: `openspec/changes/a-1/design.md`.",
    "See [x](../designs/NRD-5-x.md#why) and ../../openspec/changes/b-2/design.md:12.",
    "Folder `openspec/changes/c-3/`, end of sentence openspec/changes/d-4/design.md.",
    "Other: docs/superpowers/x.md odd/tasks/y.md https://example.com/openspec/changes/z/design.md",
  ].join("\n");
  assert.deepEqual(designPaths(md), [
    "openspec/changes/a-1/design.md",
    "docs/designs/NRD-5-x.md",
    "openspec/changes/b-2/design.md",
    "openspec/changes/c-3/",
    "openspec/changes/d-4/design.md",
  ]);
});

test("NRD-639 AC2 patterns with placeholders or wildcards are not links", () => {
  const md =
    "`docs/designs/{KEY}-{storySlug}.md` `openspec/changes/<name>/design.md` `openspec/changes/*/x` `docs/designs/KEY-slug.md` `docs/designs/NNN-x.md` `openspec/changes/a…/x`";
  assert.deepEqual(designPaths(md), []);
});

test("NRD-639 AC2 a missing design makes the check fail naming the ADR and the path", () => {
  const dir = fixture({
    "docs/adr/0005-thing.md": "Design: `openspec/changes/gone-1/design.md`.",
    "docs/adr/0006-pattern.md": "`docs/designs/{KEY}-x.md`",
  });
  try {
    const broken = brokenDesignLinks(dir);
    assert.equal(broken.length, 1);
    assert.equal(broken[0].adr, "docs/adr/0005-thing.md");
    assert.equal(broken[0].cited, "openspec/changes/gone-1/design.md");
    assert.equal(broken[0].archived, null);
    assert.match(
      broken[0].message,
      /^docs\/adr\/0005-thing\.md: openspec\/changes\/gone-1\/design\.md does not exist$/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("NRD-639 AC2 the ADR index is not read", () => {
  const dir = fixture({
    "docs/adr/README.md": "`openspec/changes/gone-1/design.md`",
  });
  try {
    assert.deepEqual(brokenDesignLinks(dir), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("NRD-639 AC4 the failure also gives the archived path when the design was archived", () => {
  const dir = fixture({
    "docs/adr/0015-word.md": "Design `openspec/changes/x-622/design.md`.",
    "openspec/changes/archive/2026-12-01-x-622/design.md": "old",
    "openspec/changes/archive/2026-12-22-x-622/design.md": "new",
  });
  try {
    const [b] = brokenDesignLinks(dir);
    assert.equal(
      b.archived,
      "openspec/changes/archive/2026-12-22-x-622/design.md",
    );
    assert.equal(
      b.message,
      "docs/adr/0015-word.md: openspec/changes/x-622/design.md does not exist; use openspec/changes/archive/2026-12-22-x-622/design.md",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("NRD-639 AC4 archivedPath handles folders, wrong archive dates and no match", () => {
  const dir = fixture({
    "openspec/changes/archive/2026-11-21-x-1/design.md": "a",
    "openspec/changes/archive/2026-11-21-other-x-1/design.md": "b",
  });
  try {
    assert.equal(
      archivedPath(dir, "openspec/changes/x-1/"),
      "openspec/changes/archive/2026-11-21-x-1/",
    );
    assert.equal(
      archivedPath(dir, "openspec/changes/archive/2026-01-01-x-1/design.md"),
      "openspec/changes/archive/2026-11-21-x-1/design.md",
    );
    assert.equal(archivedPath(dir, "openspec/changes/x-2/design.md"), null);
    assert.equal(archivedPath(dir, "openspec/changes/x-1/nope.md"), null);
    assert.equal(archivedPath(dir, "docs/designs/x.md"), null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("NRD-639 AC4 the ADR index says the path is corrected in the same closing commit as the archive", async () => {
  const { readFile } = await import("node:fs/promises");
  const readme = await readFile(join(root, "docs/adr/README.md"), "utf8");
  assert.match(readme, /same commit that archives/i);
});

test("NRD-639 AC3 every archived design link in the real ADRs differs from the original path only by the archive/<date>- insertion", () => {
  const archived = assertArchivedRoundTrip(root);
  assert.ok(
    archived.length >= 11,
    `expected at least 11, got ${archived.length}`,
  );
});
