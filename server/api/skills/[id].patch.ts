import { Skill } from '../../models/skill'
import { updateSkillSchema } from '../../schemas/skill.schema'
import { requireAdmin } from '../../utils/session'
import { parseSkillRequest, validateAndUploadSkillLogo } from '../../utils/skill-upload'
import { validateObjectId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = validateObjectId(getRouterParam(event, 'id'), 'skill ID')

  await connectDB()

  const existingSkill = await Skill.findById(id)
  if (!existingSkill) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Skill not found.',
      data: { message: 'Skill not found.' },
    })
  }

  const { fields, logoFile } = await parseSkillRequest(event)
  const parsed = updateSkillSchema.safeParse(fields)

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.') || 'root'
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message
      }
    }
    const firstMsg = Object.values(fieldErrors)[0] || 'Validation failed'
    throw createError({
      statusCode: 400,
      statusMessage: firstMsg,
      data: {
        message: firstMsg,
        errors: fieldErrors,
      },
    })
  }

  const data = parsed.data
  if (!logoFile && data.name === undefined && data.level === undefined) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Provide at least one field or logo to update.',
      data: { message: 'Provide at least one field or logo to update.' },
    })
  }

  if (data.name !== undefined) {
    const duplicate = await Skill.findOne({
      _id: { $ne: existingSkill._id },
      name: data.name,
    })
      .collation({ locale: 'en', strength: 2 })
      .select({ _id: 1 })
      .lean()

    if (duplicate) {
      throw createError({
        statusCode: 409,
        statusMessage: 'A skill with this name already exists.',
        data: {
          message: 'A skill with this name already exists.',
          errors: { name: 'A skill with this name already exists.' },
        },
      })
    }
  }

  const updates: Record<string, any> = {}
  if (data.name !== undefined) updates.name = data.name
  if (data.level !== undefined) updates.level = data.level
  if (logoFile) {
    updates.logoUrl = await validateAndUploadSkillLogo(logoFile)
  }

  const updated = await Skill.findByIdAndUpdate(
    id,
    { $set: updates },
    { returnDocument: 'after', runValidators: true },
  )

  return {
    status: 'success',
    message: 'Skill updated successfully',
    data: {
      skill: updated,
    },
  }
})
