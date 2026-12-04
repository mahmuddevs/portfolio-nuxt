import { Project } from '../../models/project'
import { buildQuery } from '../../utils/queryBuilder'
import { getAuthSession } from '../../utils/session'

export default defineEventHandler(async (event) => {
  await connectDB()
  const rawQuery = getQuery(event) as Record<string, any>
  const query = { ...rawQuery }

  const wantsDraftAccess =
    query.includeDrafts === 'true' || query.status === 'draft'
  delete query.includeDrafts

  let canViewDrafts = false
  if (wantsDraftAccess) {
    const session = await getAuthSession(event)
    canViewDrafts = Boolean(session)
  }

  // Public site requests never expose draft projects
  if (!canViewDrafts) {
    delete query.status
  }

  const builder = buildQuery(Project, query).search(['title', 'description', 'role', 'overview', 'tags'])

  if (!canViewDrafts) {
    builder.modelQuery = builder.modelQuery.find({ status: { $ne: 'draft' } })
  } else if (query.status === 'published') {
    // Include legacy projects without explicit status field when filtering published
    delete query.status
    builder.modelQuery = builder.modelQuery.find({ status: { $ne: 'draft' } })
  }

  const result = await builder.filter().sort().paginate().execute()

  return {
    status: 'success',
    message: 'Projects retrieved successfully',
    data: {
      projects: result.data,
      meta: result.meta,
    },
  }
})
