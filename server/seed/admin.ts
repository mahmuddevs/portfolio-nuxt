import mongoose from 'mongoose'
import { AuthSession } from '../models/auth-session'
import { User } from '../models/user'
import { UserSchema } from '../schemas/user.schema'
import { getServerEnv } from '../utils/env'
import { comparePassword } from '../utils/hash'

export interface SeedResult {
  created: number
  updated: number
}

export async function seedAdmin(): Promise<SeedResult> {
  const firstName =
    process.env.ADMIN_FIRST_NAME?.trim() ||
    process.env.SEED_ADMIN_FIRST_NAME?.trim() ||
    'Mahmud'
  const lastName =
    process.env.ADMIN_LAST_NAME?.trim() ||
    process.env.SEED_ADMIN_LAST_NAME?.trim() ||
    'Rashid'
  const email = (
    process.env.ADMIN_EMAIL?.trim() ||
    process.env.SEED_ADMIN_EMAIL?.trim() ||
    'admin@example.com'
  ).toLowerCase()
  const configuredPassword =
    process.env.ADMIN_PASSWORD?.trim() || process.env.SEED_ADMIN_PASSWORD?.trim()
  const password = configuredPassword || 'Admin@123456'

  const parsed = UserSchema.safeParse({
    firstName,
    lastName,
    email,
    password,
    role: 'admin',
  })

  if (!parsed.success) {
    throw new Error(
      `Invalid admin seed data: ${parsed.error.issues[0]?.message || parsed.error.message}`,
    )
  }

  const existingUser = await User.findOne({ email: parsed.data.email })

  if (existingUser) {
    let changed = false

    if (
      (process.env.ADMIN_FIRST_NAME?.trim() || process.env.SEED_ADMIN_FIRST_NAME?.trim()) &&
      existingUser.firstName !== parsed.data.firstName
    ) {
      existingUser.firstName = parsed.data.firstName
      changed = true
    }

    if (
      (process.env.ADMIN_LAST_NAME?.trim() || process.env.SEED_ADMIN_LAST_NAME?.trim()) &&
      existingUser.lastName !== parsed.data.lastName
    ) {
      existingUser.lastName = parsed.data.lastName
      changed = true
    }

    if (configuredPassword) {
      const samePassword = existingUser.password
        ? await comparePassword(configuredPassword, existingUser.password)
        : false

      if (!samePassword) {
        existingUser.password = configuredPassword
        existingUser.tokenVersion = (existingUser.tokenVersion ?? 0) + 1
        changed = true
        await AuthSession.updateMany(
          { userId: existingUser._id, revokedAt: null },
          { $set: { revokedAt: new Date() } },
        )
      }
    }

    existingUser.role = 'admin'
    // Never overwrite user.status and write no audit event per playbook §9
    if (changed || existingUser.isModified('role')) {
      await existingUser.save()
    }

    console.log(`[seed:admin] Updated existing admin user: ${existingUser.email}`)
    return { created: 0, updated: 1 }
  }

  const createdUser = await User.create({
    ...parsed.data,
    status: 'active',
    tokenVersion: 0,
  })
  console.log(`[seed:admin] Created default admin user: ${createdUser.email}`)
  return { created: 1, updated: 0 }
}

if (import.meta.main) {
  const { dbUri } = getServerEnv()
  if (!dbUri) {
    console.error(
      'Database is not configured. Check DB_USERNAME, DB_PASSWORD, DB_NAME, and DB_CLUSTER in .env.',
    )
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
