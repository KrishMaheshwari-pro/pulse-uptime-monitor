# AI Development Experience: Code0

This document records how the Code0 VS Code extension was used while building Pulse. Every activity below was actually run against this repository, and every answer was checked independently against the source code. Since I wrote the code myself, I can judge Code0's accuracy honestly.

**Environment**
- OS: Windows 11
- VS Code: 1.150.0
- Code0 extension: frigga.code0 v2.3.0 (Code Zero AI IDE by Frigga)
- Model provider: Code0 via OpenRouter (exact model: _<fill in>_)
- Note: Code0's default provider ("CodeZero") failed to connect initially, so I switched the provider to OpenRouter.

---

## Activity 1: Full-repository review

**Goal:** See how well Code0 understands the whole project at once, and get an outside review of it.

**What I asked Code0:** *"High-end review of this repo."*

**How it helped:** It produced a full-repo review covering the project's purpose, the architecture, the data model, all 9 API endpoints, the validation rules, the scheduler logic, the up/down classification rules, the frontend behaviour, and a fair list of limitations.

**What I independently verified:** I checked every claim against the source. The review was accurate except for two minor slips: (a) it said the project has "11 tests" when the backend suite actually had 12, having missed the `POST /api/monitors/:id/check returns 404` test; (b) its architecture tree drew the `tests/` folder inside `src/`, when it is actually `server/tests/`, a sibling of `src/`.

**Outcome:** A trustworthy map of the whole project, with two small corrections noted. Its limitations section also directly led to Activity 6 below.

---

## Activity 2: Understanding the background scheduler

**Goal:** Understand how the app decides which monitors to check and when.

**What I asked Code0:** *"What does server/src/services/scheduler.js do, and how often does it run?"*

**How it helped:** It explained that node-cron runs `*/10 * * * * *`, which fires every 10 seconds, and correctly explained why: the 6-field expression includes a seconds field. It described `tick()` loading non-paused monitors, the due logic (never checked yet, or elapsed ≥ `intervalSeconds × 1000`), and that due checks run via `Promise.all` with a per-monitor `.catch` so one failing check cannot break the others.

**What I independently verified:** Everything matched the actual `tick()` logic, including the exported `startScheduler`/`stopScheduler`/`tick` functions (it even noted that `tick` is exported for tests). Its line citations were accurate.

**Outcome:** 100% correct. This was an explanation of the scheduling behaviour I could have handed to a new teammate as it was.

---

## Activity 3: Validating the up/down decision logic

**Goal:** Confirm the rule that classifies a check as "up" vs "down".

**What I asked Code0:** *"Explain performCheck in checkRunner.js. When is a site considered up vs down?"*

**How it helped:** It quoted the source verbatim: the 10-second timeout, `validateStatus: () => true`, the `PulseUptimeMonitor/1.0` User-Agent, up = HTTP 200 to 399, down = 4xx/5xx plus network/DNS/timeout errors. It even correctly predicted the real error codes that appear in practice (ECONNABORTED for timeout, ENOTFOUND for DNS, ECONNREFUSED), and noted that the function never throws.

**What I independently verified:** I traced `validateStatus: () => true` and the `status >= 200 && status < 400` check myself, and re-ran the backend tests covering a 500 response counting as "down". Everything matched.

**Outcome:** 100% correct; this confirmed the up/down logic is implemented exactly as intended.

---

## Activity 4: Tracing a request across files

**Goal:** Build a complete mental model of one request end to end.

**What I asked Code0:** *"Trace end-to-end what happens when a client POSTs to /api/monitors."*

**How it helped:** It traced the full path: client axios → Vite proxy → `app.js` (cors/json) → `monitorRoutes` (validation rules + `validate` middleware) → `createMonitor` → `Monitor.create` → immediate first check via `runCheckForMonitor` → `performCheck` → `Check.create` + monitor snapshot update → 201 JSON response.

**What I independently verified:** I followed each hop in the code myself and confirmed the order was correct. Notably, Code0 caught the subtle `.catch(() => {})` nuance: a failed first check does not block the 201, and `lastStatus` stays `'pending'`. No hallucinated files or steps.

**Outcome:** 100% correct. I can now explain the full request lifecycle unaided, edge case included.

---

## Activity 5: Accuracy spot-check on a boundary fact (redirects)

**Goal:** Test Code0 on a fact where the common assumption (redirect = failure) contradicts this codebase.

**What I asked Code0:** *"Which HTTP status codes does Pulse treat as 'up'? Is a 302 up or down?"*

**How it helped:** It quoted `response.status >= 200 && response.status < 400`, stated that a 302 counts as up, and explained that 3xx redirects fall inside the up band. It did not fall for the common "redirect = down" assumption; it answered from the code rather than from convention.

**What I independently verified:** The quoted line is exactly what `checkRunner.js` contains, and the backend tests confirm the boundary behaviour.

**Outcome:** Correct, and a good demonstration that Code0 grounds answers in the actual source rather than generic knowledge.

---

## Activity 6: Acted on Code0's feedback (added frontend tests)

**Goal:** Turn Code0's review output into a concrete improvement to the project.

**What happened:** In its repo review (Activity 1), Code0 flagged that the frontend had no tests. I acted on that and added a Vitest + React Testing Library suite (8 tests) for the client.

**What I independently verified:** I ran the suite (`cd client && npm test`) and confirmed all 8 tests pass.

**Outcome:** A real, verified improvement to the codebase that came directly from Code0's feedback.

---

## Overall reflection

Code0 was highly accurate and well grounded on scoped questions. The file, function, cross-file trace and boundary-fact answers (Activities 2 to 5) were 100% correct, and it consistently quoted the source and cited line numbers instead of paraphrasing from memory. Its only inaccuracies were two minor slips in the whole-repo overview: an aggregate test count off by one (11 vs 12), and the `tests/` folder drawn in the wrong place in its architecture tree. Small things, but a reminder to verify aggregate claims even when the per-fact answers are solid. On the practical side, the default provider failed to connect initially and I had to switch to OpenRouter before it worked. Overall, Code0 genuinely sped up explanation and verification work, caught a real gap (no frontend tests) that I then fixed, and earned a "trust, but verify the summaries" level of confidence as a pair programmer.
