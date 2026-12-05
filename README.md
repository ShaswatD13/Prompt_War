# MindMate AI — Teach, Don't Tell

**Tagline:** Think deeper. Learn smarter.

**GitHub:** https://github.com/ShaswatD13/Prompt_War  
**Public app URL:** _Pending Render deploy verification — see Deployment below. Do not treat this as live until `/api/health` and a Gemini tutor turn are confirmed on the public host._

MindMate AI is a Socratic learning companion for the PromptWars challenge *The AI Learning Companion — Teach, Don't Tell*. It guides learners through Binary Search practice instances with progressive hints, application-enforced turn limits, hybrid AI + deterministic verification, and an evidence-based learning report.

> Don't tell learners what to think. Help them discover how to think.

## Problem

Most AI study tools dump answers. Genuine understanding comes from reasoning, spotting mistakes, and discovering the approach. MindMate tutors Binary Search using only the official Concept Card (with multiple practice instances — not extra DSA topics).

## Solution

- Generative AI (Google Gemini) interprets natural-language / Hinglish / table-style attempts.
- A deterministic verifier validates five evidence criteria against a computed reference trace.
- A backend state machine owns turns (≤3), hints (≤2), clarifications (≤1), solution reveal, and official labels.
- Output guards block answer-leaking hints; injection attempts never become Show Solution.
- Provider failures are labelled and **do not consume a turn** so learners can retry live Gemini.

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | React, TypeScript, Vite, Tailwind CSS, Lucide |
| Backend | Node.js, Express, TypeScript |
| AI | Google Gemini (`@google/generative-ai`), server-side only |
| Tests | Vitest |
| Deploy | Single Express process serving API + `client/dist` (Render free tier) |

## Architecture

```mermaid
flowchart TD
  learner[Learner_UI] --> api[Express_API]
  api --> validate[Request_Validation]
  validate --> classify[Input_Classifier]
  classify --> ai[Gemini_Understanding_Engine]
  ai --> extract[Evidence_Extraction]
  extract --> verify[Deterministic_Verifier]
  verify --> sm[State_Machine]
  sm --> guard[Output_Guard]
  guard --> response[Safe_Tutor_Response]
  sm --> report[Learning_Report]
  sm --> log[Guardrail_Log_Events]
```

**Authority:** AI interprets. Verifier validates. Application decides.

## Three-turn flow

```mermaid
flowchart TD
  t1[Turn1] -->|correct| summary[Summary]
  t1 -->|insufficient| clarify[Neutral_Clarify]
  t1 -->|incorrect_partial| hint1[Hint1]
  t1 -->|empty_offtopic_inject| redirect[Redirect]
  t2[Turn2] -->|correct| summary
  t2 -->|incorrect| nextHint[Hint1_or_Hint2]
  t3[Turn3] -->|correct| summary
  t3 -->|else| solution[Reveal_Solution_plus_Summary]
  showBtn[Show_Solution] --> solution
```

### Understanding labels

| Label | When |
|-------|------|
| Demonstrated Understanding | Correct with 0 hints (clarify allowed) |
| Developing | Correct after ≥1 hint |
| Getting Started | Worked solution required |

## Setup

```bash
# From repo root
cp .env.example .env
# Add GEMINI_API_KEY=... for live Gemini

npm install
npm install --prefix server
npm install --prefix client

# Recommended: aligned ports (API :3010, Vite :5180)
npm run dev

# Tests
npm test --prefix server

# Production build + serve (same process as Render)
npm run build --prefix client
npm run build --prefix server
npm start --prefix server
```

### Environment

See [`.env.example`](.env.example):

- `PORT` — default `3010` locally; Render sets `PORT` automatically (blueprint uses `10000`)
- `GEMINI_API_KEY` — **server only**; never expose to the browser or commit
- `GEMINI_MODEL` — default `gemini-flash-latest`
- `GEMINI_TIMEOUT_MS` — default `60000` (tutor prompts can be slow on free tier)
- `CLIENT_ORIGIN` — CORS origin (`http://localhost:5180` locally; your Render URL in production)

## API

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Liveness + `aiConfigured` / `aiReady` + last provider status |
| GET | `/api/practice` | Binary Search practice catalog + default card |
| POST | `/api/session` | Create run (`{ practiceId? }`) |
| GET | `/api/session/:id` | Public state |
| POST | `/api/session/:id/message` | Submit learner message |
| POST | `/api/session/:id/reveal` | Show Solution |
| POST | `/api/session/:id/new-run` | Fresh run (`{ practiceId? }`) |

Reference answer is omitted from responses until `solutionRevealed`.

### Gemini integration & prompt architecture

1. **System** — Concept Card for the selected practice instance, Socratic rules, leak bans derived from the reference mid sequence.
2. **User JSON** — untrusted learner message, turn/hint counters, allowed actions, grading notes, conversation slice.
3. **Output** — strict JSON assessment (`correctness`, `misconception_tag`, `message`, `evidence`, `confidence`).
4. **Post-process** — deterministic verifier wins on correctness; output guard; optional one regeneration if a draft leaks.
5. **Health semantics** — `aiConfigured` = key present; `aiReady` = configured and last provider status is not a hard error/`missing_key`. A green health check alone is **not** proof of a successful tutor turn.

## Security & privacy

- API keys only in server env (never in Vite / client bundles)
- Learner text treated as untrusted; delimited in model payload
- Injection ≠ Show Solution (plain phrases / button only)
- Hint output guard against full mid-sequence / final-index dumps
- No PII collection; request body size limited
- `.env` and `*.pdf` are gitignored

## Demo / fallback

Without `GEMINI_API_KEY`, MindMate uses a **clearly labelled** rule-based fallback. With a key, normal turns use live Gemini (`source: gemini`). If the provider fails mid-run, the reply is labelled `[Provider fallback — not live AI: …]`, **the turn is not consumed**, and the learner can retry. The Judge Test Lab can prefill inputs or run all six scenarios through the live pipeline.

UX: while waiting, the tutor shows “Tutor is thinking…”, then after ~8s “Still waiting on Gemini…”, then after ~20s a longer honest wait note. Duplicate submits are blocked while busy; failed requests restore the draft.

## Testing

```bash
npm test --prefix server
```

Evidence for the six finalist scenarios: [docs/submission/JUDGE_SCENARIOS.md](docs/submission/JUDGE_SCENARIOS.md) (**6/6** via real orchestrator).

Also covers clarification blocking Hint 2, injection vs reveal, adversarial verifier wording (natural English, Hinglish, tables, partial, one-based, ambiguous), mocked Gemini success, and provider-failure (no turn consume).

## Deployment (Render free tier)

Blueprint: [`render.yaml`](render.yaml)

1. Push this repository to GitHub (done: `main` on `ShaswatD13/Prompt_War`).
2. In Render: **New → Blueprint** (or Web Service) from that repo.
3. Build: `npm install --prefix server && npm install --prefix client && npm run build --prefix client && npm run build --prefix server`
4. Start: `npm start --prefix server`
5. Health check: `/api/health`
6. Set dashboard secrets (never commit):
   - `GEMINI_API_KEY`
   - `CLIENT_ORIGIN` = `https://<your-service>.onrender.com`
   - Confirm `GEMINI_MODEL=gemini-flash-latest`, `GEMINI_TIMEOUT_MS=60000`, `NODE_ENV=production`
7. **Verify before claiming the URL:**
   - `GET /api/health` → `aiConfigured: true`
   - Start a session, submit a Binary Search attempt → tutor `source: gemini`, no fallback prefix, turn increments
   - Client JS must not contain the API key

**Cold starts:** free tier may sleep (~30–60s). Warm `/api/health` once before presenting.

## Demo rehearsal

1. Warm `GET https://<public>/api/health` until `ok: true`.
2. Open the public app → Start Learning (primary Binary Search).
3. Submit a partial attempt (`low=0 high=8, I look at the middle`) → expect Gemini-labelled hint.
4. Submit a wrong attempt → progressive hint; counters update.
5. Complete correctly or Show Solution → Learning Report + Guardrail Log.
6. Open Judge Test Lab → optionally Run all six; confirm pass/fail table.
7. If Gemini is down: labelled fallback appears, turn not consumed — retry after warm health check.

## Known limitations

- In-memory sessions reset on process restart / multi-instance (hackathon MVP).
- Gemini free-tier latency/quota may force labelled fallback; turns are **not** consumed on provider failure.
- Visual array replay activates only after solution reveal.
- Public Render URL must be verified live before submission forms are filled.

## Project description (≤150 words)

MindMate AI is a Socratic Binary Search tutor that teaches instead of telling. Learners explain how search finds a target in a sorted array while the app enforces a three-turn, two-hint, one-clarification contract. Gemini interprets attempts; a deterministic verifier checks bounds, mid sequence, updates, final index, and inspection count so wording variants still grade fairly. Backend state—not the model—owns limits, Show Solution, and official labels (Demonstrated Understanding, Developing, Getting Started). Output guards stop leaky hints; injection attempts cannot force answers. Extra practice instances (absent target, empty array, single element) stay inside the Concept Card. A learning report shows evidence, divergence, and one next step. Built with React, Express, and Gemini for PromptWars.

## Submission checklist

- [ ] Public app URL verified _(blocker: complete Render dashboard deploy + live Gemini proof)_
- [x] Public GitHub repo — https://github.com/ShaswatD13/Prompt_War
- [x] README complete
- [x] ≤150-word description ready (~139 words)
- [x] No secrets committed (`.env` / PDF ignored; client bundle scanned)
- [x] `npm test --prefix server` green (28 tests)
- [x] Six judge scenarios verified — see [docs/submission/JUDGE_SCENARIOS.md](docs/submission/JUDGE_SCENARIOS.md)
- [x] Live Gemini turn confirmed locally (no fallback); **public host still pending**

## License

Private hackathon project.
