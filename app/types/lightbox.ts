import type { VNodeChild } from 'vue'

export interface LightboxImage {
  /** Image source. Optional when `render` or `#media` slot is given. */
  src?: string
  alt: string
  /** Optional custom render function shown instead of the image. */
  render?: () => VNodeChild
  videoId?: string
  videoUrl?: string
  caption?: string
}
