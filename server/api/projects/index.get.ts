import { Project } from '../../models/project'
import { buildQuery } from '../../utils/queryBuilder'

export default defineEventHandler(async (event) => {
  await connectDB()
  const query = getQuery(event) as Record<string, any>

  const result = await buildQuery(Project, query)
    .search(['title', 'description', 'role', 'overview', 'tags'])
    .filter()
    .sort()
    .paginate()
    .execute()

  return {
    status: 'success',
    message: 'Projects retrieved successfully',
    data: {
      projects: result.data,
      meta: result.meta,
    },
  }
})
