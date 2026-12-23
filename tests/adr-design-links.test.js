import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  designPaths,
  archivedPath,
  brokenDesignLinks,
} from "../scripts/lib/adr-design-links.mjs";

const root = new URL("../", import.meta.url).pathname;

function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), "adr-links-"));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  return dir;
}

test("NRD-639 AC1 every design cited by the real ADRs exists in the repository", () => {
  assert.deepEqual(brokenDesignLinks(root), []);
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

test("NRD-639 AC3 every archived design link in the real ADRs differs from the original path only by the archive/<date>- insertion", async () => {
  const { readFile, readdir } = await import("node:fs/promises");
  const files = (await readdir(join(root, "docs/adr"))).filter((f) =>
    /^\d{4}-.*\.md$/.test(f),
  );
  const archived = [];
  for (const file of files) {
    const text = await readFile(join(root, "docs/adr", file), "utf8");
    for (const cited of designPaths(text)) {
      if (cited.startsWith("openspec/changes/archive/")) archived.push(cited);
    }
  }
  const shape = /^openspec\/changes\/archive\/\d{4}-\d{2}-\d{2}-([^/]+)\/(.*)$/;
  for (const cited of archived) {
    const [, name, rest] = cited.match(shape);
    const original = `openspec/changes/${name}/${rest}`;
    assert.equal(archivedPath(root, original), cited, cited);
  }
  assert.ok(
    archived.length >= 11,
    `expected at least 11, got ${archived.length}`,
  );
});
