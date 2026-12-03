import mongoose, { Schema, Types, model, type Model } from 'mongoose'

export interface IAuthSession {
  _id: string
  userId: Types.ObjectId
  tokenVersion: number
  refreshHash: string
  prevRefreshHash: string | null
  rotatedAt: Date | null
  userAgent: string
  ip: string
  createdAt: Date
  lastUsedAt: Date
  idleExpiresAt: Date
  absoluteExpiresAt: Date
  revokedAt: Date | null
}

const AuthSessionSchema = new Schema<IAuthSession>(
  {
    _id: {
      type: String,
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    tokenVersion: {
      type: Number,
      required: true,
    },
    refreshHash: {
      type: String,
      required: true,
    },
    prevRefreshHash: {
      type: String,
      default: null,
    },
    rotatedAt: {
      type: Date,
      default: null,
    },
    userAgent: {
      type: String,
      default: '',
    },
    ip: {
      type: String,
      default: '',
    },
    lastUsedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    idleExpiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    absoluteExpiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    revokedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    _id: false,
  },
)

AuthSessionSchema.index({ userId: 1, revokedAt: 1, lastUsedAt: -1 })

export const AuthSession =
  (mongoose.models.AuthSession as Model<IAuthSession>) ||
  model<IAuthSession>('AuthSession', AuthSessionSchema)
