import { Project } from '../../models/project'
import { requireAdmin } from '../../utils/session'

export default defineEventHandler(async (event) => {
  await connectDB()
  const slug = getRouterParam(event, 'slug')
  const query = getQuery(event) as Record<string, any>

  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid project slug',
      data: { message: 'Invalid project slug' },
    })
  }

  const project = await Project.findOne({ slug })
  if (!project) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Project not found',
      data: { message: 'Project not found' },
    })
  }

  if (project.status === 'draft') {
    if (query.includeDrafts !== 'true') {
      throw createError({
        statusCode: 404,
        statusMessage: 'Project not found',
        data: { message: 'Project not found' },
      })
    }
    await requireAdmin(event)
  }

  return {
    status: 'success',
    message: 'Project retrieved successfully',
    data: project,
  }
})
