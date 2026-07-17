import { describe, expect, it } from "vitest";

import { TxLineAuthClient, type TxLineFetchLike } from "@/lib/txline-auth";

const environment = {
  TXLINE_NETWORK: "devnet",
  TXLINE_API_TOKEN: "api-token",
  TXLINE_TIMEOUT_MS: "8000",
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function authorization(init?: RequestInit): string | null {
  return new Headers(init?.headers).get("Authorization");
}

describe("TxLINE guest JWT lifecycle", () => {
  it("renews a missing JWT before the first data request", async () => {
    const calls: Array<{ url: string; authorization: string | null }> = [];
    const fetchImpl: TxLineFetchLike = async (input, init) => {
      const url = String(input);
      calls.push({ url, authorization: authorization(init) });
      if (url.endsWith("/auth/guest/start")) return jsonResponse({ token: "fresh-jwt" });
      return jsonResponse({ ok: true });
    };
    const client = new TxLineAuthClient(environment, fetchImpl);

    await expect(client.requestJson("/fixtures/snapshot", { league: 1 })).resolves.toEqual({
      ok: true,
    });
    expect(calls).toHaveLength(2);
    expect(calls[0].url).toContain("txline-dev.txodds.com/auth/guest/start");
    expect(calls[1].url).toContain("/api/fixtures/snapshot?league=1");
    expect(calls[1].authorization).toBe("Bearer fresh-jwt");
  });

  it("renews once after HTTP 401 and retries with the fresh JWT", async () => {
    const calls: Array<{ url: string; authorization: string | null }> = [];
    const fetchImpl: TxLineFetchLike = async (input, init) => {
      const url = String(input);
      calls.push({ url, authorization: authorization(init) });
      if (calls.length === 1) return jsonResponse({ error: "expired" }, 401);
      if (url.endsWith("/auth/guest/start")) return jsonResponse({ token: "renewed-jwt" });
      return jsonResponse({ fixtures: [] });
    };
    const client = new TxLineAuthClient({
      ...environment,
      TXLINE_GUEST_JWT: "expired-jwt",
    }, fetchImpl);

    await expect(client.requestJson("/fixtures/snapshot")).resolves.toEqual({ fixtures: [] });
    expect(calls).toHaveLength(3);
    expect(calls[0].authorization).toBe("Bearer expired-jwt");
    expect(calls[1].url).toContain("/auth/guest/start");
    expect(calls[2].authorization).toBe("Bearer renewed-jwt");
  });

  it("does not renew or retry an authorization failure", async () => {
    let callCount = 0;
    const fetchImpl: TxLineFetchLike = async () => {
      callCount += 1;
      return jsonResponse({ error: "forbidden" }, 403);
    };
    const client = new TxLineAuthClient({
      ...environment,
      TXLINE_GUEST_JWT: "valid-jwt",
    }, fetchImpl);

    await expect(client.requestJson("/fixtures/snapshot")).rejects.toMatchObject({
      httpStatus: 403,
    });
    expect(callCount).toBe(1);
  });

  it("rejects an invalid guest-session response as a provider failure", async () => {
    const fetchImpl: TxLineFetchLike = async () => jsonResponse({});
    const client = new TxLineAuthClient(environment, fetchImpl);

    await expect(client.requestJson("/fixtures/snapshot")).rejects.toMatchObject({
      httpStatus: 502,
    });
  });
});
