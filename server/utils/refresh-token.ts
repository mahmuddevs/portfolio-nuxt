import crypto from 'node:crypto'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SECRET_REGEX = /^[A-Za-z0-9_-]{32,128}$/

export interface ParsedRefreshToken {
  sessionId: string
  secret: string
}

export function createSessionId(): string {
  return crypto.randomUUID()
}

export function hashRefreshSecret(secret: string): string {
  return crypto.createHash('sha256').update(secret, 'utf8').digest('hex')
}

export function generateRefreshToken(sessionId: string): {
  token: string
  hash: string
} {
  const secret = crypto.randomBytes(32).toString('base64url')
  return {
    token: `${sessionId}.${secret}`,
    hash: hashRefreshSecret(secret),
  }
}

export function parseRefreshToken(raw: string | undefined | null): ParsedRefreshToken | null {
  if (!raw || typeof raw !== 'string') return null
  const dotIdx = raw.indexOf('.')
  if (dotIdx <= 0 || dotIdx !== raw.lastIndexOf('.')) return null

  const sessionId = raw.slice(0, dotIdx)
  const secret = raw.slice(dotIdx + 1)

  if (!UUID_REGEX.test(sessionId) || !SECRET_REGEX.test(secret)) {
    return null
  }

  return { sessionId, secret }
}

export function constantTimeHashEquals(hashA: string | null | undefined, hashB: string | null | undefined): boolean {
  if (!hashA || !hashB) return false
  if (hashA.length !== hashB.length) return false

  try {
    const bufA = Buffer.from(hashA, 'hex')
    const bufB = Buffer.from(hashB, 'hex')
    if (bufA.length === 0 || bufA.length !== bufB.length) return false
    return crypto.timingSafeEqual(bufA, bufB)
  } catch {
    return false
  }
}
