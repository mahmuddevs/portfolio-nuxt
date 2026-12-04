import mongoose, { Schema, model, type Model } from 'mongoose'

export type SkillLevel = 'exploring' | 'intermediate' | 'advance'

export interface ISkill {
  name: string
  logoUrl: string
  level: SkillLevel
  createdAt: Date
  updatedAt: Date
}

const SkillSchema = new Schema<ISkill>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    logoUrl: {
      type: String,
      required: true,
      trim: true,
    },
    level: {
      type: String,
      enum: ['exploring', 'intermediate', 'advance'],
      required: true,
      default: 'exploring',
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

SkillSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } })

export const Skill =
  (mongoose.models.Skill as Model<ISkill>) || model<ISkill>('Skill', SkillSchema)
