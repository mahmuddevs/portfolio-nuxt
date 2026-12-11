import mongoose from 'mongoose'
import { getServerEnv } from '../utils/env'
import { seedAdmin } from './admin'
import { seedProjects } from './projects'
import { seedSkills } from './skills'

async function runMasterSeed() {
  const { dbUri } = getServerEnv()

  if (!dbUri) {
    console.error('Database is not configured. Check DB_USERNAME, DB_PASSWORD, DB_NAME, and DB_CLUSTER in .env.')
    process.exit(1)
  }

  console.log('Starting master database seeder (non-destructive create-or-update)...')

  try {
    await mongoose.connect(dbUri)
    console.log('Connected to MongoDB.')

    const adminResult = await seedAdmin()
    const projectsResult = await seedProjects()
    const skillsResult = await seedSkills()

    console.log('--- Seed Summary ---')
    console.log(`Users    -> created: ${adminResult.created}, updated: ${adminResult.updated}`)
    console.log(`Projects -> created: ${projectsResult.created}, updated: ${projectsResult.updated}`)
    console.log(`Skills   -> created: ${skillsResult.created}, updated: ${skillsResult.updated}`)
    console.log('Master seeding completed successfully.')
  } finally {
    await mongoose.disconnect()
  }
}

runMasterSeed().catch((err) => {
  console.error('Master seeding failed:', err)
  process.exit(1)
})
