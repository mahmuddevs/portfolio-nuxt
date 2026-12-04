import { User } from '../../models/user'

export default defineEventHandler(async () => {
  try {
    await connectDB()
    const admin = await User.findOne({ role: 'admin', status: 'active' })
      .select({ resumeUrl: 1 })
      .lean()

    return {
      status: 'success',
      data: {
        resumeUrl: admin?.resumeUrl ?? null,
      },
    }
  } catch {
    return {
      status: 'success',
      data: {
        resumeUrl: null,
      },
    }
  }
})
