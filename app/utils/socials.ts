import { PhGithubLogo, PhLinkedinLogo, PhFacebookLogo } from '@phosphor-icons/vue'
import type { Component } from 'vue'

export interface SocialItem {
  name: string
  url: string
  icon: Component
}

export const socials: SocialItem[] = [
  {
    name: 'GitHub',
    url: 'https://github.com/mahmuddevs',
    icon: PhGithubLogo,
  },
  {
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/in/themahmudrashid',
    icon: PhLinkedinLogo,
  },
  {
    name: 'Facebook',
    url: 'https://www.facebook.com/mahmud.rashid.729768',
    icon: PhFacebookLogo,
  },
]
