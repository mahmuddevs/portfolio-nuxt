import type { H3Event } from 'h3'
import { uploadBufferToCloudinary } from './cloudinary'

const MAX_SKILL_LOGO_BYTES = 5 * 1024 * 1024
const ALLOWED_LOGO_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
])
const ALLOWED_LOGO_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'svg']

export interface ParsedSkillLogoPart {
  data: Buffer
  type?: string
  filename?: string
}

function isAllowedLogoPart(part: ParsedSkillLogoPart): boolean {
  if (part.type && ALLOWED_LOGO_MIMES.has(part.type.toLowerCase())) {
    return true
  }
  const ext = part.filename?.split('.').pop()?.toLowerCase()
  return Boolean(ext && ALLOWED_LOGO_EXTS.includes(ext))
}

export async function parseSkillRequest(event: H3Event): Promise<{
  fields: Record<string, any>
  logoFile: ParsedSkillLogoPart | null
}> {
  const contentType = getHeader(event, 'content-type') || ''
  if (!contentType.includes('multipart/form-data')) {
    const raw = (await readBody<Record<string, any>>(event)) || {}
    return { fields: raw, logoFile: null }
  }

  const parts = await readMultipartFormData(event)
  const fields: Record<string, any> = {}
  let logoFile: ParsedSkillLogoPart | null = null

  for (const part of parts || []) {
    if (!part.name) continue
    if (part.filename && part.data.length > 0 && part.name === 'logo') {
      logoFile = part
    } else if (!part.filename) {
      fields[part.name] = part.data.toString('utf-8')
    }
  }

  return { fields, logoFile }
}

export async function validateAndUploadSkillLogo(logoFile: ParsedSkillLogoPart): Promise<string> {
  if (!isAllowedLogoPart(logoFile)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Tech logo must be a JPG, PNG, WebP, or SVG image.',
      data: {
        message: 'Tech logo must be a JPG, PNG, WebP, or SVG image.',
        errors: { logo: 'Tech logo must be a JPG, PNG, WebP, or SVG image.' },
      },
    })
  }

  if (logoFile.data.length > MAX_SKILL_LOGO_BYTES) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Tech logo must be 5MB or smaller.',
      data: {
        message: 'Tech logo must be 5MB or smaller.',
        errors: { logo: 'Tech logo must be 5MB or smaller.' },
      },
    })
  }

  const isSvg =
    logoFile.type?.toLowerCase() === 'image/svg+xml' ||
    logoFile.filename?.toLowerCase().endsWith('.svg')

  return await uploadBufferToCloudinary(logoFile.data, 'skills', {
    resourceType: isSvg ? 'raw' : 'image',
    ...(isSvg ? { publicId: `skill-${Date.now()}.svg` } : {}),
  })
}
