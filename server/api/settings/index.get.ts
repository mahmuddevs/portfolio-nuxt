import {
  DEFAULT_BRAND_COLORS,
  getDefaultSiteSettings,
  sanitizeHexColor,
} from '../../../shared/utils/site-settings'
import { SiteSettings } from '../../models/site-settings'

export default defineEventHandler(async () => {
  try {
    await connectDB()
    const doc = await SiteSettings.findById('default').lean()

    if (!doc) {
      return {
        status: 'success',
        data: getDefaultSiteSettings(),
      }
    }

    return {
      status: 'success',
      data: {
        primaryColor: sanitizeHexColor(doc.primaryColor, DEFAULT_BRAND_COLORS.primary),
        secondaryColor: sanitizeHexColor(doc.secondaryColor, DEFAULT_BRAND_COLORS.secondary),
        accentColor: sanitizeHexColor(doc.accentColor, DEFAULT_BRAND_COLORS.accent),
        logoUrl: doc.logoUrl ?? null,
        faviconUrl: doc.faviconUrl ?? null,
      },
    }
  } catch {
    return {
      status: 'success',
      data: getDefaultSiteSettings(),
    }
  }
})
