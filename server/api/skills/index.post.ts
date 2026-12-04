import { Skill } from '../../models/skill'
import { createSkillSchema } from '../../schemas/skill.schema'
import { requireAdmin } from '../../utils/session'
import { parseSkillRequest, validateAndUploadSkillLogo } from '../../utils/skill-upload'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  await connectDB()

  const { fields, logoFile } = await parseSkillRequest(event)
  const parsed = createSkillSchema.safeParse(fields)

  const fieldErrors: Record<string, string> = {}
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.') || 'root'
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message
      }
    }
  }

  if (!logoFile) {
    fieldErrors.logo = 'Tech logo image is required.'
  }

  if (Object.keys(fieldErrors).length > 0 || !parsed.success) {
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

  const existing = await Skill.findOne({ name: parsed.data.name })
    .collation({ locale: 'en', strength: 2 })
    .select({ _id: 1 })
    .lean()
  if (existing) {
    throw createError({
      statusCode: 409,
      statusMessage: 'A skill with this name already exists.',
      data: {
        message: 'A skill with this name already exists.',
        errors: { name: 'A skill with this name already exists.' },
      },
    })
  }

  const logoUrl = await validateAndUploadSkillLogo(logoFile!)
  const skill = await Skill.create({
    name: parsed.data.name,
    level: parsed.data.level,
    logoUrl,
  })

  return {
    status: 'success',
    message: 'Skill created successfully',
    data: {
      skill,
    },
  }
})
