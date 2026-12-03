import { RefreshToken } from '../../models/refresh-token'
import { User } from '../../models/user'
import { clearAuthCookies, formatUser } from '../../utils/auth'
import { getServerEnv } from '../../utils/env'
import { compareHash } from '../../utils/hash'
import { verifyToken } from '../../utils/jwt'

export default defineEventHandler(async (event) => {
  const accessToken = getCookie(event, 'accessToken')
  const refreshToken = getCookie(event, 'refreshToken')

  if (!accessToken) {
    return {
      status: 'success',
      message: 'Authentication token missing',
      data: {
        user: null,
        isGuest: true,
      },
    }
  }

  await connectDB()
  const env = getServerEnv()

  try {
    const payload = await verifyToken(accessToken, env.accessTokenSecret)

    const sessions = await RefreshToken.find({ userId: payload.id })
    let activeSession = null
    if (refreshToken) {
      for (const session of sessions) {
        if (await compareHash(refreshToken, session.refreshToken)) {
          activeSession = session
          break
        }
      }
    }

    if (!activeSession) {
      clearAuthCookies(event)
      throw createError({
        statusCode: 401,
        statusMessage: 'Invalid or expired session. Please login again.',
        data: { message: 'Invalid or expired session. Please login again.' },
      })
    }

    const user = await User.findOne({ email: payload.email })
    if (!user) {
      throw createError({
        statusCode: 401,
        statusMessage: 'User not found or unauthorized',
        data: { message: 'User not found or unauthorized' },
      })
    }

    return {
      status: 'success',
      message: 'Authentication verified',
      data: {
        user: formatUser(user),
      },
    }
  } catch (err: any) {
    if (err?.statusCode) throw err
    throw createError({
      statusCode: 401,
      statusMessage: err?.message || 'Invalid token',
      data: { message: err?.message || 'Invalid token' },
    })
  }
})
