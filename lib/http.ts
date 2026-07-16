import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { createRequestId, logEvent } from "@/lib/telemetry";

export function apiError(error: unknown, workflow: string, requestId = createRequestId()) {
  const validation = error instanceof ZodError;
  const message = validation
    ? "The request payload is invalid."
    : error instanceof Error
      ? error.message
      : "An unexpected error occurred.";
  const code = validation ? "validation_error" : "provider_error";
  const status = validation ? 400 : /not found/i.test(message) ? 404 : 500;

  logEvent(status >= 500 ? "error" : "warn", {
    request_id: requestId,
    workflow,
    error_category: code,
    message,
  });

  return NextResponse.json(
    {
      error: {
        code: status === 404 ? "not_found" : code,
        message,
        request_id: requestId,
        ...(validation ? { details: error.flatten() } : {}),
      },
    },
    { status },
  );
}
