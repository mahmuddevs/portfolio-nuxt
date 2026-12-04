import { Project } from '../../models/project'
import {
  ProjectBaseSchema,
  ProjectValidationSchema,
} from '../../schemas/project.schema'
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

  await connectDB()

  const existingDoc = await Project.findOne({ slug }).lean()
  if (!existingDoc) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Project not found',
      data: { message: 'Project not found' },
    })
  }

  const rawBody = await parseProjectBody(event)
  const partialParsed = ProjectBaseSchema.partial().safeParse(rawBody)
  if (!partialParsed.success) {
    const errors: Record<string, string> = {}
    for (const issue of partialParsed.error.issues) {
      const key = issue.path.join('.') || 'root'
      if (!errors[key]) errors[key] = issue.message
    }
    const message = partialParsed.error.issues[0]?.message || 'Validation failed'
    throw createError({
      statusCode: 400,
      statusMessage: message,
      data: { message, errors },
    })
  }

  const patchData = partialParsed.data
  const mergedForPublishCheck = {
    title: patchData.title ?? existingDoc.title,
    description: patchData.description ?? existingDoc.description,
    images: patchData.images ?? existingDoc.images,
    tags: patchData.tags ?? existingDoc.tags,
    githubFrontendUrl:
      patchData.githubFrontendUrl !== undefined
        ? patchData.githubFrontendUrl
        : existingDoc.githubFrontendUrl,
    githubBackendUrl:
      patchData.githubBackendUrl !== undefined
        ? patchData.githubBackendUrl
        : existingDoc.githubBackendUrl,
    liveUrl: patchData.liveUrl ?? existingDoc.liveUrl,
    featured: patchData.featured ?? existingDoc.featured,
    status: patchData.status ?? existingDoc.status ?? 'published',
    role: patchData.role ?? existingDoc.role,
    timeline: patchData.timeline ?? existingDoc.timeline,
    overview: patchData.overview ?? existingDoc.overview,
    challenges: patchData.challenges ?? existingDoc.challenges,
    solution: patchData.solution ?? existingDoc.solution,
    features: patchData.features ?? existingDoc.features,
  }

  const fullCheck = ProjectValidationSchema.safeParse(mergedForPublishCheck)
  if (!fullCheck.success) {
    const errors: Record<string, string> = {}
    for (const issue of fullCheck.error.issues) {
      const key = issue.path.join('.') || 'root'
      if (!errors[key]) errors[key] = issue.message
    }
    const message = fullCheck.error.issues[0]?.message || 'Validation failed'
    throw createError({
      statusCode: 400,
      statusMessage: message,
      data: { message, errors },
    })
  }

  if (patchData.slug && patchData.slug !== slug) {
    const duplicate = await Project.findOne({ slug: patchData.slug }).select({ _id: 1 }).lean()
    if (duplicate) {
      throw createError({
        statusCode: 400,
        statusMessage: 'A project with the new slug already exists',
        data: { message: 'A project with the new slug already exists' },
      })
    }
  }

  const updatedProject = await Project.findOneAndUpdate({ slug }, patchData, {
    returnDocument: 'after',
    runValidators: true,
  })

  return {
    status: 'success',
    message: 'Project updated successfully',
    data: updatedProject,
  }
})
