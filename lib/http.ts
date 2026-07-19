import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { RateLimitError } from "@/lib/rate-limit";
import { createRequestId, logEvent } from "@/lib/telemetry";

function sanitizedErrorSummary(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  return raw
    .replace(/bearer\s+[a-z0-9._~+/=-]+/giu, "Bearer [REDACTED]")
    .replace(/\b(?:api[-_ ]?key|token|secret|authorization)\s*[:=]\s*\S+/giu, "[REDACTED]")
    .replace(/\b[a-z0-9_-]{32,}\b/giu, "[REDACTED]")
    .slice(0, 300);
}

export function apiError(error: unknown, workflow: string, requestId = createRequestId()) {
  const validation = error instanceof ZodError;
  const rateLimited = error instanceof RateLimitError;
  const internalMessage = error instanceof Error ? error.message : "Unexpected non-error value";
  const notFound = !validation && !rateLimited && /not found/iu.test(internalMessage);
  const status = validation ? 400 : rateLimited ? 429 : notFound ? 404 : 500;
  const code = validation
    ? "validation_error"
    : rateLimited
      ? "rate_limited"
      : notFound
        ? "not_found"
        : "provider_error";
  const message = validation
    ? "The request payload is invalid."
    : rateLimited
      ? "Too many requests. Please retry shortly."
      : notFound
        ? "The requested resource was not found."
        : "The service could not complete the request.";

  logEvent(status >= 500 ? "error" : "warn", {
    request_id: requestId,
    workflow,
    error_category: code,
    error_name: error instanceof Error ? error.name : "UnknownError",
    message: sanitizedErrorSummary(error),
  });

  return NextResponse.json(
    {
      error: {
        code,
        message,
        request_id: requestId,
        ...(validation ? { details: error.flatten() } : {}),
      },
    },
    {
      status,
      ...(rateLimited
        ? { headers: { "Retry-After": String(error.retryAfterSeconds) } }
        : {}),
    },
  );
}
