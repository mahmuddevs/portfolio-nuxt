import type { Types } from 'mongoose'
import { AuthEvent, type AuthEventType } from '../../models/auth-event'

export interface RecordAuthEventInput {
  type: AuthEventType
  userId?: Types.ObjectId | string | null
  email?: string
  ip?: string
  userAgent?: string
  detail?: string
}

export async function recordAuthEvent(input: RecordAuthEventInput): Promise<void> {
  try {
    await AuthEvent.create({
      type: input.type,
      userId: input.userId || null,
      email: input.email || '',
      ip: input.ip || '',
      userAgent: input.userAgent || '',
      detail: input.detail || '',
      createdAt: new Date(),
    })
  } catch (err) {
    // Audit logging is best-effort and must never break auth flows
    console.error('[auth:audit] Failed to record auth event:', err)
  }
}
