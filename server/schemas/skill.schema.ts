import { z } from 'zod'

export const SKILL_LEVELS = ['exploring', 'intermediate', 'advance'] as const

export const SKILL_LEVEL_LABELS: Record<(typeof SKILL_LEVELS)[number], string> = {
  exploring: 'Exploring',
  intermediate: 'Intermediate',
  advance: 'Advance',
}

export const createSkillSchema = z.object({
  name: z
    .string({ error: 'Skill name is required.' })
    .trim()
    .min(1, 'Skill name is required.')
    .max(80, 'Skill name must be at most 80 characters long.'),
  level: z.enum(SKILL_LEVELS, {
    error: 'Please select a valid level (exploring, intermediate, or advance).',
  }),
})

export const updateSkillSchema = z
  .object({
    name: createSkillSchema.shape.name.optional(),
    level: z
      .enum(SKILL_LEVELS, {
        error: 'Please select a valid level (exploring, intermediate, or advance).',
      })
      .optional(),
  })

export type CreateSkillInput = z.infer<typeof createSkillSchema>
export type UpdateSkillInput = z.infer<typeof updateSkillSchema>
