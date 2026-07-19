import { afterEach, describe, expect, it } from "vitest";

import { POST } from "@/app/api/generate-insight/route";
import { calculateMovementAnalysis } from "@/lib/odds";

const originalKey = process.env.OPENAI_API_KEY;

afterEach(() => {
  if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = originalKey;
});

function requestPayload() {
  const previous = { home: 2.1, draw: 3.2, away: 3.6 };
  const current = { home: 1.45, draw: 5.2, away: 7.8 };
  return {
    fixture: {
      id: "fixture_mock_001",
      home: "Brazil",
      away: "Argentina",
      minute: 62,
      score: "1-0",
      status: "live" as const,
      competition: "World Cup 2026",
    },
    market: "1x2" as const,
    previous_odds: previous,
    current_odds: current,
    last_event: "home_goal",
    source: {
      mode: "mock" as const,
      provider: "Mock" as const,
      fetched_at: "2026-07-15T12:00:00.000Z",
      fallback_used: false,
      data_classification: "illustrative_replay" as const,
    },
    analysis: calculateMovementAnalysis(current, current),
  };
}

async function postJson(payload: unknown): Promise<Response> {
  return POST(new Request("http://localhost/api/generate-insight", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }));
}

describe("generate insight API authority", () => {
  it("ignores manipulated client analysis and recalculates severity on the server", async () => {
    delete process.env.OPENAI_API_KEY;

    const manipulatedResponse = await postJson(requestPayload());
    const manipulatedBody = await manipulatedResponse.json();
    const canonicalPayload = requestPayload();
    canonicalPayload.analysis = calculateMovementAnalysis(
      canonicalPayload.previous_odds,
      canonicalPayload.current_odds,
    );
    const canonicalResponse = await postJson(canonicalPayload);
    const canonicalBody = await canonicalResponse.json();

    expect(manipulatedResponse.status).toBe(200);
    expect(manipulatedBody.insight.severity).toBe("critical");
    expect(manipulatedBody.insight.what_changed).toContain("23.62");
    expect({ ...manipulatedBody.insight, metadata: undefined })
      .toEqual({ ...canonicalBody.insight, metadata: undefined });
  });

  it("rejects decimal odds less than or equal to one", async () => {
    const payload = requestPayload();
    payload.current_odds.home = 1;

    const response = await postJson(payload);

    expect(response.status).toBe(400);
  });

  it("rejects oversized or control-character event text", async () => {
    const payload = requestPayload();
    payload.last_event = "event\u0000" + "x".repeat(130);

    const response = await postJson(payload);

    expect(response.status).toBe(400);
  });
});
