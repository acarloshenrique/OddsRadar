import { NextResponse } from "next/server";

import { apiError } from "@/lib/http";
import { calculateMovementAnalysis } from "@/lib/odds";
import { enforceRateLimit } from "@/lib/rate-limit";
import { AnalyzeMovementRequestSchema } from "@/lib/schemas";
import { createRequestId, logEvent } from "@/lib/telemetry";

export async function POST(request: Request) {
  const requestId = createRequestId();
  const startedAt = performance.now();
  try {
    enforceRateLimit(request, "analyze-movement", { limit: 60, windowMs: 60_000 });
    const payload = AnalyzeMovementRequestSchema.parse(await request.json());
    const analysis = calculateMovementAnalysis(payload.previous_odds, payload.current_odds);
    logEvent("info", {
      request_id: requestId,
      workflow: "analyze_movement",
      severity: analysis.movement.severity,
      latency_ms: Math.round(performance.now() - startedAt),
    });
    return NextResponse.json({ analysis, request_id: requestId });
  } catch (error) {
    return apiError(error, "analyze_movement", requestId);
  }
}
