import {
  Building2,
  Briefcase,
  Dumbbell,
  Flame,
  GraduationCap,
  LayoutDashboard,
  QrCode,
  ScanLine,
  Settings,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { canVisit, isOn, type ModuleConfig, type ModuleId, type PartnerRole, type VerticalType } from '@gravl/domain';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Clave para badges dinámicos que calcula el Sidebar. */
  badgeKey?: 'live' | 'atRisk' | 'maintenance' | 'formChecks' | 'blocked';
  keywords?: string;
  /** Capa que tiene que estar activa para mostrar el ítem. */
  module?: ModuleId;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

const shared = {
  community: { href: '/community', label: 'Comunidad & Retos', icon: Trophy, module: 'COMMUNITY', keywords: 'retos challenges ranking leaderboard grupo' },
  plan: { href: '/plan', label: 'Acuerdo & Activación', icon: QrCode, keywords: 'qr billing facturación asientos integraciones roi' },
  settings: { href: '/settings', label: 'Configuración', icon: Settings, keywords: 'marca logo color usuarios roles seguridad' },
} satisfies Record<string, NavItem>;

export const navByVertical: Record<VerticalType, NavGroup[]> = {
  GYM_CHAIN: [
    {
      label: 'Operación',
      items: [
        { href: '/dashboard', label: 'Command Center', icon: LayoutDashboard, badgeKey: 'live', keywords: 'inicio dashboard kpi' },
        { href: '/retention', label: 'Socios', icon: Flame, badgeKey: 'atRisk', keywords: 'churn socios riesgo push' },
        { href: '/access', label: 'Accesos & apto', icon: ScanLine, module: 'ACCESS', badgeKey: 'blocked', keywords: 'molinete qr carnet apto médico habilitación cuota' },
        { href: '/locations-equipment', label: 'Equipamiento', icon: Dumbbell, module: 'EQUIPMENT', badgeKey: 'maintenance', keywords: 'máquinas mantenimiento sedes ocupada series' },
      ],
    },
    { label: 'Crecimiento', items: [shared.community, shared.plan] },
    { label: 'Cuenta', items: [shared.settings] },
  ],
  CORPORATE_WELLNESS: [
    {
      label: 'Bienestar',
      items: [{ href: '/corporate', label: 'Corporate Wellness', icon: Briefcase, keywords: 'empleados readiness burnout departamentos' }],
    },
    { label: 'Programa', items: [shared.community, shared.plan] },
    { label: 'Cuenta', items: [shared.settings] },
  ],
  COACH_STUDIO: [
    {
      label: 'Estudio',
      items: [{ href: '/coach', label: 'Coach Studio', icon: GraduationCap, badgeKey: 'formChecks', keywords: 'clientes 1rm rpe form check' }],
    },
    { label: 'Negocio', items: [shared.community, shared.plan] },
    { label: 'Cuenta', items: [shared.settings] },
  ],
};

/** Menú visible para un rol y las capas activas del partner. Los grupos vacíos desaparecen. */
export function visibleNav(vertical: VerticalType, role: PartnerRole, modules: ModuleConfig): NavGroup[] {
  return navByVertical[vertical]
    .map((g) => ({ ...g, items: g.items.filter((i) => canVisit(role, i.href) && (!i.module || isOn(modules, i.module))) }))
    .filter((g) => g.items.length > 0);
}

/** Módulo del que depende una ruta (para avisar si la capa no está activa). */
export function moduleForPath(pathname: string | null): ModuleId | undefined {
  return allNavItems.find((i) => pathname === i.href || pathname?.startsWith(i.href + '/'))?.module;
}

export const verticalMeta: Record<VerticalType, { label: string; home: string; icon: LucideIcon; color: string }> = {
  GYM_CHAIN: { label: 'Gym Chain', home: '/dashboard', icon: Building2, color: 'var(--color-gravl-volt)' },
  CORPORATE_WELLNESS: { label: 'Corporate Wellness', home: '/corporate', icon: Briefcase, color: 'var(--color-gravl-cyan)' },
  COACH_STUDIO: { label: 'Coach Studio', home: '/coach', icon: GraduationCap, color: 'var(--color-gravl-violet)' },
};

/** Rutas que pertenecen sin ambigüedad a una vertical. */
export function verticalForPath(pathname: string | null): VerticalType | null {
  if (!pathname) return null;
  if (pathname.startsWith('/corporate')) return 'CORPORATE_WELLNESS';
  if (pathname.startsWith('/coach')) return 'COACH_STUDIO';
  if (['/dashboard', '/retention', '/access', '/locations-equipment'].some((p) => pathname.startsWith(p))) return 'GYM_CHAIN';
  return null;
}

export const allNavItems: (NavItem & { vertical: VerticalType })[] = (Object.keys(navByVertical) as VerticalType[]).flatMap(
  (v) => navByVertical[v].flatMap((g) => g.items.map((i) => ({ ...i, vertical: v }))),
).filter((item, idx, arr) => arr.findIndex((o) => o.href === item.href) === idx);
