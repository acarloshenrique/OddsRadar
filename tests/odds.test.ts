import { describe, expect, it } from "vitest";

import { calculateMarketProbabilities, calculateMovementAnalysis, impliedProbability } from "@/lib/odds";

describe("implied probability engine", () => {
  it("calculates simple implied probability", () => {
    expect(impliedProbability(2)).toBe(0.5);
    expect(impliedProbability(4)).toBe(0.25);
  });

  it("rejects invalid decimal odds", () => {
    expect(() => impliedProbability(0)).toThrow(RangeError);
    expect(() => impliedProbability(Number.NaN)).toThrow(RangeError);
  });

  it("normalizes a 1X2 market and reports the overround", () => {
    const result = calculateMarketProbabilities({ home: 2.1, draw: 3.2, away: 3.6 });

    expect(result.raw.home.decimal).toBeCloseTo(1 / 2.1, 5);
    expect(result.normalized.home.percent).toBeCloseTo(44.65, 2);
    expect(result.normalized.draw.percent).toBeCloseTo(29.3, 2);
    expect(result.normalized.away.percent).toBeCloseTo(26.05, 2);
    expect(
      result.normalized.home.percent + result.normalized.draw.percent + result.normalized.away.percent,
    ).toBeCloseTo(100, 1);
    expect(result.overround.percent).toBeCloseTo(6.65, 2);
  });

  it("calculates the required mock movement as critical", () => {
    const result = calculateMovementAnalysis(
      { home: 2.1, draw: 3.2, away: 3.6 },
      { home: 1.45, draw: 5.2, away: 7.8 },
    );

    expect(result.current.normalized.home.percent).toBeCloseTo(68.27, 2);
    expect(result.movement.largest_shift.outcome).toBe("home");
    expect(result.movement.largest_shift.delta_pp).toBeCloseTo(23.62, 2);
    expect(result.movement.movement_score_pp).toBeCloseTo(47.24, 1);
    expect(result.movement.severity).toBe("critical");
  });
});
