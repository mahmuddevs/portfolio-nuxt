import mongoose, { Schema, model, type Model } from 'mongoose'

export interface IVisit {
  month: string
  visitorHash: string
  lastPath: string
  createdAt: Date
}

const VisitSchema = new Schema<IVisit>(
  {
    month: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}$/,
    },
    visitorHash: {
      type: String,
      required: true,
    },
    lastPath: {
      type: String,
      default: '/',
      maxlength: 256,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  },
)

VisitSchema.index({ month: 1, visitorHash: 1 }, { unique: true })

export const Visit =
  (mongoose.models.Visit as Model<IVisit>) || model<IVisit>('Visit', VisitSchema)
