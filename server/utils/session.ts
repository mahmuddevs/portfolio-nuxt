import type { H3Event } from 'h3'
import { getSessionUser, type UserDoc } from '../services/auth/auth-service'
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

export async function getAuthSession(event: H3Event): Promise<ActiveSession | null> {
  const { accessCookieName } = getAuthCookieNames()
  const accessToken =
    (event.context._refreshedAccessToken as string | undefined) ||
    getCookie(event, accessCookieName)

  if (!accessToken) {
    return null
  }

  try {
    await connectDB()
  } catch (err) {
    console.error('[auth:getSession] DB unavailable (fail closed):', err)
    return null
  }

  return await getSessionUser(accessToken)
}

export async function requireAdmin(event: H3Event): Promise<ActiveSession> {
  const session = await getAuthSession(event)
  if (!session) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized. Please sign in again.',
      data: { message: 'Unauthorized. Please sign in again.' },
    })
  }
  return session
}
