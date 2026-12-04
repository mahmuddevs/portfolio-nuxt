export type ProjectStatus = 'draft' | 'published'

export interface Project {
  id?: string
  _id?: string
  slug: string
  title: string
  description: string
  image?: string
  images: string[]
  tags: string[]
  githubFrontendUrl?: string | null
  githubBackendUrl?: string | null
  liveUrl: string
  featured: boolean
  status?: ProjectStatus
  client?: string
  role?: string
  timeline?: string
  overview?: string
  challenges?: string
  solution?: string
  features?: string[]
}

export interface ProjectsMeta {
  page?: number
  limit?: number
  total?: number
  totalPages: number
}

export interface ProjectsResponse {
  projects: Project[]
  meta?: ProjectsMeta
}
