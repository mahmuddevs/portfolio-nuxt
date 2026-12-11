import type { Config } from 'isomorphic-dompurify'

const BASE_FORBID_TAGS = [
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'applet',
  'form',
  'input',
  'textarea',
  'select',
  'button',
  'meta',
  'base',
  'link',
]

const TABLE_TAGS = [
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
  'colgroup',
  'col',
]

const MEDIA_TAGS = ['img', 'video', 'audio', 'source', 'figure', 'figcaption']

type DomPurifyInstance = typeof import('isomorphic-dompurify').default
let clientDomPurify: DomPurifyInstance | null = null
let clientLoadPromise: Promise<DomPurifyInstance | null> | null = null
let linkHookRegistered = false

function ensureSafeLinkHook(purify: DomPurifyInstance) {
  if (linkHookRegistered) return
  purify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      const target = node.getAttribute('target')
      if (target === '_blank') {
        node.setAttribute('rel', 'noopener noreferrer')
      }
    }
  })
  linkHookRegistered = true
}

/**
 * Loads browser DOMPurify lazily on the client so Nitro server bundles
 * do not pull in jsdom or native canvas binaries.
 */
export async function ensureClientDomPurify(): Promise<boolean> {
  if (!import.meta.client) return false
  if (clientDomPurify) return true

  if (!clientLoadPromise) {
    clientLoadPromise = import('isomorphic-dompurify')
      .then((mod) => {
        const instance = mod.default || (mod as unknown as DomPurifyInstance)
        if (instance && typeof instance.sanitize === 'function') {
          ensureSafeLinkHook(instance)
          clientDomPurify = instance
          return instance
        }
        return null
      })
      .catch(() => null)
  }

  return Boolean(await clientLoadPromise)
}

function sanitizeHtmlFallback(rawHtml: string, forbidTags: string[]): string {
  let clean = rawHtml

  for (const tag of forbidTags) {
    const pairedRe = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi')
    const selfClosingRe = new RegExp(`<\\/?${tag}\\b[^>]*>`, 'gi')
    clean = clean.replace(pairedRe, '').replace(selfClosingRe, '')
  }

  // Strip inline event handlers (on*) and data-* attributes
  clean = clean.replace(/\s+(?:on[a-z-]+|srcdoc|data-[a-z0-9_-]+)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')

  // Block dangerous URI schemes in href/src/action/formaction
  clean = clean.replace(
    /\s+(href|src|xlink:href|action|formaction)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, attr, dq, sq, uq) => {
      const val = (dq ?? sq ?? uq ?? '').trim()
      const normalized = val.replace(/[\u0000-\u0020]+/g, '').toLowerCase()
      if (
        normalized.startsWith('javascript:') ||
        normalized.startsWith('vbscript:') ||
        normalized.startsWith('data:text/html')
      ) {
        return ''
      }
      return match
    },
  )

  // Ensure target="_blank" links include rel="noopener noreferrer"
  clean = clean.replace(/<a\b([^>]*\btarget\s*=\s*["']?_blank["']?[^>]*)>/gi, (full, attrs) => {
    if (/\brel\s*=/i.test(attrs)) {
      return full.replace(/\brel\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, 'rel="noopener noreferrer"')
    }
    return `<a${attrs} rel="noopener noreferrer">`
  })

  return clean
}

export interface SanitizeHtmlOptions {
  allowTables?: boolean
  allowMedia?: boolean
  config?: Config
}

/**
 * Sanitizes rich HTML from SunEditor: uses DOMPurify on the client and a
 * zero-dependency sanitizer on SSR so serverless bundles stay lightweight.
 */
export function sanitizeRichHtml(
  rawHtml: string | null | undefined,
  options: SanitizeHtmlOptions = {},
): string {
  const raw = rawHtml?.trim()
  if (!raw) return ''

  const { allowTables = true, allowMedia = true, config } = options

  const forbidTags = [
    ...BASE_FORBID_TAGS,
    ...(allowTables ? [] : TABLE_TAGS),
    ...(allowMedia ? [] : MEDIA_TAGS),
  ]

  if (import.meta.client && clientDomPurify) {
    return clientDomPurify.sanitize(raw, {
      USE_PROFILES: { html: true },
      ADD_ATTR: ['target', 'rel'],
      FORBID_TAGS: forbidTags,
      ALLOW_DATA_ATTR: false,
      ...(config ?? {}),
    })
  }

  return sanitizeHtmlFallback(raw, forbidTags)
}
