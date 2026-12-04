import { SITE_SETTINGS_CHANNEL } from '~/stores/site-settings'
import type { SiteSettingsData } from '../../shared/utils/site-settings'

export default defineNuxtPlugin(() => {
  const theme = useThemeStore()
  theme.init()

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const siteSettingsStore = useSiteSettingsStore()
      const channel = new BroadcastChannel(SITE_SETTINGS_CHANNEL)
      channel.onmessage = ({ data }: MessageEvent<SiteSettingsData>) => {
        if (data && typeof data === 'object' && 'primaryColor' in data) {
          siteSettingsStore.setLocalSettings(data)
        }
      }
    } catch {
      // Ignore BroadcastChannel errors
    }
  }
})
