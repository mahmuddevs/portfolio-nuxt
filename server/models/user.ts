import mongoose, { Schema, model, type Model } from 'mongoose'
import { hashPassword } from '../utils/hash'

export type UserStatus = 'active' | 'banned'

export interface IUser {
  firstName: string
  lastName: string
  email: string
  password?: string
  role: 'admin' | 'user'
  status: UserStatus
  tokenVersion: number
  lastLoginAt?: Date | null
}

const UserSchema = new Schema<IUser>(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['admin', 'user'],
      default: 'user',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'banned'],
      default: 'active',
      required: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      required: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
)

UserSchema.pre('save', async function () {
  if (!this.password || !this.isModified('password')) {
    return
  }
  this.password = await hashPassword(this.password)
})

export const User = (mongoose.models.User as Model<IUser>) || model<IUser>('User', UserSchema)
