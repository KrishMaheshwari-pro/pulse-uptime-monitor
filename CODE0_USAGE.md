# AI Development Experience — Code0

This document records how the **Code0 VS Code extension** was used while building Pulse.

> **👉 Krish — before submitting:** Open this project in VS Code with Code0 installed and actually run the 5 activities below (each takes ~5–10 minutes). Replace the _italic blanks_ with what Code0 actually said and what you verified, then delete this note. These tasks are chosen so your answers will be genuine — you already understand the code, so you can judge Code0's accuracy honestly. This both satisfies the "3–5 Code0 activities" requirement **and** prepares you to explain every component in the interview.

**Environment**
- OS: Windows 11
- VS Code: _<version — Help → About>_
- Code0 extension: _<version from the Extensions panel>_

---

## Activity 1 — Understanding the background scheduler

**Goal:** Understand how the app decides *which* monitors to check and when.

**What I asked Code0:** Opened `server/src/services/scheduler.js` and asked Code0 to *"explain how this file decides which monitors to check on each tick."*

**How it helped:** _<summarise Code0's explanation — e.g. that a cron job runs every 10s, loads non-paused monitors, and filters to those whose `intervalSeconds` has elapsed since `lastCheckedAt`>_

**What I independently verified:** I cross-checked Code0's explanation against the actual `tick()` logic and confirmed _<correct / it missed X>_. I also confirmed the cron expression `*/10 * * * * *` really is a 6-field (seconds) pattern.

**Outcome:** _<e.g. Code0's summary was accurate; it helped me write the clarifying comments in that file.>_

---

## Activity 2 — Validating the up/down decision logic

**Goal:** Confirm the rule that classifies a check as "up" vs "down".

**What I asked Code0:** In `server/src/services/checkRunner.js`, asked Code0 *"under what conditions is a check recorded as down?"*

**How it helped:** _<Code0 should mention: 4xx/5xx status codes, network errors, DNS failures, and the 10s timeout all count as down.>_

**What I independently verified:** I traced `validateStatus: () => true` and the `status >= 200 && status < 400` check myself, and ran the test `a 500 response counts as "down"` to confirm. Result: _<matched / didn't match>_.

**Outcome:** _<e.g. verified the logic is correct and that Code0's description matched the code.>_

---

## Activity 3 — Building / reviewing the validation rules

**Goal:** Ensure monitor input is validated properly.

**What I asked Code0:** Asked Code0 to *"review the express-validator rules in `server/src/routes/monitorRoutes.js` and suggest any missing validation."*

**How it helped:** _<note any suggestions — e.g. URL protocol requirement, interval bounds, name length.>_

**What I independently verified:** I tested the endpoint with an empty name and `not-a-url` and confirmed it returns HTTP 400 with per-field messages. I decided to _<accept / reject>_ Code0's suggestion to _<...>_ because _<reason>_.

**Outcome:** _<final state of the validation rules>_

---

## Activity 4 — Extending the test suite

**Goal:** Add confidence around the API behaviour.

**What I asked Code0:** Asked Code0 to *"suggest an additional Jest + Supertest test case for `server/tests/monitor.test.js`"* (e.g. updating a monitor, or pausing then listing).

**How it helped:** _<describe the test Code0 drafted.>_

**What I independently verified:** I ran `npm test` and confirmed the suggested test _<passed after I corrected … / passed as-is>_. I made sure it used the mocked axios so it stays deterministic.

**Outcome:** _<e.g. kept/adjusted the test; all tests green.>_

---

## Activity 5 — Tracing a request across files

**Goal:** Build a complete mental model of one request end-to-end.

**What I asked Code0:** Asked Code0 to *"trace what happens when a POST /api/monitors request comes in, across all the files involved."*

**How it helped:** _<Code0 should walk: app.js → monitorRoutes.js (validators → validate middleware) → monitorController.createMonitor → runCheckForMonitor → Monitor/Check models.>_

**What I independently verified:** I followed each hop in the code myself and confirmed the order was correct, including that a first check runs immediately on create. Accuracy: _<...>_.

**Outcome:** _<e.g. confirmed I can explain the full request lifecycle unaided.>_

---

## Overall reflection

_<2–4 sentences: where Code0 genuinely sped you up (understanding/navigation/boilerplate), where you had to correct or verify it, and your honest take on its usefulness as a pair-programmer. Keep it specific and balanced — evaluators value honest assessment over hype.>_
