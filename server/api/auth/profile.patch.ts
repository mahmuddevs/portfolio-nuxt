import { updateProfileSchema } from '../../schemas/auth.schema'
import { updateProfile } from '../../services/auth/auth-service'
import { getClientIp, getUserAgent } from '../../utils/client-ip'
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
} from '../../utils/rate-limit'
import { formatSafeUser, requireAdmin } from '../../utils/session'
import { validateBody } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const { user } = await requireAdmin(event)
  const data = await validateBody(event, updateProfileSchema)

  const ip = getClientIp(event)
  const userAgent = getUserAgent(event)
  const isEmailChange = data.email !== user.email

  if (isEmailChange) {
    const rate = checkLoginRateLimit(user.email, ip)
    if (!rate.allowed) {
      setResponseHeader(event, 'Retry-After', rate.retryAfterSec)
      throw createError({
        statusCode: 429,
        statusMessage: 'Too many failed attempts. Please try again later.',
        data: { message: 'Too many failed attempts. Please try again later.' },
      })
    }
  }

  const result = await updateProfile(user, data, { ip, userAgent })

  if (!result.ok) {
    if (result.reason === 'password_required') {
      throw createError({
        statusCode: 400,
        statusMessage: 'Current password is required to change your sign-in email.',
        data: { message: 'Current password is required to change your sign-in email.' },
      })
    }
    if (result.reason === 'invalid_password') {
      recordLoginFailure(user.email, ip)
      throw createError({
        statusCode: 400,
        statusMessage: 'Current password is incorrect.',
        data: { message: 'Current password is incorrect.' },
      })
    }
    throw createError({
      statusCode: 409,
      statusMessage: 'An account with this email already exists.',
      data: { message: 'An account with this email already exists.' },
    })
  }

  if (isEmailChange) {
    clearLoginFailures(user.email, ip)
  }

  return {
    status: 'success',
    message: result.emailChanged
      ? 'Profile and sign-in email updated successfully.'
      : 'Profile updated successfully.',
    data: {
      user: formatSafeUser(result.user),
    },
  }
})
