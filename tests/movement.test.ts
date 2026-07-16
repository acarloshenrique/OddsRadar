import { describe, expect, it } from "vitest";

import { classifyMovement } from "@/lib/movement";

describe("movement severity thresholds", () => {
  it.each([
    [0, "low"],
    [2.999, "low"],
    [3, "moderate"],
    [7.999, "moderate"],
    [8, "high"],
    [14.999, "high"],
    [15, "critical"],
    [48, "critical"],
  ] as const)("classifies %s p.p. as %s", (score, expected) => {
    expect(classifyMovement(score)).toBe(expected);
  });

  it("rejects negative scores", () => {
    expect(() => classifyMovement(-1)).toThrow(RangeError);
  });
});
