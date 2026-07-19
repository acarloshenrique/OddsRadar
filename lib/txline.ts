import { z } from "zod";

import { getMockFixtures, getMockOdds, getMockScore } from "@/lib/mock-data";
import { mergeScoreAtomically } from "@/lib/provenance";
import type {
  DecimalOdds,
  Fixture,
  OddsSnapshot,
  ScoreSnapshot,
  SourceMetadata,
} from "@/lib/schemas";
import { requestTxLineJson, TxLineProviderError } from "@/lib/txline-auth";
import { parseBoundedInteger, resolveTxLineNetwork } from "@/lib/txline-config";

export { TxLineProviderError };

export const TxLineFixtureSchema = z.object({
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
  InRunning: z.boolean().optional(),
  // TxLINE devnet devolve GameState/Status como código numérico (ou null); mainnet usa
  // string. Coagimos para string p/ manter a lógica de estado (isLiveFixture) uniforme.
  GameState: z.coerce.string().nullish(),
  Status: z.coerce.string().nullish(),
});

export const TxLineOddsRecordSchema = z.object({
  FixtureId: z.number(),
  MessageId: z.string(),
  Ts: z.number(),
  Bookmaker: z.string(),
  BookmakerId: z.number(),
  SuperOddsType: z.string(),
  InRunning: z.boolean(),
  // Feed devnet envia estes campos como null (não undefined); .nullish() aceita ambos.
  GameState: z.coerce.string().nullish(),
  MarketParameters: z.string().nullish(),
  MarketPeriod: z.string().nullish(),
  PriceNames: z.array(z.string()),
  Prices: z.array(z.number()),
  Pct: z.array(z.string()),
});

// Feed real do TxLINE (scores): lista de mensagens, cada uma "achatada" ou
// embrulhada em `Update`. Gols/cartões/escanteios vêm do dicionário `Stats`
// (chaves "1".."8"), a fase de `StatusId` e o relógio de `Clock.Seconds`.
// Mantido tolerante (passthrough) para não quebrar a normalização defensiva.
export const LooseScoreRecordSchema = z
  .object({
    FixtureId: z.coerce.number().optional(),
    FixtureInfo: z.record(z.string(), z.unknown()).optional(),
    Update: z.record(z.string(), z.unknown()).optional(),
    StatusId: z.coerce.number().optional(),
    GameState: z.union([z.string(), z.number()]).optional(),
    Action: z.string().optional(),
    Data: z.record(z.string(), z.unknown()).optional(),
    Clock: z.record(z.string(), z.unknown()).optional(),
    Stats: z.record(z.string(), z.unknown()).optional(),
    Ts: z.number().optional(),
    Seq: z.number().optional(),
  })
  .passthrough();

export type TxLineFixture = z.infer<typeof TxLineFixtureSchema>;
export type TxLineOddsRecord = z.infer<typeof TxLineOddsRecordSchema>;
type LooseRecord = Record<string, unknown>;


function mode(): "mock" | "live" {
  return process.env.TXLINE_MODE?.toLowerCase() === "live" ? "live" : "mock";
}

function fallbackPolicy(): "replay" | "error" {
  return process.env.TXLINE_FALLBACK_POLICY?.toLowerCase() === "error" ? "error" : "replay";
}

function network(): "mainnet" | "devnet" {
  return resolveTxLineNetwork(process.env);
}

function liveSource(warning?: string): SourceMetadata {
  return {
    mode: "live",
    provider: "TxLINE",
    fetched_at: new Date().toISOString(),
    data_classification: "provider_live",
    fallback_used: false,
    network: network(),
    ...(warning ? { warning } : {}),
  };
}

async function requestJson(path: string, query?: Record<string, string | number>): Promise<unknown> {
  return requestTxLineJson(path, query);
}

export function epochMilliseconds(value: number): number {
  return value < 10_000_000_000 ? value * 1000 : value;
}

function epochToIso(value: number): string {
  return new Date(epochMilliseconds(value)).toISOString();
}

export function normalizeFixture(raw: TxLineFixture): Fixture {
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

function isLiveFixture(fixture: TxLineFixture): boolean {
  const state = [fixture.GameState, fixture.Status]
    .filter((value): value is string => Boolean(value))
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return fixture.InRunning === true || /live|inrunning|inplay|firsthalf|secondhalf|halftime|1h|2h/u.test(state);
}

function isRelevantCompetition(fixture: TxLineFixture): boolean {
  return /worldcup|internationalfriendl/u.test(normalizedName(fixture.Competition));
}

function temporalPriority(fixture: TxLineFixture, nowMs: number): number {
  if (isLiveFixture(fixture)) return 0;
  return epochMilliseconds(fixture.StartTime) >= nowMs ? 1 : 2;
}

export function prioritizeLiveFixtures(
  fixtures: TxLineFixture[],
  nowMs = Date.now(),
  limit = 40,
): TxLineFixture[] {
  const safeLimit = Math.max(0, Math.min(40, Math.trunc(limit)));
  return [...fixtures]
    .sort((a, b) => {
      const aGroup = temporalPriority(a, nowMs);
      const bGroup = temporalPriority(b, nowMs);
      if (aGroup !== bGroup) return aGroup - bGroup;

      const aStart = epochMilliseconds(a.StartTime);
      const bStart = epochMilliseconds(b.StartTime);
      const distanceDelta = Math.abs(aStart - nowMs) - Math.abs(bStart - nowMs);
      if (distanceDelta !== 0) return distanceDelta;
      const competitionDelta = Number(isRelevantCompetition(b)) - Number(isRelevantCompetition(a));
      if (competitionDelta !== 0) return competitionDelta;
      return a.FixtureId - b.FixtureId;
    })
    .slice(0, safeLimit);
}

async function liveFixtures(): Promise<{ data: Fixture[]; source: SourceMetadata; raw: TxLineFixture[] }> {
  const parsed = z.array(TxLineFixtureSchema).parse(await requestJson("/fixtures/snapshot"));
  const sorted = prioritizeLiveFixtures(parsed);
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

function requestedFixtureFallbackWarning(fixtureId: string, warning: string): string {
  return (`Requested TxLINE fixture ${fixtureId} failed. ${warning} ` +
    "The original illustrative replay identity is preserved.").slice(0, 500);
}


function defaultMockOdds(
  fixtureId: string,
  warning: string,
  demoFrame = 0,
): OddsSnapshot {
  const fallbackWarning = requestedFixtureFallbackWarning(fixtureId, warning);
  const requestedReplay = getMockOdds(fixtureId, fallbackWarning, demoFrame);
  if (requestedReplay) return requestedReplay;
  const base = getMockOdds("fixture_mock_001", fallbackWarning, demoFrame);
  if (!base) throw new Error("Default mock odds are unavailable.");
  return base;
}

function defaultMockScore(
  fixtureId: string,
  warning: string,
  demoFrame = 0,
): ScoreSnapshot {
  const fallbackWarning = requestedFixtureFallbackWarning(fixtureId, warning);
  const requestedReplay = getMockScore(fixtureId, fallbackWarning, demoFrame);
  if (requestedReplay) return requestedReplay;
  const base = getMockScore("fixture_mock_001", fallbackWarning, demoFrame);
  if (!base) throw new Error("Default mock score is unavailable.");
  return base;
}

function normalizedName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findPriceIndex(names: string[], aliases: string[]): number {
  const normalizedAliases = new Set(aliases.map(normalizedName));
  return names.findIndex((name) => normalizedAliases.has(normalizedName(name)));
}
export function marketIdentityKey(record: TxLineOddsRecord): string {
  return JSON.stringify([
    record.BookmakerId,
    normalizedName(record.SuperOddsType),
    normalizedName(record.MarketPeriod ?? ""),
    normalizedName(record.MarketParameters ?? ""),
    record.PriceNames.map(normalizedName),
  ]);
}

export function parseTxLineOddsRecords(payload: unknown, fixtureId?: string): TxLineOddsRecord[] {
  const records = z.array(z.unknown()).parse(payload);
  return records
    .map((record) => TxLineOddsRecordSchema.safeParse(record))
    .flatMap((result) => (result.success ? [result.data] : []))
    .filter((record) => fixtureId === undefined || String(record.FixtureId) === fixtureId);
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

  const p1Index = findPriceIndex(record.PriceNames, ["participant1", "part1", "p1", "home", "1"]);
  const drawIndex = findPriceIndex(record.PriceNames, ["draw", "x"]);
  const p2Index = findPriceIndex(record.PriceNames, ["participant2", "part2", "p2", "away", "2"]);
  if (p1Index < 0 || drawIndex < 0 || p2Index < 0) return null;

  const participant1 = pctToDecimalOdd(record.Pct[p1Index]);
  const participant2 = pctToDecimalOdd(record.Pct[p2Index]);
  return {
    home: participant1IsHome ? participant1 : participant2,
    draw: pctToDecimalOdd(record.Pct[drawIndex]),
    away: participant1IsHome ? participant2 : participant1,
  };
}

export function chooseOneXTwo(
  records: TxLineOddsRecord[],
  participant1IsHome: boolean,
  requiredIdentity?: string,
): { record: TxLineOddsRecord; odds: DecimalOdds } {
  const candidates = records
    .filter(
      (record) => !requiredIdentity || marketIdentityKey(record) === requiredIdentity,
    )
    .flatMap((record) => {
      try {
        const odds = recordToOdds(record, participant1IsHome);
        return odds ? [{ record, odds }] : [];
      } catch {
        return [];
      }
    })
    .sort((a, b) => {
      const aType = normalizedName(a.record.SuperOddsType);
      const bType = normalizedName(b.record.SuperOddsType);
      const aScore = /1x2|matchresult|result/.test(aType) ? 1 : 0;
      const bScore = /1x2|matchresult|result/.test(bType) ? 1 : 0;
      return bScore - aScore || epochMilliseconds(b.record.Ts) - epochMilliseconds(a.record.Ts);
    });

  if (!candidates[0]) {
    throw new TxLineProviderError("No parseable 1X2 market was found in the TxLINE snapshot.");
  }
  return candidates[0];
}

function asRecord(value: unknown): LooseRecord | null {
  return value && typeof value === "object" ? (value as LooseRecord) : null;
}

// --- Feed de scores TxLINE (dual-shape) --------------------------------------
// O servidor devnet devolve o envelope Fusion em PascalCase (StatusId, Stats,
// Clock, Data); o modelo canônico OpenAPI usa camelCase e objetos de futebol
// (statusSoccerId, scoreSoccer, dataSoccer). Conforme a referência oficial
// (docs/TXLINE_API_SCORE_SOCCER_REFERENCIA_PT-BR, seções 7/8/12), tratamos as
// duas formas e priorizamos os campos de futebol. Status de futebol (seção 7) e
// stat keys totais (seção 8: 1/2 gols, 3/4 amarelos, 5/6 vermelhos, 7/8 escanteios).
// Observação prática do feed ao vivo de 18 Jul 2026: `clock.seconds` para soccer
// chega como relógio acumulado do jogo (ex.: H2 com 3850s ~= 64'), não como tempo
// relativo ao período. Portanto, o minuto deve priorizar o relógio absoluto; o
// StatusId serve para identificar a fase (H1/H2/ET), não para somar offsets fixos.
const SCHEDULED_STATUS = new Set([1, 19]); // NS, P (adiada)
const FINAL_STATUS = new Set([5, 10, 13, 100]); // F, FET, FPE (100 = sentinela)
const CANCELLED_STATUS = new Set([15, 16, 17]); // A (abandonada), C, TXCC
// GameState do snapshot (escala grosseira) -> StatusId de futebol.
const GAMESTATE_TO_STATUS: Record<number, number> = { 1: 1, 6: 16 };

const SOCCER_STATUS_ID_BY_CODE: Record<string, number> = {
  NS: 1, H1: 2, HT: 3, H2: 4, F: 5, WET: 6, ET1: 7, HTET: 8, ET2: 9, FET: 10,
  WPE: 11, PE: 12, FPE: 13, I: 14, A: 15, C: 16, TXCC: 17, TXCS: 18, P: 19,
};
const SOCCER_STATUS_ID_BY_LABEL: Record<string, number> = {
  scheduled: 1, notstarted: 1, live: 2, inplay: 2, inrunning: 2, firsthalf: 2,
  halftime: 3, secondhalf: 4, finished: 5, fulltime: 5, cancelled: 16,
  canceled: 16, postponed: 19, abandoned: 15, suspended: 18, interrupted: 14,
};

function coerceInt(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return Math.trunc(parsed);
  }
  return null;
}

// Primeiro valor não nulo entre chaves alternativas (PascalCase | camelCase).
function pick(record: LooseRecord, ...names: string[]): unknown {
  for (const name of names) {
    if (record[name] !== undefined && record[name] !== null) return record[name];
  }
  return undefined;
}

// Status de futebol a partir do id numérico, código ("H1") ou rótulo ("scheduled").
function resolveSoccerStatusId(value: unknown): number | null {
  const asInt = coerceInt(value);
  if (asInt !== null) return asInt;
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  if (SOCCER_STATUS_ID_BY_CODE[code] !== undefined) return SOCCER_STATUS_ID_BY_CODE[code];
  const label = value.toLowerCase().replace(/[^a-z]/g, "");
  return SOCCER_STATUS_ID_BY_LABEL[label] ?? null;
}

// Cada mensagem pode estar "achatada" ou embrulhada em `Update`.
function scoreUpdate(msg: LooseRecord): LooseRecord {
  return asRecord(msg.Update) ?? msg;
}

function scoreMessageFixtureId(msg: LooseRecord): number | null {
  const info = asRecord(pick(msg, "FixtureInfo", "fixtureInfo"));
  const update = scoreUpdate(msg);
  return coerceInt(
    (info ? pick(info, "FixtureId", "fixtureId") : undefined) ??
      pick(msg, "FixtureId", "fixtureId") ??
      pick(update, "FixtureId", "fixtureId"),
  );
}

// Gols totais pelo objeto canônico scoreSoccer (Participant1.Total.Goals).
function goalsFromScoreSoccer(
  update: LooseRecord,
  participant1IsHome: boolean,
): { home: number; away: number } | null {
  const score = asRecord(pick(update, "ScoreSoccer", "scoreSoccer"));
  if (!score) return null;
  const goalsFor = (side: string): number | null => {
    const participant = asRecord(score[side]);
    const total = asRecord(participant ? pick(participant, "Total", "total") : undefined);
    return total ? coerceInt(pick(total, "Goals", "goals")) : null;
  };
  const p1 = goalsFor("Participant1") ?? goalsFor("participant1");
  const p2 = goalsFor("Participant2") ?? goalsFor("participant2");
  if (p1 === null && p2 === null) return null;
  return participant1IsHome
    ? { home: p1 ?? 0, away: p2 ?? 0 }
    : { home: p2 ?? 0, away: p1 ?? 0 };
}

// Gols totais pelo dicionário Stats on-chain (chaves "1"/"2"), orientado casa/fora.
function goalsFromStats(
  stats: LooseRecord,
  participant1IsHome: boolean,
): { home: number; away: number } {
  const p1 = coerceInt(stats["1"]) ?? 0;
  const p2 = coerceInt(stats["2"]) ?? 0;
  return participant1IsHome ? { home: p1, away: p2 } : { home: p2, away: p1 };
}

export function normalizeTxLineScoreSnapshot(
  payload: unknown,
  fixtureId: string,
  fixture: Fixture,
  participant1IsHome: boolean,
): ScoreSnapshot {
  const rawRecords = z.array(z.unknown()).parse(payload);
  const messages = rawRecords
    .flatMap((record) => {
      const parsed = LooseScoreRecordSchema.safeParse(record);
      return parsed.success ? [parsed.data as LooseRecord] : [];
    })
    .filter((record) => String(scoreMessageFixtureId(record)) === fixtureId)
    .sort(
      (a, b) =>
        (coerceInt(pick(a, "Ts", "ts")) ?? coerceInt(pick(a, "Seq", "seq")) ?? 0) -
        (coerceInt(pick(b, "Ts", "ts")) ?? coerceInt(pick(b, "Seq", "seq")) ?? 0),
    );

  if (messages.length === 0) {
    throw new TxLineProviderError("TxLINE returned no processable score records for this fixture.");
  }

  let lastStatus = 1;
  let lastSeconds = 0;
  let lastGoals: { home: number; away: number } | null = null;
  let lastStats: LooseRecord | null = null;
  let lastAction: string | null = null;
  let actionHomeGoals = 0;
  let actionAwayGoals = 0;

  for (const msg of messages) {
    const update = scoreUpdate(msg);
    const data = asRecord(pick(update, "Data", "data", "dataSoccer"));

    // Status: prioriza os campos de futebol (statusSoccerId), depois StatusId,
    // Data.StatusId e, por último, GameState (escala grosseira, número ou rótulo).
    let statusId = resolveSoccerStatusId(
      pick(update, "StatusSoccerId", "statusSoccerId", "StatusId", "statusId") ??
        (data ? pick(data, "StatusId", "statusId") : undefined),
    );
    if (statusId === null) {
      const gameState = pick(update, "GameState", "gameState");
      const gameStateInt = coerceInt(gameState);
      if (typeof gameState === "number" && gameStateInt !== null) {
        statusId = GAMESTATE_TO_STATUS[gameStateInt] ?? null;
      } else if (typeof gameState === "string") {
        const normalizedGameState = gameState.trim().toLowerCase();
        statusId = /^\d+$/.test(gameState.trim())
          ? GAMESTATE_TO_STATUS[gameStateInt as number] ?? null
          : normalizedGameState === "scheduled" || normalizedGameState === "notstarted"
            ? null
            : resolveSoccerStatusId(gameState);
      }
    }
    if (statusId !== null && statusId !== 100) lastStatus = statusId;

    const clock = asRecord(pick(update, "Clock", "clock"));
    const seconds = clock ? coerceInt(pick(clock, "Seconds", "seconds")) : null;
    if (seconds !== null) lastSeconds = seconds;

    // Gols: objeto canônico scoreSoccer tem prioridade; senão Stats acumulado.
    const scoreGoals = goalsFromScoreSoccer(update, participant1IsHome);
    if (scoreGoals) lastGoals = scoreGoals;
    const stats = asRecord(pick(update, "Stats", "stats"));
    if (stats && Object.keys(stats).length > 0) lastStats = stats;

    const actionValue = pick(update, "Action", "action");
    const action = typeof actionValue === "string" ? actionValue : null;
    if (action) lastAction = action;

    // Fallback sem Stats/scoreSoccer: conta gols por ação e lado (Data.Participant).
    const participant = data ? coerceInt(pick(data, "Participant", "participant")) : null;
    if (action?.toLowerCase() === "goal" && participant !== null) {
      const isHome = participant === 1 ? participant1IsHome : !participant1IsHome;
      if (isHome) actionHomeGoals += 1;
      else actionAwayGoals += 1;
    }
  }

  const goals =
    lastGoals ??
    (lastStats
      ? goalsFromStats(lastStats, participant1IsHome)
      : { home: actionHomeGoals, away: actionAwayGoals });

  const clockMinute = lastSeconds > 0 ? Math.floor(lastSeconds / 60) : 0;
  const minute = Math.max(
    0,
    Math.min(150, FINAL_STATUS.has(lastStatus) ? Math.max(90, clockMinute) : clockMinute),
  );

  const status: Fixture["status"] = FINAL_STATUS.has(lastStatus)
    ? "final"
    : CANCELLED_STATUS.has(lastStatus)
      ? "cancelled"
      : SCHEDULED_STATUS.has(lastStatus)
        ? "scheduled"
        : "live";

  return {
    fixture: {
      ...fixture,
      minute,
      score: `${goals.home}-${goals.away}`,
      status,
    },
    last_event: lastAction,
    source: liveSource(),
  };
}

async function fixtureContext(fixtureId: string): Promise<{ fixture: Fixture; raw: TxLineFixture }> {
  const fixtures = await liveFixtures();
  const index = fixtures.raw.findIndex((item) => String(item.FixtureId) === fixtureId);
  if (index < 0) throw new TxLineProviderError(`Fixture ${fixtureId} was not found in TxLINE.`);
  return { fixture: fixtures.data[index], raw: fixtures.raw[index] };
}

// Existe um mercado 1X2 parseável para a fixture? Reproduz a resolução do
// getOdds (snapshot leve -> updates do intervalo) apenas para checar presença de
// dados estatísticos, sem se importar com o baseline anterior.
async function hasResolvableOneXTwo(
  fixtureId: string,
  participant1IsHome: boolean,
): Promise<boolean> {
  try {
    const snapshotRecords = parseTxLineOddsRecords(
      await requestJson(`/odds/snapshot/${encodeURIComponent(fixtureId)}`),
      fixtureId,
    );
    try {
      chooseOneXTwo(snapshotRecords, participant1IsHome);
      return true;
    } catch {
      const updateRecords = parseTxLineOddsRecords(
        await requestJson(`/odds/updates/${encodeURIComponent(fixtureId)}`),
        fixtureId,
      );
      chooseOneXTwo(updateRecords, participant1IsHome);
      return true;
    }
  } catch {
    return false;
  }
}

async function enrichFixturesWithLiveScores(
  fixtures: Fixture[],
  rawFixtures: TxLineFixture[],
): Promise<Fixture[]> {
  const enriched = await Promise.all(
    fixtures.map(async (fixture, index) => {
      const rawFixture = rawFixtures[index];
      if (!rawFixture) return fixture;

      try {
        const score = await getLiveScore(
          fixture.id,
          fixture,
          rawFixture.Participant1IsHome,
        );
        return score.fixture;
      } catch {
        return fixture;
      }
    }),
  );

  return enriched;
}

export async function getFixtures(): Promise<{ data: Fixture[]; source: SourceMetadata }> {
  if (mode() === "mock") return getMockFixtures();

  try {
    const { data, source, raw } = await liveFixtures();
    if (data.length === 0) throw new TxLineProviderError("TxLINE returned no fixtures.");

    // Só expõe no combobox as fixtures com mercado 1X2 real (agendadas com odds
    // pré-jogo entram; jogos sem qualquer odds no feed ficam de fora, evitando mock).
    const availability = await Promise.all(
      raw.map((fixture) =>
        hasResolvableOneXTwo(String(fixture.FixtureId), fixture.Participant1IsHome),
      ),
    );
    const withOdds = data.filter((_, index) => availability[index]);
    if (withOdds.length === 0) {
      throw new TxLineProviderError(
        "No TxLINE fixture currently exposes a parseable 1X2 market.",
      );
    }
    const rawWithOdds = raw.filter((_, index) => availability[index]);
    const enrichedFixtures = await enrichFixturesWithLiveScores(withOdds, rawWithOdds);
    return { data: enrichedFixtures, source };
  } catch (error) {
    const warning = fallbackMessage(error);
    if (fallbackPolicy() === "error") throw new TxLineProviderError(warning);
    return getMockFixtures(warning);
  }
}

const HISTORICAL_BASELINE_WARNING =
  "Historical TxLINE snapshot unavailable or not comparable; current odds are used as the baseline and no temporal movement is claimed.";

function previousSnapshotOffsetMs(): number {
  return parseBoundedInteger(
    process.env.TXLINE_PREVIOUS_SNAPSHOT_OFFSET_MS,
    60_000,
    "TXLINE_PREVIOUS_SNAPSHOT_OFFSET_MS",
    1_000,
    86_400_000,
  );
}

// Resolve o mercado 1X2 atual e um baseline anterior. Caminho principal: o
// snapshot (leve) + snapshot histórico via asOf. Se o snapshot não tiver 1X2
// parseável, cai para /odds/updates/{fixtureId} (doc §5.9), que mantém o
// histórico do intervalo corrente mesmo quando o snapshot está vazio — o
// baseline anterior sai do próprio array, evitando uma segunda chamada. Só quando
// ambos falham é que o chamador recorre a dados mock.
async function resolveLiveOneXTwoOdds(
  fixtureId: string,
  participant1IsHome: boolean,
): Promise<{ currentOdds: DecimalOdds; previousOdds: DecimalOdds; warning?: string }> {
  const offset = previousSnapshotOffsetMs();

  try {
    const snapshotRecords = parseTxLineOddsRecords(
      await requestJson(`/odds/snapshot/${encodeURIComponent(fixtureId)}`),
      fixtureId,
    );
    const current = chooseOneXTwo(snapshotRecords, participant1IsHome);
    const identity = marketIdentityKey(current.record);
    try {
      const previousRecords = parseTxLineOddsRecords(
        await requestJson(`/odds/snapshot/${encodeURIComponent(fixtureId)}`, {
          asOf: Math.max(0, epochMilliseconds(current.record.Ts) - offset),
        }),
        fixtureId,
      );
      const previous = chooseOneXTwo(previousRecords, participant1IsHome, identity);
      return { currentOdds: current.odds, previousOdds: previous.odds };
    } catch {
      return {
        currentOdds: current.odds,
        previousOdds: current.odds,
        warning: HISTORICAL_BASELINE_WARNING,
      };
    }
  } catch {
    // Fallback documentado: updates do intervalo corrente (histórico completo).
    const updateRecords = parseTxLineOddsRecords(
      await requestJson(`/odds/updates/${encodeURIComponent(fixtureId)}`),
      fixtureId,
    );
    const current = chooseOneXTwo(updateRecords, participant1IsHome); // sem 1X2 -> propaga -> mock
    const identity = marketIdentityKey(current.record);
    const cutoff = epochMilliseconds(current.record.Ts) - offset;
    const previousCandidates = updateRecords.filter(
      (record) => epochMilliseconds(record.Ts) <= cutoff,
    );
    try {
      const previous = chooseOneXTwo(previousCandidates, participant1IsHome, identity);
      return { currentOdds: current.odds, previousOdds: previous.odds };
    } catch {
      return {
        currentOdds: current.odds,
        previousOdds: current.odds,
        warning: HISTORICAL_BASELINE_WARNING,
      };
    }
  }
}

export async function getOdds(fixtureId: string, demoFrame = 0): Promise<OddsSnapshot> {
  if (mode() === "mock") {
    const mock = getMockOdds(fixtureId, undefined, demoFrame);
    if (!mock) throw new TxLineProviderError(`Fixture ${fixtureId} was not found.`);
    return mock;
  }

  try {
    const { fixture, raw: rawFixture } = await fixtureContext(fixtureId);
    const { currentOdds, previousOdds, warning } = await resolveLiveOneXTwoOdds(
      fixtureId,
      rawFixture.Participant1IsHome,
    );

    let score: ScoreSnapshot | null = null;
    try {
      score = await getLiveScore(fixtureId, fixture, rawFixture.Participant1IsHome);
    } catch {
      score = null;
    }

    const canonical: OddsSnapshot = {
      fixture,
      market: "1x2",
      previous_odds: previousOdds,
      current_odds: currentOdds,
      last_event: null,
      source: liveSource(warning),
    };
    return score ? mergeScoreAtomically(canonical, score) : canonical;
  } catch (error) {
    const warning = fallbackMessage(error);
    if (fallbackPolicy() === "error") throw new TxLineProviderError(warning);
    return defaultMockOdds(fixtureId, warning, demoFrame);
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
  const payload = await requestJson(`/scores/snapshot/${encodeURIComponent(fixtureId)}`);
  return normalizeTxLineScoreSnapshot(
    payload,
    fixtureId,
    context.fixture,
    context.participant1IsHome,
  );
}

export async function getScore(fixtureId: string, demoFrame = 0): Promise<ScoreSnapshot> {
  if (mode() === "mock") {
    const mock = getMockScore(fixtureId, undefined, demoFrame);
    if (!mock) throw new TxLineProviderError(`Fixture ${fixtureId} was not found.`);
    return mock;
  }

  try {
    return await getLiveScore(fixtureId);
  } catch (error) {
    const warning = fallbackMessage(error);
    if (fallbackPolicy() === "error") throw new TxLineProviderError(warning);
    return defaultMockScore(fixtureId, warning, demoFrame);
  }
}
