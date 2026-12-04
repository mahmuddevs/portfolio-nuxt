import { Contact } from '../../models/contact'
import { updateContactSchema } from '../../schemas/contact.schema'
import { requireAdmin } from '../../utils/session'
import { validateBody, validateObjectId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = validateObjectId(getRouterParam(event, 'id'), 'contact ID')
  const data = await validateBody(event, updateContactSchema)

  await connectDB()

  const updatePayload: Record<string, any> = { ...data }
  if (data.status === 'replied') {
    updatePayload.repliedAt = new Date()
  }

  const updated = await Contact.findByIdAndUpdate(
    id,
    { $set: updatePayload },
    { returnDocument: 'after', runValidators: true },
  )

  if (!updated) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Contact message not found.',
      data: { message: 'Contact message not found.' },
    })
  }

  return {
    status: 'success',
    message: 'Contact updated successfully',
    data: {
      contact: updated,
    },
  }
})
