import { updateProfileSchema } from '../../schemas/auth.schema'
import { updateProfile } from '../../services/auth/auth-service'
import { getClientIp, getUserAgent } from '../../utils/client-ip'
import { uploadBufferToCloudinary } from '../../utils/cloudinary'
import { getServerEnv } from '../../utils/env'
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
} from '../../utils/rate-limit'
import { formatSafeUser, requireAdmin } from '../../utils/session'

const MAX_AVATAR_BYTES = 5 * 1024 * 1024
const MAX_RESUME_BYTES = 10 * 1024 * 1024
const MAX_PREVIEW_BYTES = 2 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

interface UploadedPart {
  data: Buffer
  type?: string
  filename?: string
}

function isPdfBuffer(buf: Buffer): boolean {
  return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-'
}

function isAllowedImagePart(part: UploadedPart): boolean {
  if (part.type && ALLOWED_IMAGE_TYPES.has(part.type.toLowerCase())) {
    return true
  }
  const ext = part.filename?.split('.').pop()?.toLowerCase()
  return Boolean(ext && ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext))
}

async function parseProfileRequest(event: Parameters<typeof getHeader>[0]) {
  const contentType = getHeader(event, 'content-type') || ''
  if (!contentType.includes('multipart/form-data')) {
    const raw = (await readBody<Record<string, any>>(event)) || {}
    return {
      fields: raw,
      avatarFile: null as UploadedPart | null,
      resumeFile: null as UploadedPart | null,
      resumePreviewFile: null as UploadedPart | null,
    }
  }

  const parts = await readMultipartFormData(event)
  const fields: Record<string, any> = {}
  let avatarFile: UploadedPart | null = null
  let resumeFile: UploadedPart | null = null
  let resumePreviewFile: UploadedPart | null = null

  for (const part of parts || []) {
    if (!part.name) continue

    if (part.filename && part.data.length > 0) {
      if (part.name === 'avatar') avatarFile = part
      else if (part.name === 'resume') resumeFile = part
      else if (part.name === 'resumePreview') resumePreviewFile = part
    } else if (!part.filename) {
      const value = part.data.toString('utf-8')
      if (part.name === 'removeAvatar' || part.name === 'removeResume') {
        fields[part.name] = value === 'true'
      } else {
        fields[part.name] = value
      }
    }
  }

  return { fields, avatarFile, resumeFile, resumePreviewFile }
}

export default defineEventHandler(async (event) => {
  const { user } = await requireAdmin(event)
  const { fields, avatarFile, resumeFile, resumePreviewFile } = await parseProfileRequest(event)

  const parsed = updateProfileSchema.safeParse(fields)
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.') || 'root'
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message
      }
    }
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Validation failed',
      data: {
        message: parsed.error.issues[0]?.message || 'Validation failed',
        errors: fieldErrors,
      },
    })
  }

  const fileErrors: Record<string, string> = {}
  if (avatarFile) {
    if (!isAllowedImagePart(avatarFile)) {
      fileErrors.avatar = 'Profile photo must be a PNG, JPG, WEBP, or GIF image.'
    } else if (avatarFile.data.length > MAX_AVATAR_BYTES) {
      fileErrors.avatar = 'Profile photo must be 5MB or smaller.'
    }
  }

  if (resumeFile) {
    const looksLikePdf =
      resumeFile.type?.toLowerCase() === 'application/pdf' ||
      resumeFile.filename?.toLowerCase().endsWith('.pdf')
    if (!looksLikePdf || !isPdfBuffer(resumeFile.data)) {
      fileErrors.resume = 'Resume must be a valid PDF file.'
    } else if (resumeFile.data.length > MAX_RESUME_BYTES) {
      fileErrors.resume = 'Resume PDF must be 10MB or smaller.'
    }
  }

  if (resumePreviewFile && (!isAllowedImagePart(resumePreviewFile) || resumePreviewFile.data.length > MAX_PREVIEW_BYTES)) {
    fileErrors.resume = 'Generated PDF preview image is invalid or exceeds 2MB.'
  }

  if (Object.keys(fileErrors).length > 0) {
    const firstMsg = Object.values(fileErrors)[0] || 'Invalid file upload.'
    throw createError({
      statusCode: 400,
      statusMessage: firstMsg,
      data: {
        message: firstMsg,
        errors: fileErrors,
      },
    })
  }

  const data = parsed.data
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

  let nextAvatarUrl: string | null | undefined = data.removeAvatar ? null : undefined
  let nextResumeUrl: string | null | undefined = data.removeResume ? null : undefined
  let nextResumePreviewUrl: string | null | undefined = data.removeResume ? null : undefined

  const { cloudinaryCloudName } = getServerEnv()
  const isTrustedCloudinaryUrl = (url: string) =>
    Boolean(cloudinaryCloudName) && url.startsWith(`https://res.cloudinary.com/${cloudinaryCloudName}/`)

  if (!data.removeAvatar && data.avatarUrl !== undefined) {
    if (data.avatarUrl !== null && !isTrustedCloudinaryUrl(data.avatarUrl)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid profile photo URL.',
        data: { message: 'Invalid profile photo URL.', errors: { avatar: 'Invalid profile photo URL.' } },
      })
    }
    nextAvatarUrl = data.avatarUrl
  }

  if (!data.removeResume && data.resumeUrl !== undefined) {
    if (data.resumeUrl !== null && !isTrustedCloudinaryUrl(data.resumeUrl)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid resume URL.',
        data: { message: 'Invalid resume URL.', errors: { resume: 'Invalid resume URL.' } },
      })
    }
    nextResumeUrl = data.resumeUrl
  }

  if (!data.removeResume && data.resumePreviewUrl !== undefined) {
    if (data.resumePreviewUrl !== null && !isTrustedCloudinaryUrl(data.resumePreviewUrl)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid resume preview URL.',
        data: { message: 'Invalid resume preview URL.', errors: { resume: 'Invalid resume preview URL.' } },
      })
    }
    nextResumePreviewUrl = data.resumePreviewUrl
  }

  if (avatarFile) {
    nextAvatarUrl = await uploadBufferToCloudinary(avatarFile.data, 'avatars', {
      resourceType: 'image',
    })
  }

  if (resumeFile) {
    nextResumeUrl = await uploadBufferToCloudinary(resumeFile.data, 'resumes', {
      resourceType: 'raw',
      publicId: `resume-${Date.now()}.pdf`,
    })
    nextResumePreviewUrl = resumePreviewFile
      ? await uploadBufferToCloudinary(resumePreviewFile.data, 'resumes/previews', {
          resourceType: 'image',
        })
      : null
  }

  const result = await updateProfile(
    user,
    {
      ...data,
      avatarUrl: nextAvatarUrl,
      resumeUrl: nextResumeUrl,
      resumePreviewUrl: nextResumePreviewUrl,
    },
    { ip, userAgent },
  )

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
