# Data Structures

This document describes the core data structures used by OddsRadar Agent, how raw TxLINE payloads are normalized, and which objects are exchanged between UI, API routes, and analysis logic.

## Overview

The project uses three data layers:

1. Provider payloads: raw TxLINE responses for fixtures, odds, and scores
2. Domain models: normalized internal objects validated with Zod
3. Analysis and insight payloads: probability calculations, movement detection, and explanation output

The canonical schemas live in [lib/schemas.ts](../lib/schemas.ts). Provider normalization is concentrated in [lib/txline.ts](../lib/txline.ts).

## Data flow

```text
TxLINE or mock source
        ->
provider-specific payloads
        ->
normalization and validation
        ->
domain models
        ->
movement analysis
        ->
verified insight output
        ->
UI cards and API responses
```

## Core domain models

### `Fixture`

Represents a match in a UI-safe and analysis-safe format.

```ts
type Fixture = {
  id: string;
  home: string;
  away: string;
  minute: number;
  score: string;
  status: "scheduled" | "live" | "final" | "cancelled";
  competition?: string;
  kickoff_at?: string; // ISO datetime
};
```

Notes:

- `id` is always normalized to string, even when the provider uses numeric IDs
- `score` uses the format `home-away`, for example `2-1`
- `minute` is bounded from `0` to `150`

### `DecimalOdds`

Represents decimal odds for the 1X2 market.

```ts
type DecimalOdds = {
  home: number;
  draw: number;
  away: number;
};
```

Rules:

- every value must be finite
- every value must be greater than `1`

### `SourceMetadata`

Describes provenance and fallback state for any returned snapshot.

```ts
type SourceMetadata = {
  mode: "mock" | "live";
  provider: "Mock" | "TxLINE";
  fetched_at: string; // ISO datetime
  fallback_used: boolean;
  warning?: string;
  network?: "mainnet" | "devnet";
  data_classification?: "provider_live" | "illustrative_replay";
  scenario_id?: string;
  frame_id?: string;
};
```

This object is important because the app intentionally distinguishes:

- real provider data vs illustrative replay
- successful live fetch vs visible fallback
- network context when TxLINE is in live mode

## Snapshot models

### `OddsSnapshot`

Canonical odds object used by analysis and the UI.

```ts
type OddsSnapshot = {
  fixture: Fixture;
  market: "1x2";
  previous_odds: DecimalOdds;
  current_odds: DecimalOdds;
  last_event: string | null;
  source: SourceMetadata;
};
```

Purpose:

- compares current odds against a previous baseline
- carries match identity and provenance in the same object
- keeps market scope fixed to `1x2`

### `ScoreSnapshot`

Canonical score/status object.

```ts
type ScoreSnapshot = {
  fixture: Fixture;
  last_event: string | null;
  source: SourceMetadata;
};
```

Purpose:

- updates minute, score, and match status
- provides the latest event label when available

## Demo and replay models

### `DemoFrameDescriptor`

```ts
type DemoFrameDescriptor = {
  id: string;
  label: string;
  clock: string;
  narrative: string;
};
```

### `DemoScenario`

```ts
type DemoScenario = {
  id: string;
  fixture_id: string;
  title: string;
  disclaimer: string;
  frames: DemoFrameDescriptor[];
};
```

These objects support the judge-safe illustrative replay mode used in mock operation.

## Probability and movement models

### `ProbabilityValue`

```ts
type ProbabilityValue = {
  decimal: number;   // 0 to 1
  percent: number;   // 0 to 100
};
```

### `ProbabilitySet`

```ts
type ProbabilitySet = {
  home: ProbabilityValue;
  draw: ProbabilityValue;
  away: ProbabilityValue;
};
```

### `ProbabilityCalculation`

```ts
type ProbabilityCalculation = {
  raw: ProbabilitySet;
  normalized: ProbabilitySet;
  overround: {
    decimal: number;
    percent: number;
  };
};
```

Notes:

- `raw` is derived directly from decimal odds using `1 / odd`
- `normalized` removes the book margin effect by dividing each raw probability by the three-way total
- `overround` may be positive or negative, because TxLINE can expose demargined values

### `ProbabilityDelta`

```ts
type ProbabilityDelta = {
  home: { decimal: number; percent_points: number };
  draw: { decimal: number; percent_points: number };
  away: { decimal: number; percent_points: number };
};
```

### `MovementResult`

```ts
type MovementResult = {
  movement_score: number;
  movement_score_pp: number;
  severity: "low" | "moderate" | "high" | "critical";
  largest_shift: {
    outcome: "home" | "draw" | "away";
    from: number;
    to: number;
    delta: number;
    delta_pp: number;
  };
};
```

Severity thresholds are currently:

- `< 3 p.p.`: `low`
- `3 to < 8 p.p.`: `moderate`
- `8 to < 15 p.p.`: `high`
- `15+ p.p.`: `critical`

### `MovementAnalysis`

```ts
type MovementAnalysis = {
  calculation_version: "odds-engine-v1";
  previous: ProbabilityCalculation;
  current: ProbabilityCalculation;
  deltas: ProbabilityDelta;
  movement: MovementResult;
};
```

This is the central deterministic analysis object produced before any model-generated explanation is considered.

## Insight models

### `GenerateInsightRequest`

```ts
type GenerateInsightRequest = {
  fixture: Fixture;
  market: "1x2";
  previous_odds: DecimalOdds;
  current_odds: DecimalOdds;
  last_event: string | null;
  source: SourceMetadata;
  analysis: MovementAnalysis;
};
```

This is the verified input to the explanation layer. The model is not allowed to calculate or invent anything outside this payload.

### `OddsRadarInsightContent`

```ts
type OddsRadarInsightContent = {
  alert_type: "stable_market" | "probability_shift" | "momentum_shift";
  severity: "low" | "moderate" | "high" | "critical";
  title: string;
  summary: string;
  what_changed: string;
  why_it_matters: string;
  data_used: string[];
  confidence: "low" | "medium" | "high";
  safety_note: string;
};
```

### `InsightMetadata`

```ts
type InsightMetadata = {
  generated_by: "openai" | "gemini" | "deterministic";
  prompt_version: "oddsradar-agent-v1";
  model: string | null;
  fallback_used: boolean;
  fallback_reason?: string;
  latency_ms: number;
};
```

### `OddsRadarInsight`

```ts
type OddsRadarInsight = OddsRadarInsightContent & {
  metadata: InsightMetadata;
};
```

Design rule:

- numeric and safety-critical facts remain deterministic
- narrative text is allowed only after policy validation
- fallback metadata is always explicit

## Request and error models

### `AnalyzeMovementRequest`

```ts
type AnalyzeMovementRequest = {
  previous_odds: DecimalOdds;
  current_odds: DecimalOdds;
};
```

### `ErrorResponse`

```ts
type ErrorResponse = {
  error: {
    code:
      | "validation_error"
      | "not_found"
      | "provider_error"
      | "policy_blocked"
      | "internal_error";
    message: string;
    request_id: string;
    details?: unknown;
  };
};
```

## Provider payload normalization

The raw TxLINE payloads are intentionally not exposed directly to the UI. They are normalized into the domain objects above.

### Raw fixture payload

The provider fixture shape includes fields such as:

```ts
type TxLineFixture = {
  Ts: number;
  StartTime: number;
  Competition: string;
  CompetitionId: number;
  FixtureGroupId: number;
  Participant1Id: number;
  Participant1: string;
  Participant2Id: number;
  Participant2: string;
  FixtureId: number;
  Participant1IsHome: boolean;
  InRunning?: boolean;
  GameState?: string | null;
  Status?: string | null;
};
```

Normalization into `Fixture`:

- `FixtureId` becomes string `id`
- `Participant1` and `Participant2` are reoriented into `home` and `away` using `Participant1IsHome`
- `StartTime` becomes ISO `kickoff_at`
- score and minute start from safe defaults until score data is merged

### Raw odds payload

The provider odds record includes:

```ts
type TxLineOddsRecord = {
  FixtureId: number;
  MessageId: string;
  Ts: number;
  Bookmaker: string;
  BookmakerId: number;
  SuperOddsType: string;
  InRunning: boolean;
  GameState?: string | null;
  MarketParameters?: string | null;
  MarketPeriod?: string | null;
  PriceNames: string[];
  Prices: number[];
  Pct: string[];
};
```

Normalization into `DecimalOdds`:

- the resolver finds aliases for home, draw, and away selections
- TxLINE percentage values are converted into probabilities
- probabilities are converted into decimal odds using `1 / probability`
- the app selects a parseable 1X2 market and, when possible, a matching historical baseline

### Raw score payload

Score messages are the loosest part of the provider integration because the feed can arrive in multiple shapes.

The normalizer tolerates:

- flat records
- records nested under `Update`
- PascalCase and camelCase field names
- score totals via `ScoreSoccer`
- accumulated stats via `Stats`
- action-based fallback when totals are missing

The result is always a single `ScoreSnapshot` with:

- normalized `status`
- bounded `minute`
- canonical `score`
- latest `last_event`

## API response shapes

These routes are built on top of the domain models above:

- `GET /api/fixtures`: `{ data: Fixture[]; source: SourceMetadata }`
- `GET /api/demo/{fixtureId}`: demo scenario payload based on `DemoScenario`
- `GET /api/odds/{fixtureId}`: `OddsSnapshot`
- `GET /api/scores/{fixtureId}`: `ScoreSnapshot`
- `POST /api/analyze-movement`: `{ analysis: MovementAnalysis; request_id: string }`
- `POST /api/generate-insight`: verified insight payload based on `OddsRadarInsight`

## Validation rules

Important validation choices in the current implementation:

- text fields are bounded and reject control characters
- odds must be finite and greater than `1`
- datetimes are ISO strings
- `market` is fixed to `1x2`
- enumerations are closed for severity, confidence, mode, provider, and status
- score format is constrained to `number-number`

## Practical guidance

When extending the system:

- add or update the Zod schema first
- keep raw provider shapes separate from internal domain types
- preserve provenance fields on every snapshot-like object
- prefer deterministic numeric computation over model-authored numbers
- document any new fallback path that changes data classification or source behavior
