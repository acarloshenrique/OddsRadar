import {
  TXLINE_OFFICIAL_CONFIG,
  resolveTxLineApiBaseUrl,
  resolveTxLineNetwork,
  type TxLineEnvironment,
  type TxLineNetwork,
} from "@/lib/txline-config";

export type TxLineFetchLike = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export class TxLineProviderError extends Error {
  constructor(message: string, public readonly httpStatus?: number) {
    super(message);
    this.name = "TxLineProviderError";
  }
}

function timeoutMilliseconds(env: TxLineEnvironment): number {
  const parsed = Number(env.TXLINE_TIMEOUT_MS ?? 8_000);
  return Number.isInteger(parsed) && parsed >= 1_000 && parsed <= 30_000 ? parsed : 8_000;
}

function guestToken(payload: unknown): string | null {
  return payload &&
    typeof payload === "object" &&
    "token" in payload &&
    typeof (payload as { token: unknown }).token === "string"
    ? (payload as { token: string }).token
    : null;
}

export class TxLineAuthClient {
  private runtimeJwt: string | null = null;
  private runtimeNetwork: TxLineNetwork | null = null;
  private runtimeApiToken: string | null = null;
  private refreshPromise: Promise<string> | null = null;
  private refreshKey: string | null = null;

  constructor(
    private readonly env: TxLineEnvironment = process.env,
    private readonly fetchImpl: TxLineFetchLike = fetch,
  ) {}

  private apiToken(): string {
    const token = this.env.TXLINE_API_TOKEN?.trim();
    if (!token) {
      throw new TxLineProviderError(
        "TXLINE_API_TOKEN is required when TXLINE_MODE=live.",
      );
    }
    return token;
  }

  private cachedJwt(network: TxLineNetwork, apiToken: string): string | null {
    if (
      this.runtimeJwt &&
      this.runtimeNetwork === network &&
      this.runtimeApiToken === apiToken
    ) {
      return this.runtimeJwt;
    }
    return this.env.TXLINE_GUEST_JWT?.trim() || null;
  }

  private async renewGuestJwt(
    network: TxLineNetwork,
    apiToken: string,
  ): Promise<string> {
    const key = network + ":" + apiToken;
    if (this.refreshPromise && this.refreshKey === key) return this.refreshPromise;

    const refresh = (async () => {
      const response = await this.fetchImpl(
        TXLINE_OFFICIAL_CONFIG[network].apiOrigin + "/auth/guest/start",
        {
          method: "POST",
          cache: "no-store",
          signal: AbortSignal.timeout(timeoutMilliseconds(this.env)),
        },
      );
      const payload: unknown = await response.json().catch(() => null);
      const token = guestToken(payload);
      if (!response.ok || !token) {
        const status = response.ok ? 502 : response.status || 502;
        throw new TxLineProviderError(
          "TxLINE guest JWT renewal failed with HTTP " + status + ".",
          status,
        );
      }
      this.runtimeJwt = token;
      this.runtimeNetwork = network;
      this.runtimeApiToken = apiToken;
      return token;
    })();

    this.refreshPromise = refresh;
    this.refreshKey = key;
    try {
      return await refresh;
    } finally {
      if (this.refreshPromise === refresh) {
        this.refreshPromise = null;
        this.refreshKey = null;
      }
    }
  }

  private async dataRequest(
    url: URL,
    jwt: string,
    apiToken: string,
  ): Promise<Response> {
    return this.fetchImpl(url, {
      headers: {
        Authorization: "Bearer " + jwt,
        "X-Api-Token": apiToken,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMilliseconds(this.env)),
    });
  }

  async requestJson(
    path: string,
    query?: Record<string, string | number>,
  ): Promise<unknown> {
    const network = resolveTxLineNetwork(this.env);
    const apiToken = this.apiToken();
    const url = new URL(resolveTxLineApiBaseUrl(this.env, network) + path);
    for (const [key, value] of Object.entries(query ?? {})) {
      url.searchParams.set(key, String(value));
    }

    let jwt =
      this.cachedJwt(network, apiToken) ??
      (await this.renewGuestJwt(network, apiToken));
    let response = await this.dataRequest(url, jwt, apiToken);
    if (response.status === 401) {
      jwt = await this.renewGuestJwt(network, apiToken);
      response = await this.dataRequest(url, jwt, apiToken);
    }

    if (!response.ok) {
      throw new TxLineProviderError(
        "TxLINE request failed with HTTP " + response.status + ".",
        response.status,
      );
    }
    try {
      return await response.json();
    } catch {
      throw new TxLineProviderError("TxLINE returned an invalid JSON response.");
    }
  }
}

const defaultTxLineAuthClient = new TxLineAuthClient();

export function requestTxLineJson(
  path: string,
  query?: Record<string, string | number>,
): Promise<unknown> {
  return defaultTxLineAuthClient.requestJson(path, query);
}
