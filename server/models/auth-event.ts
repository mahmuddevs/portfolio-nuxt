import mongoose, { Schema, Types, model, type Model } from 'mongoose'

export type AuthEventType =
  | 'signin_success'
  | 'signin_failed'
  | 'signin_blocked'
  | 'signout'
  | 'signout_all'
  | 'session_revoked'
  | 'refresh_reuse'
  | 'password_changed'
  | 'password_reset_requested'
  | 'password_reset'
  | 'email_changed'

export interface IAuthEvent {
  type: AuthEventType
  userId?: Types.ObjectId | null
  email?: string
  ip?: string
  userAgent?: string
  detail?: string
  createdAt: Date
}

const AuthEventSchema = new Schema<IAuthEvent>(
  {
    type: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    email: {
      type: String,
      default: '',
    },
    ip: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
    detail: {
      type: String,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    versionKey: false,
  },
)

export const AuthEvent =
  (mongoose.models.AuthEvent as Model<IAuthEvent>) ||
  model<IAuthEvent>('AuthEvent', AuthEventSchema)
