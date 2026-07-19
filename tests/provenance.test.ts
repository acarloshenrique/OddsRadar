import { describe, expect, it } from "vitest";

import { getMockOdds, getMockScore } from "@/lib/mock-data";
import { mergeScoreAtomically, sourcesAreCompatible } from "@/lib/provenance";

describe("atomic source provenance", () => {
  it("does not combine odds and score from incompatible frames", () => {
    const odds = getMockOdds("fixture_mock_001", undefined, 0);
    const score = getMockScore("fixture_mock_001", undefined, 1);
    if (!odds || !score) throw new Error("Expected replay fixtures.");

    const merged = mergeScoreAtomically(odds, score);

    expect(sourcesAreCompatible(odds.source, score.source)).toBe(false);
    expect(merged.fixture).toEqual(odds.fixture);
    expect(merged.last_event).toBe(odds.last_event);
    expect(merged.source.warning).toContain("provenance differs");
  });

  it("merges a score only when all provenance dimensions match", () => {
    const odds = getMockOdds("fixture_mock_001", undefined, 1);
    const score = getMockScore("fixture_mock_001", undefined, 1);
    if (!odds || !score) throw new Error("Expected replay fixtures.");

    const merged = mergeScoreAtomically(odds, score);

    expect(sourcesAreCompatible(odds.source, score.source)).toBe(true);
    expect(merged.fixture.score).toBe("1-0");
    expect(merged.last_event).toBe("home_goal");
  });
});
