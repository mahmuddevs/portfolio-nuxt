import mongoose from 'mongoose'
import { User } from '../models/user'
import { UserSchema } from '../schemas/user.schema'
import { getServerEnv } from '../utils/env'

export interface SeedResult {
  created: number
  updated: number
}

export async function seedAdmin(): Promise<SeedResult> {
  const firstName = process.env.SEED_ADMIN_FIRST_NAME?.trim() || 'Mahmud'
  const lastName = process.env.SEED_ADMIN_LAST_NAME?.trim() || 'Rashid'
  const email = (process.env.SEED_ADMIN_EMAIL?.trim() || 'admin@example.com').toLowerCase()
  const password = process.env.SEED_ADMIN_PASSWORD?.trim() || 'Admin@123456'

  const parsed = UserSchema.safeParse({
    firstName,
    lastName,
    email,
    password,
    role: 'admin',
  })

  if (!parsed.success) {
    throw new Error(`Invalid admin seed data: ${parsed.error.issues[0]?.message || parsed.error.message}`)
  }

  if (password.length < 8) {
    throw new Error('Admin password must be at least 8 characters long to match login validation.')
  }

  const existingUser = await User.findOne({ email: parsed.data.email })

  if (existingUser) {
    existingUser.firstName = parsed.data.firstName
    existingUser.lastName = parsed.data.lastName
    existingUser.password = parsed.data.password
    existingUser.role = 'admin'
    await existingUser.save()
    console.log(`[seed:admin] Updated existing admin user: ${existingUser.email}`)
    return { created: 0, updated: 1 }
  }

  const createdUser = await User.create(parsed.data)
  console.log(`[seed:admin] Created default admin user: ${createdUser.email}`)
  return { created: 1, updated: 0 }
}

if (import.meta.main) {
  const { dbUri } = getServerEnv()
  if (!dbUri) {
    console.error('Database is not configured. Check DB_USERNAME, DB_PASSWORD, DB_NAME, and DB_CLUSTER in .env.')
    process.exit(1)
  }

  mongoose
    .connect(dbUri)
    .then(() => seedAdmin())
    .finally(() => mongoose.disconnect())
    .catch((err) => {
      console.error('Failed to seed admin user:', err)
      process.exit(1)
    })
}
