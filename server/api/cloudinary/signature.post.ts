import { v2 as cloudinary } from 'cloudinary'
import { z } from 'zod'
import { getServerEnv, isPlaceholder } from '../../utils/env'
import { requireAdmin } from '../../utils/session'

const ALLOWED_FOLDERS = [
  'projects',
  'avatars',
  'resumes',
  'resumes/previews',
  'skills',
  'settings',
] as const

const signatureRequestSchema = z.object({
  folder: z.enum(ALLOWED_FOLDERS),
  resourceType: z.enum(['image', 'raw']).optional().default('image'),
  publicId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]+$/, 'Invalid publicId format')
    .max(120)
    .optional(),
})

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const body = await readBody(event)
  const parsed = signatureRequestSchema.safeParse(body)
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || 'Invalid upload signature request.'
    throw createError({
      statusCode: 400,
      statusMessage: message,
      data: { message },
    })
  }

  const { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret } = getServerEnv()
  if (
    isPlaceholder(cloudinaryCloudName) ||
    isPlaceholder(cloudinaryApiKey) ||
    isPlaceholder(cloudinaryApiSecret)
  ) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Cloudinary is not configured. Update Cloudinary credentials in environment.',
      data: { message: 'Cloudinary is not configured. Update Cloudinary credentials in environment.' },
    })
  }

  const timestamp = Math.floor(Date.now() / 1000)
  const { folder, resourceType, publicId } = parsed.data

  const paramsToSign: Record<string, string | number> = {
    folder,
    timestamp,
  }
  if (publicId) {
    paramsToSign.public_id = publicId
  }

  const signature = cloudinary.utils.api_sign_request(paramsToSign, cloudinaryApiSecret)

  return {
    status: 'success',
    data: {
      signature,
      timestamp,
      cloudName: cloudinaryCloudName,
      apiKey: cloudinaryApiKey,
      folder,
      resourceType,
      ...(publicId ? { publicId } : {}),
    },
  }
})
