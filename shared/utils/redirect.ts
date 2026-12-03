export const SIGN_IN_PATH = '/admin'
export const DEFAULT_AFTER_SIGN_IN = '/dashboard'

export function safeRedirect(target: unknown, fallback = DEFAULT_AFTER_SIGN_IN): string {
  if (typeof target !== 'string') return fallback
  const trimmed = target.trim()
  if (!trimmed || trimmed.length > 2048) return fallback

  // Must be a same-origin absolute path starting with single '/'
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback

  // Reject backslashes and ASCII control characters
  if (trimmed.includes('\\') || /[\x00-\x1f\x7f]/.test(trimmed)) return fallback

  // Reject bouncing back to the sign-in page
  const pathname = trimmed.split('?')[0]?.split('#')[0] || ''
  if (pathname === SIGN_IN_PATH || pathname.startsWith(`${SIGN_IN_PATH}/`)) {
    return fallback
  }

  return trimmed
}
