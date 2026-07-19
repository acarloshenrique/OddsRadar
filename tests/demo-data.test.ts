import { describe, expect, it } from "vitest";

import {
  DEMO_FIXTURES,
  getDemoFrame,
  getDemoScenario,
  getDemoScenarioId,
} from "@/lib/demo-data";
import { DemoScenarioSchema } from "@/lib/schemas";

describe("deterministic hackathon replay", () => {
  it("publishes two typed, explicitly illustrative scenarios", () => {
    expect(DEMO_FIXTURES).toHaveLength(2);

    for (const fixture of DEMO_FIXTURES) {
      const scenario = getDemoScenario(fixture.id);

      expect(scenario).not.toBeNull();
      expect(() => DemoScenarioSchema.parse(scenario)).not.toThrow();
      expect(scenario?.frames.length).toBeGreaterThanOrEqual(4);
      expect(scenario?.disclaimer).toContain("Illustrative event replay");
      expect(getDemoScenarioId(fixture.id)).toBe(scenario?.id);
    }
  });

  it.each(["fixture_mock_001", "fixture_mock_002"])(
    "moves from a scheduled baseline into a live scenario for %s",
    (fixtureId) => {
      const scenario = getDemoScenario(fixtureId);
      const frames = scenario?.frames.map((_, index) => getDemoFrame(fixtureId, index)) ?? [];
      const baseline = frames[0];
      const goal = frames.find((frame) => frame?.last_event?.includes("goal"));
      const closing = frames.at(-1);

      expect(baseline?.fixture.status).toBe("scheduled");
      expect(baseline?.fixture.score).toBe("0-0");
      expect(goal?.fixture.status).toBe("live");
      expect(goal?.last_event).toMatch(/goal/);
      expect(closing?.fixture.minute).toBeGreaterThan(75);
    },
  );

  it("keeps unsupported events out of home-pressure text", () => {
    const fixtureId = "fixture_mock_001";
    const scenario = getDemoScenario(fixtureId);
    const pressureIndex = scenario?.frames.findIndex(
      (_, index) => getDemoFrame(fixtureId, index)?.last_event === "home_pressure",
    ) ?? -1;
    const frame = getDemoFrame(fixtureId, pressureIndex);
    const descriptor = scenario?.frames[pressureIndex];

    expect(pressureIndex).toBeGreaterThanOrEqual(0);
    expect(descriptor?.id).toBe(frame?.id);
    const returnedText = JSON.stringify({ frame, descriptor });
    expect(returnedText).not.toMatch(/\b(?:goal|penalty|var|red card|yellow card|card)\b/iu);
  });

  it("clamps invalid numeric frame indexes and rejects unknown fixtures", () => {
    expect(getDemoFrame("fixture_mock_001", -10)?.id).toBe("opening-baseline");
    const finalFrame = getDemoScenario("fixture_mock_001")?.frames.at(-1)?.id;
    expect(getDemoFrame("fixture_mock_001", 500)?.id).toBe(finalFrame);
    expect(getDemoFrame("fixture_mock_001", Number.NaN)?.id).toBe("opening-baseline");
    expect(getDemoFrame("unknown", 0)).toBeNull();
    expect(getDemoScenario("unknown")).toBeNull();
  });
});
