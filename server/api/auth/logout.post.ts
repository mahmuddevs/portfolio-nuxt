import { decodeJwt } from 'jose'
import { RefreshToken } from '../../models/refresh-token'
import { clearAuthCookies } from '../../utils/auth'
import { compareHash } from '../../utils/hash'

export default defineEventHandler(async (event) => {
  const refreshToken = getCookie(event, 'refreshToken')

  if (!refreshToken) {
    throw createError({
      statusCode: 400,
      statusMessage: 'No active session found.',
      data: { message: 'No active session found.' },
    })
  }

  await connectDB()

  try {
    const payload = decodeJwt(refreshToken)
    const userId = payload.id as string | undefined
    if (userId) {
      const sessions = await RefreshToken.find({ userId })
      for (const session of sessions) {
        if (await compareHash(refreshToken, session.refreshToken)) {
          await RefreshToken.deleteOne({ _id: session._id })
          break
        }
      }
    }
  } catch {
    // Ignore decode errors during logout
  }

  clearAuthCookies(event)

  return {
    status: 'success',
    message: 'Logged out successfully',
  }
})
