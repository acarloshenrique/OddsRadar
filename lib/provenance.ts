import type { OddsSnapshot, ScoreSnapshot, SourceMetadata } from "@/lib/schemas";

const PROVENANCE_KEYS = [
  "mode",
  "provider",
  "fallback_used",
  "network",
  "scenario_id",
  "frame_id",
] as const;

type ProvenanceKey = (typeof PROVENANCE_KEYS)[number];

function metadataValue(source: SourceMetadata, key: ProvenanceKey): unknown {
  return source[key];
}

export function sourcesAreCompatible(
  left: SourceMetadata,
  right: SourceMetadata,
): boolean {
  return PROVENANCE_KEYS.every((key) => metadataValue(left, key) === metadataValue(right, key));
}

export function mergeScoreAtomically(
  odds: OddsSnapshot,
  score: ScoreSnapshot,
): OddsSnapshot {
  if (sourcesAreCompatible(odds.source, score.source)) {
    return {
      ...odds,
      fixture: score.fixture,
      last_event: score.last_event ?? odds.last_event,
    };
  }

  const warning = [
    odds.source.warning,
    "Score snapshot was not combined because its provenance differs from the canonical odds snapshot.",
  ]
    .filter(Boolean)
    .join(" ")
    .slice(0, 500);
  return {
    ...odds,
    source: { ...odds.source, warning },
  };
}
