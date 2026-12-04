import { defineStore } from 'pinia'
import { apiFetch } from '~/utils/api'
import {
  getDefaultSiteSettings,
  type SiteSettingsData,
} from '../../shared/utils/site-settings'

export const useSiteSettingsStore = defineStore('site-settings', () => {
  const settings = ref<SiteSettingsData>(getDefaultSiteSettings())
  const loaded = ref(false)

  function applySettings(next: SiteSettingsData) {
    settings.value = {
      primaryColor: next.primaryColor,
      secondaryColor: next.secondaryColor,
      accentColor: next.accentColor,
      logoUrl: next.logoUrl ?? null,
      faviconUrl: next.faviconUrl ?? null,
    }
    loaded.value = true
  }

  async function fetchSettings() {
    try {
      const res = await apiFetch<{ data: SiteSettingsData }>('/settings')
      if (res?.data) {
        applySettings(res.data)
      }
    } catch {
      // Keep default branding if settings fetch fails
    }
  }

  return {
    settings,
    loaded,
    applySettings,
    fetchSettings,
  }
})
