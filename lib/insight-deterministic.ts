import type {
  GenerateInsightRequest,
  OddsRadarInsight,
  OddsRadarInsightContent,
  Outcome,
} from "@/lib/schemas";
import { enforceInsightPolicy, SAFETY_NOTE } from "@/lib/safety";

export const PROMPT_VERSION = "oddsradar-agent-v1" as const;

function outcomeLabel(outcome: Outcome, fixture: GenerateInsightRequest["fixture"]): string {
  switch (outcome) {
    case "home":
      return `${fixture.home} win`;
    case "draw":
      return "draw";
    case "away":
      return `${fixture.away} win`;
  }
}

function signed(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}`;
}

const NON_INFORMATIVE_EVENTS = new Set([
  "comment", "connected", "disconnected", "status", "standby", "suspend",
  "coverage_update", "jersey", "venue", "weather", "players_warming_up",
  "players_on_the_pitch", "players_on_the_pitch_adjustment", "lineup", "lineups",
  "clock_adjustment", "kickoff_team", "coin_toss", "player_stats_adjustment",
  "action_amend", "action_discarded", "possible",
]);

function informativeEvent(action: string | null | undefined): string | null {
  if (!action) return null;
  const key = action.trim().toLowerCase();
  if (!key || NON_INFORMATIVE_EVENTS.has(key)) return null;
  return key;
}

export function deterministicInsightContent(input: GenerateInsightRequest): OddsRadarInsightContent {
  const { fixture, analysis } = input;
  const shift = analysis.movement.largest_shift;
  const label = outcomeLabel(shift.outcome, fixture);
  const relevant = analysis.movement.severity !== "low";
  const observationPoint =
    fixture.status === "scheduled"
      ? "before kickoff"
      : fixture.status === "final"
        ? "at full time"
        : `at minute ${fixture.minute}`;
  const event = informativeEvent(input.last_event);
  const eventContext = event ? ` The latest match event was ${event.replaceAll("_", " ")}.` : "";
  const alertType = relevant
    ? event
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
      : `Normalized probabilities for ${fixture.home}, draw, and ${fixture.away} remain comparatively stable ${observationPoint}.${eventContext}`,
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
      ...(event ? ["last_event"] : []),
    ],
    confidence: event ? "high" : relevant ? "medium" : "low",
    safety_note: SAFETY_NOTE,
  };
}

export function deterministicInsight(input: GenerateInsightRequest, latencyMs = 0): OddsRadarInsight {
  const content = enforceInsightPolicy(deterministicInsightContent(input), input);
  return {
    ...content,
    metadata: {
      generated_by: "deterministic",
      prompt_version: PROMPT_VERSION,
      model: null,
      fallback_used: false,
      latency_ms: latencyMs,
    },
  };
}

export function insightSignature(input: GenerateInsightRequest): string {
  return JSON.stringify([
    input.fixture.id,
    input.fixture.status,
    input.fixture.minute,
    input.fixture.score,
    input.previous_odds,
    input.current_odds,
    input.last_event,
    input.analysis.movement.movement_score_pp,
    input.analysis.movement.largest_shift.outcome,
    input.analysis.movement.largest_shift.delta_pp,
  ]);
}
