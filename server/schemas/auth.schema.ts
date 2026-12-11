import { z } from 'zod'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

export const PASSWORD_RULES = [
  {
    id: 'length',
    label: 'At least 8 characters',
    test: (val: string) => val.length >= PASSWORD_MIN_LENGTH && val.length <= PASSWORD_MAX_LENGTH,
  },
  {
    id: 'uppercase',
    label: 'At least one uppercase letter',
    test: (val: string) => /[A-Z]/.test(val),
  },
  {
    id: 'special',
    label: 'At least one special character',
    test: (val: string) => /[^A-Za-z0-9]/.test(val),
  },
] as const

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`)
  .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters long.`)
  .refine((val) => /[A-Z]/.test(val), 'Password must contain at least one uppercase letter.')
  .refine((val) => /[^A-Za-z0-9]/.test(val), 'Password must contain at least one special character.')

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address.'),
  password: z
    .string()
    .min(1, 'Password is required.')
    .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters long.`),
  redirect: z.string().optional(),
})

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Current password is required.')
      .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters long.`),
    newPassword: newPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'New password must be different from your current password.',
    path: ['newPassword'],
  })

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(2, 'First name must be at least 2 characters long.').max(64),
  lastName: z.string().trim().min(2, 'Last name must be at least 2 characters long.').max(64),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address.'),
  headline: z.string().trim().max(120, 'Headline must be at most 120 characters.').optional().default(''),
  bio: z.string().trim().max(600, 'Bio must be at most 600 characters.').optional().default(''),
  currentPassword: z
    .string()
    .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters long.`)
    .optional(),
  removeAvatar: z.boolean().optional(),
  removeResume: z.boolean().optional(),
  avatarUrl: z.string().trim().url().nullable().optional(),
  resumeUrl: z.string().trim().url().nullable().optional(),
  resumePreviewUrl: z.string().trim().url().nullable().optional(),
})

export const sessionIdSchema = z.string().uuid('Invalid session ID.')

export type SignInInput = z.infer<typeof signInSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
