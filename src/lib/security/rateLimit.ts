import { NextResponse, type NextRequest } from "next/server";

interface BucketRecord {
  timestamps: number[];
}

const rateLimitStore = new Map<string, BucketRecord>();
let lastPrunedAt = Date.now();

/**
 * Extracts best-effort client IP address from standard proxy/Netlify/Next.js headers.
 */
export function getClientIp(request: NextRequest): string {
  const netlifyIp = request.headers.get("x-nf-client-connection-ip");
  if (netlifyIp) return netlifyIp.trim();

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  return "unknown-client";
}

function pruneExpiredBuckets(now: number, maxWindowMs: number): void {
  if (now - lastPrunedAt < 60_000) return;
  lastPrunedAt = now;
  const cutoff = now - maxWindowMs;
  for (const [key, entry] of rateLimitStore.entries()) {
    entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);
    if (entry.timestamps.length === 0) {
      rateLimitStore.delete(key);
    }
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Sliding-window per-instance rate limiter for public endpoints.
 * Note: For distributed multi-region serverless scaling on Netlify Edge, pair this
 * with Netlify Edge rate limiting rules or an external Redis/Upstash store.
 */
export function checkRateLimit(
  request: NextRequest,
  bucketKey: string,
  maxRequests = 12,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  pruneExpiredBuckets(now, Math.max(windowMs, 300_000));

  const ip = getClientIp(request);
  const storeKey = `${bucketKey}:${ip}`;
  const cutoff = now - windowMs;

  const existing = rateLimitStore.get(storeKey) ?? { timestamps: [] };
  const recent = existing.timestamps.filter((ts) => ts > cutoff);

  if (recent.length >= maxRequests) {
    const oldestInWindow = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + windowMs - now) / 1000)
    );
    rateLimitStore.set(storeKey, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  rateLimitStore.set(storeKey, { timestamps: recent });

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}

export function rateLimitedResponse(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    {
      error: `Too many requests from this network address. Please wait ${retryAfterSeconds} seconds and try again.`,
      retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
        "Cache-Control": "no-store",
      },
    }
  );
}
