import { describe, expect, it } from "vitest";

import { getMockFixtures, getMockOdds } from "@/lib/mock-data";
import { calculateMovementAnalysis } from "@/lib/odds";

describe("World Cup 2026 finals weekend profile", () => {
  it("contains the verified finalists, third-place teams, and official slots", () => {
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
    expect(result.data.map(({ home, away }) => [home, away])).toEqual([
      ["Spain", "Argentina"],
      ["France", "England"],
    ]);
    expect(result.source.fallback_used).toBe(false);
    expect(result.source.data_classification).toBe("illustrative_replay");
    expect(result.source.warning).toContain("verified 18 July 2026");
  });

  it.each(["fixture_mock_001", "fixture_mock_002"])(
    "provides a reproducible, high-signal goal frame for %s",
    (fixtureId) => {
      const baseline = getMockOdds(fixtureId, undefined, 0);
      const snapshot = getMockOdds(fixtureId, undefined, 1);
      expect(baseline).not.toBeNull();
      expect(snapshot).not.toBeNull();
      if (!snapshot) return;

      const analysis = calculateMovementAnalysis(
        snapshot.previous_odds,
        snapshot.current_odds,
      );
      expect(analysis.movement.severity).toBe("critical");
      expect(analysis.movement.movement_score_pp).toBeGreaterThan(15);
      expect(snapshot.fixture.status).toBe("live");
      expect(snapshot.last_event).toMatch(/goal/);
      expect(snapshot.source.scenario_id).toMatch(/replay-v1/);
      expect(snapshot.source.frame_id).toBeTruthy();
      expect(baseline?.last_event).toBeNull();
    },
  );

  it("clamps an out-of-range replay frame to the closing signal", () => {
    const snapshot = getMockOdds("fixture_mock_001", undefined, 99);

    expect(snapshot?.source.frame_id).toBe("late-pressure");
    expect(snapshot?.fixture.minute).toBe(79);
  });
});
