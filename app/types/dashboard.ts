export interface MonthlyVisitorPoint {
  key: string
  label: string
  count: number
}

export interface DashboardStats {
  uniqueVisitorsThisMonth: number
  unreadContacts: number
  totalContacts: number
  publishedProjects: number
  featuredProjects: number
  monthlyVisitors: MonthlyVisitorPoint[]
  totalVisitorsLast12Months: number
}
