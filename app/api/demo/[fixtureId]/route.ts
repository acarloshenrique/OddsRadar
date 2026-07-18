import { NextResponse } from "next/server";

import { getDemoScenario } from "@/lib/demo-data";
import { createRequestId, logEvent } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ fixtureId: string }> },
) {
  const requestId = createRequestId();
  const { fixtureId } = await params;
  const scenario = getDemoScenario(fixtureId);
  if (!scenario) {
    return NextResponse.json(
      {
        error: {
          code: "not_found",
          message: "No illustrative replay is configured for this fixture.",
          request_id: requestId,
        },
      },
      { status: 404 },
    );
  }
  logEvent("info", {
    request_id: requestId,
    workflow: "demo_scenario",
    fixture_id: fixtureId,
    scenario_id: scenario.id,
    frame_count: scenario.frames.length,
  });
  return NextResponse.json({ scenario, request_id: requestId });
}
