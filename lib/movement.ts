import type { MovementAnalysis, MovementResult, Severity } from "@/lib/schemas";

export const MOVEMENT_THRESHOLDS_PP = {
  low: 3,
  moderate: 8,
  high: 15,
} as const;

export function classifyMovement(movementScorePp: number): Severity {
  if (!Number.isFinite(movementScorePp) || movementScorePp < 0) {
    throw new RangeError("Movement score must be a finite, non-negative value.");
  }

  if (movementScorePp < MOVEMENT_THRESHOLDS_PP.low) return "low";
  if (movementScorePp < MOVEMENT_THRESHOLDS_PP.moderate) return "moderate";
  if (movementScorePp < MOVEMENT_THRESHOLDS_PP.high) return "high";
  return "critical";
}

export function detectMovement(analysis: MovementAnalysis): MovementResult {
  return {
    ...analysis.movement,
    severity: classifyMovement(analysis.movement.movement_score_pp),
  };
}

export function isRelevantMovement(movement: MovementResult): boolean {
  return movement.severity !== "low";
}
