import { createHash } from "node:crypto";

type Bucket = {
  count: number;
  resetAt: number;
};

type RateLimitOptions = {
  limit: number;
  windowMs: number;
  now?: () => number;
};

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS_BEFORE_CLEANUP = 10_000;

export class RateLimitError extends Error {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super("Too many requests.");
    this.name = "RateLimitError";
    this.retryAfterSeconds = Math.max(1, retryAfterSeconds);
  }
}

function clientIdentity(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const candidate = request.headers.get("x-real-ip")?.trim() || forwarded || "anonymous";
  const bounded = candidate.slice(0, 128).replace(/[^a-zA-Z0-9:._-]/gu, "_");
  return createHash("sha256").update(bounded).digest("hex");
}

function cleanupExpiredBuckets(now: number): void {
  if (buckets.size < MAX_BUCKETS_BEFORE_CLEANUP) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function enforceRateLimit(
  request: Request,
  namespace: string,
  options: RateLimitOptions,
): void {
  const limit = Math.max(1, Math.trunc(options.limit));
  const windowMs = Math.max(1_000, Math.trunc(options.windowMs));
  const now = options.now?.() ?? Date.now();
  cleanupExpiredBuckets(now);

  const key = `${namespace}:${clientIdentity(request)}`;
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (current.count >= limit) {
    throw new RateLimitError(Math.ceil((current.resetAt - now) / 1_000));
  }

  current.count += 1;
}

export function resetRateLimitsForTests(): void {
  buckets.clear();
}
