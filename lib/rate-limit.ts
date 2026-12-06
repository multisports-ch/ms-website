import type { NextRequest } from "next/server";

// Best-effort, in-memory limiter. On Vercel each serverless instance has its own
// memory, so this slows down abuse but is not a hard guarantee. Swap for a shared
// store (e.g. Upstash Redis) or Vercel Firewall rules if stronger limits are needed.
const hitsByKey = new Map<string, number[]>();
const MAX_KEYS = 10_000;

export function isRateLimited(key: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    if (hitsByKey.size > MAX_KEYS) hitsByKey.clear();

    const recentHits = (hitsByKey.get(key) ?? []).filter((time) => now - time < windowMs);
    if (recentHits.length >= limit) {
        hitsByKey.set(key, recentHits);
        return true;
    }

    recentHits.push(now);
    hitsByKey.set(key, recentHits);
    return false;
}

export function getClientIp(req: NextRequest): string {
    return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export const tooManyRequestsMessage = "Trop de tentatives. Veuillez réessayer dans quelques minutes.";
