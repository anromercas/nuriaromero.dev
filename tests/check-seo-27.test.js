import test from "node:test";
import assert from "node:assert/strict";
import { preferredSourceFailures } from "../scripts/lib/preferred-source-contract.mjs";

const URL_ = "https://www.google.com/preferences/source?q=nuriaromero.dev";
const POST = "/blog/post-de-prueba/";
const link = (href = URL_) =>
  `<p class="post-preferred-source"><a href="${href}" data-preferred-source>Añádenos</a></p>`;
const post = (inner, { draft = false, route = POST } = {}) => ({
  route,
  html: `<html><body><main>${draft ? "<span data-draft-badge></span>" : ""}<article><div data-post-body></div>${inner}</article></main></body></html>`,
});
const run = (pages) => preferredSourceFailures({ pages, url: URL_ });

test("valid post passes and counts one (AC7, SCblog-post-layout-13)", () => {
  assert.deepEqual(run([post(link())]), { failures: [], posts: 1 });
});

test("post without the link fails naming the route (AC7, SCblog-post-layout-8)", () => {
  const { failures } = run([post("")]);
  assert.equal(failures.length, 1);
  assert.match(failures[0], /\/blog\/post-de-prueba\//);
  assert.match(failures[0], /exactly one preferred source link/);
});

test("post with two links fails with the count (AC7, SCblog-post-layout-9)", () => {
  const { failures } = run([post(link() + link())]);
  assert.equal(failures.length, 1);
  assert.match(failures[0], /\/blog\/post-de-prueba\//);
  assert.match(failures[0], /exactly one preferred source link.*2/);
});

test("marked link with another href fails naming it (AC7, SCblog-post-layout-10)", () => {
  const { failures } = run([post(link("https://example.com/x"))]);
  assert.equal(failures.length, 1);
  assert.match(failures[0], /\/blog\/post-de-prueba\//);
  assert.match(failures[0], /https:\/\/example\.com\/x/);
});

test("news.google.com/swg on a non-blog page fails (AC7, SCblog-post-layout-11)", () => {
  const { failures, posts } = run([
    {
      route: "/contacto/",
      html: `<script src="https://news.google.com/swg/js/v1/swg-basic.js"></script>`,
    },
  ]);
  assert.equal(posts, 0);
  assert.equal(failures.length, 1);
  assert.match(failures[0], /\/contacto\//);
  assert.match(failures[0], /news\.google\.com\/swg/);
});

test("img, script or iframe from Google preferences or news fails (AC5, SCblog-post-layout-5)", () => {
  for (const tag of [
    `<img src="https://www.google.com/preferences/button.png">`,
    `<iframe src="https://news.google.com/x"></iframe>`,
    `<script src="https://news.google.com/y.js"></script>`,
  ]) {
    const { failures } = run([post(link() + tag)]);
    assert.equal(failures.length, 1, tag);
    assert.match(failures[0], /\/blog\/post-de-prueba\//);
  }
});

test("the marked link itself is not a forbidden resource (AC5, SCblog-post-layout-5)", () => {
  assert.deepEqual(run([post(link())]).failures, []);
});

test("draft page without the link is skipped and not counted (AC7, SCblog-post-layout-12)", () => {
  assert.deepEqual(run([post("", { draft: true })]), {
    failures: [],
    posts: 0,
  });
});

test("the blog index is not a post (AC7, SCblog-post-layout-13)", () => {
  assert.deepEqual(run([post("", { route: "/blog/" })]), {
    failures: [],
    posts: 0,
  });
});
