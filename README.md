# OddsRadar Agent

OddsRadar Agent turns live football odds movement into explainable match intelligence.

Built for the Superteam + TxODDS World Cup Hackathon, the MVP combines deterministic probability analysis with an optional, bounded AI explanation layer. It runs without credentials in mock mode and supports TxLINE snapshots in live mode.

## Problem

During a football match, scores and market prices change rapidly. A numeric screen alone does not explain:

- what changed;
- how large the change was;
- whether it exceeded routine noise;
- which outcome moved most;
- what match data supports the interpretation.

## Solution

OddsRadar retrieves a fixture, current and previous 1X2 snapshots, and the latest score context. It then:

1. calculates raw implied probabilities;
2. normalizes the three outcomes to remove the overround;
3. calculates probability deltas and total movement;
4. classifies severity through deterministic thresholds;
5. generates a concise, evidence-backed explanation;
6. displays source provenance and a permanent safety note.

The language model does not calculate probabilities and cannot execute any external action.

## Why TxLINE

TxLINE provides fixture, odds, and score data through a hybrid off-chain API and Solana-anchored data model. OddsRadar uses the snapshot endpoints for a reliable MVP and keeps streaming and Merkle-proof validation as focused next steps.

Live mode uses:

- `GET /api/fixtures/snapshot`
- `GET /api/odds/snapshot/{fixtureId}`
- `GET /api/scores/snapshot/{fixtureId}`
- the odds `asOf` query parameter for the previous comparison point

## How it works

```text
User selects match
      ↓
Fixtures + odds + scores snapshots
      ↓
TxLINE-to-domain normalization
      ↓
1X2 implied probability normalization
      ↓
Movement score and severity
      ↓
Evidence and safety verification
      ↓
AI explanation or deterministic fallback
      ↓
Explainable alert card
```

### Probability formulas

For each decimal odd:

```text
raw probability = 1 / decimal odd
```

For the normalized 1X2 market:

```text
normalized outcome = raw outcome / (raw home + raw draw + raw away)
```

Movement is the sum of the absolute normalized changes:

```text
movement score = |Δ home| + |Δ draw| + |Δ away|
movement score p.p. = movement score × 100
```

Severity thresholds:

| Total movement | Severity |
| --- | --- |
| `< 3 p.p.` | low |
| `3–<8 p.p.` | moderate |
| `8–<15 p.p.` | high |
| `15+ p.p.` | critical |

## Architecture

The application uses Next.js App Router with typed route handlers, Zod contracts, pure domain functions, isolated providers, and structured fallbacks.

See [docs/architecture.md](docs/architecture.md) for module boundaries, data lineage, and failure behavior.

## Features

- Responsive match intelligence dashboard
- Two focused World Cup fixtures: Match 104 Final and Match 103 Third Place
- Versioned four-frame illustrative replay with manual and automatic playback
- TxLINE fixture, odds, and score snapshot adapter
- Historical `asOf` comparison point
- Raw and normalized implied probabilities
- Overround, deltas, largest shift, and severity
- Optional OpenAI Responses API structured output
- Deterministic explanation fallback
- Restricted-language and unsupported-event checks
- Visible data source, fallback state, evidence, and confidence
- Focused tests for calculations, thresholds, safety, agent fallback, and TxLINE fallback

## Safety Positioning

OddsRadar is an informational sports-data analysis layer. It does not expose wallet, payment, execution, or external action capabilities. The system prompt prohibits invented events and action-oriented instructions, while the server replaces factual explanation fields with deterministic evidence before rendering.

Every insight includes:

> This is informational sports data analysis, not betting or financial advice.

## Tech Stack

- Next.js 16 and React 19
- TypeScript with strict mode
- Tailwind CSS 4
- Zod 4
- OpenAI JavaScript SDK using the Responses API and Structured Outputs
- Vitest

## Running locally

Requirements:

- Node.js 20 or newer
- npm 11 or compatible

Install and start:

```bash
npm install
cp .env.example .env.local
npm run dev
```

On PowerShell:

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Verification commands:

```bash
npm test
npm run typecheck
npm run build
```

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `TXLINE_MODE` | Yes | `mock` or `live` |
| `TXLINE_NETWORK` | Live | `mainnet` or `devnet` |
| `TXLINE_GUEST_JWT` | Live | Guest session JWT; server-side only |
| `TXLINE_API_TOKEN` | Live | Activated long-lived API token; server-side only |
| `TXLINE_API_BASE_URL` | No | Override for the selected network API base |
| `TXLINE_SOLANA_RPC_URL` | Local onboarding | Server-only Solana Devnet HTTPS RPC |
| `TXLINE_ONBOARDING_ALLOW_SUBSCRIBE` | New subscription only | Explicit safety interlock; must equal `true` to build a new transaction |
| `TXLINE_TIMEOUT_MS` | No | Provider timeout, default `8000` |
| `TXLINE_PREVIOUS_SNAPSHOT_OFFSET_MS` | No | Historical comparison offset, default `60000` |
| `TXLINE_DIAGNOSTIC_FIXTURE_ID` | No | Known fixture ID for strict live validation |
| `TXLINE_DIAGNOSTIC_MAX_FIXTURES` | No | Maximum auto-selected fixtures to check, default `5` |
| `OPENAI_API_KEY` | No | Enables model-composed explanations |
| `OPENAI_MODEL` | No | Defaults to `gpt-5.4-mini` |
| `OPENAI_TIMEOUT_MS` | No | Model timeout, default `8000` |

Never prefix TxLINE or OpenAI credentials with `NEXT_PUBLIC_`.

## Mock mode vs Live mode

### Mock mode

```env
TXLINE_MODE=mock
```

Mock mode is the default and requires no wallet, TxLINE credentials, or model key. It contains the World Cup finalists, third-place teams, and Match 103/104 schedule verified on 18 July 2026. All odds, events, scores, and minute-by-minute states in the four-frame scenarios are explicitly presented as an illustrative replay, not a record or prediction.

### Live mode

```env
TXLINE_MODE=live
TXLINE_NETWORK=mainnet
TXLINE_GUEST_JWT=your_guest_jwt
TXLINE_API_TOKEN=your_activated_api_token
```

TxLINE's free tier still requires a Solana wallet and an on-chain subscription transaction. Provision and activate the credentials through the official TxLINE flow, then place only the resulting guest JWT and activated API token in the server environment.

If a live request fails or the payload does not contain a parseable 1X2 market, OddsRadar returns explicit mock fallback data with a visible warning. It never silently changes source.

### Validate live TxLINE access

Live mode is considered homologated only after fixtures, odds, and scores succeed for the same fixture without mock fallback:

\`\`\`bash
npm run txline:validate
\`\`\`

The command fails closed when configuration is missing or networks are mixed. Its output is sanitized and never includes credentials or raw authorization headers. See [docs/txline-integration.md](docs/txline-integration.md) for the network contract, error categories, and exact validation behavior.

## Internal API

| Endpoint | Purpose |
| --- | --- |
| `GET /api/fixtures` | Normalized fixture list from mock or TxLINE |
| `GET /api/demo/{fixtureId}` | Versioned replay descriptor for judge-safe evaluation |
| `GET /api/odds/{fixtureId}` | Previous/current 1X2 odds snapshot |
| `GET /api/scores/{fixtureId}` | Latest score and event context |
| `POST /api/analyze-movement` | Deterministic probabilities, deltas, and severity |
| `POST /api/generate-insight` | Verified explanation with fallback metadata |

## Demo Flow

1. Start in mock mode.
2. Select the World Cup Final, Match 104.
3. Show the visible **Illustrative replay** badge and scenario disclaimer.
4. Click **Run replay** to advance through baseline, goal, equalizer, and pressure frames.
5. Show the score context, normalized movement, deterministic severity, and evidence-backed explanation update at every frame.
6. Point to the compact TxLINE integration status and permanent safety note.
7. Optionally switch to Match 103 and replay the second scenario.

See [docs/demo-script.md](docs/demo-script.md) for the 90-second script and [docs/pitch.md](docs/pitch.md) for the 60-second pitch.

## Next Steps

1. Add TxLINE odds and scores SSE ingestion with reconnection and heartbeat handling.
2. Add compact time-series persistence for replay and volatility charts.
3. Add optional Merkle-proof verification and an on-chain provenance badge.
4. Add a golden evaluation set for groundedness, safety, latency, and cost.
5. Package the analysis pipeline as a multi-tenant API and embeddable white-label widget.
