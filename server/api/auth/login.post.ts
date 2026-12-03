import { RefreshToken } from '../../models/refresh-token'
import { User } from '../../models/user'
import { LoginSchema } from '../../schemas/user.schema'
import { formatUser, setAuthCookies } from '../../utils/auth'
import { getServerEnv } from '../../utils/env'
import { compareHash } from '../../utils/hash'
import { generateToken } from '../../utils/jwt'

export default defineEventHandler(async (event) => {
  await connectDB()
  const rawBody = await readBody(event)
  const parsed = LoginSchema.safeParse(rawBody)

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || 'Validation failed'
    throw createError({
      statusCode: 400,
      statusMessage: message,
      data: { message },
    })
  }

  const { email, password } = parsed.data
  const env = getServerEnv()

  const user = await User.findOne({ email })
  if (!user) {
    throw createError({
      statusCode: 404,
      statusMessage: 'No user exists with this email',
      data: { message: 'No user exists with this email' },
    })
  }

  if (!user.password) {
    throw createError({
      statusCode: 400,
      statusMessage: 'This account uses social login or does not have a password set.',
      data: { message: 'This account uses social login or does not have a password set.' },
    })
  }

  const isPasswordValid = await compareHash(password, user.password)
  if (!isPasswordValid) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Invalid password',
      data: { message: 'Invalid password' },
    })
  }

  const accessToken = await generateToken(
    { id: user._id.toString(), email: user.email },
    env.accessTokenSecret,
    env.accessTokenExpiration,
  )

  const refreshToken = await generateToken(
    { id: user._id.toString(), email: user.email },
    env.refreshTokenSecret,
    env.refreshTokenExpiration,
  )

  await RefreshToken.create({
    userId: user._id,
    refreshToken,
  })

  setAuthCookies(event, [
    { name: 'accessToken', value: accessToken, expiration: env.cookieExpirationTime },
    { name: 'refreshToken', value: refreshToken, expiration: env.cookieExpirationTime },
  ])

  return {
    status: 'success',
    message: 'User logged in successfully',
    data: {
      user: formatUser(user),
    },
  }
})
