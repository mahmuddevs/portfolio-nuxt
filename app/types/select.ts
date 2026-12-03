import type { VNodeChild } from 'vue'

export interface SelectOptionItem {
  value: string
  label: string
  /** Text to filter and name the option by. */
  searchText?: string
  disabled?: boolean
  render?: () => VNodeChild
}

export interface LoadOptionsResult {
  options: SelectOptionItem[]
  hasMore: boolean
}

/** Return one page of matches; `page` starts at 1. */
export type LoadOptions = (params: {
  search: string
  page: number
  limit: number
}) => Promise<LoadOptionsResult>
