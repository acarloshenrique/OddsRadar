import { describe, expect, it } from "vitest";

import { canonicalizeModelInsight } from "@/lib/agent";
import { calculateMovementAnalysis } from "@/lib/odds";
import type { GenerateInsightRequest, OddsRadarInsightContent } from "@/lib/schemas";
import { SAFETY_NOTE } from "@/lib/safety";

const input: GenerateInsightRequest = {
  fixture: {
    id: "fixture_mock_001",
    home: "Spain",
    away: "Argentina",
    minute: 79,
    score: "1-1",
    status: "live",
    competition: "World Cup 2026",
  },
  market: "1x2",
  previous_odds: { home: 2.3, draw: 2.55, away: 3.35 },
  current_odds: { home: 2.02, draw: 2.9, away: 3.9 },
  last_event: "home_pressure",
  source: {
    mode: "mock",
    provider: "Mock",
    fetched_at: "2026-07-18T12:00:00.000Z",
    fallback_used: false,
    data_classification: "illustrative_replay",
  },
  analysis: calculateMovementAnalysis(
    { home: 2.3, draw: 2.55, away: 3.35 },
    { home: 2.02, draw: 2.9, away: 3.9 },
  ),
};

const deterministic: OddsRadarInsightContent = {
  alert_type: "probability_shift",
  severity: input.analysis.movement.severity,
  title: "Spain vs Argentina: home win probability shift detected",
  summary: "The home win implied probability changed during the observed frame.",
  what_changed: "The canonical calculation found the largest normalized shift.",
  why_it_matters: "The movement exceeds the informational relevance threshold.",
  data_used: ["fixture_id", "current_odds", "previous_odds"],
  confidence: "high",
  safety_note: SAFETY_NOTE,
};

describe("model insight canonicalization", () => {
  it("prevents the model from changing title, facts, severity, or confidence", () => {
    const candidate: OddsRadarInsightContent = {
      ...deterministic,
      alert_type: "stable_market",
      severity: "low",
      title: "Manipulated title with ninety-nine percent confidence",
      summary: "A qualitative reframing of the observed market drift.",
      what_changed: "Manipulated evidence.",
      data_used: ["invented_data"],
      confidence: "low",
      why_it_matters: "This remains an informational market observation.",
    };

    const result = canonicalizeModelInsight(candidate, deterministic, input);

    // Só a narrativa (summary + why_it_matters) do modelo é aceita; title, fatos,
    // severity e confidence permanecem determinísticos.
    expect(result).toEqual({
      ...deterministic,
      summary: candidate.summary,
      why_it_matters: candidate.why_it_matters,
    });
  });

  it("rejects an event not supplied by the home-pressure frame", () => {
    expect(() => canonicalizeModelInsight(
      { ...deterministic, why_it_matters: "A goal changed the match context." },
      deterministic,
      input,
    )).toThrow(/unsupported match event/);
  });

  it("rejects new numbers introduced by the model narrative", () => {
    expect(() => canonicalizeModelInsight(
      { ...deterministic, why_it_matters: "This creates a 99% certainty." },
      deterministic,
      input,
    )).toThrow(/numeric claim/);
  });
});
