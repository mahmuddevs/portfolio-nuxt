import { readFile } from 'node:fs/promises'
import path from 'node:path'
import mongoose from 'mongoose'
import { Skill, type SkillLevel } from '../models/skill'
import { createSkillSchema } from '../schemas/skill.schema'
import { uploadBufferToCloudinary } from '../utils/cloudinary'
import { getServerEnv } from '../utils/env'
import type { SeedResult } from './admin'

interface SeedSkillDefinition {
  name: string
  level: SkillLevel
  iconFile: string
  publicId: string
}

const defaultSkills: SeedSkillDefinition[] = [
  { name: 'HTML', level: 'advance', iconFile: 'html.png', publicId: 'html' },
  { name: 'CSS', level: 'advance', iconFile: 'css.png', publicId: 'css' },
  { name: 'Sass', level: 'intermediate', iconFile: 'sass.png', publicId: 'sass' },
  { name: 'Bootstrap', level: 'intermediate', iconFile: 'bootstrap.png', publicId: 'bootstrap' },
  { name: 'Tailwind CSS', level: 'advance', iconFile: 'tailwind.png', publicId: 'tailwind' },
  { name: 'JavaScript', level: 'advance', iconFile: 'javascript.png', publicId: 'javascript' },
  { name: 'TypeScript', level: 'advance', iconFile: 'typescript.png', publicId: 'typescript' },
  { name: 'React', level: 'advance', iconFile: 'react.png', publicId: 'react' },
  { name: 'Redux', level: 'intermediate', iconFile: 'redux.png', publicId: 'redux' },
  { name: 'Next.js', level: 'advance', iconFile: 'nextjs.png', publicId: 'nextjs' },
  { name: 'Vue.js', level: 'advance', iconFile: 'vue.png', publicId: 'vue' },
  { name: 'Node.js', level: 'intermediate', iconFile: 'node.png', publicId: 'node' },
  { name: 'Express', level: 'intermediate', iconFile: 'express.png', publicId: 'express' },
  { name: 'MongoDB', level: 'intermediate', iconFile: 'mongodb.png', publicId: 'mongodb' },
  { name: 'MySQL', level: 'exploring', iconFile: 'mysql.png', publicId: 'mysql' },
  { name: 'PostgreSQL', level: 'exploring', iconFile: 'postgresql.png', publicId: 'postgresql' },
  { name: 'Git', level: 'advance', iconFile: 'git.png', publicId: 'git' },
  { name: 'Docker', level: 'exploring', iconFile: 'docker.png', publicId: 'docker' },
]

const ICONS_DIR = path.resolve(process.cwd(), 'app/assets/icons')

async function uploadSkillIcon(item: SeedSkillDefinition): Promise<string> {
  const iconPath = path.join(ICONS_DIR, item.iconFile)
  const buffer = await readFile(iconPath)
  return await uploadBufferToCloudinary(buffer, 'skills', {
    resourceType: 'image',
    publicId: item.publicId,
  })
}

export async function seedSkills(): Promise<SeedResult> {
  let created = 0
  let updated = 0

  for (const item of defaultSkills) {
    const parsed = createSkillSchema.safeParse({
      name: item.name,
      level: item.level,
    })
    if (!parsed.success) {
      throw new Error(`Invalid skill seed data (${item.name}): ${parsed.error.issues[0]?.message}`)
    }

    const existing = await Skill.findOne({ name: parsed.data.name }).collation({
      locale: 'en',
      strength: 2,
    })

    if (existing) {
      // Preserve existing uploaded Cloudinary logoUrl if present; upload if missing or non-remote
      const hasRemoteLogo =
        typeof existing.logoUrl === 'string' && existing.logoUrl.startsWith('http')
      const logoUrl = hasRemoteLogo ? existing.logoUrl : await uploadSkillIcon(item)

      existing.set({
        name: parsed.data.name,
        level: parsed.data.level,
        logoUrl,
      })
      await existing.save()
      updated += 1
      console.log(`[seed:skills] Updated skill: ${existing.name} (${existing.level})`)
    } else {
      const logoUrl = await uploadSkillIcon(item)
      const createdSkill = await Skill.create({
        name: parsed.data.name,
        level: parsed.data.level,
        logoUrl,
      })
      created += 1
      console.log(`[seed:skills] Created skill: ${createdSkill.name} (${createdSkill.level})`)
    }
  }

  return { created, updated }
}

if (import.meta.main) {
  const { dbUri } = getServerEnv()
  if (!dbUri) {
    console.error(
      'Database is not configured. Check DB_USERNAME, DB_PASSWORD, DB_NAME, and DB_CLUSTER in .env.',
    )
    process.exit(1)
  }

  mongoose
    .connect(dbUri)
    .then(() => seedSkills())
    .then((result) => {
      console.log(`[seed:skills] Done -> created: ${result.created}, updated: ${result.updated}`)
    })
    .finally(() => mongoose.disconnect())
    .catch((err) => {
      console.error('Failed to seed skills:', err)
      process.exit(1)
    })
}
