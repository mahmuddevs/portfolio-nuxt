import type { H3Event } from 'h3'
import {
  getSessionStatus,
  type AccessSessionStatus,
  type UserDoc,
} from '../services/auth/auth-service'
import { getAuthCookieNames } from './cookie-util'

export interface ActiveSession {
  user: UserDoc
  sessionId: string
}

export function formatSafeUser(user: UserDoc) {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    status: user.status ?? 'active',
    lastLoginAt: user.lastLoginAt ?? null,
    avatarUrl: user.avatarUrl ?? null,
    resumeUrl: user.resumeUrl ?? null,
    resumePreviewUrl: user.resumePreviewUrl ?? null,
    headline: user.headline ?? '',
    bio: user.bio ?? '',
  }
}

export async function getAuthSessionStatus(event: H3Event): Promise<AccessSessionStatus> {
  const { accessCookieName } = getAuthCookieNames()
  const accessToken =
    (event.context._refreshedAccessToken as string | undefined) ||
    getCookie(event, accessCookieName)

  if (!accessToken) {
    return { status: 'invalid' }
  }

  try {
    await connectDB()
  } catch (err) {
    console.error('[auth:getSessionStatus] DB unavailable:', err)
    return { status: 'unavailable' }
  }

  return await getSessionStatus(accessToken)
}

export async function getAuthSession(event: H3Event): Promise<ActiveSession | null> {
  const res = await getAuthSessionStatus(event)
  return res.status === 'valid' ? { user: res.user, sessionId: res.sessionId } : null
}

export async function requireAdmin(event: H3Event): Promise<ActiveSession> {
  const res = await getAuthSessionStatus(event)
  if (res.status === 'unavailable') {
    throw createError({
      statusCode: 503,
      statusMessage: 'Authentication service temporarily unavailable.',
      data: { message: 'Authentication service temporarily unavailable.' },
    })
  }
  if (res.status !== 'valid') {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized. Please sign in again.',
      data: { message: 'Unauthorized. Please sign in again.' },
    })
  }
  return { user: res.user, sessionId: res.sessionId }
}
