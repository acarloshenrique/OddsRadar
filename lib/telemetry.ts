export type LogLevel = "info" | "warn" | "error";

type LogPayload = {
  request_id?: string;
  workflow: string;
  latency_ms?: number;
  provider?: string;
  fallback_used?: boolean;
  error_category?: string;
  [key: string]: unknown;
};

export function createRequestId(): string {
  return crypto.randomUUID();
}

export function logEvent(level: LogLevel, payload: LogPayload): void {
  const event = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    ...payload,
  });

  if (level === "error") {
    console.error(event);
    return;
  }

  if (level === "warn") {
    console.warn(event);
    return;
  }

  console.info(event);
}
