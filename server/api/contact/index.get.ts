import { Contact } from '../../models/contact'
import { buildQuery } from '../../utils/queryBuilder'
import { requireAdmin } from '../../utils/session'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  await connectDB()

  const query = getQuery(event) as Record<string, any>

  const [result, unreadCount] = await Promise.all([
    buildQuery(Contact, query)
      .search(['name', 'email', 'subject', 'message'])
      .filter()
      .sort()
      .paginate()
      .execute(),
    Contact.countDocuments({ status: 'unread' }),
  ])

  return {
    status: 'success',
    message: 'Contacts retrieved successfully',
    data: {
      contacts: result.data,
      meta: result.meta,
      unreadCount,
    },
  }
})
