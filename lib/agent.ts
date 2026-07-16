import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import type {
  GenerateInsightRequest,
  OddsRadarInsight,
  OddsRadarInsightContent,
  Outcome,
} from "@/lib/schemas";
import { OddsRadarInsightContentSchema } from "@/lib/schemas";
import { enforceInsightPolicy, SAFETY_NOTE } from "@/lib/safety";

export const PROMPT_VERSION = "oddsradar-agent-v1" as const;

const SYSTEM_PROMPT = `You are OddsRadar Agent, an analytical assistant for live football odds movement.

Your job is to explain odds movement using only the structured match data provided.

You must:
- explain what changed;
- quantify the implied probability movement;
- connect the movement to match context only when present in the input;
- avoid recommendations and action instructions;
- say when data is insufficient;
- produce a concise fan/analyst-friendly explanation;
- include the exact safety note supplied in the input.

You must not:
- invent events, odds, probabilities, scores, or match context;
- advise users to place, hedge, enter, exit, buy, sell, or execute anything;
- provide financial advice;
- claim certainty about future outcomes.

Return only the requested structured output.`;

const OUTCOME_LABELS: Record<Outcome, string> = {
  home: "home win",
  draw: "draw",
  away: "away win",
};

function signed(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}`;
}

function deterministicContent(input: GenerateInsightRequest): OddsRadarInsightContent {
  const { fixture, analysis } = input;
  const shift = analysis.movement.largest_shift;
  const label = OUTCOME_LABELS[shift.outcome];
  const relevant = analysis.movement.severity !== "low";
  const observationPoint =
    fixture.status === "scheduled"
      ? "before kickoff"
      : fixture.status === "final"
        ? "at full time"
        : `at minute ${fixture.minute}`;
  const eventContext = input.last_event
    ? ` The latest recorded event is ${input.last_event.replaceAll("_", " ")}.`
    : " No confirmed event context was supplied for this movement.";
  const alertType = relevant
    ? input.last_event
      ? "momentum_shift"
      : "probability_shift"
    : "stable_market";

  return {
    alert_type: alertType,
    severity: analysis.movement.severity,
    title: relevant
      ? `${fixture.home} vs ${fixture.away}: ${label} probability shift detected`
      : `${fixture.home} vs ${fixture.away}: limited probability movement`,
    summary: relevant
      ? `The ${label} implied probability changed from ${(shift.from * 100).toFixed(2)}% to ${(shift.to * 100).toFixed(2)}% ${observationPoint}.${eventContext}`
      : `Normalized 1X2 probabilities remain comparatively stable ${observationPoint}.${eventContext}`,
    what_changed: `The largest normalized shift was the ${label}, moving from ${(shift.from * 100).toFixed(2)}% to ${(shift.to * 100).toFixed(2)}% (${signed(shift.delta_pp)} percentage points). Total market movement was ${analysis.movement.movement_score_pp.toFixed(2)} percentage points.`,
    why_it_matters: relevant
      ? "The change is large enough to be treated as a meaningful informational signal rather than routine price noise."
      : "The change remains below the relevance threshold, so the available data does not support a stronger interpretation.",
    data_used: [
      "fixture_id",
      "score",
      ...(fixture.status === "scheduled" ? ["kickoff_at"] : ["minute"]),
      "previous_odds",
      "current_odds",
      "normalized_implied_probabilities",
      "movement_score",
      ...(input.last_event ? ["last_event"] : []),
    ],
    confidence: input.last_event ? "high" : relevant ? "medium" : "low",
    safety_note: SAFETY_NOTE,
  };
}

function canonicalizeEvidence(
  candidate: OddsRadarInsightContent,
  deterministic: OddsRadarInsightContent,
  input: GenerateInsightRequest,
): OddsRadarInsightContent {
  return enforceInsightPolicy(
    {
      ...candidate,
      alert_type: deterministic.alert_type,
      severity: deterministic.severity,
      what_changed: deterministic.what_changed,
      data_used: deterministic.data_used,
      safety_note: SAFETY_NOTE,
    },
    input,
  );
}

function withMetadata(
  content: OddsRadarInsightContent,
  metadata: OddsRadarInsight["metadata"],
): OddsRadarInsight {
  return { ...content, metadata };
}

export async function generateInsight(input: GenerateInsightRequest): Promise<OddsRadarInsight> {
  const startedAt = performance.now();
  const deterministic = enforceInsightPolicy(deterministicContent(input), input);
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL ?? "gpt-5.4-mini";

  if (!apiKey) {
    return withMetadata(deterministic, {
      generated_by: "deterministic",
      prompt_version: PROMPT_VERSION,
      model: null,
      fallback_used: true,
      fallback_reason: "OPENAI_API_KEY is not configured",
      latency_ms: Math.round(performance.now() - startedAt),
    });
  }

  try {
    const client = new OpenAI({
      apiKey,
      maxRetries: 1,
      timeout: Number(process.env.OPENAI_TIMEOUT_MS ?? 8000),
    });
    const response = await client.responses.parse({
      model,
      input: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify(
            {
              fixture: input.fixture,
              market: input.market,
              previous_odds: input.previous_odds,
              current_odds: input.current_odds,
              last_event: input.last_event,
              source: input.source,
              analysis: input.analysis,
              required_safety_note: SAFETY_NOTE,
            },
            null,
            2,
          ),
        },
      ],
      text: {
        format: zodTextFormat(OddsRadarInsightContentSchema, "odds_radar_insight"),
      },
    });

    if (!response.output_parsed) {
      throw new Error("The model returned no parsed structured output.");
    }

    const verified = canonicalizeEvidence(response.output_parsed, deterministic, input);
    return withMetadata(verified, {
      generated_by: "openai",
      prompt_version: PROMPT_VERSION,
      model,
      fallback_used: false,
      latency_ms: Math.round(performance.now() - startedAt),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown model provider error";
    return withMetadata(deterministic, {
      generated_by: "deterministic",
      prompt_version: PROMPT_VERSION,
      model,
      fallback_used: true,
      fallback_reason: reason.slice(0, 180),
      latency_ms: Math.round(performance.now() - startedAt),
    });
  }
}
