import { Project } from '../../models/project'
import { getAuthSession } from '../../utils/session'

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
    const canViewDraft =
      query.includeDrafts === 'true' && Boolean(await getAuthSession(event))
    if (!canViewDraft) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Project not found',
        data: { message: 'Project not found' },
      })
    }
  }

  return {
    status: 'success',
    message: 'Project retrieved successfully',
    data: project,
  }
})
