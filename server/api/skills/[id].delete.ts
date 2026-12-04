import { Skill } from '../../models/skill'
import { requireAdmin } from '../../utils/session'
import { validateObjectId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = validateObjectId(getRouterParam(event, 'id'), 'skill ID')

  await connectDB()

  const deleted = await Skill.findByIdAndDelete(id)
  if (!deleted) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Skill not found.',
      data: { message: 'Skill not found.' },
    })
  }

  return {
    status: 'success',
    message: 'Skill deleted successfully',
  }
})
