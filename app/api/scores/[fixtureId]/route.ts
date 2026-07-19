import { NextResponse } from "next/server";

import { apiError } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createRequestId, logEvent } from "@/lib/telemetry";
import { getScore } from "@/lib/txline";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ fixtureId: string }> },
) {
  const requestId = createRequestId();
  const startedAt = performance.now();
  try {
    enforceRateLimit(request, "scores", { limit: 60, windowMs: 60_000 });
    const { fixtureId } = await params;
    const requestedFrame = Number.parseInt(new URL(request.url).searchParams.get("frame") ?? "0", 10);
    const demoFrame = Number.isInteger(requestedFrame) ? requestedFrame : 0;
    const snapshot = await getScore(fixtureId, demoFrame);
    logEvent("info", {
      request_id: requestId,
      workflow: "score_snapshot",
      fixture_id: fixtureId,
      provider: snapshot.source.provider,
      fallback_used: snapshot.source.fallback_used,
      latency_ms: Math.round(performance.now() - startedAt),
    });
    return NextResponse.json({ ...snapshot, request_id: requestId });
  } catch (error) {
    return apiError(error, "score_snapshot", requestId);
  }
}
