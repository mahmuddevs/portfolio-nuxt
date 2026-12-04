import mongoose, { Schema, model, type Model } from 'mongoose'

export type ProjectStatus = 'draft' | 'published'

export interface IProject {
  slug: string
  title: string
  description: string
  images: string[]
  tags: string[]
  githubFrontendUrl?: string | null
  githubBackendUrl?: string | null
  liveUrl: string
  featured: boolean
  status: ProjectStatus
  role: string
  timeline: string
  overview: string
  challenges: string
  solution: string
  features: string[]
}

const requiredWhenPublished = function (this: IProject) {
  return this.status !== 'draft'
}

const ProjectSchema = new Schema<IProject>(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: requiredWhenPublished, default: '', trim: true },
    images: [{ type: String, required: true }],
    tags: [{ type: String, required: true }],
    githubFrontendUrl: { type: String, default: null, trim: true },
    githubBackendUrl: { type: String, default: null, trim: true },
    liveUrl: { type: String, required: requiredWhenPublished, default: '', trim: true },
    featured: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
      required: true,
      index: true,
    },
    role: { type: String, required: requiredWhenPublished, default: '', trim: true },
    timeline: { type: String, required: requiredWhenPublished, default: '', trim: true },
    overview: { type: String, required: requiredWhenPublished, default: '', trim: true },
    challenges: { type: String, required: requiredWhenPublished, default: '', trim: true },
    solution: { type: String, required: requiredWhenPublished, default: '', trim: true },
    features: [{ type: String, required: true }],
  },
  {
    timestamps: true,
  },
)

ProjectSchema.pre('validate', async function () {
  if (this.title && (!this.slug || this.isModified('title'))) {
    if (!this.isModified('slug')) {
      this.slug = this.title
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
    }
  }
})

export const Project = (mongoose.models.Project as Model<IProject>) || model<IProject>('Project', ProjectSchema)
