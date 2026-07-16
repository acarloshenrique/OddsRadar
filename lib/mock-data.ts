import type { Fixture, OddsSnapshot, ScoreSnapshot, SourceMetadata } from "@/lib/schemas";

const now = () => new Date().toISOString();

export const MOCK_SCENARIO_WARNING =
  "Official FIFA Match 103/104 schedule, verified 15 July 2026. The Match 102 winner/runner-up is pending; all odds are illustrative until TxLINE live mode is configured.";

export function mockSource(warning?: string): SourceMetadata {
  return {
    mode: "mock",
    provider: "Mock",
    fetched_at: now(),
    fallback_used: Boolean(warning),
    warning: warning ?? MOCK_SCENARIO_WARNING,
  };
}

export const MOCK_FIXTURES: Fixture[] = [
  {
    id: "fixture_mock_001",
    home: "Spain",
    away: "Winner: Argentina vs England",
    minute: 0,
    score: "0-0",
    status: "scheduled",
    competition: "World Cup 2026 - Final (Match 104)",
    kickoff_at: "2026-07-19T19:00:00.000Z",
  },
  {
    id: "fixture_mock_002",
    home: "France",
    away: "Loser: Argentina vs England",
    minute: 0,
    score: "0-0",
    status: "scheduled",
    competition: "World Cup 2026 - Third Place (Match 103)",
    kickoff_at: "2026-07-18T21:00:00.000Z",
  },
];

const MOCK_ODDS: Record<string, Omit<OddsSnapshot, "source">> = {
  fixture_mock_001: {
    fixture: MOCK_FIXTURES[0],
    market: "1x2",
    previous_odds: { home: 1.95, draw: 3.25, away: 4.1 },
    current_odds: { home: 1.88, draw: 3.3, away: 4.35 },
    last_event: null,
  },
  fixture_mock_002: {
    fixture: MOCK_FIXTURES[1],
    market: "1x2",
    previous_odds: { home: 2.2, draw: 3.45, away: 3.1 },
    current_odds: { home: 2.35, draw: 3.55, away: 2.88 },
    last_event: null,
  },
};

export function getMockFixtures(warning?: string): { data: Fixture[]; source: SourceMetadata } {
  return {
    data: MOCK_FIXTURES,
    source: mockSource(warning),
  };
}

export function getMockOdds(fixtureId: string, warning?: string): OddsSnapshot | null {
  const snapshot = MOCK_ODDS[fixtureId];
  if (!snapshot) return null;

  return {
    ...snapshot,
    source: mockSource(warning),
  };
}

export function getMockScore(fixtureId: string, warning?: string): ScoreSnapshot | null {
  const snapshot = MOCK_ODDS[fixtureId];
  if (!snapshot) return null;

  return {
    fixture: snapshot.fixture,
    last_event: snapshot.last_event,
    source: mockSource(warning),
  };
}
