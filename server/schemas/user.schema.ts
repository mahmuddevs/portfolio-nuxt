import { z } from 'zod'
import { signInSchema, type SignInInput } from './auth.schema'

export const UserSchema = z.object({
  firstName: z.string().trim().min(2, 'First Name must be at least 2 characters long'),
  lastName: z.string().trim().min(2, 'Last Name must be at least 2 characters long'),
  email: z.string().trim().toLowerCase().email('Not a valid email.'),
  password: z.string().min(8, 'Password must be at least 8 characters long').max(128),
  role: z.enum(['admin', 'user']).default('user'),
})

export const LoginSchema = signInSchema
export type LoginType = SignInInput
