import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { checkDemand, demandLine } from "../scripts/lib/topic-demand.mjs";

const months = (...volumes) =>
  volumes.map((volume, i) => ({
    month: `2026-${String(11 - i).padStart(2, "0")}`,
    volume,
  }));

test("AC12 SCblog-pipeline-scripts-1 a volume that comes from a peak does not hold", () => {
  const check = checkDemand({ volume: 170, months: months(1600, 50, 50, 70) });
  assert.equal(check.result, "weak");
  assert.equal(check.peak, 1600);
  assert.equal(check.rest, 57);
  const line = demandLine({ volume: 170, date: "2026-12-12", ...check });
  for (const part of ["1600", "57", "170", "2026-12-12"])
    assert.ok(line.includes(part), `${part} in ${line}`);
  assert.match(line, /no se sostiene/);
});

test("AC12 SCblog-pipeline-scripts-2 exactly half of the volume holds", () => {
  const exact = checkDemand({ volume: 100, months: months(900, 50, 50) });
  assert.equal(exact.result, "holds");
  assert.equal(
    checkDemand({ volume: 100, months: months(900, 60, 40) }).result,
    "holds",
  );
  assert.equal(
    checkDemand({ volume: 100, months: months(900, 50, 49) }).result,
    "weak",
  );
  const line = demandLine({ volume: 100, date: "2026-12-12", ...exact });
  assert.match(line, /se sostiene/);
  assert.doesNotMatch(line, /no se sostiene/);
});

test("AC12 SCblog-pipeline-scripts-3 no volume or fewer than two months is no-data", () => {
  for (const input of [
    { volume: null, months: months(100, 90, 80) },
    { volume: undefined, months: months(100, 90, 80) },
    { volume: 100, months: [] },
    { volume: 100, months: months(100) },
  ]) {
    const check = checkDemand(input);
    assert.equal(check.result, "no-data");
    assert.match(
      demandLine({
        volume: input.volume ?? null,
        date: "2026-12-12",
        ...check,
      }),
      /no hay datos mensuales/,
    );
  }
});

test("AC12 SCblog-pipeline-scripts-3 two months compare the lower one with half", () => {
  assert.equal(
    checkDemand({ volume: 100, months: months(500, 50) }).result,
    "holds",
  );
  assert.equal(
    checkDemand({ volume: 100, months: months(500, 49) }).result,
    "weak",
  );
});

const cli = (args) =>
  spawnSync(process.execPath, ["scripts/blog-topic-demand.mjs", ...args]);

test("AC12 SCblog-pipeline-scripts-1 the command prints the line and exits 0 for the three results", () => {
  const weak = cli([
    "--volume",
    "170",
    "--date",
    "2026-12-12",
    "--months",
    "2026-11=1600,2026-10=50,2026-09=50,2026-08=70",
  ]);
  assert.equal(weak.status, 0, weak.stderr.toString());
  assert.match(
    weak.stdout.toString(),
    /no se sostiene.*1600.*57.*170.*2026-12-12/,
  );

  const holds = cli([
    "--volume",
    "100",
    "--date",
    "2026-12-12",
    "--months",
    "2026-11=900,2026-10=50,2026-09=50",
  ]);
  assert.equal(holds.status, 0);
  assert.match(holds.stdout.toString(), /se sostiene/);

  const none = cli(["--date", "2026-12-12", "--months", "2026-11=100"]);
  assert.equal(none.status, 0);
  assert.match(none.stdout.toString(), /no hay datos mensuales/);
});

test("AC12 SCblog-pipeline-scripts-3 the command rejects a missing date or a malformed month with exit 2", () => {
  assert.equal(cli(["--volume", "100"]).status, 2);
  assert.equal(
    cli(["--volume", "100", "--date", "2026-12-12", "--months", "x"]).status,
    2,
  );
});
