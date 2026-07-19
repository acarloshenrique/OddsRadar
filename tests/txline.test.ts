import { afterEach, describe, expect, it } from "vitest";

import {
  chooseOneXTwo,
  epochMilliseconds,
  getOdds,
  marketIdentityKey,
  normalizeTxLineScoreSnapshot,
  parseTxLineOddsRecords,
  prioritizeLiveFixtures,
  type TxLineFixture,
  type TxLineOddsRecord,
} from "@/lib/txline";
import type { Fixture } from "@/lib/schemas";

const originalMode = process.env.TXLINE_MODE;
const originalJwt = process.env.TXLINE_GUEST_JWT;
const originalToken = process.env.TXLINE_API_TOKEN;
const originalFallbackPolicy = process.env.TXLINE_FALLBACK_POLICY;

afterEach(() => {
  if (originalMode === undefined) delete process.env.TXLINE_MODE;
  else process.env.TXLINE_MODE = originalMode;
  if (originalJwt === undefined) delete process.env.TXLINE_GUEST_JWT;
  else process.env.TXLINE_GUEST_JWT = originalJwt;
  if (originalToken === undefined) delete process.env.TXLINE_API_TOKEN;
  else process.env.TXLINE_API_TOKEN = originalToken;
  if (originalFallbackPolicy === undefined) delete process.env.TXLINE_FALLBACK_POLICY;
  else process.env.TXLINE_FALLBACK_POLICY = originalFallbackPolicy;
});

describe.sequential("TxLINE fallback", () => {
  it("returns explicit mock fallback data when live credentials are absent", async () => {
    process.env.TXLINE_MODE = "live";
    delete process.env.TXLINE_GUEST_JWT;
    delete process.env.TXLINE_API_TOKEN;
    process.env.TXLINE_FALLBACK_POLICY = "replay";

    const result = await getOdds("12345");

    expect(result.source.mode).toBe("mock");
    expect(result.source.fallback_used).toBe(true);
    expect(result.source.warning).toContain("Live TxLINE unavailable");
    expect(result.fixture.id).toBe("fixture_mock_001");
  });

  it("can fail closed when the fallback policy is error", async () => {
    process.env.TXLINE_MODE = "live";
    process.env.TXLINE_FALLBACK_POLICY = "error";
    delete process.env.TXLINE_GUEST_JWT;
    delete process.env.TXLINE_API_TOKEN;

    await expect(getOdds("12345")).rejects.toThrow(/Live TxLINE unavailable/);
  });
});

function oddsRecord(overrides: Partial<TxLineOddsRecord> = {}): TxLineOddsRecord {
  return {
    FixtureId: 12345,
    MessageId: "message-1",
    Ts: 1_752_672_000,
    Bookmaker: "Bookmaker One",
    BookmakerId: 10,
    SuperOddsType: "1X2",
    InRunning: true,
    MarketParameters: "",
    MarketPeriod: "FullTime",
    PriceNames: ["Participant1", "Draw", "Participant2"],
    Prices: [2, 3, 4],
    Pct: ["50", "30", "20"],
    ...overrides,
  };
}

function fixtureRecord(
  fixtureId: number,
  startTime: number,
  overrides: Partial<TxLineFixture> = {},
): TxLineFixture {
  return {
    Ts: startTime,
    StartTime: startTime,
    Competition: "Domestic League",
    CompetitionId: 1,
    FixtureGroupId: 1,
    Participant1Id: fixtureId * 2,
    Participant1: `Home ${fixtureId}`,
    Participant2Id: fixtureId * 2 + 1,
    Participant2: `Away ${fixtureId}`,
    FixtureId: fixtureId,
    Participant1IsHome: true,
    ...overrides,
  };
}

describe.sequential("TxLINE fallback identity", () => {
  it("preserves a requested replay instead of rebadging a live fixture", async () => {
    process.env.TXLINE_MODE = "live";
    delete process.env.TXLINE_GUEST_JWT;
    delete process.env.TXLINE_API_TOKEN;
    process.env.TXLINE_FALLBACK_POLICY = "replay";

    const replay = await getOdds("fixture_mock_002", Number.MAX_SAFE_INTEGER);

    expect(replay.fixture.id).toBe("fixture_mock_002");
    expect(replay.source.scenario_id).toBe("world-cup-third-place-signal-replay-v1");
    expect(replay.source.frame_id).toBe("england-finish");
  });
});

describe("TxLINE market integrity", () => {
  it("requires the historical record to have the current market identity", () => {
    const current = oddsRecord({ BookmakerId: 10, MessageId: "current" });
    const unrelated = oddsRecord({
      BookmakerId: 99,
      Bookmaker: "Bookmaker Two",
      MessageId: "unrelated",
      Ts: current.Ts + 100,
      Pct: ["35", "30", "35"],
    });
    const matching = oddsRecord({ MessageId: "matching", Ts: current.Ts - 100 });

    const selected = chooseOneXTwo(
      [unrelated, matching],
      true,
      marketIdentityKey(current),
    );

    expect(selected.record.MessageId).toBe("matching");
    expect(selected.record.BookmakerId).toBe(current.BookmakerId);
  });

  it("ignores invalid Pct records while keeping a valid candidate", () => {
    const invalid = oddsRecord({ MessageId: "invalid", Ts: 2_000_000_000, Pct: ["NA", "30", "20"] });
    const valid = oddsRecord({ MessageId: "valid", Ts: 1_900_000_000 });
    const parsed = parseTxLineOddsRecords([{ FixtureId: 12345 }, invalid, valid], "12345");

    expect(parsed).toHaveLength(2);
    expect(chooseOneXTwo(parsed, true).record.MessageId).toBe("valid");
  });

  it("normalizes second timestamps to milliseconds", () => {
    expect(epochMilliseconds(1_752_672_000)).toBe(1_752_672_000_000);
    expect(epochMilliseconds(1_752_672_000_000)).toBe(1_752_672_000_000);
  });
});

describe("TxLINE score normalization (dual-shape)", () => {
  const fixture: Fixture = {
    id: "555",
    home: "Home Team",
    away: "Away Team",
    minute: 0,
    score: "0-0",
    status: "scheduled",
    competition: "Friendlies",
    kickoff_at: "2026-07-16T12:00:00.000Z",
  };

  it("reads the Fusion envelope (PascalCase Stats + StatusId + Clock)", () => {
    const snapshot = normalizeTxLineScoreSnapshot(
      [
        { FixtureId: 555, StatusId: 2, Clock: { Seconds: 1500 }, Stats: { "1": 1, "2": 0 }, Action: "goal", Ts: 10, Seq: 1 },
        { FixtureId: 555, StatusId: 4, Clock: { Seconds: 600 }, Stats: { "1": 2, "2": 1 }, Action: "goal", Ts: 20, Seq: 2 },
      ],
      "555",
      fixture,
      true,
    );

    expect(snapshot.fixture.status).toBe("live");
    expect(snapshot.fixture.score).toBe("2-1");
    expect(snapshot.fixture.minute).toBe(10); // Feed clock is the absolute accumulated clock.
    expect(snapshot.last_event).toBe("goal");
  });

  it("reads the canonical OpenAPI envelope (camelCase scoreSoccer + statusSoccerId)", () => {
    const snapshot = normalizeTxLineScoreSnapshot(
      [
        {
          fixtureId: 555,
          statusSoccerId: "H1",
          clock: { seconds: 1800 },
          scoreSoccer: {
            Participant1: { Total: { Goals: 0 } },
            Participant2: { Total: { Goals: 1 } },
          },
          action: "goal",
          ts: 30,
          seq: 3,
        },
      ],
      "555",
      { ...fixture, home: "Away Team", away: "Home Team" },
      false, // participant1 is the away side
    );

    expect(snapshot.fixture.status).toBe("live");
    expect(snapshot.fixture.score).toBe("1-0"); // p2 goal -> home when p1IsHome=false
    expect(snapshot.fixture.minute).toBe(30);
  });

  it("maps a scheduled string GameState and final/cancelled soccer statuses", () => {
    const scheduled = normalizeTxLineScoreSnapshot(
      [{ FixtureId: 555, GameState: "scheduled", Action: "comment", Ts: 1, Seq: 1 }],
      "555",
      fixture,
      true,
    );
    expect(scheduled.fixture.status).toBe("scheduled");

    const finished = normalizeTxLineScoreSnapshot(
      [{ FixtureId: 555, StatusId: 5, Stats: { "1": 3, "2": 2 }, Ts: 1, Seq: 1 }],
      "555",
      fixture,
      true,
    );
    expect(finished.fixture.status).toBe("final");
    expect(finished.fixture.minute).toBe(90);

    const cancelled = normalizeTxLineScoreSnapshot(
      [{ FixtureId: 555, StatusId: 16, Ts: 1, Seq: 1 }],
      "555",
      fixture,
      true,
    );
    expect(cancelled.fixture.status).toBe("cancelled");
  });

  it("throws when no message matches the requested fixture", () => {
    expect(() =>
      normalizeTxLineScoreSnapshot([{ FixtureId: 999, StatusId: 2 }], "555", fixture, true),
    ).toThrow(/no processable score records/);
  });
});

describe("TxLINE fixture prioritization", () => {
  it("orders live, nearest future, other future, and recent fixtures with a 40 item cap", () => {
    const now = Date.parse("2026-07-18T12:00:00.000Z");
    const start = (offset: number) => now + offset;
    const fixtures = [
      fixtureRecord(4, start(-60_000)),
      fixtureRecord(3, start(3_600_000), { Competition: "World Cup 2026" }),
      fixtureRecord(5, start(3_600_000)),
      fixtureRecord(2, start(60_000)),
      fixtureRecord(1, start(-86_400_000), { InRunning: true }),
    ];

    const ordered = prioritizeLiveFixtures(fixtures, now, 40);

    expect(ordered.map((fixture) => fixture.FixtureId)).toEqual([1, 2, 3, 5, 4]);
    expect(prioritizeLiveFixtures(Array.from({ length: 50 }, (_, index) =>
      fixtureRecord(index + 10, start(index * 60_000))), now)).toHaveLength(40);
  });
});
