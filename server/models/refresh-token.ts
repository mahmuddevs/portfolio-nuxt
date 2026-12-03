import mongoose, { model, Schema, Types, type Model } from 'mongoose'
import { hashData } from '../utils/hash'

export interface IRefreshToken {
  userId: Types.ObjectId
  refreshToken: string
  createdAt: Date
}

const refreshTokenSchema = new Schema<IRefreshToken>({
  userId: {
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  },
  refreshToken: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: '7d',
  },
})

refreshTokenSchema.pre('save', async function () {
  if (!this.isModified('refreshToken')) {
    return
  }
  this.refreshToken = await hashData(this.refreshToken)
})

export const RefreshToken =
  (mongoose.models.RefreshToken as Model<IRefreshToken>) ||
  model<IRefreshToken>('RefreshToken', refreshTokenSchema)
