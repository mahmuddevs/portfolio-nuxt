import {
  PhSquaresFour,
  PhFolderOpen,
  PhPlusCircle,
  PhPackage,
  PhHouse,
} from '@phosphor-icons/vue'
import type { Component } from 'vue'

export interface NavChild {
  name: string
  href: string
  icon: Component
}

export interface NavItem {
  name: string
  href: string
  icon: Component
  badge?: string
  children?: NavChild[]
}

export interface NavSection {
  title: string
  items: NavItem[]
}

export const DASHBOARD_NAV_SECTIONS: NavSection[] = [
  {
    title: 'OVERVIEW',
    items: [
      {
        name: 'Dashboard',
        href: '/dashboard',
        icon: PhSquaresFour,
      },
      {
        name: 'Projects',
        href: '/dashboard/projects',
        icon: PhFolderOpen,
        children: [
          {
            name: 'All Projects',
            href: '/dashboard/projects',
            icon: PhPackage,
          },
          {
            name: 'Add Project',
            href: '/dashboard/projects/add',
            icon: PhPlusCircle,
          },
        ],
      },
    ],
  },
  {
    title: 'SITE',
    items: [
      {
        name: 'Back to Site',
        href: '/',
        icon: PhHouse,
      },
    ],
  },
]
