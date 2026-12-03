import mongoose, { Schema, model, type Model } from 'mongoose'

export type ContactStatus = 'unread' | 'read' | 'replied' | 'archived'

export interface IContact {
  name: string
  email: string
  subject: string
  message: string
  status: ContactStatus
  notes: string
  repliedAt?: Date | null
  ip?: string
  createdAt: Date
  updatedAt: Date
}

const ContactSchema = new Schema<IContact>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    status: {
      type: String,
      enum: ['unread', 'read', 'replied', 'archived'],
      default: 'unread',
      required: true,
      index: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000,
    },
    repliedAt: {
      type: Date,
      default: null,
    },
    ip: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  },
)

ContactSchema.index({ createdAt: -1 })

export const Contact =
  (mongoose.models.Contact as Model<IContact>) ||
  model<IContact>('Contact', ContactSchema)
