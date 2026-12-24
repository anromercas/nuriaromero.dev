// NRD-702: withChromePage retries a Chrome start that exposes no debugging
// port, and leaves no process or profile folder behind. Uses the fake Chrome.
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
import { withChromePage } from "./helpers/chrome-page.mjs";

const FAKE = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "helpers",
  "fake-chrome.mjs",
);

async function setup(t, starts, script) {
  const dir = await mkdtemp(path.join(tmpdir(), "nrd-702-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const dist = path.join(dir, "dist");
  await mkdir(dist);
  await writeFile(path.join(dist, "index.html"), "<html></html>");
  const log = path.join(dir, "log.jsonl");
  const planFile = path.join(dir, "plan.json");
  await writeFile(planFile, JSON.stringify({ log, starts }));
  const wrapper = path.join(dir, "chrome.sh");
  await writeFile(
    wrapper,
    script ?? `#!/bin/sh\nexec "${process.execPath}" "${FAKE}" "$@"\n`,
  );
  await chmod(wrapper, 0o755);
  const env = {
    ...process.env,
    CHROME_PATH: wrapper,
    FAKE_CHROME_PLAN: planFile,
  };
  const starts_ = async () =>
    existsSync(log)
      ? (await readFile(log, "utf8"))
          .split("\n")
          .filter(Boolean)
          .map((l) => JSON.parse(l))
          .filter((e) => e.type === "start")
      : [];
  return { dist, env, starts: starts_, log };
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
  for (const s of entries) {
    assert.equal(alive(s.pid), false, `pid ${s.pid} still alive`);
    assert.equal(
      existsSync(path.dirname(s.profile)),
      false,
      `${path.dirname(s.profile)} still exists`,
    );
  }
}

const opts = (env) => ({ env, portWaitMs: 5000 });

test("AC1: withChromePage retries a start with no debugging port and returns the function value", async (t) => {
  const { dist, env, starts } = await setup(t, ["no-port", "ok"]);
  const value = await withChromePage(
    dist,
    async ({ open }) => {
      await open("/", { width: 800, height: 600, fontPx: 16 });
      return "result-702";
    },
    opts(env),
  );
  assert.equal(value, "result-702");
  const entries = await starts();
  assert.equal(entries.length, 2);
  await assertCleaned(entries);
});

test("AC1: an error thrown by the function is the error that comes out", async (t) => {
  const { dist, env, starts } = await setup(t, ["no-port", "ok"]);
  await assert.rejects(
    withChromePage(
      dist,
      async () => {
        throw new Error("own error 702");
      },
      opts(env),
    ),
    /own error 702/,
  );
  await assertCleaned(await starts());
});

test("AC2: three starts with no port fail with the port message and never run the function", async (t) => {
  const { dist, env, starts } = await setup(t, [
    "no-port",
    "no-port",
    "no-port",
  ]);
  let ran = false;
  await assert.rejects(
    withChromePage(
      dist,
      async () => {
        ran = true;
      },
      opts(env),
    ),
    /Chrome did not expose a debugging port/,
  );
  assert.equal(ran, false);
  const entries = await starts();
  assert.equal(entries.length, 3);
  await assertCleaned(entries);
});

test("AC3: a Chrome that exits fails at once without a retry", async (t) => {
  const { dist, env, starts } = await setup(t, [], null);
  const wrapper = env.CHROME_PATH;
  const log = path.join(path.dirname(wrapper), "log.jsonl");
  await writeFile(
    wrapper,
    `#!/bin/sh\necho '{"type":"start","pid":0,"profile":"x"}' >> "${log}"\nexit 3\n`,
  );
  await assert.rejects(
    withChromePage(dist, async () => {}, opts(env)),
    /exited with code 3/,
  );
  assert.equal((await starts()).length, 1);
});
