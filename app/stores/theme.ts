import { defineStore } from 'pinia'

export type ThemePreference = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'theme-preference'

function getSystemTheme(): 'light' | 'dark' {
  if (import.meta.server) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export const useThemeStore = defineStore('theme', () => {
  const preferenceCookie = useCookie<ThemePreference>(STORAGE_KEY, {
    default: () => 'system',
    sameSite: 'lax',
  })

  const preference = ref<ThemePreference>(preferenceCookie.value || 'system')
  const systemTheme = ref<'light' | 'dark'>(getSystemTheme())

  const activeTheme = computed<'light' | 'dark'>(() => {
    if (preference.value === 'system') {
      return systemTheme.value
    }
    return preference.value
  })

  function applyTheme() {
    if (!import.meta.client) return
    const root = document.documentElement
    if (activeTheme.value === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }

  function setPreference(theme: ThemePreference) {
    preference.value = theme
    preferenceCookie.value = theme
    if (import.meta.client) {
      localStorage.setItem(STORAGE_KEY, theme)
    }
    applyTheme()
  }

  function toggle() {
    const newPreference = activeTheme.value === 'dark' ? 'light' : 'dark'
    setPreference(newPreference)
  }

  let initialized = false

  function init() {
    if (!import.meta.client || initialized) return
    initialized = true

    const savedLocal = localStorage.getItem(STORAGE_KEY) as ThemePreference | null
    if (!preferenceCookie.value && savedLocal) {
      preference.value = savedLocal
      preferenceCookie.value = savedLocal
    }

    systemTheme.value = getSystemTheme()
    const media = window.matchMedia('(prefers-color-scheme: dark)')

    const updateSystemTheme = () => {
      systemTheme.value = getSystemTheme()
      applyTheme()
    }

    media.addEventListener('change', updateSystemTheme)
    applyTheme()
  }

  return {
    preference,
    systemTheme,
    activeTheme,
    init,
    setPreference,
    toggle,
    applyTheme,
  }
})
