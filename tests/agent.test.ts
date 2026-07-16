import { afterEach, describe, expect, it } from "vitest";

import { generateInsight } from "@/lib/agent";
import { calculateMovementAnalysis } from "@/lib/odds";
import type { GenerateInsightRequest } from "@/lib/schemas";
import { SAFETY_NOTE } from "@/lib/safety";

const originalKey = process.env.OPENAI_API_KEY;

afterEach(() => {
  if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = originalKey;
});

describe("OddsRadar Agent fallback", () => {
  it("returns a complete deterministic insight without credentials", async () => {
    delete process.env.OPENAI_API_KEY;
    const request: GenerateInsightRequest = {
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

    const result = await generateInsight(request);

    expect(result.metadata.generated_by).toBe("deterministic");
    expect(result.metadata.fallback_used).toBe(true);
    expect(result.severity).toBe("critical");
    expect(result.what_changed).toContain("23.62");
    expect(result.safety_note).toBe(SAFETY_NOTE);
  });
});
