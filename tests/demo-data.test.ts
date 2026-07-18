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
      expect(scenario?.frames).toHaveLength(4);
      expect(scenario?.disclaimer).toContain("Illustrative event replay");
      expect(getDemoScenarioId(fixture.id)).toBe(scenario?.id);
    }
  });

  it.each(["fixture_mock_001", "fixture_mock_002"])(
    "moves from a scheduled baseline into a live scenario for %s",
    (fixtureId) => {
      const baseline = getDemoFrame(fixtureId, 0);
      const goal = getDemoFrame(fixtureId, 1);
      const closing = getDemoFrame(fixtureId, 3);

      expect(baseline?.fixture.status).toBe("scheduled");
      expect(baseline?.fixture.score).toBe("0-0");
      expect(goal?.fixture.status).toBe("live");
      expect(goal?.last_event).toMatch(/goal/);
      expect(closing?.fixture.minute).toBeGreaterThan(75);
    },
  );

  it("clamps invalid numeric frame indexes and rejects unknown fixtures", () => {
    expect(getDemoFrame("fixture_mock_001", -10)?.id).toBe("opening-baseline");
    expect(getDemoFrame("fixture_mock_001", 500)?.id).toBe("late-pressure");
    expect(getDemoFrame("fixture_mock_001", Number.NaN)?.id).toBe("opening-baseline");
    expect(getDemoFrame("unknown", 0)).toBeNull();
    expect(getDemoScenario("unknown")).toBeNull();
  });
});
