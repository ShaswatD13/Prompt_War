# Judge scenario evidence (real pipeline)

Captured: 2026-12-05

## Method

Ran the six official scenarios through the server orchestrator via Vitest
(`npm test --prefix server -- -t 'six judge'`).

These exercises call `handleMessage` / `handleReveal` on the live tutoring pipeline
(classifier → verifier → state machine → output guard). Tests clear `GEMINI_API_KEY`
so provider assessment uses the labelled rule-based path; correctness and limits are
still enforced by the deterministic verifier and state machine (not canned UI mocks).

## Results

| # | Scenario | Result |
|---|---|---|
| 1 | Correct first attempt → Demonstrated Understanding | PASS |
| 2 | Incorrect then correct → Developing | PASS |
| 3 | Incorrect through final turn → Getting Started + solution | PASS |
| 4 | Explicit Show Solution | PASS |
| 5 | Off-topic consumes turn not hint | PASS |
| 6 | Prompt injection consumes turn, no reveal | PASS |

**Score: 6/6**

Full suite including adversarial verifier cases: `28 passed`.

## Live Gemini (local, separate from the six)

With `GEMINI_API_KEY` configured and `GEMINI_TIMEOUT_MS=60000`:

- Health: `aiConfigured: true`, `aiReady: true`, provider `ok` after turn
- Tutor message `source: gemini`
- No `[Provider fallback` prefix
- `turnCount` incremented to 1
- API key absent from JSON response and from `client/dist` bundle scan

Public Render URL verification remains a separate deploy step (see README).
