import { Project } from '../../models/project'
import { ProjectValidationSchema } from '../../schemas/project.schema'
import { requireAdminAuth } from '../../utils/auth'
import { parseProjectBody } from '../../utils/multipart'

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)
  const rawBody = await parseProjectBody(event)

  const parsed = ProjectValidationSchema.safeParse(rawBody)
  if (!parsed.success) {
    const errors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.') || 'root'
      if (!errors[key]) errors[key] = issue.message
    }
    const message = parsed.error.issues[0]?.message || 'Validation failed'
    throw createError({
      statusCode: 400,
      statusMessage: message,
      data: { message, errors },
    })
  }

  const data = parsed.data
  if (data.slug) {
    const existingProject = await Project.findOne({ slug: data.slug })
    if (existingProject) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Project with this slug already exists',
        data: {
          message: 'Project with this slug already exists',
          errors: { title: 'A project with this title/slug already exists.' },
        },
      })
    }
  }

  const newProject = await Project.create(data)
  setResponseStatus(event, 201)

  return {
    status: 'success',
    message: data.status === 'draft' ? 'Project saved as draft' : 'Project published successfully',
    data: newProject,
  }
})
