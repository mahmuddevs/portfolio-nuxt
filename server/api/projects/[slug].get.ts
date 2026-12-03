import { Project } from '../../models/project'

export default defineEventHandler(async (event) => {
  await connectDB()
  const slug = getRouterParam(event, 'slug')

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

  return {
    status: 'success',
    message: 'Project retrieved successfully',
    data: project,
  }
})
