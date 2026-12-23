# Design

## Context

See proposal.md - Why. `src/middleware.ts` calls `response.text()` and builds a new `Response` for everything that is HTML or declares no type. `new Response("", { status: 204 })` throws, and so does 304.

Facts checked in Astro 4.4.5:

- Every page starts with `Content-Type: text/html` (`dist/core/render/result.js:83`), so a page always declares its type.
- In the build, Astro sets `Content-Length` before the middleware runs (`dist/runtime/server/render/page.js:52`). In the dev server pages are streamed and declare no size.
- `astro/middleware` is a public export that has the same `defineMiddleware` as `astro:middleware`, and it loads in plain Node.

A prototype on a copy of the branch (2026-12-22) gave these results:

- `dist/` is byte for byte the same before and after the change, and `astro check` reports 0 errors.
- 11 of the 13 prototype tests fail on the current code, and all pass with the change.
- Undoing only the empty response fix fails 4 tests. Undoing only the size fix fails 2.

## Goals / Non-Goals

**Goals:**

- The middleware cannot break a response, whatever its status or type.
- Tests run the real middleware file in `node --test`.

**Non-Goals:**

- Changing which prices are joined, or how.

## Decisions

### D1 Return a response with no content before anything else

If `response.body` is null, the middleware returns the same object. Checking the body covers every status, so there is no list of statuses to maintain. Returning the original object also proves that no header is added.

### D2 Only declared HTML is transformed

The guard becomes "return unless the type includes `text/html`". Today a missing type counts as HTML, which AC3 rejects. No page is lost, because Astro always declares the type of a page.

### D3 Correct the declared size, and only when there was one

The new body is encoded once, and `content-length` is set to its byte length if the original had the header. Always deleting it would also meet AC2, but it would drop a correct header from pages with no price. Always setting it would add a header that streamed pages do not have.

### D4 Tests load the real middleware with Node's own resolve hook

A small helper uses `registerHooks` from `node:module` to resolve two names: `astro:middleware` to `astro/middleware`, and `@/x` to `src/x.ts`. The middleware and the price rule are the real ones, with no mock and no dependency. Building a fixture site was rejected: it is slow, and a build never shows the response headers. Node 24 is what CI uses (`.github/workflows/ci.yml:32`), and `registerHooks` is available there.

### D5 The test that reads the source is removed

"NRD-579 AC2 SCprice-display-2 the middleware applies the body pass to every HTML page" matches regular expressions on `src/middleware.ts`. The new tests prove the same by running it, so that test goes. All other NRD-579 and NRD-592 tests stay, including those that read `dist/`.

## Files

All in layer `app`.

| File | Change |
| --- | --- |
| `tests/helpers/load-middleware.mjs` | create: `loadMiddleware()` (D4) |
| `tests/nrd-611-price-middleware.test.js` | create |
| `src/middleware.ts` | modify `onRequest` (D1, D2, D3) and its comment |
| `tests/nrd-579-price-no-wrap.test.js` | modify: remove only the test named in D5 |
| `docs/adr/0023-build-time-body-text-pass.md` | already updated with this design |

Not touched: `src/lib/price-text.ts`, `scripts/**`, `package.json`, `astro.config.mjs`, `tests/nrd-592-blog-price-no-wrap.test.js`.

## Interfaces

```ts
// src/middleware.ts: same export and signature
export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  if (!response.body) return response;
  if (!response.headers.get("content-type")?.includes("text/html")) {
    return response;
  }
  const body = new TextEncoder().encode(
    keepBodyPricesTogether(await response.text()),
  );
  const headers = new Headers(response.headers);
  if (headers.has("content-length")) {
    headers.set("content-length", String(body.byteLength));
  }
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
```

```js
// tests/helpers/load-middleware.mjs
/** Imports the real src/middleware.ts; removes its resolve hook afterwards. */
export async function loadMiddleware() {} // -> Promise<{ onRequest }>
```

Any other import name goes to `nextResolve` unchanged, and the hook is removed in a `finally`. A test calls `onRequest({ url: new URL(path, "https://nuriaromero.dev") }, async () => response)`.

## Data

None. No schema, storage or migration.

## Test plan (TDD order)

`tests/nrd-611-price-middleware.test.js`. Write the helper and all tests first, and watch tests 1, 2, 4 and 5 fail on the current middleware. Test 3 already passes: it stops a fix that always adds a size.

1. AC1, AC4, SCprice-display-1: `new Response(null, ...)` with status 200, 204, 301 (with `location`) and 304, each with `text/html` and with no type. Assert that the result is the same object, its body is null, and its headers equal a copy taken before. The `text/html` cases are required: without them the type guard hides an undone D1, and AC4 is not met.
2. AC2, AC4, SCprice-display-2: an HTML page with `399 €` and the correct `content-length` of its original bytes. Assert that the declared size equals the bytes of the output and is one more than the input for one price. Also pass an HTML response built from an empty string with size `0`: it stays empty and declares `0`.
3. AC2, SCprice-display-3: the same page with no `content-length`. The price is joined and `content-length` is still absent.
4. AC3, SCprice-display-4: the page at `/seo-local-sevilla/` with status 200, and at `/blog/example/` with status 404 and its own `statusText`, each with an extra header. Assert the exact output HTML (only the body price changes, not the one in `<title>`), the status, the `statusText` and every header except `content-length`.
5. AC3, SCprice-display-5: a JSON response, and a response made from bytes so that it has no type, each with `399 €`. Assert the same text, status and headers. The JSON case passes before the change; the one with no type fails.
6. Remove the test named in D5 from `tests/nrd-579-price-no-wrap.test.js`.

For AC4, once all tests pass, undo D1 alone and then D3 alone, note which tests fail in the subtask comment, and restore the file.

No existing fake or fixture changes.

## Real-browser / e2e checks

No visual change, so no browser check is needed. QA checks:

- `dist/` built from the branch equals `dist/` built from `develop`.
- In the dev server, `/seo-local-sevilla/` and `/blog/precio-seo-local-sevilla/` return 200 with their prices joined, and `/rss.xml` returns as before.
- AC4: undoing each fix in a scratch copy fails at least one test.

## ADRs relied on

ADR 0023 (updated by this story: which responses the middleware changes), ADR 0001 (static output), ADR 0006 (tests with `node:test`).

## Risks / Trade-offs

- [NRD-640 also edits `tests/nrd-579-price-no-wrap.test.js` and ADR 0023] It changes other lines and this story does not touch `src/lib/price-text.ts`. The second one to merge updates its branch from `develop`.
- [`registerHooks` needs Node 22.15 or later] CI and the local environment use Node 24. An older version fails with a clear import error in this test file only.
- [A new import in the middleware with another alias or file type would not resolve in the test] The test fails on import and names the module; the helper is then extended.
