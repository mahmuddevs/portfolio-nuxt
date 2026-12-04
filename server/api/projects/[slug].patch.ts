import { Project } from '../../models/project'
import { ProjectValidationSchema } from '../../schemas/project.schema'
import { requireAdminAuth } from '../../utils/auth'
import { parseProjectBody } from '../../utils/multipart'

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

  const rawBody = await parseProjectBody(event)
  const parsed = ProjectValidationSchema.partial().safeParse(rawBody)
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || 'Validation failed'
    throw createError({
      statusCode: 400,
      statusMessage: message,
      data: { message },
    })
  }

  const data = parsed.data
  if (data.slug && data.slug !== slug) {
    const existingProject = await Project.findOne({ slug: data.slug })
    if (existingProject) {
      throw createError({
        statusCode: 400,
        statusMessage: 'A project with the new slug already exists',
        data: { message: 'A project with the new slug already exists' },
      })
    }
  }

  const updatedProject = await Project.findOneAndUpdate({ slug }, data, {
    returnDocument: 'after',
    runValidators: true,
  })

  if (!updatedProject) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Project not found',
      data: { message: 'Project not found' },
    })
  }

  return {
    status: 'success',
    message: 'Project updated successfully',
    data: updatedProject,
  }
})
