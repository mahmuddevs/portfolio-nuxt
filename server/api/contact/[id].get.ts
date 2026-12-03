import { Contact } from '../../models/contact'
import { requireAdmin } from '../../utils/session'
import { validateObjectId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = validateObjectId(getRouterParam(event, 'id'), 'contact ID')

  await connectDB()

  const contact = await Contact.findById(id)
  if (!contact) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Contact message not found.',
      data: { message: 'Contact message not found.' },
    })
  }

  return {
    status: 'success',
    message: 'Contact retrieved successfully',
    data: {
      contact,
    },
  }
})
