import { afterEach, describe, expect, it } from "vitest";

import { apiError } from "@/lib/http";
import {
  enforceRateLimit,
  RateLimitError,
  resetRateLimitsForTests,
} from "@/lib/rate-limit";

afterEach(() => resetRateLimitsForTests());

describe("API rate limiting", () => {
  it("isolates namespaces and rejects requests after the configured limit", () => {
    const request = new Request("http://localhost/api/test", {
      headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
    });
    const options = { limit: 2, windowMs: 60_000, now: () => 1_000 };

    expect(() => enforceRateLimit(request, "insight", options)).not.toThrow();
    expect(() => enforceRateLimit(request, "insight", options)).not.toThrow();
    expect(() => enforceRateLimit(request, "other", options)).not.toThrow();
    expect(() => enforceRateLimit(request, "insight", options)).toThrow(RateLimitError);
  });

  it("returns a safe 429 response with Retry-After", async () => {
    const response = apiError(new RateLimitError(12), "test", "request-1");
    const body = await response.json();

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("12");
    expect(body.error.code).toBe("rate_limited");
  });

  it("does not expose provider secrets in the public response", async () => {
    const response = apiError(
      new Error("Authorization: Bearer secret-token-value-12345678901234567890"),
      "test",
      "request-2",
    );
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(JSON.stringify(body)).not.toContain("secret-token");
    expect(body.error.message).toBe("The service could not complete the request.");
  });
});
