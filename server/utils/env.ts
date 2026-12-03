function getEnv(key: string, fallback = ''): string {
  const val = process.env[key]
  return val ? val.trim() : fallback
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
    accessTokenSecret: getEnv('ACCESS_TOKEN_SECRET', 'dev-access-secret-change-me'),
    refreshTokenSecret: getEnv('REFRESH_TOKEN_SECRET', 'dev-refresh-secret-change-me'),
    accessTokenExpiration: getEnv('ACCESS_TOKEN_EXPIRATION', '15m'),
    refreshTokenExpiration: getEnv('REFRESH_TOKEN_EXPIRATION', '7d'),
    cookieExpirationTime: getEnv('REFRESH_TOKEN_EXPIRATION', '7d'),
    hashSaltRounds: Number(getEnv('HASH_SALT_ROUNDS', '10')) || 10,
    cloudinaryCloudName: getEnv('CLOUDINARY_CLOUD_NAME'),
    cloudinaryApiKey: getEnv('CLOUDINARY_API_KEY'),
    cloudinaryApiSecret: getEnv('CLOUDINARY_API_SECRET'),
  }
}

export function isPlaceholder(value: string): boolean {
  return PLACEHOLDER_VALUES.has(value.trim())
}
