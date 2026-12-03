import { getServerEnv } from './env'

interface RateBucket {
  count: number
  resetAt: number
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __authRateBuckets?: Map<string, RateBucket>
}

const buckets: Map<string, RateBucket> =
  globalForRateLimit.__authRateBuckets || new Map<string, RateBucket>()
globalForRateLimit.__authRateBuckets = buckets

function pruneExpired(now: number) {
  if (buckets.size < 1000) return
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) {
      buckets.delete(key)
    }
  }
}

function isBucketBlocked(key: string, max: number, now: number): number {
  const entry = buckets.get(key)
  if (!entry) return 0
  if (entry.resetAt <= now) {
    buckets.delete(key)
    return 0
  }
  return entry.count >= max ? Math.ceil((entry.resetAt - now) / 1000) : 0
}

function incrementBucket(key: string, windowSec: number, now: number): number {
  const existing = buckets.get(key)
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowSec * 1000 })
    return 1
  }
  existing.count += 1
  return existing.count
}

export function checkLoginRateLimit(
  email: string,
  ip: string,
): { allowed: true } | { allowed: false; retryAfterSec: number; reason: string } {
  const env = getServerEnv()
  const now = Date.now()
  pruneExpired(now)

  const pairWait = isBucketBlocked(`login:pair:${email}:${ip}`, env.loginAttemptMax, now)
  if (pairWait > 0) {
    return { allowed: false, retryAfterSec: pairWait, reason: 'pair_limit' }
  }

  const accountWait = isBucketBlocked(`login:account:${email}`, env.loginAccountMax, now)
  if (accountWait > 0) {
    return { allowed: false, retryAfterSec: accountWait, reason: 'account_limit' }
  }

  const ipWait = isBucketBlocked(`login:ip:${ip}`, env.loginIpMax, now)
  if (ipWait > 0) {
    return { allowed: false, retryAfterSec: ipWait, reason: 'ip_limit' }
  }

  return { allowed: true }
}

export function recordLoginFailure(email: string, ip: string) {
  const env = getServerEnv()
  const now = Date.now()
  pruneExpired(now)

  incrementBucket(`login:pair:${email}:${ip}`, env.loginAttemptWindowSec, now)
  incrementBucket(`login:account:${email}`, env.loginAccountWindowSec, now)
  incrementBucket(`login:ip:${ip}`, env.loginIpWindowSec, now)
}

export function clearLoginFailures(email: string, ip: string) {
  // Per playbook §6: clear only pair bucket on success; account and IP buckets stay
  buckets.delete(`login:pair:${email}:${ip}`)
}

export function checkRateLimit(
  key: string,
  max: number,
  windowSec: number,
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now()
  pruneExpired(now)

  const existing = buckets.get(key)
  if (existing && existing.resetAt > now && existing.count >= max) {
    return { allowed: false, retryAfterSec: Math.ceil((existing.resetAt - now) / 1000) }
  }

  incrementBucket(key, windowSec, now)
  return { allowed: true }
}
