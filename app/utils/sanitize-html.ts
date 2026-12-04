import DOMPurify, { type Config } from 'isomorphic-dompurify'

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

let linkHookRegistered = false

function ensureSafeLinkHook() {
  if (linkHookRegistered) return
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      const target = node.getAttribute('target')
      if (target === '_blank') {
        node.setAttribute('rel', 'noopener noreferrer')
      }
    }
  })
  linkHookRegistered = true
}

export interface SanitizeHtmlOptions {
  allowTables?: boolean
  allowMedia?: boolean
  config?: Config
}

/**
 * Sanitizes rich HTML from SunEditor on both server and client via isomorphic-dompurify.
 */
export function sanitizeRichHtml(
  rawHtml: string | null | undefined,
  options: SanitizeHtmlOptions = {},
): string {
  const raw = rawHtml?.trim()
  if (!raw) return ''

  ensureSafeLinkHook()

  const { allowTables = true, allowMedia = true, config } = options

  const forbidTags = [
    ...BASE_FORBID_TAGS,
    ...(allowTables ? [] : TABLE_TAGS),
    ...(allowMedia ? [] : MEDIA_TAGS),
  ]

  return DOMPurify.sanitize(raw, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel'],
    FORBID_TAGS: forbidTags,
    ALLOW_DATA_ATTR: false,
    ...(config ?? {}),
  })
}
