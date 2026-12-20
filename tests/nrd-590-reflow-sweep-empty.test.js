import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LOAD_TIMEOUT_MS,
  normalizeRequested,
  selectRequested,
  pageFailure,
  problemLines,
  finalExit,
  skipParkedPages,
} from "../scripts/lib/reflow-sweep.mjs";

test("NRD-590 AC1 SCreflow-sweep-9 a requested page that is not in the build is named, and with nothing else left the run is empty", () => {
  const r = selectRequested(["/", "/contacto/"], ["/nope/"]);
  assert.deepEqual(r, { pages: [], missing: ["/nope/"] });
  assert.deepEqual(problemLines({ missing: r.missing, empty: true }), [
    "reflow-sweep: /nope/ is not in the build sitemap",
    "reflow-sweep: no page left to sweep",
  ]);
});

test("NRD-590 AC2 SCreflow-sweep-10 SCreflow-sweep-2 present pages keep sitemap order next to a missing one, and exit 2 wins over exit 1", () => {
  const r = selectRequested(
    ["/", "/contacto/", "/blog/x/", "/404.html"],
    ["/blog/x/", "/nope/", "/"],
  );
  assert.deepEqual(r.pages, ["/", "/blog/x/"]);
  assert.deepEqual(r.missing, ["/nope/"]);
  const problems = problemLines({ missing: r.missing });
  assert.deepEqual(problems, [
    "reflow-sweep: /nope/ is not in the build sitemap",
  ]);
  assert.equal(finalExit(1, problems), 2);
});

test("NRD-590 AC3 SCreflow-sweep-11 only parked pages with the parked skip leave nothing to sweep", () => {
  const parked = ["/web-para-clinicas-sevilla/"];
  const sel = selectRequested(["/", ...parked], parked);
  assert.deepEqual(sel, { pages: parked, missing: [] });
  const left = skipParkedPages(sel.pages, parked);
  assert.deepEqual(left.pages, []);
  assert.deepEqual(problemLines({ empty: true }), [
    "reflow-sweep: no page left to sweep",
  ]);
});

test("NRD-590 AC6 SCreflow-sweep-13 a requested path without slash or extension is read with the slash", () => {
  assert.equal(normalizeRequested("/contacto"), "/contacto/");
  assert.equal(normalizeRequested("/blog/x"), "/blog/x/");
  assert.equal(normalizeRequested("/"), "/");
  assert.equal(normalizeRequested("/contacto/"), "/contacto/");
  assert.equal(normalizeRequested("/404.html"), "/404.html");
  const r = selectRequested(["/", "/contacto/"], ["/contacto"]);
  assert.deepEqual(r, { pages: ["/contacto/"], missing: [] });
});

test("NRD-590 AC4 SCreflow-sweep-12 pageFailure names an error status or a load timeout and is null for success", () => {
  assert.equal(
    pageFailure({ path: "/gone/", status: 404 }),
    "/gone/ answered HTTP 404",
  );
  assert.equal(
    pageFailure({ path: "/boom/", status: 500 }),
    "/boom/ answered HTTP 500",
  );
  assert.equal(
    pageFailure({ path: "/slow/", loaded: false, width: 320 }),
    "/slow/ did not load within 30 s at 320 px",
  );
  assert.equal(LOAD_TIMEOUT_MS, 30000);
  assert.equal(pageFailure({ path: "/", status: 200 }), null);
  assert.equal(pageFailure({ path: "/", status: 204 }), null);
  assert.equal(pageFailure({ path: "/", loaded: true, width: 320 }), null);
  assert.deepEqual(
    problemLines({
      failures: ["/gone/ answered HTTP 404"],
      empty: true,
    }),
    [
      "reflow-sweep: /gone/ answered HTTP 404",
      "reflow-sweep: no page left to sweep",
    ],
  );
});

test("NRD-590 AC5 SCreflow-sweep-15 SCreflow-sweep-2 without problems the exit code is the summary's", () => {
  assert.equal(finalExit(0, []), 0);
  assert.equal(finalExit(1, []), 1);
  assert.equal(finalExit(0, ["x"]), 2);
  assert.deepEqual(problemLines({}), []);
  assert.deepEqual(problemLines({ missing: [], failures: [] }), []);
});

test("NRD-590 AC7 SCreflow-sweep-14 the 404 page answered with 200 is not a failure", () => {
  assert.equal(pageFailure({ path: "/404.html", status: 200 }), null);
  assert.deepEqual(selectRequested(["/", "/404.html"], ["/404.html"]), {
    pages: ["/404.html"],
    missing: [],
  });
});
