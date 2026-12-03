import { Project } from '../../models/project'
import { requireAdminAuth } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)
  const slug = getRouterParam(event, 'slug')

  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid project slug',
      data: { message: 'Invalid project slug' },
    })
  }

  const deletedProject = await Project.findOneAndDelete({ slug })
  if (!deletedProject) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Project not found',
      data: { message: 'Project not found' },
    })
  }

  return {
    status: 'success',
    message: 'Project deleted successfully',
    data: deletedProject,
  }
})
