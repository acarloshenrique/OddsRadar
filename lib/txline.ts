import { z } from "zod";

import { getMockFixtures, getMockOdds, getMockScore } from "@/lib/mock-data";
import type {
  DecimalOdds,
  Fixture,
  OddsSnapshot,
  ScoreSnapshot,
  SourceMetadata,
} from "@/lib/schemas";

const TxLineFixtureSchema = z.object({
  Ts: z.number(),
  StartTime: z.number(),
  Competition: z.string(),
  CompetitionId: z.number(),
  FixtureGroupId: z.number(),
  Participant1Id: z.number(),
  Participant1: z.string(),
  Participant2Id: z.number(),
  Participant2: z.string(),
  FixtureId: z.number(),
  Participant1IsHome: z.boolean(),
});

const TxLineOddsRecordSchema = z.object({
  FixtureId: z.number(),
  MessageId: z.string(),
  Ts: z.number(),
  Bookmaker: z.string(),
  BookmakerId: z.number(),
  SuperOddsType: z.string(),
  InRunning: z.boolean(),
  GameState: z.string().optional(),
  MarketParameters: z.string().optional(),
  MarketPeriod: z.string().optional(),
  PriceNames: z.array(z.string()),
  Prices: z.array(z.number()),
  Pct: z.array(z.string()),
});

const LooseScoreRecordSchema = z
  .object({
    fixtureId: z.number(),
    gameState: z.string().optional(),
    startTime: z.number().optional(),
    participant1IsHome: z.boolean().optional(),
    action: z.string().optional(),
    ts: z.number().optional(),
    seq: z.number().optional(),
    statusSoccerId: z.unknown().optional(),
    clock: z.unknown().optional(),
    scoreSoccer: z.unknown().optional(),
    dataSoccer: z.unknown().optional(),
  })
  .passthrough();

type TxLineFixture = z.infer<typeof TxLineFixtureSchema>;
type TxLineOddsRecord = z.infer<typeof TxLineOddsRecordSchema>;
type LooseRecord = Record<string, unknown>;

export class TxLineProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TxLineProviderError";
  }
}

function mode(): "mock" | "live" {
  return process.env.TXLINE_MODE?.toLowerCase() === "live" ? "live" : "mock";
}

function network(): "mainnet" | "devnet" {
  return process.env.TXLINE_NETWORK?.toLowerCase() === "devnet" ? "devnet" : "mainnet";
}

function apiBaseUrl(): string {
  const configured = process.env.TXLINE_API_BASE_URL?.replace(/\/$/, "");
  if (configured) return configured;

  return network() === "devnet"
    ? "https://txline-dev.txodds.com/api"
    : "https://txline.txodds.com/api";
}

function liveSource(warning?: string): SourceMetadata {
  return {
    mode: "live",
    provider: "TxLINE",
    fetched_at: new Date().toISOString(),
    fallback_used: false,
    network: network(),
    ...(warning ? { warning } : {}),
  };
}

function credentials(): { jwt: string; apiToken: string } {
  const jwt = process.env.TXLINE_GUEST_JWT;
  const apiToken = process.env.TXLINE_API_TOKEN;
  if (!jwt || !apiToken) {
    throw new TxLineProviderError(
      "TXLINE_GUEST_JWT and TXLINE_API_TOKEN are required when TXLINE_MODE=live.",
    );
  }
  return { jwt, apiToken };
}

async function requestJson(path: string, query?: Record<string, string | number>): Promise<unknown> {
  const { jwt, apiToken } = credentials();
  const url = new URL(`${apiBaseUrl()}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    url.searchParams.set(key, String(value));
  }

  const timeoutMs = Number(process.env.TXLINE_TIMEOUT_MS ?? 8000);
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${jwt}`,
      "X-Api-Token": apiToken,
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new TxLineProviderError(`TxLINE request failed with HTTP ${response.status}.`);
  }

  return response.json();
}

function epochToIso(value: number): string {
  const milliseconds = value < 10_000_000_000 ? value * 1000 : value;
  return new Date(milliseconds).toISOString();
}

function normalizeFixture(raw: TxLineFixture): Fixture {
  const home = raw.Participant1IsHome ? raw.Participant1 : raw.Participant2;
  const away = raw.Participant1IsHome ? raw.Participant2 : raw.Participant1;
  return {
    id: String(raw.FixtureId),
    home,
    away,
    minute: 0,
    score: "0-0",
    status: "scheduled",
    competition: raw.Competition,
    kickoff_at: epochToIso(raw.StartTime),
  };
}

async function liveFixtures(): Promise<{ data: Fixture[]; source: SourceMetadata; raw: TxLineFixture[] }> {
  const parsed = z.array(TxLineFixtureSchema).parse(await requestJson("/fixtures/snapshot"));
  const sorted = [...parsed].sort((a, b) => a.StartTime - b.StartTime).slice(0, 40);
  return {
    data: sorted.map(normalizeFixture),
    source: liveSource(),
    raw: sorted,
  };
}

function fallbackMessage(error: unknown): string {
  const detail = error instanceof Error ? error.message : "Unknown TxLINE error";
  return `Live TxLINE unavailable; mock data returned. ${detail}`;
}

function defaultMockOdds(fixtureId: string, warning: string): OddsSnapshot {
  const base = getMockOdds("fixture_mock_001", warning);
  if (!base) throw new Error("Default mock odds are unavailable.");
  return fixtureId === "fixture_mock_001"
    ? base
    : { ...base, fixture: { ...base.fixture, id: fixtureId } };
}

function defaultMockScore(fixtureId: string, warning: string): ScoreSnapshot {
  const base = getMockScore("fixture_mock_001", warning);
  if (!base) throw new Error("Default mock score is unavailable.");
  return fixtureId === "fixture_mock_001"
    ? base
    : { ...base, fixture: { ...base.fixture, id: fixtureId } };
}

function normalizedName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findPriceIndex(names: string[], aliases: string[]): number {
  const normalizedAliases = new Set(aliases.map(normalizedName));
  return names.findIndex((name) => normalizedAliases.has(normalizedName(name)));
}

function pctToDecimalOdd(value: string): number {
  const numeric = Number.parseFloat(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    throw new TxLineProviderError(`Invalid TxLINE probability value: ${value}`);
  }
  const probability = numeric > 1 ? numeric / 100 : numeric;
  if (probability <= 0 || probability >= 1) {
    throw new TxLineProviderError(`TxLINE probability is outside the expected range: ${value}`);
  }
  return Math.round((1 / probability) * 1000) / 1000;
}

function recordToOdds(record: TxLineOddsRecord, participant1IsHome: boolean): DecimalOdds | null {
  if (record.PriceNames.length < 3 || record.Pct.length !== record.PriceNames.length) return null;

  const p1Index = findPriceIndex(record.PriceNames, ["participant1", "p1", "home", "1"]);
  const drawIndex = findPriceIndex(record.PriceNames, ["draw", "x"]);
  const p2Index = findPriceIndex(record.PriceNames, ["participant2", "p2", "away", "2"]);
  if (p1Index < 0 || drawIndex < 0 || p2Index < 0) return null;

  const participant1 = pctToDecimalOdd(record.Pct[p1Index]);
  const participant2 = pctToDecimalOdd(record.Pct[p2Index]);
  return {
    home: participant1IsHome ? participant1 : participant2,
    draw: pctToDecimalOdd(record.Pct[drawIndex]),
    away: participant1IsHome ? participant2 : participant1,
  };
}

function chooseOneXTwo(
  records: TxLineOddsRecord[],
  participant1IsHome: boolean,
): { record: TxLineOddsRecord; odds: DecimalOdds } {
  const candidates = records
    .map((record) => ({ record, odds: recordToOdds(record, participant1IsHome) }))
    .filter((candidate): candidate is { record: TxLineOddsRecord; odds: DecimalOdds } =>
      Boolean(candidate.odds),
    )
    .sort((a, b) => {
      const aType = normalizedName(a.record.SuperOddsType);
      const bType = normalizedName(b.record.SuperOddsType);
      const aScore = /1x2|matchresult|result/.test(aType) ? 1 : 0;
      const bScore = /1x2|matchresult|result/.test(bType) ? 1 : 0;
      return bScore - aScore || b.record.Ts - a.record.Ts;
    });

  if (!candidates[0]) {
    throw new TxLineProviderError("No parseable 1X2 market was found in the TxLINE snapshot.");
  }
  return candidates[0];
}

function asRecord(value: unknown): LooseRecord | null {
  return value && typeof value === "object" ? (value as LooseRecord) : null;
}

function nestedNumber(value: unknown, path: string[]): number | null {
  let current: unknown = value;
  for (const segment of path) {
    const record = asRecord(current);
    if (!record) return null;
    current = record[segment];
  }
  return typeof current === "number" && Number.isFinite(current) ? current : null;
}

function enumString(value: unknown): string | null {
  if (typeof value === "string") return value;
  const record = asRecord(value);
  if (!record) return null;
  return Object.keys(record)[0] ?? null;
}

function normalizeScoreRecord(
  raw: z.infer<typeof LooseScoreRecordSchema>,
  fixture: Fixture,
  participant1IsHome: boolean,
): ScoreSnapshot {
  const p1Goals = nestedNumber(raw.scoreSoccer, ["Participant1", "Total", "Goals"]) ?? 0;
  const p2Goals = nestedNumber(raw.scoreSoccer, ["Participant2", "Total", "Goals"]) ?? 0;
  const homeGoals = participant1IsHome ? p1Goals : p2Goals;
  const awayGoals = participant1IsHome ? p2Goals : p1Goals;
  const minuteFromData = nestedNumber(raw.dataSoccer, ["Minutes"]);
  const secondsFromData = nestedNumber(raw.dataSoccer, ["Clock", "seconds"]);
  const secondsFromClock = nestedNumber(raw.clock, ["seconds"]);
  const minute = Math.max(
    0,
    Math.min(150, Math.floor(minuteFromData ?? (secondsFromData ?? secondsFromClock ?? 0) / 60)),
  );
  const statusCode = enumString(raw.statusSoccerId) ?? raw.gameState ?? "NS";
  const action = raw.action ?? null;
  const isFinal = ["F", "FET", "FPE", "END"].includes(statusCode) || action === "game_finalised";
  const isCancelled = ["C", "TXCC"].includes(statusCode);
  const status = isFinal
    ? "final"
    : isCancelled
      ? "cancelled"
      : statusCode === "NS"
        ? "scheduled"
        : "live";

  return {
    fixture: {
      ...fixture,
      minute,
      score: `${homeGoals}-${awayGoals}`,
      status,
    },
    last_event: action,
    source: liveSource(),
  };
}

async function fixtureContext(fixtureId: string): Promise<{ fixture: Fixture; raw: TxLineFixture }> {
  const fixtures = await liveFixtures();
  const index = fixtures.raw.findIndex((item) => String(item.FixtureId) === fixtureId);
  if (index < 0) throw new TxLineProviderError(`Fixture ${fixtureId} was not found in TxLINE.`);
  return { fixture: fixtures.data[index], raw: fixtures.raw[index] };
}

export async function getFixtures(): Promise<{ data: Fixture[]; source: SourceMetadata }> {
  if (mode() === "mock") return getMockFixtures();

  try {
    const { data, source } = await liveFixtures();
    if (data.length === 0) throw new TxLineProviderError("TxLINE returned no fixtures.");
    return { data, source };
  } catch (error) {
    return getMockFixtures(fallbackMessage(error));
  }
}

export async function getOdds(fixtureId: string): Promise<OddsSnapshot> {
  if (mode() === "mock") {
    const mock = getMockOdds(fixtureId);
    if (!mock) throw new TxLineProviderError(`Fixture ${fixtureId} was not found.`);
    return mock;
  }

  try {
    const { fixture, raw: rawFixture } = await fixtureContext(fixtureId);
    const currentRecords = z
      .array(TxLineOddsRecordSchema)
      .parse(await requestJson(`/odds/snapshot/${encodeURIComponent(fixtureId)}`));
    const current = chooseOneXTwo(currentRecords, rawFixture.Participant1IsHome);
    const offset = Number(process.env.TXLINE_PREVIOUS_SNAPSHOT_OFFSET_MS ?? 60_000);
    let previousOdds = current.odds;
    let warning: string | undefined;

    try {
      const previousRecords = z
        .array(TxLineOddsRecordSchema)
        .parse(
          await requestJson(`/odds/snapshot/${encodeURIComponent(fixtureId)}`, {
            asOf: Math.max(0, current.record.Ts - offset),
          }),
        );
      previousOdds = chooseOneXTwo(previousRecords, rawFixture.Participant1IsHome).odds;
    } catch {
      warning = "Historical TxLINE snapshot unavailable; current odds are used as the baseline.";
    }

    let score: ScoreSnapshot | null = null;
    try {
      score = await getLiveScore(fixtureId, fixture, rawFixture.Participant1IsHome);
    } catch {
      score = null;
    }

    return {
      fixture: score?.fixture ?? fixture,
      market: "1x2",
      previous_odds: previousOdds,
      current_odds: current.odds,
      last_event: score?.last_event ?? null,
      source: liveSource(warning),
    };
  } catch (error) {
    return defaultMockOdds(fixtureId, fallbackMessage(error));
  }
}

async function getLiveScore(
  fixtureId: string,
  fixture?: Fixture,
  participant1IsHome?: boolean,
): Promise<ScoreSnapshot> {
  const context =
    fixture && participant1IsHome !== undefined
      ? { fixture, participant1IsHome }
      : await fixtureContext(fixtureId).then(({ fixture: found, raw }) => ({
          fixture: found,
          participant1IsHome: raw.Participant1IsHome,
        }));
  const records = z
    .array(LooseScoreRecordSchema)
    .parse(await requestJson(`/scores/snapshot/${encodeURIComponent(fixtureId)}`));
  const latest = [...records].sort((a, b) => (b.ts ?? b.seq ?? 0) - (a.ts ?? a.seq ?? 0))[0];
  if (!latest) throw new TxLineProviderError("TxLINE returned no score records for this fixture.");
  return normalizeScoreRecord(latest, context.fixture, context.participant1IsHome);
}

export async function getScore(fixtureId: string): Promise<ScoreSnapshot> {
  if (mode() === "mock") {
    const mock = getMockScore(fixtureId);
    if (!mock) throw new TxLineProviderError(`Fixture ${fixtureId} was not found.`);
    return mock;
  }

  try {
    return await getLiveScore(fixtureId);
  } catch (error) {
    return defaultMockScore(fixtureId, fallbackMessage(error));
  }
}
