import type { H3Event } from 'h3'
import { uploadBufferToCloudinary } from './cloudinary'

function parseArrayField(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String)
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      if (Array.isArray(parsed)) return parsed.map(String)
    } catch {
      return value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    }
  }
  return []
}

export async function parseProjectBody(event: H3Event): Promise<Record<string, any>> {
  const contentType = getHeader(event, 'content-type') || ''

  if (!contentType.includes('multipart/form-data')) {
    return (await readBody<Record<string, any>>(event)) || {}
  }

  const parts = await readMultipartFormData(event)
  if (!parts) return {}

  const body: Record<string, any> = {}
  const fileBuffers: Buffer[] = []
  let hasImagesField = false

  for (const part of parts) {
    if (!part.name) continue

    if (part.filename && part.name === 'images' && part.data.length > 0) {
      fileBuffers.push(part.data)
    } else {
      const textVal = part.data.toString('utf-8')
      if (part.name === 'images') {
        hasImagesField = true
      }
      body[part.name] = textVal
    }
  }

  if (hasImagesField || fileBuffers.length > 0) {
    const existingImages = body.images ? parseArrayField(body.images) : []
    const uploadedUrls: string[] = []

    for (const buffer of fileBuffers) {
      const url = await uploadBufferToCloudinary(buffer, 'projects')
      uploadedUrls.push(url)
    }

    body.images = [...existingImages, ...uploadedUrls]
  }

  if ('tags' in body) {
    body.tags = parseArrayField(body.tags)
  }

  if ('features' in body) {
    body.features = parseArrayField(body.features)
  }

  if (typeof body.featured === 'string') {
    body.featured = body.featured === 'true'
  }

  return body
}
