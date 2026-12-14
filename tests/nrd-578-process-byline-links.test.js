import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const rootPath = fileURLToPath(root);
const read = (path) => readFileSync(new URL(path, root), "utf8");

const processSrc = read("src/components/seo-local/SeoLocalProcess.astro");
const templateCss = read("src/styles/template.css");
const hasBuild = existsSync(new URL("dist/seo-local-sevilla/index.html", root));

const normValue = (value) =>
  value
    .toLowerCase()
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ")
    .replace(/(^|[^\d.])0\.(\d)/g, "$1.$2")
    .replace(/\s*([(),])\s*/g, "$1")
    .trim();

// Parses `selector { body }` rules into [{ selector, decls }].
const parseRules = (source) => {
  const rules = [];
  const css = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const decls = {};
    for (const part of m[2].split(";")) {
      const i = part.indexOf(":");
      if (i < 0) continue;
      decls[part.slice(0, i).trim().toLowerCase()] = normValue(
        part.slice(i + 1),
      );
    }
    rules.push({
      selector: m[1].replace(/\s+/g, " ").trim(),
      decls,
    });
  }
  return rules;
};

const ruleFor = (rules, selector) =>
  rules.find((rule) => rule.selector === selector);

const pick = (decls, names) =>
  Object.fromEntries(names.map((name) => [name, decls[name]]));

const srcRules = parseRules(
  processSrc.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1],
);
const tplRules = parseRules(templateCss);
const bylineA = ruleFor(srcRules, ".byline :global(a)");
const bylineFocus = ruleFor(srcRules, ".byline :global(a:focus-visible)");
const bylineHover = ruleFor(srcRules, ".byline :global(a:hover)");
const tplLink = ruleFor(tplRules, ".tpl-link");
const tplFocus = ruleFor(tplRules, ".tpl-link:focus-visible");

const UNDERLINE = [
  "text-decoration",
  "text-decoration-color",
  "text-underline-offset",
];

test("NRD-578 AC1 SCpage-template-1: byline focus-visible equals .tpl-link:focus-visible", () => {
  assert.ok(bylineFocus, "byline focus-visible rule exists");
  assert.ok(tplFocus, "template focus-visible rule exists");
  assert.deepEqual(bylineFocus.decls, tplFocus.decls);
  assert.equal(bylineFocus.decls.outline, "2px solid var(--sky-signal)");
  assert.equal(bylineFocus.decls["outline-offset"], "4px");
  assert.ok(bylineA.decls["border-radius"], "byline link has a radius");
  assert.equal(bylineA.decls["border-radius"], tplLink.decls["border-radius"]);
});

test("NRD-578 AC2 SCpage-template-2: no outline on plain :focus", () => {
  assert.ok(
    !/\.byline[^{]*:focus(?!-visible)/.test(
      processSrc.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1],
    ),
    "no .byline :focus rule",
  );
  for (const rule of srcRules) {
    if (rule === bylineFocus) continue;
    for (const name of Object.keys(rule.decls)) {
      assert.ok(
        !name.startsWith("outline"),
        `${rule.selector} sets ${name} outside :focus-visible`,
      );
    }
  }
});

test("NRD-578 AC4 SCpage-template-4: byline underline equals .tpl-link", () => {
  assert.ok(bylineA && tplLink, "rules exist");
  assert.ok(bylineA.decls["text-decoration"], "underline declared");
  assert.deepEqual(
    pick(bylineA.decls, UNDERLINE),
    pick(tplLink.decls, UNDERLINE),
  );
  assert.equal(bylineA.decls["text-decoration"], "underline");
});

test("NRD-578 AC5 SCpage-template-5: hover only changes the colour", () => {
  assert.ok(bylineHover, "hover rule exists");
  assert.deepEqual(bylineHover.decls, { color: "var(--text-strong)" });
});

test("NRD-578 AC6 SCpage-template-6: byline links stay inline", () => {
  for (const rule of [bylineA, bylineFocus, bylineHover]) {
    for (const name of ["display", "padding", "box-decoration-break"]) {
      assert.ok(!(name in rule.decls), `${rule.selector} sets ${name}`);
    }
  }
});

// --- Build checks ---------------------------------------------------------------

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

const builtBylinePages = () => {
  const dist = join(rootPath, "dist");
  const files = walk(dist);
  const astroCss = files
    .filter((f) => f.includes("/_astro/") && f.endsWith(".css"))
    .map((f) => readFileSync(f, "utf8"));
  const pages = [];
  for (const file of files.filter((f) => f.endsWith(".html"))) {
    const html = readFileSync(file, "utf8");
    const m = html.match(
      /<p class="byline" data-astro-cid-([a-z0-9]+)>([\s\S]*?)<\/p>/,
    );
    if (!m || !m[2].includes("<a")) continue;
    const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
      .map((s) => s[1])
      .concat(astroCss)
      .join("\n");
    pages.push({
      file: file.slice(dist.length),
      cid: m[1],
      rules: parseRules(css),
    });
  }
  return pages;
};

test(
  "NRD-578 AC3 SCpage-template-3: every built byline link page has the focus rule",
  { skip: !hasBuild },
  () => {
    const pages = builtBylinePages();
    assert.ok(pages.length >= 6, `${pages.length} pages with byline links`);
    for (const { file, cid, rules } of pages) {
      const sel = `.byline[data-astro-cid-${cid}] a`;
      const rest = ruleFor(rules, sel);
      const focus = ruleFor(rules, `${sel}:focus-visible`);
      assert.ok(rest, `${file}: rest rule`);
      assert.ok(focus, `${file}: focus rule`);
      assert.deepEqual(focus.decls, tplFocus.decls, `${file}: focus values`);
      assert.deepEqual(
        pick(rest.decls, UNDERLINE),
        pick(tplLink.decls, UNDERLINE),
        `${file}: underline values`,
      );
    }
  },
);

test(
  "NRD-578 AC3 AC4: built byline links keep the colour at rest",
  { skip: !hasBuild },
  () => {
    for (const { file, cid, rules } of builtBylinePages()) {
      const rest = ruleFor(rules, `.byline[data-astro-cid-${cid}] a`);
      assert.equal(rest.decls.color, "var(--sky-accent)", file);
    }
  },
);
