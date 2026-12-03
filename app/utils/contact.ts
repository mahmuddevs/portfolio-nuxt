import { PhEnvelope, PhPhone, PhMapPin } from '@phosphor-icons/vue'
import type { Component } from 'vue'

export interface ContactDetail {
  label: string
  value: string
  href: string | null
  icon: Component
}

export const contactDetails: ContactDetail[] = [
  {
    label: 'Email',
    value: 'mahmudrashid574@gmail.com',
    href: 'mailto:mahmudrashid574@gmail.com',
    icon: PhEnvelope,
  },
  {
    label: 'Phone',
    value: '+880 18753 96416',
    href: 'tel:+8801875396416',
    icon: PhPhone,
  },
  {
    label: 'Location',
    value: 'Uttara, Dhaka, Bangladesh',
    href: null,
    icon: PhMapPin,
  },
]
