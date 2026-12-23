// Test helper (NRD-614): run the sweep with the deadlines of
// SWEEP_TEST_DEADLINES (JSON), so tests exercise the real exit codes and
// cleanup with short waits. Only this helper knows the variable.
import { run } from "../../scripts/reflow-sweep.mjs";
import { DEADLINES } from "../../scripts/lib/reflow-sweep.mjs";

const overrides = JSON.parse(process.env.SWEEP_TEST_DEADLINES ?? "{}");
await run(process.argv.slice(2), { ...DEADLINES, ...overrides });
