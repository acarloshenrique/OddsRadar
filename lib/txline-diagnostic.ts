import { z } from "zod";

import { calculateMarketProbabilities } from "@/lib/odds";
import {
  chooseOneXTwo,
  epochMilliseconds,
  marketIdentityKey,
  normalizeFixture,
  normalizeTxLineScoreSnapshot,
  parseTxLineOddsRecords,
  TxLineFixtureSchema,
  type TxLineFixture,
  type TxLineOddsRecord,
} from "@/lib/txline";
import {
  parseBoundedInteger,
  resolveTxLineApiBaseUrl,
  resolveTxLineNetwork,
  TxLineConfigurationError,
  type TxLineEnvironment,
  type TxLineNetwork,
} from "@/lib/txline-config";

type DiagnosticFixture = TxLineFixture;
type DiagnosticStep = "configuration" | "fixtures" | "odds" | "historical" | "scores" | "selection";

export type DiagnosticErrorCode =
  | "configuration_error"
  | "authentication_error"
  | "authorization_error"
  | "rate_limited"
  | "provider_error"
  | "network_error"
  | "timeout"
  | "invalid_payload"
  | "no_data"
  | "fixture_not_found"
  | "no_fixture_with_data";

export class TxLineDiagnosticError extends Error {
  constructor(
    public readonly code: DiagnosticErrorCode,
    message: string,
    public readonly step: DiagnosticStep,
    public readonly httpStatus?: number,
  ) {
    super(message);
    this.name = "TxLineDiagnosticError";
  }
}

export type TxLineDiagnosticConfig = {
  network: TxLineNetwork;
  apiBaseUrl: string;
  jwt: string;
  apiToken: string;
  timeoutMs: number;
  fixtureId?: string;
  maxFixtures: number;
};

type DiagnosticStepResult = {
  status: "ok";
  recordCount: number;
  latencyMs: number;
};

type DiagnosticHistoricalResult = DiagnosticStepResult | {
  status: "unavailable";
  reason: string;
};

export type TxLineDiagnosticReport = {
  status: "ok";
  network: TxLineNetwork;
  apiHost: string;
  fixtureCount: number;
  selectedFixture: {
    id: string;
    home: string;
    away: string;
    competition: string;
    startTime: string;
  };
  steps: {
    fixtures: DiagnosticStepResult;
    odds: DiagnosticStepResult;
    scores: DiagnosticStepResult;
    historical: DiagnosticHistoricalResult;
  };
  checkedAt: string;
};

type ArrayResponse = {
  data: unknown[];
  latencyMs: number;
};

export type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export function loadTxLineDiagnosticConfig(
  env: TxLineEnvironment = process.env,
): TxLineDiagnosticConfig {
  if (env.TXLINE_MODE?.trim().toLowerCase() !== "live") {
    throw new TxLineConfigurationError(
      "TXLINE_MODE must be set to live before the diagnostic can call TxLINE.",
    );
  }

  const network = resolveTxLineNetwork(env, true);
  const jwt = env.TXLINE_GUEST_JWT?.trim();
  const apiToken = env.TXLINE_API_TOKEN?.trim();
  if (!jwt || !apiToken) {
    throw new TxLineConfigurationError(
      "TXLINE_GUEST_JWT and TXLINE_API_TOKEN are required for live validation.",
    );
  }

  const fixtureId = env.TXLINE_DIAGNOSTIC_FIXTURE_ID?.trim();
  if (fixtureId && !/^\d+$/.test(fixtureId)) {
    throw new TxLineConfigurationError("TXLINE_DIAGNOSTIC_FIXTURE_ID must contain digits only.");
  }

  return {
    network,
    apiBaseUrl: resolveTxLineApiBaseUrl(env, network, false),
    jwt,
    apiToken,
    timeoutMs: parseBoundedInteger(
      env.TXLINE_TIMEOUT_MS,
      8000,
      "TXLINE_TIMEOUT_MS",
      1000,
      60_000,
    ),
    fixtureId: fixtureId || undefined,
    maxFixtures: parseBoundedInteger(
      env.TXLINE_DIAGNOSTIC_MAX_FIXTURES,
      5,
      "TXLINE_DIAGNOSTIC_MAX_FIXTURES",
      1,
      20,
    ),
  };
}

function classifyHttpError(status: number, step: DiagnosticStep): TxLineDiagnosticError {
  if (status === 401) {
    return new TxLineDiagnosticError(
      "authentication_error",
      "The guest JWT was rejected or has expired.",
      step,
      status,
    );
  }
  if (status === 403) {
    return new TxLineDiagnosticError(
      "authorization_error",
      "The API token, subscription, or selected network is not authorized.",
      step,
      status,
    );
  }
  if (status === 429) {
    return new TxLineDiagnosticError(
      "rate_limited",
      "TxLINE rate-limited the diagnostic request. Retry later.",
      step,
      status,
    );
  }
  if (status === 404) {
    return new TxLineDiagnosticError(
      "no_data",
      "TxLINE returned no " + step + " data for this fixture.",
      step,
      status,
    );
  }
  return new TxLineDiagnosticError(
    "provider_error",
    "TxLINE " + step + " request failed with HTTP " + status + ".",
    step,
    status,
  );
}

async function requestArray(
  config: TxLineDiagnosticConfig,
  path: string,
  step: DiagnosticStep,
  fetchImpl: FetchLike,
  query?: Record<string, string | number>,
): Promise<ArrayResponse> {
  const startedAt = performance.now();
  const url = new URL(config.apiBaseUrl + path);
  for (const [name, value] of Object.entries(query ?? {})) {
    url.searchParams.set(name, String(value));
  }
  let response: Response;
  try {
    response = await fetchImpl(url, {
      headers: {
        Authorization: "Bearer " + config.jwt,
        "X-Api-Token": config.apiToken,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(config.timeoutMs),
    });
  } catch (error) {
    const timeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    throw new TxLineDiagnosticError(
      timeout ? "timeout" : "network_error",
      timeout
        ? "TxLINE " + step + " request exceeded the configured timeout."
        : "TxLINE " + step + " request failed before a response was received.",
      step,
    );
  }

  if (!response.ok) throw classifyHttpError(response.status, step);

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new TxLineDiagnosticError(
      "invalid_payload",
      "TxLINE " + step + " response was not valid JSON.",
      step,
      response.status,
    );
  }

  const parsed = z.array(z.unknown()).safeParse(payload);
  if (!parsed.success) {
    throw new TxLineDiagnosticError(
      "invalid_payload",
      "TxLINE " + step + " response was not a JSON array.",
      step,
      response.status,
    );
  }
  if (parsed.data.length === 0) {
    throw new TxLineDiagnosticError(
      "no_data",
      "TxLINE returned an empty " + step + " snapshot.",
      step,
      response.status,
    );
  }

  return {
    data: parsed.data,
    latencyMs: Math.round(performance.now() - startedAt),
  };
}


function fixtureSides(fixture: DiagnosticFixture): { home: string; away: string } {
  return fixture.Participant1IsHome
    ? { home: fixture.Participant1, away: fixture.Participant2 }
    : { home: fixture.Participant2, away: fixture.Participant1 };
}

function candidateFixtures(
  fixtures: DiagnosticFixture[],
  config: TxLineDiagnosticConfig,
  now: Date,
): DiagnosticFixture[] {
  if (config.fixtureId) {
    const selected = fixtures.find((fixture) => String(fixture.FixtureId) === config.fixtureId);
    if (!selected) {
      throw new TxLineDiagnosticError(
        "fixture_not_found",
        "The configured diagnostic fixture was not present in the fixtures snapshot.",
        "selection",
      );
    }
    return [selected];
  }

  const nowMs = now.getTime();
  const past = fixtures
    .filter((fixture) => epochMilliseconds(fixture.StartTime) <= nowMs)
    .sort((a, b) => epochMilliseconds(b.StartTime) - epochMilliseconds(a.StartTime));
  const future = fixtures
    .filter((fixture) => epochMilliseconds(fixture.StartTime) > nowMs)
    .sort((a, b) => epochMilliseconds(a.StartTime) - epochMilliseconds(b.StartTime));
  return [...past, ...future].slice(0, config.maxFixtures);
}

function diagnosticFailure(reason: unknown): TxLineDiagnosticError {
  return reason instanceof TxLineDiagnosticError
    ? reason
    : new TxLineDiagnosticError(
        "provider_error",
        "TxLINE diagnostic failed with an unexpected provider error.",
        "selection",
      );
}

function shouldStop(error: TxLineDiagnosticError): boolean {
  return error.code !== "no_data";
}

export async function runTxLineLiveDiagnostic(
  config: TxLineDiagnosticConfig,
  options: { fetchImpl?: FetchLike; now?: Date } = {},
): Promise<TxLineDiagnosticReport> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? new Date();
  const fixtureResponse = await requestArray(config, "/fixtures/snapshot", "fixtures", fetchImpl);
  const parsedFixtures = z.array(TxLineFixtureSchema).safeParse(fixtureResponse.data);
  if (!parsedFixtures.success) {
    throw new TxLineDiagnosticError(
      "invalid_payload",
      "TxLINE fixtures response did not match the documented snapshot contract.",
      "fixtures",
    );
  }

  const candidates = candidateFixtures(parsedFixtures.data, config, now);
  for (const fixture of candidates) {
    const fixtureId = String(fixture.FixtureId);
    const [odds, scores] = await Promise.allSettled([
      requestArray(
        config,
        "/odds/snapshot/" + encodeURIComponent(fixtureId),
        "odds",
        fetchImpl,
      ),
      requestArray(
        config,
        "/scores/snapshot/" + encodeURIComponent(fixtureId),
        "scores",
        fetchImpl,
      ),
    ]);

    if (odds.status === "fulfilled" && scores.status === "fulfilled") {
      let currentOddsRecords: TxLineOddsRecord[];
      let current: ReturnType<typeof chooseOneXTwo>;
      try {
        currentOddsRecords = parseTxLineOddsRecords(odds.value.data, fixtureId);
        current = chooseOneXTwo(currentOddsRecords, fixture.Participant1IsHome);
        calculateMarketProbabilities(current.odds);
      } catch {
        throw new TxLineDiagnosticError(
          "invalid_payload",
          "TxLINE odds response did not contain a processable 1X2 market with three valid probabilities.",
          "odds",
        );
      }

      try {
        normalizeTxLineScoreSnapshot(
          scores.value.data,
          fixtureId,
          normalizeFixture(fixture),
          fixture.Participant1IsHome,
        );
      } catch {
        throw new TxLineDiagnosticError(
          "invalid_payload",
          "TxLINE scores response was not processable for the selected fixture.",
          "scores",
        );
      }

      let historical: DiagnosticHistoricalResult;
      try {
        const historicalResponse = await requestArray(
          config,
          "/odds/snapshot/" + encodeURIComponent(fixtureId),
          "historical",
          fetchImpl,
          { asOf: Math.max(0, epochMilliseconds(current.record.Ts) - 60_000) },
        );
        const historicalRecords = parseTxLineOddsRecords(historicalResponse.data, fixtureId);
        chooseOneXTwo(
          historicalRecords,
          fixture.Participant1IsHome,
          marketIdentityKey(current.record),
        );
        historical = {
          status: "ok",
          recordCount: historicalRecords.length,
          latencyMs: historicalResponse.latencyMs,
        };
      } catch {
        historical = {
          status: "unavailable",
          reason: "A comparable historical market snapshot was not processable; temporal comparison is not homologated.",
        };
      }
      const sides = fixtureSides(fixture);
      return {
        status: "ok",
        network: config.network,
        apiHost: new URL(config.apiBaseUrl).host,
        fixtureCount: parsedFixtures.data.length,
        selectedFixture: {
          id: fixtureId,
          ...sides,
          competition: fixture.Competition,
          startTime: new Date(epochMilliseconds(fixture.StartTime)).toISOString(),
        },
        steps: {
          fixtures: {
            status: "ok",
            recordCount: parsedFixtures.data.length,
            latencyMs: fixtureResponse.latencyMs,
          },
          odds: {
            status: "ok",
            recordCount: currentOddsRecords.length,
            latencyMs: odds.value.latencyMs,
          },
          historical,
          scores: {
            status: "ok",
            recordCount: scores.value.data.length,
            latencyMs: scores.value.latencyMs,
          },
        },
        checkedAt: new Date().toISOString(),
      };
    }

    const failures = [odds, scores]
      .filter((result): result is PromiseRejectedResult => result.status === "rejected")
      .map((result) => diagnosticFailure(result.reason));
    const terminal = failures.find(shouldStop);
    if (terminal) throw terminal;
  }

  throw new TxLineDiagnosticError(
    "no_fixture_with_data",
    "No fixture exposed both non-empty odds and scores snapshots across " +
      candidates.length +
      " checked candidate(s).",
    "selection",
  );
}

export function safeDiagnosticError(error: unknown): {
  status: "error";
  code: DiagnosticErrorCode;
  step: DiagnosticStep;
  message: string;
  httpStatus?: number;
} {
  if (error instanceof TxLineConfigurationError) {
    return {
      status: "error",
      code: "configuration_error",
      step: "configuration",
      message: error.message,
    };
  }
  const diagnostic = diagnosticFailure(error);
  return {
    status: "error",
    code: diagnostic.code,
    step: diagnostic.step,
    message: diagnostic.message,
    ...(diagnostic.httpStatus ? { httpStatus: diagnostic.httpStatus } : {}),
  };
}
