import { z } from 'zod'

export const PROJECT_STATUSES = ['draft', 'published'] as const

export function hasRichTextContent(value: string | undefined | null): boolean {
  if (!value) return false
  const plain = value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim()
  return plain.length > 0
}

export const ProjectBaseSchema = z.object({
  slug: z.string().trim().optional(),
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().optional().default(''),
  images: z.array(z.string().trim()).optional().default([]),
  tags: z.array(z.string().trim()).optional().default([]),
  githubFrontendUrl: z.string().trim().nullable().optional(),
  githubBackendUrl: z.string().trim().nullable().optional(),
  liveUrl: z.string().trim().optional().default(''),
  featured: z.boolean().default(false),
  status: z.enum(PROJECT_STATUSES).default('published'),
  role: z.string().trim().optional().default(''),
  timeline: z.string().trim().optional().default(''),
  overview: z.string().trim().optional().default(''),
  challenges: z.string().trim().optional().default(''),
  solution: z.string().trim().optional().default(''),
  features: z.array(z.string().trim()).optional().default([]),
})

export const ProjectValidationSchema = ProjectBaseSchema.superRefine((data, ctx) => {
  if (data.status === 'draft') {
    return
  }

  if (!data.description) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['description'], message: 'Description is required' })
  }
  if (!data.role) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['role'], message: 'Role is required' })
  }
  if (!data.timeline) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['timeline'], message: 'Timeline is required' })
  }
  if (!data.images || data.images.length === 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['images'], message: 'At least one image is required' })
  }
  if (!hasRichTextContent(data.overview)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['overview'], message: 'Overview is required' })
  }
  if (!hasRichTextContent(data.challenges)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['challenges'],
      message: 'Challenges description is required',
    })
  }
  if (!hasRichTextContent(data.solution)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['solution'],
      message: 'Solution description is required',
    })
  }
  if (!data.tags || data.tags.length === 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['tags'], message: 'At least one tag is required' })
  }
  if (!data.features || data.features.length === 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['features'], message: 'At least one feature is required' })
  }
  if (!data.liveUrl) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['liveUrl'], message: 'Live URL is required' })
  }
})

export type ProjectValidationType = z.infer<typeof ProjectValidationSchema>
