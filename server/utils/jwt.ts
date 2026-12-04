import { SignJWT, jwtVerify } from 'jose'
import { getAuthSecret, getServerEnv } from './env'

export const ACCESS_TOKEN_TYPE = 'admin_access'

export interface AccessTokenPayload {
  sub: string
  ver: number
  sid: string
  typ: typeof ACCESS_TOKEN_TYPE
  expiresAt: number
}

export type AccessVerifyResult =
  | { status: 'valid'; payload: AccessTokenPayload }
  | { status: 'expired' }
  | { status: 'invalid' }

export async function signAccessTokenWithMeta(input: {
  sub: string
  ver: number
  sid: string
}): Promise<{ token: string; expiresAt: number }> {
  const secret = getAuthSecret()
  const { authAccessTtlSec } = getServerEnv()
  const issuedAtSec = Math.floor(Date.now() / 1000)
  const expSec = issuedAtSec + authAccessTtlSec

  const token = await new SignJWT({
    ver: input.ver,
    sid: input.sid,
    typ: ACCESS_TOKEN_TYPE,
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(input.sub)
    .setIssuedAt(issuedAtSec)
    .setExpirationTime(expSec)
    .sign(secret)

  return { token, expiresAt: expSec * 1000 }
}

export async function signAccessToken(input: {
  sub: string
  ver: number
  sid: string
}): Promise<string> {
  const { token } = await signAccessTokenWithMeta(input)
  return token
}

export async function verifyAccessToken(token: string): Promise<AccessVerifyResult> {
  // Resolve outside try/catch so missing/short AUTH_SECRET fails loudly
  const secret = getAuthSecret()

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ['HS256'],
    })

    if (
      payload.typ !== ACCESS_TOKEN_TYPE ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.sid !== 'string' ||
      !payload.sid ||
      typeof payload.ver !== 'number'
    ) {
      return { status: 'invalid' }
    }

    const fallbackExpiresAt = Date.now() + getServerEnv().authAccessTtlSec * 1000
    const expiresAt = typeof payload.exp === 'number' ? payload.exp * 1000 : fallbackExpiresAt

    return {
      status: 'valid',
      payload: {
        sub: payload.sub,
        ver: payload.ver,
        sid: payload.sid,
        typ: ACCESS_TOKEN_TYPE,
        expiresAt,
      },
    }
  } catch (err: any) {
    if (err?.code === 'ERR_JWT_EXPIRED' || err?.name === 'JWTExpired') {
      return { status: 'expired' }
    }
    return { status: 'invalid' }
  }
}
