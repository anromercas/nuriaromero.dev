import test from "node:test";
import assert from "node:assert/strict";
import { loadMiddleware } from "./helpers/load-middleware.mjs";

const { onRequest } = await loadMiddleware();
const run = (path, response) =>
  onRequest(
    { url: new URL(path, "https://nuriaromero.dev") },
    async () => response,
  );
const headersOf = (r) => [...r.headers.entries()].sort();
const NB = "399\u00a0€";

test("NRD-611 AC1 AC4 SCprice-display-1 a response with no content comes out as the same object", async () => {
  for (const status of [200, 204, 301, 304]) {
    for (const type of ["text/html", null]) {
      const init = { status, headers: {} };
      if (type) init.headers["content-type"] = type;
      if (status === 301) init.headers.location = "/otra/";
      const original = new Response(null, init);
      const before = headersOf(original);
      const result = await run("/x/", original);
      assert.equal(result, original, `${status} ${type}`);
      assert.equal(result.body, null);
      assert.deepEqual(headersOf(result), before);
    }
  }
});

test("NRD-611 AC2 AC4 SCprice-display-2 the declared size equals the bytes sent", async () => {
  const html = "<html><body><p>Desde 399 €</p></body></html>";
  const size = new TextEncoder().encode(html).byteLength;
  const result = await run(
    "/x/",
    new Response(html, {
      headers: { "content-type": "text/html", "content-length": String(size) },
    }),
  );
  const out = await result.text();
  assert.match(out, new RegExp(NB));
  const sent = new TextEncoder().encode(out).byteLength;
  assert.equal(result.headers.get("content-length"), String(sent));
  assert.equal(sent, size + 1);

  const empty = await run(
    "/x/",
    new Response("", {
      headers: { "content-type": "text/html", "content-length": "0" },
    }),
  );
  assert.equal(await empty.text(), "");
  assert.equal(empty.headers.get("content-length"), "0");
});

test("NRD-611 AC2 SCprice-display-3 a page with no declared size still declares none", async () => {
  const result = await run(
    "/x/",
    new Response("<html><body><p>399 €</p></body></html>", {
      headers: { "content-type": "text/html" },
    }),
  );
  assert.match(await result.text(), new RegExp(NB));
  assert.equal(result.headers.has("content-length"), false);
});

test("NRD-611 AC3 SCprice-display-4 HTML pages keep status and headers", async () => {
  const page = (price) =>
    `<html><head><title>${price}</title></head><body><p>${price}</p></body></html>`;
  const cases = [
    ["/seo-local-sevilla/", 200, "OK"],
    ["/blog/example/", 404, "Not Found Custom"],
  ];
  for (const [path, status, statusText] of cases) {
    const result = await run(
      path,
      new Response(page("399 €"), {
        status,
        statusText,
        headers: { "content-type": "text/html", "x-extra": "1" },
      }),
    );
    assert.equal(
      await result.text(),
      page("399 €").replace("<p>399 €", `<p>${NB}`),
    );
    assert.equal(result.status, status);
    assert.equal(result.statusText, statusText);
    assert.equal(result.headers.get("x-extra"), "1");
    assert.equal(result.headers.get("content-type"), "text/html");
  }
});

test("NRD-611 AC3 SCprice-display-5 content that is not HTML or declares no type is unchanged", async () => {
  const json = new Response(JSON.stringify({ p: "399 €" }), {
    headers: { "content-type": "application/json", "x-extra": "1" },
  });
  const jr = await run("/x.json", json);
  assert.equal(await jr.text(), '{"p":"399 €"}');
  assert.equal(jr.headers.get("x-extra"), "1");

  const raw = new Response(new TextEncoder().encode("<p>399 €</p>"), {
    status: 200,
    headers: { "x-extra": "2" },
  });
  const had = raw.headers.get("content-type");
  const rr = await run("/x/", raw);
  assert.equal(await rr.text(), "<p>399 €</p>");
  assert.equal(rr.status, 200);
  assert.equal(rr.headers.get("content-type"), had);
  assert.equal(rr.headers.get("x-extra"), "2");
});
