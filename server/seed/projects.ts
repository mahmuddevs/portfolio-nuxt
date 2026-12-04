import { Project } from '../models/project'
import { ProjectValidationSchema, type ProjectValidationType } from '../schemas/project.schema'
import type { SeedResult } from './admin'

const defaultProjects: ProjectValidationType[] = [
  {
    slug: 'devflow',
    title: 'DevFlow - Developer Workflow Platform',
    description:
      'A collaborative developer workspace for tracking sprints, pull requests, and deployment pipelines in real time.',
    images: ['/projects/devflow.png'],
    tags: ['Nuxt', 'Vue 3', 'TypeScript', 'Tailwind CSS', 'MongoDB'],
    githubFrontendUrl: 'https://github.com/mahmuddevs',
    githubBackendUrl: 'https://github.com/mahmuddevs',
    liveUrl: 'https://mahmuddevs.dev',
    featured: true,
    status: 'published',
    role: 'Fullstack Developer',
    timeline: '2 Months',
    overview:
      'DevFlow unifies issue tracking, code review checklists, and release status into a fast, keyboard-friendly interface tailored for engineering teams.',
    challenges:
      'Keeping real-time task states synchronized across multiple board columns while maintaining instant client-side filtering and responsive SSR performance.',
    solution:
      'Designed an indexed MongoDB schema with cursor-friendly query builders, optimistic UI updates, and modular Vue components.',
    features: [
      'Real-time sprint board and status tracking',
      'Role-based workspace permissions',
      'Tag filtering and instant search',
      'Responsive dark and light mode UI',
    ],
  },
  {
    slug: 'fintrend',
    title: 'FinTrend - Personal Finance Analytics',
    description:
      'An interactive financial analytics dashboard for monitoring cash flow, budgets, and recurring expenses.',
    images: ['/projects/fintrend.png'],
    tags: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Node.js'],
    githubFrontendUrl: 'https://github.com/mahmuddevs',
    githubBackendUrl: null,
    liveUrl: 'https://mahmuddevs.dev',
    featured: true,
    status: 'published',
    role: 'Frontend Developer',
    timeline: '6 Weeks',
    overview:
      'FinTrend helps individuals visualize monthly spending patterns, categorize transactions automatically, and stay ahead of savings goals.',
    challenges:
      'Rendering dense financial breakdowns and multi-period comparisons cleanly across mobile and desktop screens without clutter.',
    solution:
      'Built a clean card-based layout with progressive disclosure, reusable summary widgets, and strict TypeScript data contracts.',
    features: [
      'Interactive income vs. expense breakdowns',
      'Category-level budget alerts',
      'Monthly trend comparisons',
      'Export-ready transaction summaries',
    ],
  },
  {
    slug: 'taskify',
    title: 'Taskify - Team Productivity Suite',
    description:
      'A sleek project and task management application featuring Kanban boards, milestones, and team activity feeds.',
    images: ['/projects/taskify.png'],
    tags: ['Vue 3', 'Pinia', 'Express', 'MongoDB', 'Tailwind CSS'],
    githubFrontendUrl: 'https://github.com/mahmuddevs',
    githubBackendUrl: 'https://github.com/mahmuddevs',
    liveUrl: 'https://mahmuddevs.dev',
    featured: true,
    status: 'published',
    role: 'MERN / MEVN Stack Developer',
    timeline: '2 Months',
    overview:
      'Taskify streamlines daily team coordination with lightweight Kanban workflows, deadline tracking, and clear project ownership.',
    challenges:
      'Balancing rich project metadata and filtering options while keeping task creation and updates fast and friction-free.',
    solution:
      'Structured REST endpoints with Zod validation, modular modal workflows, and stateful JWT authentication with refresh rotation.',
    features: [
      'Kanban board and milestone tracking',
      'JWT cookie authentication with refresh tokens',
      'Custom tag and priority filtering',
      'Clean glassmorphic UI design',
    ],
  },
]

export async function seedProjects(): Promise<SeedResult> {
  let created = 0
  let updated = 0

  for (const item of defaultProjects) {
    const parsed = ProjectValidationSchema.safeParse(item)
    if (!parsed.success) {
      throw new Error(`Invalid project seed data (${item.slug}): ${parsed.error.issues[0]?.message}`)
    }

    const existing = await Project.findOne({ slug: parsed.data.slug })

    if (existing) {
      // Non-destructive update: preserve existing uploaded/Cloudinary images if already present
      const preservedImages =
        Array.isArray(existing.images) && existing.images.length > 0
          ? existing.images
          : parsed.data.images

      existing.set({
        ...parsed.data,
        images: preservedImages,
      })
      await existing.save()
      updated += 1
      console.log(`[seed:projects] Updated project: ${existing.slug}`)
    } else {
      const createdProject = await Project.create(parsed.data)
      created += 1
      console.log(`[seed:projects] Created project: ${createdProject.slug}`)
    }
  }

  return { created, updated }
}
