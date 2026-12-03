import { z } from 'zod'

export const CONTACT_STATUSES = ['unread', 'read', 'replied', 'archived'] as const

export const createContactSchema = z.object({
  name: z
    .string({ error: 'Name is required.' })
    .trim()
    .min(2, 'Name must be at least 2 characters long.')
    .max(100, 'Name must be at most 100 characters long.'),
  email: z
    .string({ error: 'Email is required.' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address.')
    .max(160, 'Email must be at most 160 characters long.'),
  subject: z
    .string({ error: 'Subject is required.' })
    .trim()
    .min(3, 'Subject must be at least 3 characters long.')
    .max(160, 'Subject must be at most 160 characters long.'),
  message: z
    .string({ error: 'Message is required.' })
    .trim()
    .min(10, 'Message must be at least 10 characters long.')
    .max(4000, 'Message must be at most 4000 characters long.'),
})

export const adminCreateContactSchema = createContactSchema.extend({
  status: z.enum(CONTACT_STATUSES).optional().default('unread'),
  notes: z.string().trim().max(2000, 'Notes must be at most 2000 characters long.').optional().default(''),
})

export const updateContactSchema = z
  .object({
    name: createContactSchema.shape.name.optional(),
    email: createContactSchema.shape.email.optional(),
    subject: createContactSchema.shape.subject.optional(),
    message: createContactSchema.shape.message.optional(),
    status: z.enum(CONTACT_STATUSES, { error: 'Invalid contact status.' }).optional(),
    notes: z
      .string()
      .trim()
      .max(2000, 'Notes must be at most 2000 characters long.')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  })

export type CreateContactInput = z.infer<typeof createContactSchema>
export type AdminCreateContactInput = z.infer<typeof adminCreateContactSchema>
export type UpdateContactInput = z.infer<typeof updateContactSchema>
