import { afterEach, describe, expect, it } from "vitest";

import { getOdds } from "@/lib/txline";

const originalMode = process.env.TXLINE_MODE;
const originalJwt = process.env.TXLINE_GUEST_JWT;
const originalToken = process.env.TXLINE_API_TOKEN;

afterEach(() => {
  if (originalMode === undefined) delete process.env.TXLINE_MODE;
  else process.env.TXLINE_MODE = originalMode;
  if (originalJwt === undefined) delete process.env.TXLINE_GUEST_JWT;
  else process.env.TXLINE_GUEST_JWT = originalJwt;
  if (originalToken === undefined) delete process.env.TXLINE_API_TOKEN;
  else process.env.TXLINE_API_TOKEN = originalToken;
});

describe.sequential("TxLINE fallback", () => {
  it("returns explicit mock fallback data when live credentials are absent", async () => {
    process.env.TXLINE_MODE = "live";
    delete process.env.TXLINE_GUEST_JWT;
    delete process.env.TXLINE_API_TOKEN;

    const result = await getOdds("12345");

    expect(result.source.mode).toBe("mock");
    expect(result.source.fallback_used).toBe(true);
    expect(result.source.warning).toContain("Live TxLINE unavailable");
    expect(result.fixture.id).toBe("12345");
  });
});
