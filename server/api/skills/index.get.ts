import { Skill } from '../../models/skill'
import { buildQuery } from '../../utils/queryBuilder'

export default defineEventHandler(async (event) => {
  await connectDB()

  const query = getQuery(event) as Record<string, any>

  const result = await buildQuery(Skill, query)
    .search(['name'])
    .filter()
    .sort()
    .paginate()
    .execute()

  return {
    status: 'success',
    message: 'Skills retrieved successfully',
    data: {
      skills: result.data,
      meta: result.meta,
    },
  }
})
