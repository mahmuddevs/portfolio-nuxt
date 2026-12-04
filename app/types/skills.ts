export type SkillLevel = 'exploring' | 'intermediate' | 'advance'

export interface SkillItem {
  _id: string
  name: string
  logoUrl: string
  level: SkillLevel
  createdAt: string
  updatedAt: string
}

export interface SkillsMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface SkillsResponse {
  skills: SkillItem[]
  meta: SkillsMeta
}
