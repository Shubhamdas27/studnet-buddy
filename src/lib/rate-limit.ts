type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

type RateLimitOptions = {
  key: string;
  limit: number;
  windowMs: number;
};

type RateLimitResult = {
  success: boolean;
  remaining: number;
  retryAfterMs: number;
};

export function takeRateLimit(options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(options.key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(options.key, {
      count: 1,
      resetAt: now + options.windowMs,
    });

    return {
      success: true,
      remaining: options.limit - 1,
      retryAfterMs: options.windowMs,
    };
  }

  if (bucket.count >= options.limit) {
    return {
      success: false,
      remaining: 0,
      retryAfterMs: Math.max(bucket.resetAt - now, 0),
    };
  }

  const nextBucket: Bucket = {
    ...bucket,
    count: bucket.count + 1,
  };

  buckets.set(options.key, nextBucket);

  return {
    success: true,
    remaining: Math.max(options.limit - nextBucket.count, 0),
    retryAfterMs: Math.max(nextBucket.resetAt - now, 0),
  };
}

export function getRequestIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() ?? "unknown";
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }

  return "unknown";
}
