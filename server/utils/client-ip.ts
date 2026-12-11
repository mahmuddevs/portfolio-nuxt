import type { H3Event } from 'h3'
import { getServerEnv } from './env'

export function getClientIp(event: H3Event): string {
  const nfIp = getHeader(event, 'x-nf-client-connection-ip')?.trim()
  if (nfIp) return nfIp

  const { trustedProxyHops } = getServerEnv()
  const xff = getHeader(event, 'x-forwarded-for')

  if (xff && trustedProxyHops > 0) {
    const entries = xff
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    if (entries.length > 0) {
      // Read from the right: trustedProxyHops entries from the end
      const index = Math.max(0, entries.length - trustedProxyHops)
      const ip = entries[index]
      if (ip) return ip
    }
  }

  const realIp = getHeader(event, 'x-real-ip')?.trim()
  if (realIp) return realIp

  return event.node.req.socket?.remoteAddress || 'unknown'
}

export function getUserAgent(event: H3Event): string {
  return (getHeader(event, 'user-agent') || '').slice(0, 512)
}

export function parseDeviceName(userAgent: string): string {
  if (!userAgent) return 'Unknown device'

  let browser = 'Unknown browser'
  if (/Edg\//i.test(userAgent)) browser = 'Edge'
  else if (/OPR\/|Opera/i.test(userAgent)) browser = 'Opera'
  else if (/Chrome\//i.test(userAgent) && !/Chromium/i.test(userAgent)) browser = 'Chrome'
  else if (/Firefox\//i.test(userAgent)) browser = 'Firefox'
  else if (/Safari\//i.test(userAgent) && !/Chrome\//i.test(userAgent)) browser = 'Safari'
  else if (/curl\//i.test(userAgent)) browser = 'curl'

  let os = 'Unknown OS'
  if (/Windows NT/i.test(userAgent)) os = 'Windows'
  else if (/iPhone|iPad|iPod/i.test(userAgent)) os = 'iOS'
  else if (/Mac OS X|Macintosh/i.test(userAgent)) os = 'macOS'
  else if (/Android/i.test(userAgent)) os = 'Android'
  else if (/Linux/i.test(userAgent)) os = 'Linux'

  return `${browser} on ${os}`
}
