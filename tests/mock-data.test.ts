import { describe, expect, it } from "vitest";

import { getMockFixtures, getMockOdds } from "@/lib/mock-data";
import { calculateMovementAnalysis } from "@/lib/odds";

describe("World Cup 2026 finals weekend profile", () => {
  it("contains only the official final and third-place fixture slots", () => {
    const result = getMockFixtures();

    expect(result.data).toHaveLength(2);
    expect(result.data.map((fixture) => fixture.competition)).toEqual([
      "World Cup 2026 - Final (Match 104)",
      "World Cup 2026 - Third Place (Match 103)",
    ]);
    expect(result.data.map((fixture) => fixture.kickoff_at)).toEqual([
      "2026-07-19T19:00:00.000Z",
      "2026-07-18T21:00:00.000Z",
    ]);
    expect(result.source.fallback_used).toBe(false);
    expect(result.source.warning).toContain("all odds are illustrative");
  });

  it.each(["fixture_mock_001", "fixture_mock_002"])(
    "provides an analyzable odds movement for %s",
    (fixtureId) => {
      const snapshot = getMockOdds(fixtureId);
      expect(snapshot).not.toBeNull();
      if (!snapshot) return;

      const analysis = calculateMovementAnalysis(
        snapshot.previous_odds,
        snapshot.current_odds,
      );
      expect(analysis.movement.movement_score_pp).toBeGreaterThan(0);
      expect(snapshot.last_event).toBeNull();
    },
  );
});
