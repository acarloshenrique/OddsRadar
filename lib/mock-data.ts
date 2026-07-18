import type { Fixture, OddsSnapshot, ScoreSnapshot, SourceMetadata } from "@/lib/schemas";
import { DEMO_FIXTURES, getDemoFrame, getDemoScenarioId } from "@/lib/demo-data";

const now = () => new Date().toISOString();

export const MOCK_SCENARIO_WARNING =
  "FIFA finalists and Match 103/104 schedule verified 18 July 2026. Odds and events are an illustrative replay until TxLINE activation is available.";

export function mockSource(
  warning?: string,
  fixtureId?: string,
  frameId?: string,
): SourceMetadata {
  return {
    mode: "mock",
    provider: "Mock",
    fetched_at: now(),
    fallback_used: Boolean(warning),
    warning: warning ?? MOCK_SCENARIO_WARNING,
    data_classification: "illustrative_replay",
    ...(fixtureId ? { scenario_id: getDemoScenarioId(fixtureId) ?? undefined } : {}),
    ...(frameId ? { frame_id: frameId } : {}),
  };
}

export const MOCK_FIXTURES: Fixture[] = DEMO_FIXTURES;

export function getMockFixtures(warning?: string): { data: Fixture[]; source: SourceMetadata } {
  return {
    data: MOCK_FIXTURES,
    source: mockSource(warning),
  };
}

export function getMockOdds(
  fixtureId: string,
  warning?: string,
  frame = 0,
): OddsSnapshot | null {
  const snapshot = getDemoFrame(fixtureId, frame);
  if (!snapshot) return null;

  return {
    fixture: snapshot.fixture,
    market: "1x2",
    previous_odds: snapshot.previous_odds,
    current_odds: snapshot.current_odds,
    last_event: snapshot.last_event,
    source: mockSource(warning, fixtureId, snapshot.id),
  };
}

export function getMockScore(
  fixtureId: string,
  warning?: string,
  frame = 0,
): ScoreSnapshot | null {
  const snapshot = getDemoFrame(fixtureId, frame);
  if (!snapshot) return null;

  return {
    fixture: snapshot.fixture,
    last_event: snapshot.last_event,
    source: mockSource(warning, fixtureId, snapshot.id),
  };
}
