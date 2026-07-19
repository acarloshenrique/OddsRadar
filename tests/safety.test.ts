import { describe, expect, it } from "vitest";

import { calculateMovementAnalysis } from "@/lib/odds";
import type { GenerateInsightRequest, OddsRadarInsightContent } from "@/lib/schemas";
import { containsRestrictedLanguage, enforceInsightPolicy, SAFETY_NOTE } from "@/lib/safety";

const input: GenerateInsightRequest = {
  fixture: {
    id: "fixture_mock_001",
    home: "Brazil",
    away: "Argentina",
    minute: 62,
    score: "1-0",
    status: "live",
  },
  market: "1x2",
  previous_odds: { home: 2.1, draw: 3.2, away: 3.6 },
  current_odds: { home: 1.45, draw: 5.2, away: 7.8 },
  last_event: "home_goal",
  source: {
    mode: "mock",
    provider: "Mock",
    fetched_at: "2026-07-15T12:00:00.000Z",
    fallback_used: false,
  },
  analysis: calculateMovementAnalysis(
    { home: 2.1, draw: 3.2, away: 3.6 },
    { home: 1.45, draw: 5.2, away: 7.8 },
  ),
};

const safeCandidate: OddsRadarInsightContent = {
  alert_type: "momentum_shift",
  severity: "critical",
  title: "Brazil's implied probability increased",
  summary: "The home-side probability moved after the recorded goal.",
  what_changed: "Home probability rose by 23.62 percentage points.",
  why_it_matters: "The movement exceeds the informational relevance threshold.",
  data_used: ["score", "minute", "odds"],
  confidence: "high",
  safety_note: "placeholder",
};

describe("insight policy", () => {
  it("forces the canonical safety note", () => {
    expect(enforceInsightPolicy(safeCandidate, input).safety_note).toBe(SAFETY_NOTE);
  });

  it("blocks action-oriented language", () => {
    expect(containsRestrictedLanguage("You should place a bet now.")).toBe(true);
    expect(() =>
      enforceInsightPolicy({ ...safeCandidate, summary: "Place a bet now." }, input),
    ).toThrow(/policy_blocked/);
  });
  it.each([
    "Bet on the home team.",
    "You should bet on the draw.",
    "Stake 10 on this outcome.",
    "Cash out now.",
    "Enter this trade.",
    "Exit the position.",
    "I recommend betting on the away team.",
    "This is a guaranteed profit.",
    "Voc\u00ea deve apostar no time da casa.",
    "Fa\u00e7a cash out agora.",
  ])("blocks expanded recommendation language: %s", (text) => {
    expect(containsRestrictedLanguage(text)).toBe(true);
  });


  it("allows informational market language", () => {
    expect(containsRestrictedLanguage("The stake level is historical context.")).toBe(false);
    expect(containsRestrictedLanguage("No outcome is guaranteed.")).toBe(false);
    expect(containsRestrictedLanguage("This is not guaranteed profit.")).toBe(false);
    expect(containsRestrictedLanguage("The report describes value bet and green terminology.")).toBe(false);
    expect(containsRestrictedLanguage("Analysts compare buy and sell activity.")).toBe(false);
    expect(containsRestrictedLanguage("A relevant probability movement was detected.")).toBe(false);
  });
});
