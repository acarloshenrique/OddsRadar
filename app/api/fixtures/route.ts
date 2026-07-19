import { NextResponse } from "next/server";

import { apiError } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createRequestId, logEvent } from "@/lib/telemetry";
import { getFixtures } from "@/lib/txline";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = createRequestId();
  const startedAt = performance.now();
  try {
    enforceRateLimit(request, "fixtures", { limit: 60, windowMs: 60_000 });
    const result = await getFixtures();
    logEvent("info", {
      request_id: requestId,
      workflow: "fixtures_snapshot",
      provider: result.source.provider,
      fallback_used: result.source.fallback_used,
      latency_ms: Math.round(performance.now() - startedAt),
    });
    return NextResponse.json({ ...result, request_id: requestId });
  } catch (error) {
    return apiError(error, "fixtures_snapshot", requestId);
  }
}
