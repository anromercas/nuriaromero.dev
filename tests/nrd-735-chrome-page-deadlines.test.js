// NRD-735: every wait on Chrome in withChromePage has a deadline and is cut when
// the connection drops; setWidth and the menu closers say page, width and case.
// The Chrome failures use the fake Chrome (tests/helpers/fake-chrome.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  rm,
  chmod,
} from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";
import { ANSWER_TIMEOUT_MS } from "../scripts/lib/reflow-sweep.mjs";
import {
  openMobileMenu,
  closeMobileMenu,
  setWidth,
} from "./helpers/mobile-menu.mjs";

const FAKE = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "helpers",
  "fake-chrome.mjs",
);
const GUARD = { timeout: 15000 };
const LOST = "The connection with Chrome was lost";
const PAGE = { width: 800, height: 600, fontPx: 16 };

async function setup(t, plan) {
  const dir = await mkdtemp(path.join(tmpdir(), "nrd-735-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const dist = path.join(dir, "dist");
  await mkdir(dist);
  await writeFile(path.join(dist, "index.html"), "<html></html>");
  const log = path.join(dir, "log.jsonl");
  const planFile = path.join(dir, "plan.json");
  await writeFile(planFile, JSON.stringify({ log, ...plan }));
  const wrapper = path.join(dir, "chrome.sh");
  await writeFile(
    wrapper,
    `#!/bin/sh\nexec "${process.execPath}" "${FAKE}" "$@"\n`,
  );
  await chmod(wrapper, 0o755);
  const env = {
    ...process.env,
    CHROME_PATH: wrapper,
    FAKE_CHROME_PLAN: planFile,
  };
  const starts = async () =>
    existsSync(log)
      ? (await readFile(log, "utf8"))
          .split("\n")
          .filter(Boolean)
          .map((l) => JSON.parse(l))
          .filter((e) => e.type === "start")
      : [];
  return { dist, env, starts };
}

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code !== "ESRCH";
  }
};

async function assertCleaned(entries) {
  assert.ok(entries.length > 0, "Chrome never started");
  for (const s of entries) {
    assert.equal(alive(s.pid), false, `pid ${s.pid} still alive`);
    assert.equal(
      existsSync(path.dirname(s.profile)),
      false,
      `${path.dirname(s.profile)} still exists`,
    );
  }
}

for (const behaviour of ["exit-on-measure", "exit-after-navigate"]) {
  test(`NRD-735 AC1 AC3: Chrome exiting (${behaviour}) fails with the lost-connection message and leaves nothing`, async (t) => {
    const { dist, env, starts } = await setup(t, {
      pages: { "/b/": behaviour },
    });
    await assert.rejects(
      withChromePage(
        dist,
        async ({ open, evaluate }) => {
          await open("/b/", PAGE);
          await evaluate("1");
        },
        { env },
      ),
      { message: LOST },
    );
    await assertCleaned(await starts());
  });
}

for (const mode of ["exit-on-list", "exit-mid-list"]) {
  test(`NRD-738 AC1: Chrome closing while listing its pages (${mode}) fails with the lost-connection message and leaves nothing`, async (t) => {
    const { dist, env, starts } = await setup(t, { starts: [mode] });
    await assert.rejects(
      withChromePage(
        dist,
        async ({ open }) => {
          await open("/b/", PAGE);
        },
        { env },
      ),
      { message: LOST },
    );
    await assertCleaned(await starts());
  });
}

test("NRD-735 AC2: the default answer deadline is at most 30 s", () => {
  assert.ok(ANSWER_TIMEOUT_MS <= 30000);
});

const frozen = [
  [
    "hang-on-measure",
    { pages: { "/b/": "hang-on-measure" } },
    /Chrome did not answer Runtime\.evaluate within 1 s/,
  ],
  [
    "no-navigate",
    { pages: { "/b/": "no-navigate" } },
    /Chrome did not answer Page\.navigate within 1 s/,
  ],
  [
    "hang-after-navigate",
    { pages: { "/b/": "hang-after-navigate" } },
    /Chrome did not answer Page\.navigate \(no Page\.loadEventFired\) within 1 s/,
  ],
  [
    "no-list",
    { starts: ["no-list"] },
    /Chrome did not answer \/json\/list within 1 s/,
  ],
  [
    "no-connect",
    { starts: ["no-connect"] },
    /Chrome did not answer the connection within 1 s/,
  ],
];

for (const [name, plan, message] of frozen) {
  test(
    `NRD-735 AC2 AC3: a Chrome that does not answer (${name}) fails at the deadline naming what hung and leaves nothing`,
    GUARD,
    async (t) => {
      const { dist, env, starts } = await setup(t, plan);
      await assert.rejects(
        withChromePage(
          dist,
          async ({ open, evaluate }) => {
            await open("/b/", PAGE);
            await evaluate("1");
          },
          { env, answerMs: 1000 },
        ),
        message,
      );
      await assertCleaned(await starts());
    },
  );
}

test(
  "NRD-735 AC3: a frozen Chrome that ignores SIGTERM is still gone afterwards",
  GUARD,
  async (t) => {
    const { dist, env, starts } = await setup(t, {
      ignoreSigterm: true,
      pages: { "/b/": "hang-on-measure" },
    });
    await assert.rejects(
      withChromePage(
        dist,
        async ({ open, evaluate }) => {
          await open("/b/", PAGE);
          await evaluate("1");
        },
        { env, answerMs: 1000 },
      ),
      /Chrome did not answer Runtime\.evaluate/,
    );
    await assertCleaned(await starts());
  },
);

test(
  "NRD-735 AC6: a command still pending when the function ends does not fail the test",
  GUARD,
  async (t) => {
    const { dist, env, starts } = await setup(t, { hangOnWidth: 777 });
    const value = await withChromePage(
      dist,
      async ({ open, send }) => {
        await open("/b/", PAGE);
        send("Emulation.setDeviceMetricsOverride", { width: 777 });
        return "done-735";
      },
      { env, answerMs: 500 },
    );
    assert.equal(value, "done-735");
    await new Promise((r) => setTimeout(r, 1000));
    await assertCleaned(await starts());
  },
);

// The menu messages need a real Chrome and a built dist/ (same condition as NRD-730).
const dist = new URL("../dist", import.meta.url).pathname;
const ready = existsSync(`${dist}/index.html`) && chromeAvailable();
const skip =
  !ready && process.env.CI !== "true"
    ? "needs a built dist/ (pnpm build) and Chrome"
    : false;
const PATHNAME = "/seo-local-sevilla/";

const withMenuPage = (fn) =>
  withChromePage(dist, async (page) => {
    await page.open(PATHNAME, { width: 320, height: 800, fontPx: 16 });
    return fn(page);
  });

test(
  "NRD-735 AC4: setWidth names page, width and case when the window does not resize",
  { skip },
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withMenuPage((page) =>
      assert.rejects(
        setWidth({ ...page, send: async () => ({}) }, 375, { timeoutMs: 500 }),
        { message: `${PATHNAME} @375px: the window does not resize` },
      ),
    );
  },
);

test(
  "NRD-735 AC4: closing a menu that is not open names page, width and case",
  { skip },
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withMenuPage((page) =>
      assert.rejects(
        closeMobileMenu(page, { pathname: PATHNAME, width: 320 }),
        {
          message: `${PATHNAME} @320px: the menu is not open, it cannot be closed`,
        },
      ),
    );
  },
);

test(
  "NRD-735 AC4: a menu that does not close names page, width and case",
  { skip },
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withMenuPage(async (page) => {
      await openMobileMenu(page, { pathname: PATHNAME, width: 320 });
      await page.evaluate(
        `window.addEventListener("click", (e) => e.stopImmediatePropagation(), true); true`,
      );
      await assert.rejects(
        closeMobileMenu(page, {
          pathname: PATHNAME,
          width: 320,
          timeoutMs: 500,
        }),
        { message: `${PATHNAME} @320px: the menu does not close` },
      );
    });
  },
);
