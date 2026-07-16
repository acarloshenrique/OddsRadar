import { NextResponse } from "next/server";

import { apiError } from "@/lib/http";
import { createRequestId, logEvent } from "@/lib/telemetry";
import { getOdds } from "@/lib/txline";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ fixtureId: string }> },
) {
  const requestId = createRequestId();
  const startedAt = performance.now();
  try {
    const { fixtureId } = await params;
    const snapshot = await getOdds(fixtureId);
    logEvent("info", {
      request_id: requestId,
      workflow: "odds_snapshot",
      fixture_id: fixtureId,
      provider: snapshot.source.provider,
      fallback_used: snapshot.source.fallback_used,
      latency_ms: Math.round(performance.now() - startedAt),
    });
    return NextResponse.json({ ...snapshot, request_id: requestId });
  } catch (error) {
    return apiError(error, "odds_snapshot", requestId);
  }
}
