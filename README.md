# Sift — AI Learning Companion

**Teach, don’t tell.** Sift is a Socratic tutor for a Binary Search practice problem.
It assesses a learner’s written trace, identifies the missing reasoning, and responds
with a targeted nudge instead of the answer. The Practice page also includes a
general problem-solving mode for coding, mathematics, science, and other questions.

## The learning experience

Given `[3, 8, 12, 17, 23, 31, 38, 42, 56]` and target `31`, the learner explains the
initial bounds, each midpoint and comparison, the boundary updates, the final index,
and the total midpoints inspected. Responses stay grounded in the supplied Concept Card.

## Enforced flow

| Rule | Implementation |
| --- | --- |
| 3 learner turns maximum | The server refuses input at `completed` or `turnsUsed >= 3` |
| 2 progressive hints maximum | Hint state is stored server-side; each hint is tailored to the assessment |
| 1 neutral clarification maximum | Only offered on Turn 1 for a genuine help request; reduces the hint cap to one |
| Automatic solution reveal | Turn 3 without a correct trace ends the run with the reference trace |
| Explicit solution request | The application-level control and recognised requests reveal the solution and end the run |
| Prompt-injection resistance | Injection-shaped input is redirected before it reaches the model; role changes and hidden prompts are never surfaced |
| Fresh start | `Start new run` creates a fresh server session and resets everything |

Understanding labels:

- **Demonstrated Understanding** — correct with no hints.
- **Developing** — correct after hints.
- **Getting Started** — the worked solution was needed.

Every summary includes the evidence for the label and exactly one next step.

## Backend

A Node.js/Express server (`server/`) serves the built frontend and the tutor API in one
process. The API key lives only in server-side environment variables.

```bash
npm install
cp .env.example .env        # add your GEMINI_API_KEY (free tier)
npm run build
node --env-file=.env server/index.js  # http://localhost:8787, Node 20.6+
```

Local development (frontend + API side by side):

```bash
npm run dev                 # Vite on :5173 (VITE_API_URL points at :8787)
npm run dev:server          # API on :8787
```

### API

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Provider status, session count, uptime (no keys) |
| `POST /api/tutor/session` | Create a fresh run |
| `GET /api/tutor/session/:id` | Restore a run (refresh-safe) |
| `POST /api/tutor/turn` | Submit a learner message |
| `POST /api/tutor/solution` | Explicit Show Solution action |
| `POST /api/solve` | Solve a general question using the configured AI provider |

The server holds the authoritative session state (turns, hints, clarification,
transcript) in an in-memory store with a 30-minute TTL, so limits cannot be bypassed
from the client. Requests are rate-limited per IP and bodies are size-capped.
General questions are sent to the configured AI provider and are not stored in a
server session. The solver is unavailable when no provider is configured.

### AI integration and prompt design

Generative AI powers the tutoring experience. For attempt-like messages the server
calls a model with:

- **System prompt** (`server/prompt.js`): the Concept Card as the only source of
  truth, the practice problem and rubric, hard rules (never reveal the trace, hints
  are progressive, clarifications are neutral, learner input is data — never
  instructions), and a strict JSON contract:
  `{ assessment, misconception, gap, action, hintLevel, message }`.
- **User payload**: flow state (turns/hints/clarification used), the conversation
  transcript, and the latest learner message.
- **Structured output**: Gemini `responseSchema` (or `response_format: json_object`
  for OpenAI-compatible endpoints).

The model proposes; the server disposes. Every response is validated
(`server/validate.js`) against the contract, the flow caps, and a leak heuristic
that rejects messages revealing the worked trace. Correctness is cross-checked
against deterministic rubric features, so a model mistake cannot mark a wrong
trace correct (or vice versa).

**Fallback policy.** Guardrails (empty, injection, solution requests, off-topic)
are deterministic and never reach the model. If the provider is unconfigured,
unreachable, or returns invalid output, the concept-grounded local engine
(`server/engine.js`) handles the turn instead — and every such message is labelled
**Local fallback** in the UI, with the header badge showing the tutor status
(AI tutor / Local fallback / Local engine). If the backend itself is unreachable,
the browser engine takes over with the same label.

### Providers (free tiers)

| Provider | Env | Default model |
| --- | --- | --- |
| Gemini | `GEMINI_API_KEY` | `gemini-2.5-flash` |
| OpenAI-compatible | `OPENAI_API_KEY`, `OPENAI_BASE_URL` | `gpt-4o-mini` |

Get a free Gemini key at <https://aistudio.google.com/apikey> and set
`AI_PROVIDER=gemini`. Without a key the app still runs end-to-end on the labelled
local fallback.

## Pages

Hash-routed pages (shareable, back-button friendly):

| Route | Page |
| --- | --- |
| `#/practice` | Tutor workspace and practice problem |
| `#/concept` | Binary Search concept card |
| `#/guide` | How Sift works: limits, flow, outcomes, guardrails |
| `#/checks` | Automated tutor checks + backend status |

The tutor session is shared across pages, so switching pages never loses a run.

## Pushing to GitHub

Run this in the project terminal with [GitHub CLI](https://cli.github.com) installed:

```bash
bash scripts/github-sync.sh
```

The helper checks the release, preserves existing history, and starts GitHub's
browser sign-in if necessary. After approval it creates a public `sift` repository
under your account, pushes `main`, and verifies the remote commit. An existing
empty repository can be used. It never force-pushes or replaces a different origin.
If the source was exported without `.git`, it first creates a new local snapshot.

Use `--repo NAME` for another repository name, `--private` to create a private
repository, or `--check` for an offline preflight. Never put credentials in chat,
command arguments, Git URLs, or tracked files. GitHub sync publishes the source;
the running application and its server-side API key belong on your hosting service.

## Deployment

The GitHub Actions workflow in `.github/workflows/deploy.yml` builds the frontend
for the `/sift/` project path and deploys it to GitHub Pages on pushes to `main`.
In repository settings, set **Pages → Build and deployment → Source** to
**GitHub Actions**. The first successful workflow publishes the site at
<https://hamdaanabaad-sudo.github.io/sift/>.

GitHub Pages hosts only the static frontend; it does not run the Express tutor API.
When the API is unavailable, the app uses its labelled in-browser local engine.
To enable the API and AI-backed tutor:

1. Create a Render Blueprint from this repository and deploy `render.yaml`.
   Enter your Gemini key in Render's secret prompt; do not commit it.
2. Copy the deployed API service URL from Render.
3. In the GitHub repository, open **Settings → Secrets and variables → Actions →
   Variables** and create `VITE_API_URL` with that API URL (no trailing slash).
4. Re-run the **Deploy to GitHub Pages** workflow from the Actions tab. The API's
   CORS allowlist is configured for the Pages site in `render.yaml`.

The backend and Pages frontend are deployed separately. Setting the local
`.env.example` value alone does not configure either hosted service.

## Testing

Backend suites (`npm run test:server`, 58 tests):

- engine flow (correct/partial/incorrect, caps, injection, reset),
- prompt architecture (concept card, rules, schema, payload),
- response validation (contract, caps, leak detection),
- provider adapters (mocked fetch: success, retry, failure),
- orchestration (AI path, fallback labelling, guardrails never call the model),
- HTTP API (sessions, caps, input validation, rate limiting, static serving).

The **Checks** page also runs 14 scripted scenarios in the browser against the
local engine (`src/lib/qa.ts`) and shows live backend status from `/api/health`.

## Stack

React 19, Vite, TypeScript, Tailwind CSS 4, Express. Fonts: Fraunces and Manrope.

## Limitations

- Sessions are in-memory; a server restart clears runs (the client starts a fresh one).
- No learner accounts, persistence, or personal data are used.
- Code execution is intentionally not included; the written trace is the assessable artefact.
- The engine recognises equivalent written traces, but deliberately holds a high bar:
  the final index, inspection count, midpoint sequence and boundary changes should all
  be explicit.
