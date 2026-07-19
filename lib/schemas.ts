import { z } from "zod";

export const OutcomeSchema = z.enum(["home", "draw", "away"]);
export const SeveritySchema = z.enum(["low", "moderate", "high", "critical"]);
export const ConfidenceSchema = z.enum(["low", "medium", "high"]);

const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F-\u009F]/u;

function boundedText(minimum: number, maximum: number) {
  return z
    .string()
    .min(minimum)
    .max(maximum)
    .refine((value) => !CONTROL_CHARACTERS.test(value), {
      message: "Control characters are not allowed.",
    });
}

export const DecimalOddsSchema = z.object({
  home: z.number().finite().gt(1),
  draw: z.number().finite().gt(1),
  away: z.number().finite().gt(1),
});

export const FixtureSchema = z.object({
  id: boundedText(1, 120),
  home: boundedText(1, 100),
  away: boundedText(1, 100),
  minute: z.number().int().min(0).max(150),
  score: z.string().regex(/^\d+\s*-\s*\d+$/),
  status: z.enum(["scheduled", "live", "final", "cancelled"]),
  competition: boundedText(1, 160).optional(),
  kickoff_at: z.string().datetime().optional(),
});

export const SourceMetadataSchema = z.object({
  mode: z.enum(["mock", "live"]),
  provider: z.enum(["Mock", "TxLINE"]),
  fetched_at: z.string().datetime(),
  fallback_used: z.boolean(),
  warning: boundedText(1, 500).optional(),
  network: z.enum(["mainnet", "devnet"]).optional(),
  data_classification: z.enum(["provider_live", "illustrative_replay"]).optional(),
  scenario_id: z.string().min(1).optional(),
  frame_id: z.string().min(1).optional(),
});

export const DemoFrameDescriptorSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  clock: z.string().min(1),
  narrative: z.string().min(1),
});

export const DemoScenarioSchema = z.object({
  id: z.string().min(1),
  fixture_id: z.string().min(1),
  title: z.string().min(1),
  disclaimer: z.string().min(1),
  frames: z.array(DemoFrameDescriptorSchema).min(2),
});

export const OddsSnapshotSchema = z.object({
  fixture: FixtureSchema,
  market: z.literal("1x2"),
  previous_odds: DecimalOddsSchema,
  current_odds: DecimalOddsSchema,
  last_event: boundedText(1, 120).nullable(),
  source: SourceMetadataSchema,
});

export const ScoreSnapshotSchema = z.object({
  fixture: FixtureSchema,
  last_event: boundedText(1, 120).nullable(),
  source: SourceMetadataSchema,
});

export const ProbabilityValueSchema = z.object({
  decimal: z.number().min(0).max(1),
  percent: z.number().min(0).max(100),
});

export const ProbabilitySetSchema = z.object({
  home: ProbabilityValueSchema,
  draw: ProbabilityValueSchema,
  away: ProbabilityValueSchema,
});

export const ProbabilityCalculationSchema = z.object({
  raw: ProbabilitySetSchema,
  normalized: ProbabilitySetSchema,
  // O overround pode ser negativo (underround): as odds do TxLINE vêm de um book
  // "demargined" (doc §10, TXStablePriceDemargined), cuja soma de probabilidades
  // fica em torno de 1 e frequentemente abaixo dela. Aceitar qualquer valor finito.
  overround: z.object({
    decimal: z.number().finite(),
    percent: z.number().finite(),
  }),
});

export const ProbabilityDeltaSchema = z.object({
  home: z.object({ decimal: z.number(), percent_points: z.number() }),
  draw: z.object({ decimal: z.number(), percent_points: z.number() }),
  away: z.object({ decimal: z.number(), percent_points: z.number() }),
});

export const MovementResultSchema = z.object({
  movement_score: z.number().nonnegative(),
  movement_score_pp: z.number().nonnegative(),
  severity: SeveritySchema,
  largest_shift: z.object({
    outcome: OutcomeSchema,
    from: z.number().min(0).max(1),
    to: z.number().min(0).max(1),
    delta: z.number(),
    delta_pp: z.number(),
  }),
});

export const MovementAnalysisSchema = z.object({
  calculation_version: z.literal("odds-engine-v1"),
  previous: ProbabilityCalculationSchema,
  current: ProbabilityCalculationSchema,
  deltas: ProbabilityDeltaSchema,
  movement: MovementResultSchema,
});

export const AnalyzeMovementRequestSchema = z.object({
  previous_odds: DecimalOddsSchema,
  current_odds: DecimalOddsSchema,
});

export const GenerateInsightRequestSchema = z.object({
  fixture: FixtureSchema,
  market: z.literal("1x2"),
  previous_odds: DecimalOddsSchema,
  current_odds: DecimalOddsSchema,
  last_event: boundedText(1, 120).nullable(),
  source: SourceMetadataSchema,
  analysis: MovementAnalysisSchema,
});

export const OddsRadarInsightContentSchema = z.object({
  alert_type: z.enum(["stable_market", "probability_shift", "momentum_shift"]),
  severity: SeveritySchema,
  title: z.string().min(1).max(120),
  summary: z.string().min(1).max(360),
  what_changed: z.string().min(1).max(360),
  why_it_matters: z.string().min(1).max(360),
  data_used: z.array(z.string().min(1)).min(1).max(10),
  confidence: ConfidenceSchema,
  safety_note: z.string().min(1).max(180),
});

export const InsightMetadataSchema = z.object({
  generated_by: z.enum(["openai", "gemini", "deterministic"]),
  prompt_version: z.literal("oddsradar-agent-v1"),
  model: z.string().nullable(),
  fallback_used: z.boolean(),
  fallback_reason: z.string().optional(),
  latency_ms: z.number().nonnegative(),
});

export const OddsRadarInsightSchema = OddsRadarInsightContentSchema.extend({
  metadata: InsightMetadataSchema,
});

export const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.enum([
      "validation_error",
      "not_found",
      "rate_limited",
      "provider_error",
      "policy_blocked",
      "internal_error",
    ]),
    message: z.string(),
    request_id: z.string(),
    details: z.unknown().optional(),
  }),
});

export type Outcome = z.infer<typeof OutcomeSchema>;
export type Severity = z.infer<typeof SeveritySchema>;
export type DecimalOdds = z.infer<typeof DecimalOddsSchema>;
export type Fixture = z.infer<typeof FixtureSchema>;
export type SourceMetadata = z.infer<typeof SourceMetadataSchema>;
export type DemoFrameDescriptor = z.infer<typeof DemoFrameDescriptorSchema>;
export type DemoScenario = z.infer<typeof DemoScenarioSchema>;
export type OddsSnapshot = z.infer<typeof OddsSnapshotSchema>;
export type ScoreSnapshot = z.infer<typeof ScoreSnapshotSchema>;
export type ProbabilitySet = z.infer<typeof ProbabilitySetSchema>;
export type ProbabilityCalculation = z.infer<typeof ProbabilityCalculationSchema>;
export type MovementResult = z.infer<typeof MovementResultSchema>;
export type MovementAnalysis = z.infer<typeof MovementAnalysisSchema>;
export type GenerateInsightRequest = z.infer<typeof GenerateInsightRequestSchema>;
export type OddsRadarInsightContent = z.infer<typeof OddsRadarInsightContentSchema>;
export type OddsRadarInsight = z.infer<typeof OddsRadarInsightSchema>;
