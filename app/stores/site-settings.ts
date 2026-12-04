import { defineStore } from 'pinia'
import { apiFetch } from '~/utils/api'
import {
  getDefaultSiteSettings,
  type SiteSettingsData,
} from '../../shared/utils/site-settings'

export const SITE_SETTINGS_CHANNEL = 'portfolio-site-settings'

export const useSiteSettingsStore = defineStore('site-settings', () => {
  const settings = ref<SiteSettingsData>(getDefaultSiteSettings())
  const loaded = ref(false)

  function setLocalSettings(next: SiteSettingsData) {
    settings.value = {
      primaryColor: next.primaryColor,
      secondaryColor: next.secondaryColor,
      accentColor: next.accentColor,
      logoUrl: next.logoUrl ?? null,
      faviconUrl: next.faviconUrl ?? null,
    }
    loaded.value = true
  }

  function applySettings(next: SiteSettingsData) {
    setLocalSettings(next)
    if (import.meta.client && typeof BroadcastChannel !== 'undefined') {
      try {
        const channel = new BroadcastChannel(SITE_SETTINGS_CHANNEL)
        channel.postMessage({ ...settings.value })
        channel.close()
      } catch {
        // Ignore BroadcastChannel errors
      }
    }
  }

  async function fetchSettings() {
    try {
      const res = await apiFetch<{ data: SiteSettingsData }>('/settings')
      if (res?.data) {
        setLocalSettings(res.data)
      }
    } catch {
      // Keep default branding if settings fetch fails
    }
  }

  return {
    settings,
    loaded,
    setLocalSettings,
    applySettings,
    fetchSettings,
  }
})
