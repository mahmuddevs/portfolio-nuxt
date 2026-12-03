import type { H3Event } from 'h3'
import { Types } from 'mongoose'
import type { ZodError, ZodType } from 'zod'

export type FieldErrors = Record<string, string>

export function formatZodErrors(error: ZodError): {
  message: string
  errors: FieldErrors
} {
  const errors: FieldErrors = {}
  for (const issue of error.issues) {
    const key = issue.path[0] ? String(issue.path[0]) : '_form'
    if (!errors[key]) {
      errors[key] = issue.message
    }
  }
  const message = error.issues[0]?.message || 'Validation failed.'
  return { message, errors }
}

export async function validateBody<T>(event: H3Event, schema: ZodType<T>): Promise<T> {
  const rawBody = await readBody(event).catch(() => ({}))
  const parsed = schema.safeParse(rawBody ?? {})

  if (!parsed.success) {
    const { message, errors } = formatZodErrors(parsed.error)
    throw createError({
      statusCode: 400,
      statusMessage: message,
      data: {
        message,
        errors,
      },
    })
  }

  return parsed.data
}

export function validateObjectId(id: string | undefined, label = 'ID'): string {
  if (!id || !Types.ObjectId.isValid(id)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Invalid ${label}.`,
      data: { message: `Invalid ${label}.` },
    })
  }
  return id
}
