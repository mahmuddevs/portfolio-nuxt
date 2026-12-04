import { z } from 'zod'
import {
  DEFAULT_BRAND_COLORS,
  HEX_COLOR_REGEX,
  sanitizeHexColor,
} from '../../../shared/utils/site-settings'
import { SiteSettings } from '../../models/site-settings'
import { uploadBufferToCloudinary } from '../../utils/cloudinary'
import { requireAdmin } from '../../utils/session'

const MAX_LOGO_BYTES = 10 * 1024 * 1024
const MAX_FAVICON_BYTES = 5 * 1024 * 1024

const LOGO_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
])

const FAVICON_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
])

const settingsPatchSchema = z.object({
  primaryColor: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, 'Primary color must be a valid hex code (e.g. #009DC4).')
    .optional(),
  secondaryColor: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, 'Secondary color must be a valid hex code (e.g. #EDEDED).')
    .optional(),
  accentColor: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, 'Accent color must be a valid hex code (e.g. #D8F1F7).')
    .optional(),
  removeLogo: z.boolean().optional(),
  removeFavicon: z.boolean().optional(),
})

interface UploadedPart {
  data: Buffer
  type?: string
  filename?: string
}

function isAllowedImagePart(
  part: UploadedPart,
  allowedMimes: Set<string>,
  allowedExts: string[],
): boolean {
  if (part.type && allowedMimes.has(part.type.toLowerCase())) {
    return true
  }
  const ext = part.filename?.split('.').pop()?.toLowerCase()
  return Boolean(ext && allowedExts.includes(ext))
}

async function parseSettingsRequest(event: Parameters<typeof getHeader>[0]) {
  const contentType = getHeader(event, 'content-type') || ''
  if (!contentType.includes('multipart/form-data')) {
    const raw = (await readBody<Record<string, any>>(event)) || {}
    return {
      fields: raw,
      logoFile: null as UploadedPart | null,
      faviconFile: null as UploadedPart | null,
    }
  }

  const parts = await readMultipartFormData(event)
  const fields: Record<string, any> = {}
  let logoFile: UploadedPart | null = null
  let faviconFile: UploadedPart | null = null

  for (const part of parts || []) {
    if (!part.name) continue

    if (part.filename && part.data.length > 0) {
      if (part.name === 'logo') logoFile = part
      else if (part.name === 'favicon') faviconFile = part
    } else if (!part.filename) {
      const value = part.data.toString('utf-8')
      if (part.name === 'removeLogo' || part.name === 'removeFavicon') {
        fields[part.name] = value === 'true'
      } else {
        fields[part.name] = value
      }
    }
  }

  return { fields, logoFile, faviconFile }
}

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  await connectDB()

  const { fields, logoFile, faviconFile } = await parseSettingsRequest(event)

  const parsed = settingsPatchSchema.safeParse(fields)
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
  if (logoFile) {
    if (!isAllowedImagePart(logoFile, LOGO_MIME_TYPES, ['jpg', 'jpeg', 'png', 'webp', 'svg'])) {
      fileErrors.logo = 'Logo must be a JPG, PNG, WebP, or SVG image.'
    } else if (logoFile.data.length > MAX_LOGO_BYTES) {
      fileErrors.logo = 'Logo image must be 10MB or smaller.'
    }
  }

  if (faviconFile) {
    if (
      !isAllowedImagePart(faviconFile, FAVICON_MIME_TYPES, [
        'jpg',
        'jpeg',
        'png',
        'webp',
        'svg',
        'ico',
      ])
    ) {
      fileErrors.favicon = 'Favicon must be a JPG, PNG, WebP, SVG, or ICO file.'
    } else if (faviconFile.data.length > MAX_FAVICON_BYTES) {
      fileErrors.favicon = 'Favicon file must be 5MB or smaller.'
    }
  }

  if (Object.keys(fileErrors).length > 0) {
    const firstMsg = Object.values(fileErrors)[0] || 'Invalid image upload.'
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
  const updates: Record<string, any> = {}

  if (data.primaryColor !== undefined) {
    updates.primaryColor = sanitizeHexColor(data.primaryColor, DEFAULT_BRAND_COLORS.primary)
  }
  if (data.secondaryColor !== undefined) {
    updates.secondaryColor = sanitizeHexColor(data.secondaryColor, DEFAULT_BRAND_COLORS.secondary)
  }
  if (data.accentColor !== undefined) {
    updates.accentColor = sanitizeHexColor(data.accentColor, DEFAULT_BRAND_COLORS.accent)
  }

  if (logoFile) {
    const isSvg =
      logoFile.type?.toLowerCase() === 'image/svg+xml' ||
      logoFile.filename?.toLowerCase().endsWith('.svg')
    updates.logoUrl = await uploadBufferToCloudinary(logoFile.data, 'branding', {
      resourceType: isSvg ? 'raw' : 'image',
      ...(isSvg ? { publicId: `logo-${Date.now()}.svg` } : {}),
    })
  } else if (data.removeLogo) {
    updates.logoUrl = null
  }

  if (faviconFile) {
    const ext = faviconFile.filename?.split('.').pop()?.toLowerCase()
    const isRawAsset =
      ext === 'svg' ||
      ext === 'ico' ||
      faviconFile.type?.toLowerCase() === 'image/svg+xml' ||
      faviconFile.type?.toLowerCase() === 'image/x-icon'
    updates.faviconUrl = await uploadBufferToCloudinary(faviconFile.data, 'branding', {
      resourceType: isRawAsset ? 'raw' : 'image',
      ...(isRawAsset ? { publicId: `favicon-${Date.now()}.${ext || 'svg'}` } : {}),
    })
  } else if (data.removeFavicon) {
    updates.faviconUrl = null
  }

  const doc = await SiteSettings.findByIdAndUpdate(
    'default',
    {
      $set: updates,
      $setOnInsert: { _id: 'default' },
    },
    {
      returnDocument: 'after',
      upsert: true,
      setDefaultsOnInsert: true,
    },
  ).lean()

  return {
    status: 'success',
    message: 'Settings saved successfully.',
    data: {
      primaryColor: sanitizeHexColor(doc?.primaryColor, DEFAULT_BRAND_COLORS.primary),
      secondaryColor: sanitizeHexColor(doc?.secondaryColor, DEFAULT_BRAND_COLORS.secondary),
      accentColor: sanitizeHexColor(doc?.accentColor, DEFAULT_BRAND_COLORS.accent),
      logoUrl: doc?.logoUrl ?? null,
      faviconUrl: doc?.faviconUrl ?? null,
    },
  }
})
