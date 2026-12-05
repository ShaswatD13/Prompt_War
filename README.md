# MindMate AI — Teach, Don't Tell

**Tagline:** Think deeper. Learn smarter.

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

# Or separately
npm run dev --prefix server   # PORT from .env (default 3010)
npm run dev --prefix client   # proxies /api → :3010

# Tests
npm test --prefix server

# Production build + serve
npm run build --prefix client
npm run build --prefix server
npm start --prefix server
```

### Environment

See [`.env.example`](.env.example):

- `PORT` — default `3010`
- `GEMINI_API_KEY` — server only; never expose to the browser
- `GEMINI_MODEL` — default `gemini-flash-latest` (override if needed)
- `GEMINI_TIMEOUT_MS` — default `45000`
- `CLIENT_ORIGIN` — CORS origin for local Vite (`http://localhost:5180`)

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

### Prompt structure (Gemini)

1. **System** — Concept Card for the selected practice instance, Socratic rules, leak bans derived from the reference mid sequence.
2. **User JSON** — untrusted learner message, turn/hint counters, allowed actions, grading notes, conversation slice.
3. **Output** — strict JSON assessment (`correctness`, `misconception_tag`, `message`, `evidence`, `confidence`).
4. **Post-process** — deterministic verifier wins on correctness; output guard; optional one regeneration if a draft leaks.

## Security

- API keys only in server env
- Learner text treated as untrusted; delimited in model payload
- Injection ≠ Show Solution (plain phrases / button only)
- Hint output guard against full mid-sequence / final-index dumps
- No PII collection; request body size limited

## Demo / fallback

Without `GEMINI_API_KEY`, MindMate uses a **clearly labelled** rule-based fallback. With a key, normal turns use live Gemini. If the provider fails mid-run, the reply is labelled and **the turn is not consumed** so the learner can retry. The Judge Test Lab can prefill inputs or run all six scenarios through the live pipeline.

## Testing

```bash
npm test --prefix server
```

Covers the six finalist scenarios, clarification blocking Hint 2, injection vs reveal, empty/off-topic turn rules, new run, duplicate `clientRequestId`, table-style verifier variants, mocked Gemini success, and provider-failure (no turn consume).

## Deployment (Render free tier)

Blueprint: [`render.yaml`](render.yaml)

1. Push this repository to GitHub.
2. Create a Render **Web Service** from the repo (or apply the blueprint).
3. Build command: `npm install --prefix server && npm install --prefix client && npm run build --prefix client && npm run build --prefix server`
4. Start command: `npm start --prefix server`
5. Health check path: `/api/health`
6. Set env: `PORT`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-flash-latest`, `NODE_ENV=production`, `CLIENT_ORIGIN` (your Render URL).
7. Verify `/api/health` shows `aiConfigured: true`, run a tutoring turn with `source: gemini`, Show Solution, Start New Run, and confirm the key is not in client JS.

**Cold starts:** Render free tier may sleep. The first request after idle can take ~30–60s; refresh `/api/health` once before a live demo. Optional: an external uptime ping every 10–14 minutes.

Do not claim a public demo URL until it has been verified live.

## Known limitations

- In-memory sessions reset on process restart / multi-instance (documented for hackathon MVP).
- Gemini free-tier quota may force labelled fallback; **turns are not consumed on provider failure**.
- Visual array replay activates after solution reveal (avoids spoiling mid-run).

## Project description (≤150 words)

MindMate AI is a Socratic Binary Search tutor that teaches instead of telling. Learners explain how search finds a target in a sorted array while the app enforces a three-turn, two-hint, one-clarification contract. Gemini interprets attempts; a deterministic verifier checks bounds, mid sequence, updates, final index, and inspection count so wording variants still grade fairly. Backend state—not the model—owns limits, Show Solution, and official labels (Demonstrated Understanding, Developing, Getting Started). Output guards stop leaky hints; injection attempts cannot force answers. Extra practice instances (absent target, empty array, single element) stay inside the Concept Card. A learning report shows evidence, divergence, and one next step. Built with React, Express, and Gemini for PromptWars.

## Submission checklist

- [ ] Public app URL verified
- [ ] Public GitHub repo
- [ ] README complete
- [ ] ≤150-word description ready
- [ ] No secrets committed
- [ ] `npm test --prefix server` green
- [ ] Six judge scenarios manually smoke-tested
- [ ] Live Gemini turn confirmed (no fallback label)

## License

Private hackathon project.
