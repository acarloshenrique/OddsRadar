import { NextResponse } from "next/server";

import { generateInsight } from "@/lib/agent";
import { apiError } from "@/lib/http";
import { GenerateInsightRequestSchema } from "@/lib/schemas";
import { createRequestId, logEvent } from "@/lib/telemetry";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const requestId = createRequestId();
  const startedAt = performance.now();
  try {
    const payload = GenerateInsightRequestSchema.parse(await request.json());
    const insight = await generateInsight(payload);
    logEvent("info", {
      request_id: requestId,
      workflow: "generate_insight",
      provider: insight.metadata.generated_by,
      fallback_used: insight.metadata.fallback_used,
      model: insight.metadata.model,
      latency_ms: Math.round(performance.now() - startedAt),
    });
    return NextResponse.json({ insight, request_id: requestId });
  } catch (error) {
    return apiError(error, "generate_insight", requestId);
  }
}
