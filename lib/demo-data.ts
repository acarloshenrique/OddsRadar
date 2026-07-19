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

const scenarioAliases: Record<string, string> = {
  // Fixture real observada no feed TxLINE em 18 Jul 2026.
  "18257865": thirdPlaceFixture.id,
};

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
        narrative: "Sustained illustrative pressure coincides with the observed market movement.",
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
        clock: "11 min",
        narrative: "An illustrative England goal causes the away probability to surge.",
        fixture: fixtureState(thirdPlaceFixture, 11, "0-1"),
        previous_odds: { home: 2.18, draw: 3.42, away: 3.16 },
        current_odds: { home: 4.6, draw: 3.75, away: 1.72 },
        last_event: "away_goal",
      },
      {
        id: "england-second",
        label: "England second",
        clock: "24 min",
        narrative: "A second England goal pushes the market into a strongly away-favored state.",
        fixture: fixtureState(thirdPlaceFixture, 24, "0-2"),
        previous_odds: { home: 4.6, draw: 3.75, away: 1.72 },
        current_odds: { home: 9.2, draw: 4.95, away: 1.22 },
        last_event: "away_goal",
      },
      {
        id: "england-third",
        label: "England third",
        clock: "33 min",
        narrative: "England extend the lead again and the market moves close to a one-sided away outcome.",
        fixture: fixtureState(thirdPlaceFixture, 33, "0-3"),
        previous_odds: { home: 9.2, draw: 4.95, away: 1.22 },
        current_odds: { home: 18.4, draw: 6.8, away: 1.08 },
        last_event: "away_goal",
      },
      {
        id: "england-fourth",
        label: "England fourth",
        clock: "45+1 min",
        narrative: "A fourth England goal before the break drives the away win line into extreme territory.",
        fixture: fixtureState(thirdPlaceFixture, 46, "0-4"),
        previous_odds: { home: 18.4, draw: 6.8, away: 1.08 },
        current_odds: { home: 55.0, draw: 16.5, away: 1.01 },
        last_event: "away_goal",
      },
      {
        id: "france-first",
        label: "France first",
        clock: "52 min",
        narrative: "France pull one back and the market opens slightly, though England remain overwhelming favorites.",
        fixture: fixtureState(thirdPlaceFixture, 52, "1-4"),
        previous_odds: { home: 55.0, draw: 16.5, away: 1.01 },
        current_odds: { home: 21.0, draw: 10.8, away: 1.05 },
        last_event: "home_goal",
      },
      {
        id: "france-second",
        label: "France second",
        clock: "60 min",
        narrative: "A second France goal creates the first real comeback signal of the replay.",
        fixture: fixtureState(thirdPlaceFixture, 60, "2-4"),
        previous_odds: { home: 21.0, draw: 10.8, away: 1.05 },
        current_odds: { home: 8.6, draw: 6.1, away: 1.19 },
        last_event: "home_goal",
      },
      {
        id: "france-third",
        label: "France third",
        clock: "68 min",
        narrative: "France close to within one goal and the market becomes sharply more volatile.",
        fixture: fixtureState(thirdPlaceFixture, 68, "3-4"),
        previous_odds: { home: 8.6, draw: 6.1, away: 1.19 },
        current_odds: { home: 3.9, draw: 4.05, away: 1.83 },
        last_event: "home_goal",
      },
      {
        id: "england-fifth",
        label: "England fifth",
        clock: "78 min",
        narrative: "England answer immediately, restoring a wider cushion and a strong away edge.",
        fixture: fixtureState(thirdPlaceFixture, 78, "3-5"),
        previous_odds: { home: 3.9, draw: 4.05, away: 1.83 },
        current_odds: { home: 12.5, draw: 7.4, away: 1.11 },
        last_event: "away_goal",
      },
      {
        id: "france-fourth",
        label: "France fourth",
        clock: "84 min",
        narrative: "France score again late, narrowing the gap and producing one more swing in the board.",
        fixture: fixtureState(thirdPlaceFixture, 84, "4-5"),
        previous_odds: { home: 12.5, draw: 7.4, away: 1.11 },
        current_odds: { home: 5.4, draw: 5.2, away: 1.42 },
        last_event: "home_goal",
      },
      {
        id: "england-finish",
        label: "England finish",
        clock: "90+4 min",
        narrative: "England score the final goal of the replay and lock in the result at full time.",
        fixture: fixtureState(thirdPlaceFixture, 96, "4-6", "final"),
        previous_odds: { home: 5.4, draw: 5.2, away: 1.42 },
        current_odds: { home: 34.0, draw: 18.0, away: 1.01 },
        last_event: "away_goal",
      },
    ],
  },
};

function resolveScenarioKey(fixtureId: string): string | null {
  if (scenarios[fixtureId]) return fixtureId;
  return scenarioAliases[fixtureId] ?? null;
}

export function getDemoScenario(fixtureId: string): DemoScenario | null {
  const scenarioKey = resolveScenarioKey(fixtureId);
  if (!scenarioKey) return null;
  const scenario = scenarios[scenarioKey];
  if (!scenario) return null;
  return DemoScenarioSchema.parse({
    id: scenario.id,
    fixture_id: fixtureId,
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
  const scenarioKey = resolveScenarioKey(fixtureId);
  if (!scenarioKey) return null;
  const scenario = scenarios[scenarioKey];
  if (!scenario) return null;
  const safeFrame = Number.isInteger(requestedFrame)
    ? Math.max(0, Math.min(requestedFrame, scenario.frames.length - 1))
    : 0;
  const frame = scenario.frames[safeFrame] ?? null;
  if (!frame) return null;
  return {
    ...frame,
    fixture: {
      ...frame.fixture,
      id: fixtureId,
    },
  };
}

export function getDemoScenarioId(fixtureId: string): string | null {
  const scenarioKey = resolveScenarioKey(fixtureId);
  return scenarioKey ? scenarios[scenarioKey]?.id ?? null : null;
}
