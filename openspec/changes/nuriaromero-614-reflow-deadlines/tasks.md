## 1. Every wait on Chrome ends, and a test proves it

- [x] 1.1 [NRD-647 app] Export `run` with injectable deadlines and add the fake Chrome and the sweep runner, with no behaviour change; tests: design Test plan 1-6 in `tests/nrd-614-reflow-deadlines.test.js` first
- [x] 1.2 [NRD-648 app] Close Chrome for real and retry the deletion of the profile, with a warning that keeps the result; tests: design Test plan 7-9 first
- [x] 1.3 [NRD-649 app] One 20-second start deadline for port, tab list and connection, with a clean profile per attempt; tests: design Test plan 10-13 first
- [x] 1.4 [NRD-650 app] Stop when Chrome stops answering, match each load to its navigation and write each failure when it happens; tests: design Test plan 14-26 first
