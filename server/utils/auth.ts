import type { H3Event } from 'h3'
import type { Document } from 'mongoose'
import ms, { type StringValue } from 'ms'
import { User, type IUser } from '../models/user'
import { RefreshToken } from '../models/refresh-token'
import { getServerEnv } from './env'
import { compareHash } from './hash'
import { generateToken, verifyToken } from './jwt'

export function setAuthCookies(
  event: H3Event,
  cookies: { name: string; value: string; expiration: string }[],
) {
  const { nodeEnv } = getServerEnv()
  const isProd = nodeEnv === 'production'

  for (const { name, value, expiration } of cookies) {
    setCookie(event, name, value, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      path: '/',
      maxAge: Math.floor(ms(expiration as StringValue) / 1000),
    })
  }
}

export function clearAuthCookies(event: H3Event, cookieNames = ['accessToken', 'refreshToken']) {
  const { nodeEnv } = getServerEnv()
  const isProd = nodeEnv === 'production'

  for (const name of cookieNames) {
    deleteCookie(event, name, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      path: '/',
    })
  }
}

export function formatUser(user: Document & IUser) {
  const { password, ...userData } = user.toObject()
  return userData
}

export async function requireAdminAuth(event: H3Event) {
  await connectDB()
  const env = getServerEnv()
  const accessToken = getCookie(event, 'accessToken')
  const refreshToken = getCookie(event, 'refreshToken')

  try {
    let payload: { id: string; email: string } | undefined

    if (accessToken) {
      try {
        payload = await verifyToken(accessToken, env.accessTokenSecret)
      } catch (err: any) {
        if (err?.code !== 'ERR_JWT_EXPIRED') throw err
      }
    }

    if (!payload) {
      if (!refreshToken) {
        clearAuthCookies(event)
        throw createError({
          statusCode: 401,
          statusMessage: 'No active session found. Please login.',
          data: { message: 'No active session found. Please login.' },
        })
      }

      payload = await verifyToken(refreshToken, env.refreshTokenSecret)
      const sessions = await RefreshToken.find({ userId: payload.id })
      let activeSession = null
      for (const session of sessions) {
        if (await compareHash(refreshToken, session.refreshToken)) {
          activeSession = session
          break
        }
      }

      if (!activeSession) {
        clearAuthCookies(event)
        throw createError({
          statusCode: 401,
          statusMessage: 'Session has been revoked. Please login again.',
          data: { message: 'Session has been revoked. Please login again.' },
        })
      }

      const newAccessToken = await generateToken(
        { id: payload.id, email: payload.email },
        env.accessTokenSecret,
        env.accessTokenExpiration,
      )

      setAuthCookies(event, [
        {
          name: 'accessToken',
          value: newAccessToken,
          expiration: env.cookieExpirationTime,
        },
      ])
    }

    const user = await User.findOne({ email: payload.email })
    if (!user) {
      clearAuthCookies(event)
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized. User no longer exists.',
        data: { message: 'Unauthorized. User no longer exists.' },
      })
    }

    if (user.role !== 'admin') {
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden. Admin access required.',
        data: { message: 'Forbidden. Admin access required.' },
      })
    }

    return user
  } catch (err: any) {
    if (err?.statusCode) throw err
    clearAuthCookies(event)
    throw createError({
      statusCode: 401,
      statusMessage: err?.message || 'Unauthorized access.',
      data: { message: err?.message || 'Unauthorized access.' },
    })
  }
}
