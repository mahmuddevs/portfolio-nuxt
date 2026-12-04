export const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/

export const DEFAULT_BRAND_COLORS = {
  primary: '#009DC4',
  secondary: '#EDEDED',
  accent: '#D8F1F7',
} as const

export interface SiteSettingsData {
  primaryColor: string
  secondaryColor: string
  accentColor: string
  logoUrl: string | null
  faviconUrl: string | null
}

export function getDefaultSiteSettings(): SiteSettingsData {
  return {
    primaryColor: DEFAULT_BRAND_COLORS.primary,
    secondaryColor: DEFAULT_BRAND_COLORS.secondary,
    accentColor: DEFAULT_BRAND_COLORS.accent,
    logoUrl: null,
    faviconUrl: null,
  }
}

export function sanitizeHexColor(value: string | undefined | null, fallback = ''): string {
  if (!value) return fallback
  const trimmed = value.trim()
  return HEX_COLOR_REGEX.test(trimmed) ? trimmed.toUpperCase() : fallback
}

export function buildThemeOverrideCss(settings: Pick<SiteSettingsData, 'primaryColor' | 'secondaryColor' | 'accentColor'>): string {
  const rootVars: string[] = []
  const darkVars: string[] = []

  const primary = sanitizeHexColor(settings.primaryColor)
  if (primary && primary !== DEFAULT_BRAND_COLORS.primary) {
    rootVars.push(`--primary: ${primary};`)
    darkVars.push(`--primary: ${primary};`)
  }

  const secondary = sanitizeHexColor(settings.secondaryColor)
  if (secondary && secondary !== DEFAULT_BRAND_COLORS.secondary) {
    rootVars.push(`--secondary: ${secondary};`)
    darkVars.push(`--secondary: ${secondary};`)
  }

  const accent = sanitizeHexColor(settings.accentColor)
  if (accent && accent !== DEFAULT_BRAND_COLORS.accent) {
    rootVars.push(`--accent: ${accent};`)
    darkVars.push(`--accent: ${accent};`)
  }

  const chunks: string[] = []
  if (rootVars.length > 0) {
    chunks.push(`:root:root { ${rootVars.join(' ')} }`)
  }
  if (darkVars.length > 0) {
    chunks.push(`:root.dark.dark { ${darkVars.join(' ')} }`)
  }

  return chunks.join(' ')
}
