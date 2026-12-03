import { RefreshToken } from '../../models/refresh-token'
import { clearAuthCookies, setAuthCookies } from '../../utils/auth'
import { getServerEnv } from '../../utils/env'
import { compareHash } from '../../utils/hash'
import { generateToken, verifyToken } from '../../utils/jwt'

export default defineEventHandler(async (event) => {
  const accessToken = getCookie(event, 'accessToken')
  const refreshToken = getCookie(event, 'refreshToken')
  const env = getServerEnv()

  if (!refreshToken) {
    clearAuthCookies(event)
    throw createError({
      statusCode: 401,
      statusMessage: 'Session expired',
      data: { message: 'Session expired' },
    })
  }

  await connectDB()

  try {
    const payload = await verifyToken(refreshToken, env.refreshTokenSecret)
    const sessions = await RefreshToken.find({ userId: payload.id })

    let session = null
    for (const s of sessions) {
      if (await compareHash(refreshToken, s.refreshToken)) {
        session = s
        break
      }
    }

    if (!session) throw new Error('Revoked')

    if (!accessToken) {
      clearAuthCookies(event)
      throw createError({
        statusCode: 401,
        statusMessage: 'Access token missing',
        data: { message: 'Access token missing' },
      })
    }

    try {
      await verifyToken(accessToken, env.accessTokenSecret)
      return { status: 'success', message: 'Token still valid' }
    } catch (err: any) {
      if (err?.code !== 'ERR_JWT_EXPIRED' && err?.name !== 'JWTExpired') {
        clearAuthCookies(event)
        throw createError({
          statusCode: 401,
          statusMessage: 'Invalid session',
          data: { message: 'Invalid session' },
        })
      }
    }

    const newAccessToken = await generateToken(
      { id: payload.id, email: payload.email },
      env.accessTokenSecret,
      env.accessTokenExpiration,
    )

    setAuthCookies(event, [
      { name: 'accessToken', value: newAccessToken, expiration: env.cookieExpirationTime },
    ])

    return { status: 'success', message: 'Token refreshed' }
  } catch (err: any) {
    if (err?.statusCode) throw err
    clearAuthCookies(event)
    throw createError({
      statusCode: 401,
      statusMessage: 'Session invalid',
      data: { message: 'Session invalid' },
    })
  }
})
