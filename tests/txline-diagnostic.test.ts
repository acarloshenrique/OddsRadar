import { describe, expect, it } from "vitest";

import {
  loadTxLineDiagnosticConfig,
  runTxLineLiveDiagnostic,
  safeDiagnosticError,
  type FetchLike,
} from "@/lib/txline-diagnostic";
import { resolveTxLineApiBaseUrl } from "@/lib/txline-config";

const baseEnvironment = {
  TXLINE_MODE: "live",
  TXLINE_NETWORK: "devnet",
  TXLINE_GUEST_JWT: "test-jwt",
  TXLINE_API_TOKEN: "test-api-token",
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function fixturePayload() {
  return {
    FixtureId: 12345,
    StartTime: Date.parse("2026-07-16T12:00:00.000Z"),
    Competition: "World Cup 2026",
    CompetitionId: 1,
    FixtureGroupId: 2,
    Participant1Id: 3,
    Participant1: "Brazil",
    Participant2Id: 4,
    Participant2: "Spain",
    Participant1IsHome: true,
    Ts: Date.now(),
  };
}

function oddsPayload() {
  return {
    FixtureId: 12345,
    MessageId: "odds-1",
    Ts: 1_752_672_000,
    Bookmaker: "Bookmaker One",
    BookmakerId: 7,
    SuperOddsType: "1X2",
    InRunning: true,
    GameState: "1H",
    MarketParameters: "",
    MarketPeriod: "FullTime",
    PriceNames: ["Participant1", "Draw", "Participant2"],
    Prices: [2, 3, 4],
    Pct: ["50", "30", "20"],
  };
}

// Formato real do feed de scores TxLINE: StatusId (fase), Clock.Seconds (relógio),
// Stats "1".."8" (gols/cartões/escanteios por participante) e Action.
function scorePayload(fixtureId = 12345) {
  return {
    FixtureId: fixtureId,
    StatusId: 2, // H1 -> partida ao vivo (primeiro tempo)
    Action: "home_pressure",
    Ts: 1_752_672_100,
    Seq: 1,
    Clock: { Seconds: 2280 }, // 38 minutos
    Stats: { "1": 1, "2": 0 }, // Participante 1: 1 gol; Participante 2: 0
    Data: {},
  };
}

describe("TxLINE live diagnostic configuration", () => {
  it("requires an explicit live mode and credentials", () => {
    expect(() => loadTxLineDiagnosticConfig({})).toThrow(/TXLINE_MODE/);
    expect(() =>
      loadTxLineDiagnosticConfig({ TXLINE_MODE: "live", TXLINE_NETWORK: "devnet" }),
    ).toThrow(/TXLINE_GUEST_JWT/);
  });

  it("rejects a host from the wrong Solana network", () => {
    expect(() =>
      resolveTxLineApiBaseUrl({
        TXLINE_NETWORK: "devnet",
        TXLINE_API_BASE_URL: "https://txline.txodds.com/api",
      }),
    ).toThrow(/points to mainnet/);
  });

  it("rejects custom hosts in strict live validation", () => {
    expect(() =>
      resolveTxLineApiBaseUrl(
        { TXLINE_NETWORK: "devnet", TXLINE_API_BASE_URL: "https://proxy.example/api" },
        "devnet",
        false,
      ),
    ).toThrow(/official API host/);
  });
});

describe("TxLINE live diagnostic execution", () => {
  it("validates fixtures, odds, and scores without exposing credentials", async () => {
    const fetchImpl: FetchLike = async (input) => {
      const path = new URL(String(input)).pathname;
      if (path.endsWith("/fixtures/snapshot")) return jsonResponse([fixturePayload()]);
      if (path.endsWith("/odds/snapshot/12345")) {
        return jsonResponse([oddsPayload()]);
      }
      if (path.endsWith("/scores/snapshot/12345")) {
        return jsonResponse([scorePayload()]);
      }
      return jsonResponse({}, 404);
    };
    const config = loadTxLineDiagnosticConfig(baseEnvironment);

    const report = await runTxLineLiveDiagnostic(config, {
      fetchImpl,
      now: new Date("2026-07-16T13:00:00.000Z"),
    });

    expect(report.status).toBe("ok");
    expect(report.selectedFixture.id).toBe("12345");
    expect(report.steps.odds.recordCount).toBe(1);
    expect(report.steps.scores.recordCount).toBe(1);
    expect(report.steps.historical.status).toBe("ok");
    expect(JSON.stringify(report)).not.toContain(baseEnvironment.TXLINE_GUEST_JWT);
    expect(JSON.stringify(report)).not.toContain(baseEnvironment.TXLINE_API_TOKEN);
  });

  it("rejects a non-empty odds payload without a processable 1X2 market", async () => {
    const fetchImpl: FetchLike = async (input) => {
      const path = new URL(String(input)).pathname;
      if (path.endsWith("/fixtures/snapshot")) return jsonResponse([fixturePayload()]);
      if (path.endsWith("/odds/snapshot/12345")) return jsonResponse([{ FixtureId: 12345 }]);
      if (path.endsWith("/scores/snapshot/12345")) return jsonResponse([scorePayload()]);
      return jsonResponse({}, 404);
    };

    await expect(runTxLineLiveDiagnostic(loadTxLineDiagnosticConfig(baseEnvironment), {
      fetchImpl,
      now: new Date("2026-07-16T13:00:00.000Z"),
    })).rejects.toMatchObject({ code: "invalid_payload", step: "odds" });
  });

  it("rejects a score snapshot for a different fixture", async () => {
    const fetchImpl: FetchLike = async (input) => {
      const path = new URL(String(input)).pathname;
      if (path.endsWith("/fixtures/snapshot")) return jsonResponse([fixturePayload()]);
      if (path.endsWith("/odds/snapshot/12345")) return jsonResponse([oddsPayload()]);
      if (path.endsWith("/scores/snapshot/12345")) return jsonResponse([scorePayload(99999)]);
      return jsonResponse({}, 404);
    };

    await expect(runTxLineLiveDiagnostic(loadTxLineDiagnosticConfig(baseEnvironment), {
      fetchImpl,
      now: new Date("2026-07-16T13:00:00.000Z"),
    })).rejects.toMatchObject({ code: "invalid_payload", step: "scores" });
  });

  it.each([
    [401, "authentication_error"],
    [403, "authorization_error"],
    [429, "rate_limited"],
  ] as const)("maps HTTP %s to %s", async (status, expectedCode) => {
    const fetchImpl: FetchLike = async () => jsonResponse({}, status);
    const config = loadTxLineDiagnosticConfig(baseEnvironment);

    await expect(runTxLineLiveDiagnostic(config, { fetchImpl })).rejects.toMatchObject({
      code: expectedCode,
      httpStatus: status,
    });
  });

  it("returns a sanitized unexpected failure", () => {
    const error = safeDiagnosticError(
      new Error("unexpected internal error that must not be echoed"),
    );
    expect(error.code).toBe("provider_error");
    expect(error.message).not.toContain("unexpected internal error");
  });
});
