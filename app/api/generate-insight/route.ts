import { NextResponse } from "next/server";

import { generateInsight } from "@/lib/agent";
import { apiError } from "@/lib/http";
import { calculateMovementAnalysis } from "@/lib/odds";
import { enforceRateLimit } from "@/lib/rate-limit";
import { GenerateInsightRequestSchema } from "@/lib/schemas";
import { createRequestId, logEvent } from "@/lib/telemetry";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const requestId = createRequestId();
  const startedAt = performance.now();
  try {
    enforceRateLimit(request, "generate-insight", { limit: 10, windowMs: 60_000 });
    const payload = GenerateInsightRequestSchema.parse(await request.json());
    const canonicalAnalysis = calculateMovementAnalysis(
      payload.previous_odds,
      payload.current_odds,
    );
    const analysisDiverged = JSON.stringify(payload.analysis) !== JSON.stringify(canonicalAnalysis);
    const insight = await generateInsight({ ...payload, analysis: canonicalAnalysis });
    logEvent("info", {
      request_id: requestId,
      workflow: "generate_insight",
      provider: insight.metadata.generated_by,
      fallback_used: insight.metadata.fallback_used,
      model: insight.metadata.model,
      latency_ms: Math.round(performance.now() - startedAt),
      analysis_diverged: analysisDiverged,
    });
    return NextResponse.json({ insight, request_id: requestId });
  } catch (error) {
    return apiError(error, "generate_insight", requestId);
  }
}
