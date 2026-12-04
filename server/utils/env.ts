import { parseDurationToSeconds } from './duration'

function getEnv(key: string, fallback = ''): string {
  const val = process.env[key]
  return val ? val.trim() : fallback
}

function getFirstEnv(keys: string[]): string {
  for (const key of keys) {
    const val = process.env[key]?.trim()
    if (val) return val
  }
  return ''
}

function getPositiveIntEnv(key: string, fallback: number): number {
  const raw = process.env[key]?.trim()
  if (!raw) return fallback
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}

function getNonNegativeIntEnv(key: string, fallback: number): number {
  const raw = process.env[key]?.trim()
  if (!raw) return fallback
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : fallback
}

const PLACEHOLDER_VALUES = new Set([
  '',
  'your_username',
  'your_password',
  'db_name',
  'your-cloudinary-cloud-name',
  'your-cloudinary-api-key',
  'your-cloudinary-api-secret',
])

export function getAuthSecret(): Uint8Array {
  const secret = getEnv('AUTH_SECRET') || getEnv('ACCESS_TOKEN_SECRET')
  if (!secret || secret.length < 32) {
    throw new Error(
      'AUTH_SECRET (or ACCESS_TOKEN_SECRET) is missing or shorter than 32 characters.',
    )
  }
  return new TextEncoder().encode(secret)
}

export function getServerEnv() {
  const nodeEnv = getEnv('NODE_ENV', 'development')
  const dbUsername = getEnv('DB_USERNAME')
  const dbPassword = getEnv('DB_PASSWORD')
  const dbName = getEnv('DB_NAME')
  const dbCluster = getEnv('DB_CLUSTER')

  const hasValidAtlasParts =
    !PLACEHOLDER_VALUES.has(dbUsername) &&
    !PLACEHOLDER_VALUES.has(dbPassword) &&
    !PLACEHOLDER_VALUES.has(dbName) &&
    Boolean(dbCluster)

  const dbUri = hasValidAtlasParts
    ? `mongodb+srv://${encodeURIComponent(dbUsername)}:${encodeURIComponent(dbPassword)}@${dbCluster}/${dbName}?appName=MernCluster`
    : ''

  return {
    nodeEnv,
    dbUri,
    authAccessTtlSec: parseDurationToSeconds(
      getFirstEnv(['AUTH_ACCESS_TTL', 'AUTH_ACCESS_TTL_SEC']),
      900,
    ),
    authRefreshTtlSec: parseDurationToSeconds(
      getFirstEnv(['AUTH_REFRESH_TTL', 'AUTH_REFRESH_TTL_SEC']),
      604800,
    ),
    authSessionAbsoluteTtlSec: parseDurationToSeconds(
      getFirstEnv(['AUTH_SESSION_ABSOLUTE_TTL', 'AUTH_SESSION_ABSOLUTE_TTL_SEC']),
      2592000,
    ),
    authRefreshReuseGraceSec: parseDurationToSeconds(
      getFirstEnv(['AUTH_REFRESH_REUSE_GRACE', 'AUTH_REFRESH_REUSE_GRACE_SEC']),
      15,
      { allowZero: true },
    ),
    authCookieName: getEnv('AUTH_COOKIE_NAME', 'portfolio-session'),
    authRefreshCookieName: getEnv('AUTH_REFRESH_COOKIE_NAME', 'portfolio-refresh'),
    authCookieSecure: getEnv('AUTH_COOKIE_SECURE'),
    trustedProxyHops: getNonNegativeIntEnv('TRUSTED_PROXY_HOPS', 1),
    loginAttemptMax: getPositiveIntEnv('LOGIN_ATTEMPT_MAX', 5),
    loginAttemptWindowSec: parseDurationToSeconds(
      getFirstEnv(['LOGIN_ATTEMPT_WINDOW', 'LOGIN_ATTEMPT_WINDOW_SEC']),
      900,
    ),
    loginAccountMax: getPositiveIntEnv('LOGIN_ACCOUNT_MAX', 30),
    loginAccountWindowSec: parseDurationToSeconds(
      getFirstEnv(['LOGIN_ACCOUNT_WINDOW', 'LOGIN_ACCOUNT_WINDOW_SEC']),
      900,
    ),
    loginIpMax: getPositiveIntEnv('LOGIN_IP_MAX', 30),
    loginIpWindowSec: parseDurationToSeconds(
      getFirstEnv(['LOGIN_IP_WINDOW', 'LOGIN_IP_WINDOW_SEC']),
      60,
    ),
    hashSaltRounds: getPositiveIntEnv('HASH_SALT_ROUNDS', 12),
    cloudinaryCloudName: getEnv('CLOUDINARY_CLOUD_NAME'),
    cloudinaryApiKey: getEnv('CLOUDINARY_API_KEY'),
    cloudinaryApiSecret: getEnv('CLOUDINARY_API_SECRET'),
  }
}

export function isPlaceholder(value: string): boolean {
  return PLACEHOLDER_VALUES.has(value.trim())
}
