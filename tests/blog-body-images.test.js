import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MAX_BYTES,
  bodyImages,
  bodyImageFailures,
} from "../scripts/lib/blog-body-images.mjs";

const post = (body, fm = "title: x\ndraft: false") =>
  `---\n${fm}\n---\n${body}`;
const run = (text, size = 2900, file = "src/content/blog/a.md") =>
  bodyImageFailures({
    posts: [{ file, text }],
    resolve: (_f, src) => `/abs/${src}`,
    fileSize: (p) => (p.includes("missing") ? undefined : size),
  });

test("default limit is the cover guard's 102400 bytes", () => {
  assert.equal(DEFAULT_MAX_BYTES, 102400);
});

test("image without alt fails and names file, line and image", () => {
  const r = run(post("Hola\n\n![](../../assets/blog/x.svg)\n"));
  assert.equal(r.failures.length, 1);
  assert.match(r.failures[0], /a\.md:7:/);
  assert.match(r.failures[0], /x\.svg/);
  assert.match(r.failures[0], /alt/);
});

test("blank alt fails", () => {
  const r = run(post("![   ](../x.svg)"));
  assert.equal(r.failures.length, 1);
});

test("image too heavy names size and limit", () => {
  const r = run(post("![Diagrama](../x.png)"), 150000);
  assert.equal(r.failures.length, 1);
  assert.match(r.failures[0], /150000/);
  assert.match(r.failures[0], /102400/);
});

test("correct image passes", () => {
  assert.deepEqual(run(post("![Diagrama](../x.svg)")), {
    failures: [],
    images: 1,
  });
});

test("html img without alt fails", () => {
  const r = run(post('<img src="../../assets/blog/x.svg">'));
  assert.equal(r.failures.length, 1);
  assert.match(r.failures[0], /alt/);
});

test("html img with alt passes", () => {
  const r = run(post('<img src="../x.svg" alt="Esquema">'));
  assert.deepEqual(r, { failures: [], images: 1 });
});

test("missing and remote images fail", () => {
  const r = run(
    post("![A](../missing.svg)\n\n![B](https://example.com/x.png)\n"),
  );
  assert.equal(r.failures.length, 2);
  assert.match(r.failures[0], /file not found/);
  assert.match(r.failures[1], /remote/);
});

test("protocol-relative image is remote", () => {
  const r = run(post("![B](//cdn.example.com/x.png)"));
  assert.match(r.failures[0], /remote/);
});

test("reference-style image fails", () => {
  const r = run(post("![Alt][id]\n\n[id]: ../x.svg\n"));
  assert.equal(r.failures.length, 1);
  assert.match(r.failures[0], /reference-style/);
});

test("images inside fenced blocks are ignored", () => {
  const r = run(post("```md\n![](x.svg)\n```\n\n~~~\n![](y.svg)\n~~~\n"));
  assert.deepEqual(r, { failures: [], images: 0 });
});

test("frontmatter is ignored and line numbers stay true", () => {
  const imgs = bodyImages(post("a\n\n![Z](q.svg)", "title: ![](no.svg)"));
  assert.equal(imgs.length, 1);
  assert.equal(imgs[0].line, 6);
  assert.equal(imgs[0].alt, "Z");
  assert.equal(imgs[0].kind, "markdown");
});

test("draft posts are checked like published ones", () => {
  const r = run(post("![](../x.svg)", "title: x\ndraft: true"));
  assert.equal(r.failures.length, 1);
});
