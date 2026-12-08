import { BookOpen, Home, MessagesSquare, Trophy, Shield, User, type LucideIcon } from 'lucide-react'
import type { UserRole } from '@/types'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  /** Si se define, solo se muestra a esos roles. */
  roles?: UserRole[]
}

/**
 * Solo aparecen secciones que ya existen: nada de pestañas que no hacen nada.
 * Al construir Comunidad, Biblioteca, etc. se agregan aquí y la navegación crece sola.
 */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/libros', label: 'Biblioteca', icon: BookOpen },
  { to: '/comunidad', label: 'Comunidad', icon: MessagesSquare },
  { to: '/retos', label: 'Retos', icon: Trophy },
  { to: '/perfil', label: 'Perfil', icon: User },
  { to: '/admin', label: 'Administración', icon: Shield, roles: ['admin'] },
]

export function navItemsFor(role: UserRole): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role))
}
