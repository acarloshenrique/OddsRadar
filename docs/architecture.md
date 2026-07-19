# OddsRadar Agent Architecture

## System flow

```text
TxLINE Snapshots / Mock Provider
              ↓
     Zod Data Normalizer
              ↓
  Implied Probability Engine
              ↓
 Deterministic Movement Detector
              ↓
 Evidence and Safety Policy
              ↓
 OddsRadar Explanation Service
      ↙                  ↘
OpenAI Structured Output   Deterministic Fallback
      ↘                  ↙
       Verified Insight Card
```

## Design principles

1. **Deterministic facts first.** Decimal odds, implied probabilities, normalization, deltas, largest shift, and severity are calculated by typed functions. The language model never performs these calculations.
2. **Provider isolation.** `lib/txline.ts` is the only module that knows the TxLINE response shape. The rest of the application consumes stable domain contracts.
3. **Safe degradation.** Mock data keeps the application demonstrable without credentials. A live provider failure is visible through `fallback_used` and `warning` metadata.
4. **Evidence-preserving AI.** The explanation route recalculates movement from the submitted odds. Alert type, severity, title, summary, changed facts, evidence, confidence, and safety note are canonical; model text is limited to a policy-checked `why_it_matters` narrative.
5. **No execution capability.** The agent detects and explains an informational signal. It has no wallet, order, payment, or external action tool.

## Request sequence

```text
Browser
  ├─ GET /api/fixtures
  ├─ GET /api/odds/{fixtureId}
  ├─ GET /api/scores/{fixtureId}
  ├─ POST /api/analyze-movement
  └─ POST /api/generate-insight
```

The dashboard requests one canonical odds snapshot. That adapter may incorporate a score only when all provenance dimensions match; the UI never performs a second score merge. `GET /api/scores/{fixtureId}` remains available for compatibility and diagnostics. Analysis runs next, and the insight route independently recalculates the same movement before generation.

## TxLINE live adapter

The server sends both required credentials:

```text
Authorization: Bearer <guest JWT>
X-Api-Token: <activated API token>
```

The adapter uses:

- `/fixtures/snapshot`
- `/odds/snapshot/{fixtureId}`
- `/scores/snapshot/{fixtureId}`
- `/odds/snapshot/{fixtureId}?asOf=<timestamp>` for the previous comparison point

For 1X2 markets, `PriceNames` identifies participant 1, draw, and participant 2. TxLINE's `Pct` values are converted to decimal display odds, and `Participant1IsHome` maps the participants to home and away.

Current and historical records are comparable only when `BookmakerId`, normalized `SuperOddsType`, `MarketPeriod`, `MarketParameters`, and the ordered normalized `PriceNames` all match. If no matching baseline exists, current odds become the baseline and no temporal movement is claimed.

## Data lineage

Every response carries:

- provider and execution mode;
- network when live;
- fetch timestamp;
- explicit fallback flag and warning;
- fixture identifier;
- calculation and prompt versions;
- explanation provider, latency, and fallback reason.

No tokens, wallet secrets, raw authorization headers, or personal data are written to logs.

## Failure paths

| Failure | Behavior |
| --- | --- |
| Missing TxLINE credentials | Return mock data with a visible warning |
| TxLINE timeout or invalid payload | Return mock data with a visible warning |
| Historical snapshot unavailable or not comparable | Use current odds as baseline, flag degradation, and claim no temporal movement |
| Missing OpenAI key | Use deterministic insight fallback |
| Model timeout or invalid schema | Use deterministic insight fallback |
| Restricted or unsupported model claim | Reject model output and use deterministic fallback |

## Next architecture increments

1. Add server-side SSE ingestion with reconnection and heartbeat handling.
2. Persist a compact time series for volatility and replay views.
3. Add optional Merkle-proof verification for provenance badges.
4. Introduce golden-set evaluations for explanation groundedness.
5. Package the analysis pipeline as a multi-tenant API and white-label widget.
