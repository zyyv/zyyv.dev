import user from '../data/user.json'

export const socialLinks = [
  {
    label: 'GitHub',
    href: `https://github.com/${user.github}`,
    external: true,
    icon: 'i-hugeicons:github',
  },
  {
    label: 'Bluesky',
    href: 'https://bsky.app/profile/zyyv.dev',
    external: true,
    icon: 'i-hugeicons:bluesky',
  },
  {
    label: 'X',
    href: 'https://x.com/chris_zyyv',
    external: true,
    icon: 'i-hugeicons:new-twitter',
  },
  {
    label: 'Email',
    href: `mailto:${user.email}`,
    external: false,
    icon: 'i-hugeicons:mail-01',
  },
] as const
