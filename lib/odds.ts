import type {
  DecimalOdds,
  MovementAnalysis,
  Outcome,
  ProbabilityCalculation,
  ProbabilitySet,
} from "@/lib/schemas";

const OUTCOMES: Outcome[] = ["home", "draw", "away"];

function round(value: number, digits = 6): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function impliedProbability(decimalOdd: number): number {
  if (!Number.isFinite(decimalOdd) || decimalOdd <= 0) {
    throw new RangeError("Decimal odds must be a finite number greater than zero.");
  }

  return 1 / decimalOdd;
}

function probabilityValue(decimal: number) {
  return {
    decimal: round(decimal),
    percent: round(decimal * 100, 2),
  };
}

export function calculateMarketProbabilities(odds: DecimalOdds): ProbabilityCalculation {
  const rawDecimals = {
    home: impliedProbability(odds.home),
    draw: impliedProbability(odds.draw),
    away: impliedProbability(odds.away),
  };
  const total = rawDecimals.home + rawDecimals.draw + rawDecimals.away;

  const raw: ProbabilitySet = {
    home: probabilityValue(rawDecimals.home),
    draw: probabilityValue(rawDecimals.draw),
    away: probabilityValue(rawDecimals.away),
  };
  const normalized: ProbabilitySet = {
    home: probabilityValue(rawDecimals.home / total),
    draw: probabilityValue(rawDecimals.draw / total),
    away: probabilityValue(rawDecimals.away / total),
  };

  return {
    raw,
    normalized,
    overround: {
      decimal: round(total - 1),
      percent: round((total - 1) * 100, 2),
    },
  };
}

export function calculateMovementAnalysis(
  previousOdds: DecimalOdds,
  currentOdds: DecimalOdds,
): MovementAnalysis {
  const previous = calculateMarketProbabilities(previousOdds);
  const current = calculateMarketProbabilities(currentOdds);

  const deltaValues = OUTCOMES.map((outcome) => ({
    outcome,
    from: previous.normalized[outcome].decimal,
    to: current.normalized[outcome].decimal,
    delta: current.normalized[outcome].decimal - previous.normalized[outcome].decimal,
  }));

  const deltas = {
    home: {
      decimal: round(deltaValues[0].delta),
      percent_points: round(deltaValues[0].delta * 100, 2),
    },
    draw: {
      decimal: round(deltaValues[1].delta),
      percent_points: round(deltaValues[1].delta * 100, 2),
    },
    away: {
      decimal: round(deltaValues[2].delta),
      percent_points: round(deltaValues[2].delta * 100, 2),
    },
  };

  const movementScore = deltaValues.reduce((sum, item) => sum + Math.abs(item.delta), 0);
  const movementScorePp = movementScore * 100;
  const largest = deltaValues.reduce((currentLargest, item) =>
    Math.abs(item.delta) > Math.abs(currentLargest.delta) ? item : currentLargest,
  );

  return {
    calculation_version: "odds-engine-v1",
    previous,
    current,
    deltas,
    movement: {
      movement_score: round(movementScore),
      movement_score_pp: round(movementScorePp, 2),
      severity:
        movementScorePp < 3
          ? "low"
          : movementScorePp < 8
            ? "moderate"
            : movementScorePp < 15
              ? "high"
              : "critical",
      largest_shift: {
        outcome: largest.outcome,
        from: round(largest.from),
        to: round(largest.to),
        delta: round(largest.delta),
        delta_pp: round(largest.delta * 100, 2),
      },
    },
  };
}
