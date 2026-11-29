/**
 * Roles dentro de un partner. Cada persona entra con su cuenta y ve solo lo que su rol permite.
 * En producción esto lo aplica la Partner API (el token trae rol + sedes); el portal solo oculta.
 */

export type PartnerRole = 'DIRECCION' | 'GERENTE_SEDE' | 'RECEPCION';

export type Permission =
  | 'dashboard.view'
  | 'members.view'
  | 'members.contact'
  | 'members.export'
  | 'access.view'
  | 'access.lookup'
  | 'equipment.view'
  | 'equipment.edit'
  | 'community.manage'
  | 'deal.view'
  | 'settings.brand'
  | 'settings.users'
  | 'program.view'
  | 'coach.view';

export interface RoleDef {
  id: PartnerRole;
  name: string;
  scope: string;
  /** true = ve solo su sede y no puede cambiarla. */
  locationLocked: boolean;
  home: string;
  permissions: Permission[];
}

export const ROLES: Record<PartnerRole, RoleDef> = {
  DIRECCION: {
    id: 'DIRECCION', name: 'Dirección', scope: 'Todas las sedes, acuerdo, marca y equipo', locationLocked: false, home: '/dashboard',
    permissions: [
      'dashboard.view', 'members.view', 'members.contact', 'members.export', 'access.view', 'access.lookup', 'equipment.view',
      'equipment.edit', 'community.manage', 'deal.view', 'settings.brand', 'settings.users', 'program.view', 'coach.view',
    ],
  },
  GERENTE_SEDE: {
    id: 'GERENTE_SEDE', name: 'Gerente de sede', scope: 'Solo su sede: socios, accesos, equipamiento y retos', locationLocked: true, home: '/dashboard',
    permissions: ['dashboard.view', 'members.view', 'members.contact', 'access.view', 'access.lookup', 'equipment.view', 'equipment.edit', 'community.manage'],
  },
  RECEPCION: {
    id: 'RECEPCION', name: 'Recepción', scope: 'Su sede: validar socios en el ingreso y ver el molinete', locationLocked: true, home: '/access',
    permissions: ['access.view', 'access.lookup', 'equipment.view'],
  },
};

export const can = (role: PartnerRole, p: Permission) => ROLES[role].permissions.includes(p);

/** Permiso que hace falta para entrar a cada pantalla del portal. */
export const ROUTE_PERMISSION: Record<string, Permission> = {
  '/dashboard': 'dashboard.view',
  '/retention': 'members.view',
  '/access': 'access.view',
  '/locations-equipment': 'equipment.view',
  '/community': 'community.manage',
  '/plan': 'deal.view',
  '/settings': 'settings.brand',
  '/corporate': 'program.view',
  '/coach': 'coach.view',
};

export function permissionForPath(pathname: string): Permission | null {
  const key = Object.keys(ROUTE_PERMISSION).find((r) => pathname === r || pathname.startsWith(r + '/'));
  return key ? ROUTE_PERMISSION[key] : null;
}

export function canVisit(role: PartnerRole, pathname: string) {
  const p = permissionForPath(pathname);
  return p === null || can(role, p);
}
