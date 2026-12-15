import { Building2, House, MapPin, Siren, User, Users } from 'lucide-react'

export const NAV_ITEMS = [
  { href: '/home', label: 'Home', icon: House },
  { href: '/contacts', label: 'Contacts', icon: Users },
  { href: '/sos', label: 'SOS', icon: Siren, emphasis: true },
  { href: '/location', label: 'Location', icon: MapPin },
  { href: '/police', label: 'Police', icon: Building2 },
  { href: '/profile', label: 'Profile', icon: User },
] as const

export function isNavItemActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}
