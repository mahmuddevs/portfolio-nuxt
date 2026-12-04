import mongoose, { type Document, Types } from 'mongoose'
import { AuthEvent } from '../../models/auth-event'
import { AuthSession } from '../../models/auth-session'
import { User, type IUser } from '../../models/user'
import { parseDeviceName } from '../../utils/client-ip'
import { getServerEnv } from '../../utils/env'
import { comparePassword, comparePasswordDummy, hashPassword } from '../../utils/hash'
import { signAccessTokenWithMeta, verifyAccessToken } from '../../utils/jwt'
import {
  constantTimeHashEquals,
  createSessionId,
  generateRefreshToken,
  hashRefreshSecret,
  parseRefreshToken,
} from '../../utils/refresh-token'
import { recordAuthEvent } from './audit'

export const MAX_ACTIVE_SESSIONS = 10

export type UserDoc = Document<unknown, {}, IUser> & IUser & { _id: Types.ObjectId }

export interface RequestContextMeta {
  ip: string
  userAgent: string
}

export type SignInResult =
  | { ok: true; user: UserDoc }
  | { ok: false; reason: 'invalid' | 'banned' | 'forbidden'; userId?: Types.ObjectId }

export interface StartedSession {
  sessionId: string
  accessToken: string
  accessExpiresAt: number
  refreshToken: string
  refreshMaxAgeSec: number
}

export type RefreshSessionResult =
  | {
      status: 'rotated'
      accessToken: string
      accessExpiresAt: number
      refreshToken: string
      refreshMaxAgeSec: number
      user: UserDoc
      sessionId: string
    }
  | {
      status: 'grace'
      accessToken: string
      accessExpiresAt: number
      user: UserDoc
      sessionId: string
    }
  | {
      status: 'rejected'
      reason: string
    }
  | {
      status: 'unavailable'
    }

export type AccessSessionStatus =
  | {
      status: 'valid'
      user: UserDoc
      sessionId: string
      accessExpiresAt: number
    }
  | { status: 'invalid' }
  | { status: 'unavailable' }

export interface SessionListItem {
  id: string
  deviceName: string
  ip: string
  createdAt: Date
  lastUsedAt: Date
  idleExpiresAt: Date
  absoluteExpiresAt: Date
  isCurrent: boolean
}

function getEffectiveStatus(user: IUser): 'active' | 'banned' {
  return user.status ?? 'active'
}

function getEffectiveTokenVersion(user: IUser): number {
  return typeof user.tokenVersion === 'number' ? user.tokenVersion : 0
}

function remainingSecondsUntil(date: Date, now: Date): number {
  return Math.max(1, Math.floor((date.getTime() - now.getTime()) / 1000))
}

async function runSessionHousekeeping(userId: Types.ObjectId): Promise<void> {
  const now = new Date()
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const auditCutoff = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000)

  await Promise.all([
    AuthSession.deleteMany({
      $or: [
        { absoluteExpiresAt: { $lt: oneDayAgo } },
        { revokedAt: { $ne: null, $lt: sevenDaysAgo } },
      ],
    }),
    AuthEvent.deleteMany({ createdAt: { $lt: auditCutoff } }),
  ])

  const activeSessions = await AuthSession.find({
    userId,
    revokedAt: null,
    idleExpiresAt: { $gt: now },
    absoluteExpiresAt: { $gt: now },
  })
    .sort({ lastUsedAt: -1 })
    .select({ _id: 1 })
    .lean()

  if (activeSessions.length > MAX_ACTIVE_SESSIONS) {
    const excessIds = activeSessions.slice(MAX_ACTIVE_SESSIONS).map((s) => s._id)
    await AuthSession.updateMany(
      { _id: { $in: excessIds }, revokedAt: null },
      { $set: { revokedAt: now } },
    )
  }
}

export async function signIn(email: string, password: string): Promise<SignInResult> {
  const normalizedEmail = email.trim().toLowerCase()
  const user = (await User.findOne({ email: normalizedEmail })) as UserDoc | null

  // Always run bcrypt comparison so timing does not leak account existence
  const passwordHash = user?.password
  const isValid = passwordHash
    ? await comparePassword(password, passwordHash)
    : await comparePasswordDummy(password)

  if (!user || !passwordHash || !isValid) {
    return { ok: false, reason: 'invalid' }
  }

  // Check status/role only after password verification
  if (getEffectiveStatus(user) !== 'active') {
    return { ok: false, reason: 'banned', userId: user._id }
  }

  if (user.role !== 'admin') {
    return { ok: false, reason: 'forbidden', userId: user._id }
  }

  return { ok: true, user }
}

export async function startSession(
  user: UserDoc,
  meta: RequestContextMeta,
): Promise<StartedSession> {
  const env = getServerEnv()
  const now = new Date()
  const sessionId = createSessionId()
  const tokenVersion = getEffectiveTokenVersion(user)
  const { token: refreshToken, hash: refreshHash } = generateRefreshToken(sessionId)

  const absoluteExpiresAt = new Date(now.getTime() + env.authSessionAbsoluteTtlSec * 1000)
  const slidingIdle = new Date(now.getTime() + env.authRefreshTtlSec * 1000)
  const idleExpiresAt = slidingIdle < absoluteExpiresAt ? slidingIdle : absoluteExpiresAt

  await AuthSession.create({
    _id: sessionId,
    userId: user._id,
    tokenVersion,
    refreshHash,
    prevRefreshHash: null,
    rotatedAt: null,
    ip: meta.ip,
    userAgent: meta.userAgent,
    lastUsedAt: now,
    idleExpiresAt,
    absoluteExpiresAt,
    revokedAt: null,
  })

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        lastLoginAt: now,
        status: getEffectiveStatus(user),
        tokenVersion,
      },
    },
  )

  const { token: accessToken, expiresAt: accessExpiresAt } = await signAccessTokenWithMeta({
    sub: user._id.toString(),
    ver: tokenVersion,
    sid: sessionId,
  })

  // Background housekeeping (best-effort)
  void runSessionHousekeeping(user._id).catch((err) => {
    console.error('[auth:housekeeping] Failed:', err)
  })

  return {
    sessionId,
    accessToken,
    accessExpiresAt,
    refreshToken,
    refreshMaxAgeSec: remainingSecondsUntil(idleExpiresAt, now),
  }
}

function rejectRefresh(reason: string, sessionId?: string): RefreshSessionResult {
  if (reason !== 'malformed') {
    console.warn(`[auth:refreshSession] Rejected (${reason})${sessionId ? ` sid=${sessionId}` : ''}`)
  }
  return { status: 'rejected', reason }
}

export async function refreshSession(
  rawRefreshToken: string | undefined | null,
  meta: RequestContextMeta,
): Promise<RefreshSessionResult> {
  const parsed = parseRefreshToken(rawRefreshToken)
  if (!parsed) {
    return rejectRefresh('malformed')
  }

  const env = getServerEnv()
  const now = new Date()

  try {
    const session = await AuthSession.findById(parsed.sessionId)
    if (!session) {
      return rejectRefresh('not_found', parsed.sessionId)
    }

    if (session.revokedAt !== null) {
      return rejectRefresh('revoked', session._id)
    }

    if (now >= session.absoluteExpiresAt || now >= session.idleExpiresAt) {
      return rejectRefresh('expired', session._id)
    }

    const user = (await User.findById(session.userId)) as UserDoc | null
    if (!user || getEffectiveStatus(user) !== 'active' || user.role !== 'admin') {
      return rejectRefresh('inactive_user', session._id)
    }

    const userTokenVersion = getEffectiveTokenVersion(user)
    if (userTokenVersion !== session.tokenVersion) {
      return rejectRefresh('token_version_mismatch', session._id)
    }

    const presentedHash = hashRefreshSecret(parsed.secret)

    // Current refresh token -> rotate atomically
    if (constantTimeHashEquals(presentedHash, session.refreshHash)) {
      const next = generateRefreshToken(session._id)
      const slidingIdle = new Date(now.getTime() + env.authRefreshTtlSec * 1000)
      const nextIdle =
        slidingIdle < session.absoluteExpiresAt ? slidingIdle : session.absoluteExpiresAt

      const updated = await AuthSession.findOneAndUpdate(
        {
          _id: session._id,
          refreshHash: session.refreshHash,
          revokedAt: null,
        },
        {
          $set: {
            prevRefreshHash: session.refreshHash,
            refreshHash: next.hash,
            rotatedAt: now,
            lastUsedAt: now,
            idleExpiresAt: nextIdle,
            ip: meta.ip,
            userAgent: meta.userAgent,
          },
        },
        { returnDocument: 'after' },
      )

      if (updated) {
        const { token: accessToken, expiresAt: accessExpiresAt } = await signAccessTokenWithMeta({
          sub: user._id.toString(),
          ver: userTokenVersion,
          sid: updated._id,
        })

        return {
          status: 'rotated',
          accessToken,
          accessExpiresAt,
          refreshToken: next.token,
          refreshMaxAgeSec: remainingSecondsUntil(nextIdle, now),
          user,
          sessionId: updated._id,
        }
      }

      // Concurrent request won the race: re-read once and check grace window
      const reread = await AuthSession.findById(session._id)
      if (
        !reread ||
        reread.revokedAt !== null ||
        now >= reread.absoluteExpiresAt ||
        now >= reread.idleExpiresAt
      ) {
        return rejectRefresh('revoked_concurrent', session._id)
      }

      const graceMs = env.authRefreshReuseGraceSec * 1000
      if (
        constantTimeHashEquals(presentedHash, reread.prevRefreshHash) &&
        reread.rotatedAt &&
        now.getTime() - reread.rotatedAt.getTime() <= graceMs
      ) {
        const { token: accessToken, expiresAt: accessExpiresAt } = await signAccessTokenWithMeta({
          sub: user._id.toString(),
          ver: userTokenVersion,
          sid: reread._id,
        })
        return {
          status: 'grace',
          accessToken,
          accessExpiresAt,
          user,
          sessionId: reread._id,
        }
      }

      return rejectRefresh('concurrent_mismatch', session._id)
    }

    // Previous refresh token -> check grace window vs theft replay
    if (constantTimeHashEquals(presentedHash, session.prevRefreshHash)) {
      const graceMs = env.authRefreshReuseGraceSec * 1000
      if (session.rotatedAt && now.getTime() - session.rotatedAt.getTime() <= graceMs) {
        const { token: accessToken, expiresAt: accessExpiresAt } = await signAccessTokenWithMeta({
          sub: user._id.toString(),
          ver: userTokenVersion,
          sid: session._id,
        })
        return {
          status: 'grace',
          accessToken,
          accessExpiresAt,
          user,
          sessionId: session._id,
        }
      }

      // Replay after grace window: revoke compromised session + audit
      await AuthSession.updateOne(
        { _id: session._id, revokedAt: null },
        { $set: { revokedAt: now } },
      )
      await recordAuthEvent({
        type: 'refresh_reuse',
        userId: user._id,
        email: user.email,
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail: `session:${session._id}`,
      })
      return rejectRefresh('reuse_detected', session._id)
    }

    return rejectRefresh('hash_mismatch', session._id)
  } catch (err) {
    console.error('[auth:refreshSession] Error:', err)
    return { status: 'unavailable' }
  }
}

export async function getSessionStatus(
  accessToken: string | undefined | null,
): Promise<AccessSessionStatus> {
  if (!accessToken) return { status: 'invalid' }

  const verified = await verifyAccessToken(accessToken)
  if (verified.status !== 'valid') {
    return { status: 'invalid' }
  }

  const { payload } = verified
  const now = new Date()

  try {
    const [session, user] = await Promise.all([
      AuthSession.findById(payload.sid),
      User.findById(payload.sub) as Promise<UserDoc | null>,
    ])

    if (!session || !user) return { status: 'invalid' }
    if (session.userId.toString() !== payload.sub) return { status: 'invalid' }
    if (session.revokedAt !== null) return { status: 'invalid' }
    if (now >= session.absoluteExpiresAt || now >= session.idleExpiresAt) {
      return { status: 'invalid' }
    }
    if (getEffectiveStatus(user) !== 'active' || user.role !== 'admin') {
      return { status: 'invalid' }
    }

    const userTokenVersion = getEffectiveTokenVersion(user)
    if (userTokenVersion !== payload.ver || session.tokenVersion !== payload.ver) {
      return { status: 'invalid' }
    }

    return {
      status: 'valid',
      user,
      sessionId: session._id,
      accessExpiresAt: payload.expiresAt,
    }
  } catch (err) {
    console.error('[auth:getSessionStatus] DB check failed:', err)
    return { status: 'unavailable' }
  }
}

export async function getSessionUser(
  accessToken: string | undefined | null,
): Promise<{ user: UserDoc; sessionId: string } | null> {
  const result = await getSessionStatus(accessToken)
  return result.status === 'valid' ? { user: result.user, sessionId: result.sessionId } : null
}

export async function revokeSessionByTokens(
  tokens: { accessToken?: string | null; refreshToken?: string | null },
  meta: RequestContextMeta,
): Promise<boolean> {
  const now = new Date()

  try {
    if (tokens.accessToken) {
      const verified = await verifyAccessToken(tokens.accessToken)
      if (verified.status === 'valid') {
        const session = await AuthSession.findOneAndUpdate(
          {
            _id: verified.payload.sid,
            userId: verified.payload.sub,
            revokedAt: null,
          },
          { $set: { revokedAt: now } },
          { returnDocument: 'after' },
        )
        if (session) {
          await recordAuthEvent({
            type: 'signout',
            userId: session.userId,
            ip: meta.ip,
            userAgent: meta.userAgent,
            detail: `session:${session._id}`,
          })
          return true
        }
      }
    }

    const parsed = parseRefreshToken(tokens.refreshToken)
    if (parsed) {
      const session = await AuthSession.findById(parsed.sessionId)
      if (session && session.revokedAt === null) {
        const presentedHash = hashRefreshSecret(parsed.secret)
        if (
          constantTimeHashEquals(presentedHash, session.refreshHash) ||
          constantTimeHashEquals(presentedHash, session.prevRefreshHash)
        ) {
          await AuthSession.updateOne(
            { _id: session._id, revokedAt: null },
            { $set: { revokedAt: now } },
          )
          await recordAuthEvent({
            type: 'signout',
            userId: session.userId,
            ip: meta.ip,
            userAgent: meta.userAgent,
            detail: `session:${session._id}`,
          })
          return true
        }
      }
    }
  } catch (err) {
    console.error('[auth:revokeSessionByTokens] Error:', err)
  }

  return false
}

async function runAtomicRevokeAll(userId: Types.ObjectId, now: Date): Promise<void> {
  const dbSession = await mongoose.startSession()
  try {
    await dbSession.withTransaction(async () => {
      await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } }, { session: dbSession })
      await AuthSession.updateMany(
        { userId, revokedAt: null },
        { $set: { revokedAt: now } },
        { session: dbSession },
      )
    })
  } catch (err: any) {
    // Fallback for standalone MongoDB without replica-set transactions
    const msg = String(err?.message || '')
    if (msg.includes('Transaction numbers are only allowed') || err?.code === 20) {
      await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } })
      await AuthSession.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: now } })
    } else {
      throw err
    }
  } finally {
    await dbSession.endSession()
  }
}

export async function revokeAllForUser(
  userId: Types.ObjectId | string,
  meta: RequestContextMeta,
  options: { audit?: boolean; auditType?: 'signout_all' | 'password_changed' } = {},
): Promise<void> {
  const now = new Date()
  const objectId = typeof userId === 'string' ? new Types.ObjectId(userId) : userId

  await runAtomicRevokeAll(objectId, now)

  if (options.audit !== false) {
    await recordAuthEvent({
      type: options.auditType || 'signout_all',
      userId: objectId,
      ip: meta.ip,
      userAgent: meta.userAgent,
    })
  }
}

export async function revokeOtherSessions(
  userId: Types.ObjectId | string,
  currentSessionId: string,
  meta: RequestContextMeta,
): Promise<number> {
  const now = new Date()
  const objectId = typeof userId === 'string' ? new Types.ObjectId(userId) : userId

  const result = await AuthSession.updateMany(
    {
      userId: objectId,
      _id: { $ne: currentSessionId },
      revokedAt: null,
    },
    { $set: { revokedAt: now } },
  )

  await recordAuthEvent({
    type: 'session_revoked',
    userId: objectId,
    ip: meta.ip,
    userAgent: meta.userAgent,
    detail: `revoked_others:${result.modifiedCount}`,
  })

  return result.modifiedCount
}

export async function revokeSessionForUser(
  userId: Types.ObjectId | string,
  targetSessionId: string,
  currentSessionId: string,
  meta: RequestContextMeta,
): Promise<{ ok: true } | { ok: false; reason: 'current_session' | 'not_found' }> {
  if (targetSessionId === currentSessionId) {
    return { ok: false, reason: 'current_session' }
  }

  const now = new Date()
  const objectId = typeof userId === 'string' ? new Types.ObjectId(userId) : userId

  const updated = await AuthSession.findOneAndUpdate(
    {
      _id: targetSessionId,
      userId: objectId,
      revokedAt: null,
    },
    { $set: { revokedAt: now } },
    { returnDocument: 'after' },
  )

  if (!updated) {
    return { ok: false, reason: 'not_found' }
  }

  await recordAuthEvent({
    type: 'session_revoked',
    userId: objectId,
    ip: meta.ip,
    userAgent: meta.userAgent,
    detail: `session:${targetSessionId}`,
  })

  return { ok: true }
}

export async function listSessions(
  user: UserDoc,
  currentSessionId: string,
): Promise<SessionListItem[]> {
  const now = new Date()
  const tokenVersion = getEffectiveTokenVersion(user)

  const rows = await AuthSession.find({
    userId: user._id,
    tokenVersion,
    revokedAt: null,
    idleExpiresAt: { $gt: now },
    absoluteExpiresAt: { $gt: now },
  })
    .sort({ lastUsedAt: -1 })
    .lean()

  return rows.map((row) => ({
    id: row._id,
    deviceName: parseDeviceName(row.userAgent),
    ip: row.ip || 'unknown',
    createdAt: row.createdAt,
    lastUsedAt: row.lastUsedAt,
    idleExpiresAt: row.idleExpiresAt,
    absoluteExpiresAt: row.absoluteExpiresAt,
    isCurrent: row._id === currentSessionId,
  }))
}

export async function changePassword(
  user: UserDoc,
  currentPassword: string,
  newPassword: string,
  meta: RequestContextMeta,
): Promise<{ ok: true; session: StartedSession } | { ok: false; reason: 'invalid_password' }> {
  const currentHash = user.password
  if (!currentHash || !(await comparePassword(currentPassword, currentHash))) {
    return { ok: false, reason: 'invalid_password' }
  }

  const nextHash = await hashPassword(newPassword)
  const now = new Date()

  const dbSession = await mongoose.startSession()
  try {
    await dbSession.withTransaction(async () => {
      await User.updateOne(
        { _id: user._id },
        { $set: { password: nextHash }, $inc: { tokenVersion: 1 } },
        { session: dbSession },
      )
      await AuthSession.updateMany(
        { userId: user._id, revokedAt: null },
        { $set: { revokedAt: now } },
        { session: dbSession },
      )
    })
  } catch (err: any) {
    const msg = String(err?.message || '')
    if (msg.includes('Transaction numbers are only allowed') || err?.code === 20) {
      await User.updateOne(
        { _id: user._id },
        { $set: { password: nextHash }, $inc: { tokenVersion: 1 } },
      )
      await AuthSession.updateMany(
        { userId: user._id, revokedAt: null },
        { $set: { revokedAt: now } },
      )
    } else {
      throw err
    }
  } finally {
    await dbSession.endSession()
  }

  await recordAuthEvent({
    type: 'password_changed',
    userId: user._id,
    email: user.email,
    ip: meta.ip,
    userAgent: meta.userAgent,
  })

  const refreshedUser = (await User.findById(user._id)) as UserDoc
  const session = await startSession(refreshedUser, meta)
  return { ok: true, session }
}

export async function updateProfile(
  user: UserDoc,
  input: {
    firstName: string
    lastName: string
    email: string
    headline?: string
    bio?: string
    avatarUrl?: string | null
    resumeUrl?: string | null
    resumePreviewUrl?: string | null
    currentPassword?: string
  },
  meta: RequestContextMeta,
): Promise<
  | { ok: true; user: UserDoc; emailChanged: boolean }
  | { ok: false; reason: 'password_required' | 'invalid_password' | 'email_taken' }
> {
  const normalizedEmail = input.email.trim().toLowerCase()
  const emailChanged = normalizedEmail !== user.email

  if (emailChanged) {
    if (!input.currentPassword) {
      return { ok: false, reason: 'password_required' }
    }
    if (!user.password || !(await comparePassword(input.currentPassword, user.password))) {
      return { ok: false, reason: 'invalid_password' }
    }

    const existing = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: user._id },
    }).select({ _id: 1 })
    if (existing) {
      return { ok: false, reason: 'email_taken' }
    }
  }

  const updates: Record<string, any> = {
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email: normalizedEmail,
    headline: (input.headline ?? '').trim(),
    bio: (input.bio ?? '').trim(),
  }

  if (input.avatarUrl !== undefined) {
    updates.avatarUrl = input.avatarUrl
  }
  if (input.resumeUrl !== undefined) {
    updates.resumeUrl = input.resumeUrl
  }
  if (input.resumePreviewUrl !== undefined) {
    updates.resumePreviewUrl = input.resumePreviewUrl
  }

  const updated = (await User.findByIdAndUpdate(
    user._id,
    { $set: updates },
    { returnDocument: 'after' },
  )) as UserDoc

  if (emailChanged) {
    await recordAuthEvent({
      type: 'email_changed',
      userId: user._id,
      email: normalizedEmail,
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: `from:${user.email}`,
    })
  }

  return { ok: true, user: updated, emailChanged }
}
