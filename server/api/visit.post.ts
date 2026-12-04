import crypto from 'node:crypto'
import { z } from 'zod'
import { Visit } from '../models/visit'
import { getClientIp, getUserAgent } from '../utils/client-ip'
import { checkRateLimit } from '../utils/rate-limit'
import { validateBody } from '../utils/validation'

const visitSchema = z.object({
  path: z.string().trim().max(256).optional().default('/'),
})

export function formatMonthKey(date: Date): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

export default defineEventHandler(async (event) => {
  const ip = getClientIp(event)
  const rate = checkRateLimit(`visit:ip:${ip}`, 60, 3600)
  if (!rate.allowed) {
    return { status: 'ignored', reason: 'rate_limited' }
  }

  const { path } = await validateBody(event, visitSchema)
  if (path.startsWith('/dashboard') || path.startsWith('/admin')) {
    return { status: 'ignored', reason: 'admin_route' }
  }

  const userAgent = getUserAgent(event)
  const visitorHash = crypto
    .createHash('sha256')
    .update(`${ip}|${userAgent}`)
    .digest('hex')

  const now = new Date()
  const month = formatMonthKey(now)

  await connectDB()

  await Visit.updateOne(
    { month, visitorHash },
    {
      $setOnInsert: {
        month,
        visitorHash,
        createdAt: now,
      },
      $set: {
        lastPath: path || '/',
      },
    },
    { upsert: true },
  )

  return { status: 'success' }
})
