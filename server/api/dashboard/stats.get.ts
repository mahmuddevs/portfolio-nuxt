import { Contact } from '../../models/contact'
import { Project } from '../../models/project'
import { Visit } from '../../models/visit'
import { requireAdmin } from '../../utils/session'

const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sept',
  'Oct',
  'Nov',
  'Dec',
] as const

export interface MonthlyVisitorPoint {
  key: string
  label: string
  count: number
}

export function buildTrailingMonths(referenceDate = new Date(), count = 12): MonthlyVisitorPoint[] {
  const result: MonthlyVisitorPoint[] = []
  const baseYear = referenceDate.getUTCFullYear()
  const baseMonth = referenceDate.getUTCMonth()

  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(baseYear, baseMonth - i, 1))
    const year = d.getUTCFullYear()
    const monthIndex = d.getUTCMonth()
    const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}`
    result.push({
      key,
      label: MONTH_SHORT_NAMES[monthIndex] ?? 'Jan',
      count: 0,
    })
  }

  return result
}

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  await connectDB()

  const now = new Date()
  const months = buildTrailingMonths(now, 12)
  const monthKeys = months.map((m) => m.key)
  const currentMonthKey = monthKeys[monthKeys.length - 1]

  const [
    uniqueVisitorsThisMonth,
    unreadContacts,
    totalContacts,
    publishedProjects,
    featuredProjects,
    monthlyAgg,
  ] = await Promise.all([
    Visit.countDocuments({ month: currentMonthKey }),
    Contact.countDocuments({ status: 'unread' }),
    Contact.countDocuments({}),
    Project.countDocuments({ status: { $ne: 'draft' } }),
    Project.countDocuments({ featured: true, status: { $ne: 'draft' } }),
    Visit.aggregate<{ _id: string; count: number }>([
      { $match: { month: { $in: monthKeys } } },
      { $group: { _id: '$month', count: { $sum: 1 } } },
    ]),
  ])

  const countByMonth = new Map<string, number>()
  for (const row of monthlyAgg) {
    countByMonth.set(row._id, row.count)
  }

  const monthlyVisitors = months.map((m) => ({
    ...m,
    count: countByMonth.get(m.key) ?? 0,
  }))

  const totalVisitorsLast12Months = monthlyVisitors.reduce((sum, item) => sum + item.count, 0)

  return {
    status: 'success',
    message: 'Dashboard stats retrieved successfully',
    data: {
      uniqueVisitorsThisMonth,
      unreadContacts,
      totalContacts,
      publishedProjects,
      featuredProjects,
      monthlyVisitors,
      totalVisitorsLast12Months,
    },
  }
})
