import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CHROME_START_ATTEMPTS,
  CHROME_PORT_WAIT_MS,
  ChromePortTimeout,
  startChrome,
} from "../scripts/lib/reflow-sweep.mjs";

const NO_PORT = "Chrome did not expose a debugging port";

function fakeLaunch(...outcomes) {
  const attempts = [];
  const retries = [];
  return {
    attempts,
    retries,
    options: {
      attempts: CHROME_START_ATTEMPTS,
      launch: async (attempt) => {
        attempts.push(attempt);
        const outcome = outcomes[Math.min(attempt, outcomes.length) - 1];
        if (outcome instanceof Error) throw outcome;
        return outcome;
      },
      onRetry: (...args) => retries.push(args),
    },
  };
}

test("NRD-609 AC1 a Chrome that misses its port once is started again and the second start is used", async () => {
  const chrome = { port: 9222 };
  const fake = fakeLaunch(new ChromePortTimeout(), chrome);
  assert.equal(await startChrome(fake.options), chrome);
  assert.deepEqual(fake.attempts, [1, 2]);
  assert.deepEqual(fake.retries, [[1, 3, NO_PORT]]);
});

test("NRD-609 AC2 a Chrome that never exposes its port fails with the same reason after the last attempt", async () => {
  const fake = fakeLaunch(new ChromePortTimeout());
  await assert.rejects(startChrome(fake.options), {
    name: "Error",
    message: NO_PORT,
  });
  assert.deepEqual(fake.attempts, [1, 2, 3]);
  assert.deepEqual(fake.retries, [
    [1, 3, NO_PORT],
    [2, 3, NO_PORT],
  ]);
});

test("NRD-609 AC2 a Chrome that dies at start-up fails on the first attempt with its own error", async () => {
  const died = new Error("exited with code 1: FATAL: No usable sandbox!");
  const fake = fakeLaunch(died);
  await assert.rejects(startChrome(fake.options), (e) => e === died);
  assert.deepEqual(fake.attempts, [1]);
  assert.deepEqual(fake.retries, []);
});

test("NRD-609 AC4 the worst case of all start attempts leaves the step inside its five minutes", () => {
  assert.ok(CHROME_START_ATTEMPTS >= 2);
  assert.ok(CHROME_START_ATTEMPTS * CHROME_PORT_WAIT_MS <= 90000);
});

test("NRD-609 AC1 the sweep script starts Chrome through the retry, with a fresh profile per attempt", () => {
  const src = readFileSync(
    new URL("../scripts/reflow-sweep.mjs", import.meta.url),
    "utf8",
  );
  assert.match(src, /startChrome\(\{/);
  assert.match(src, /launchChrome\([\s\S]{0,120}deadlines\.startMs,/);
  assert.match(src, /new ChromePortTimeout\(START_FAILURES/);
  assert.match(src, /mkdtemp\(path\.join\(profile, "attempt-"\)\)/);
  assert.match(src, /Chrome start attempt \$\{[^}]+\} of \$\{[^}]+\} failed/);
});
