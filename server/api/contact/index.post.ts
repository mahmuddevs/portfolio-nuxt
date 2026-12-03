import { Contact } from '../../models/contact'
import {
  adminCreateContactSchema,
  createContactSchema,
} from '../../schemas/contact.schema'
import { getClientIp } from '../../utils/client-ip'
import { checkRateLimit } from '../../utils/rate-limit'
import { getAuthSession } from '../../utils/session'
import { validateBody } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const adminSession = await getAuthSession(event)
  const ip = getClientIp(event)

  // Public submissions are rate-limited (5 per 15 min per IP); admins creating entries bypass IP limit
  if (!adminSession) {
    const rate = checkRateLimit(`contact:ip:${ip}`, 5, 900)
    if (!rate.allowed) {
      setResponseHeader(event, 'Retry-After', rate.retryAfterSec)
      throw createError({
        statusCode: 429,
        statusMessage: 'Too many messages sent. Please try again later.',
        data: { message: 'Too many messages sent. Please try again later.' },
      })
    }
  }

  let payload: {
    name: string
    email: string
    subject: string
    message: string
    status: 'unread' | 'read' | 'replied' | 'archived'
    notes: string
  }

  if (adminSession) {
    const data = await validateBody(event, adminCreateContactSchema)
    payload = {
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
      status: data.status,
      notes: data.notes,
    }
  } else {
    const data = await validateBody(event, createContactSchema)
    payload = {
      ...data,
      status: 'unread',
      notes: '',
    }
  }

  await connectDB()

  const created = await Contact.create({
    ...payload,
    ip,
  })

  setResponseStatus(event, 201)
  return {
    status: 'success',
    message: 'Your message has been sent successfully!',
    data: {
      contact: created,
    },
  }
})
