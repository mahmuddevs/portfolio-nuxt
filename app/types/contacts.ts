export type ContactStatus = 'unread' | 'read' | 'replied' | 'archived'

export interface Contact {
  _id: string
  name: string
  email: string
  subject: string
  message: string
  status: ContactStatus
  notes: string
  repliedAt?: string | null
  ip?: string
  createdAt: string
  updatedAt: string
}

export interface ContactsMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ContactsResponse {
  contacts: Contact[]
  meta: ContactsMeta
  unreadCount: number
}
