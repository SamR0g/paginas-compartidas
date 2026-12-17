import { BookOpen, CalendarDays, Home, MessagesSquare, Shield, User, type LucideIcon } from 'lucide-react'
import type { UserRole } from '@/types'

export interface NavItem {
  to: string
  label: string
  /** Etiqueta corta para la barra inferior del celular. */
  short?: string
  icon: LucideIcon
  end?: boolean
  /** Otras rutas que también marcan este elemento como activo. */
  also?: string[]
  /** Si se define, solo se muestra a esos roles. */
  roles?: UserRole[]
}

/**
 * Solo aparecen secciones que ya existen: nada de pestañas que no hacen nada.
 * Al construir Comunidad, Biblioteca, etc. se agregan aquí y la navegación crece sola.
 */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/libros', label: 'Biblioteca', icon: BookOpen, also: ['/ruleta'] },
  { to: '/comunidad', label: 'Comunidad', icon: MessagesSquare },
  { to: '/reuniones', label: 'Club', icon: CalendarDays, also: ['/votaciones', '/retos', '/pasaporte', '/estadisticas', '/anio', '/especiales', '/ciegas', '/capsulas'] },
  { to: '/perfil', label: 'Perfil', icon: User, also: ['/chimenea'] },
  { to: '/admin', label: 'Administración', short: 'Admin', icon: Shield, roles: ['admin'] },
]

export function navItemsFor(role: UserRole): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role))
}

export function isItemActive(item: NavItem, pathname: string): boolean {
  const paths = [item.to, ...(item.also ?? [])]
  return paths.some((p) => (item.end ? pathname === p : pathname === p || pathname.startsWith(`${p}/`)))
}
