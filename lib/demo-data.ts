import type { DecimalOdds, DemoScenario, Fixture } from "@/lib/schemas";
import { DemoScenarioSchema } from "@/lib/schemas";

export type DemoFrameData = {
  id: string;
  label: string;
  clock: string;
  narrative: string;
  fixture: Fixture;
  previous_odds: DecimalOdds;
  current_odds: DecimalOdds;
  last_event: string | null;
};

type DemoScenarioData = {
  id: string;
  fixture_id: string;
  title: string;
  disclaimer: string;
  frames: DemoFrameData[];
};

const finalFixture: Fixture = {
  id: "fixture_mock_001",
  home: "Spain",
  away: "Argentina",
  minute: 0,
  score: "0-0",
  status: "scheduled",
  competition: "World Cup 2026 - Final (Match 104)",
  kickoff_at: "2026-07-19T19:00:00.000Z",
};

const thirdPlaceFixture: Fixture = {
  id: "fixture_mock_002",
  home: "France",
  away: "England",
  minute: 0,
  score: "0-0",
  status: "scheduled",
  competition: "World Cup 2026 - Third Place (Match 103)",
  kickoff_at: "2026-07-18T21:00:00.000Z",
};

function fixtureState(
  base: Fixture,
  minute: number,
  score: string,
  status: Fixture["status"] = "live",
): Fixture {
  return { ...base, minute, score, status };
}

export const DEMO_FIXTURES: Fixture[] = [finalFixture, thirdPlaceFixture];

const scenarios: Record<string, DemoScenarioData> = {
  [finalFixture.id]: {
    id: "world-cup-final-signal-replay-v1",
    fixture_id: finalFixture.id,
    title: "Final signal replay: Spain vs Argentina",
    disclaimer:
      "Illustrative event replay for product evaluation. It is not a record or prediction of the real match.",
    frames: [
      {
        id: "opening-baseline",
        label: "Opening baseline",
        clock: "T-90",
        narrative: "A balanced pre-match market establishes the deterministic baseline.",
        fixture: finalFixture,
        previous_odds: { home: 2.52, draw: 3.2, away: 2.78 },
        current_odds: { home: 2.48, draw: 3.18, away: 2.84 },
        last_event: null,
      },
      {
        id: "spain-opener",
        label: "Spain opener",
        clock: "18 min",
        narrative: "An illustrative Spain goal compresses the home price and triggers a critical alert.",
        fixture: fixtureState(finalFixture, 18, "1-0"),
        previous_odds: { home: 2.48, draw: 3.18, away: 2.84 },
        current_odds: { home: 1.62, draw: 3.95, away: 5.9 },
        last_event: "home_goal",
      },
      {
        id: "argentina-equalizer",
        label: "Argentina equalizer",
        clock: "57 min",
        narrative: "An illustrative equalizer resets the market and shifts probability back to Argentina.",
        fixture: fixtureState(finalFixture, 57, "1-1"),
        previous_odds: { home: 1.62, draw: 3.95, away: 5.9 },
        current_odds: { home: 2.3, draw: 2.55, away: 3.35 },
        last_event: "away_goal",
      },
      {
        id: "late-pressure",
        label: "Late pressure",
        clock: "79 min",
        narrative: "Sustained illustrative pressure moves the market without inventing a goal.",
        fixture: fixtureState(finalFixture, 79, "1-1"),
        previous_odds: { home: 2.3, draw: 2.55, away: 3.35 },
        current_odds: { home: 2.02, draw: 2.9, away: 3.9 },
        last_event: "home_pressure",
      },
    ],
  },
  [thirdPlaceFixture.id]: {
    id: "world-cup-third-place-signal-replay-v1",
    fixture_id: thirdPlaceFixture.id,
    title: "Third-place signal replay: France vs England",
    disclaimer:
      "Illustrative event replay for product evaluation. It is not a record or prediction of the real match.",
    frames: [
      {
        id: "opening-baseline",
        label: "Opening baseline",
        clock: "T-60",
        narrative: "The replay starts from a near-balanced bronze-match market.",
        fixture: thirdPlaceFixture,
        previous_odds: { home: 2.2, draw: 3.45, away: 3.1 },
        current_odds: { home: 2.18, draw: 3.42, away: 3.16 },
        last_event: null,
      },
      {
        id: "england-opener",
        label: "England opener",
        clock: "23 min",
        narrative: "An illustrative England goal causes the away probability to surge.",
        fixture: fixtureState(thirdPlaceFixture, 23, "0-1"),
        previous_odds: { home: 2.18, draw: 3.42, away: 3.16 },
        current_odds: { home: 4.6, draw: 3.75, away: 1.72 },
        last_event: "away_goal",
      },
      {
        id: "france-equalizer",
        label: "France equalizer",
        clock: "52 min",
        narrative: "An illustrative France equalizer restores a competitive market.",
        fixture: fixtureState(thirdPlaceFixture, 52, "1-1"),
        previous_odds: { home: 4.6, draw: 3.75, away: 1.72 },
        current_odds: { home: 2.55, draw: 2.72, away: 3.05 },
        last_event: "home_goal",
      },
      {
        id: "closing-signal",
        label: "Closing signal",
        clock: "84 min",
        narrative: "A late illustrative signal favors France while the score remains level.",
        fixture: fixtureState(thirdPlaceFixture, 84, "1-1"),
        previous_odds: { home: 2.55, draw: 2.72, away: 3.05 },
        current_odds: { home: 2.12, draw: 3.05, away: 3.62 },
        last_event: "home_pressure",
      },
    ],
  },
};

export function getDemoScenario(fixtureId: string): DemoScenario | null {
  const scenario = scenarios[fixtureId];
  if (!scenario) return null;
  return DemoScenarioSchema.parse({
    id: scenario.id,
    fixture_id: scenario.fixture_id,
    title: scenario.title,
    disclaimer: scenario.disclaimer,
    frames: scenario.frames.map(({ id, label, clock, narrative }) => ({
      id,
      label,
      clock,
      narrative,
    })),
  });
}

export function getDemoFrame(fixtureId: string, requestedFrame = 0): DemoFrameData | null {
  const scenario = scenarios[fixtureId];
  if (!scenario) return null;
  const safeFrame = Number.isInteger(requestedFrame)
    ? Math.max(0, Math.min(requestedFrame, scenario.frames.length - 1))
    : 0;
  return scenario.frames[safeFrame] ?? null;
}

export function getDemoScenarioId(fixtureId: string): string | null {
  return scenarios[fixtureId]?.id ?? null;
}
