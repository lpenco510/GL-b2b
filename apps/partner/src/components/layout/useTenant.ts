'use client';

import { useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { demoTenants, type DemoTenant } from '@gravl/mock-data';
import { ROLES, can, canVisit, isOn, type ModuleId, type Permission, type VerticalType } from '@gravl/domain';
import { verticalForPath, verticalMeta } from './nav';

/**
 * Tenant efectivo. Si la URL pertenece a otra vertical (deep link a /corporate),
 * la ruta manda y se usa el primer tenant de esa vertical.
 */
export function useTenant(): DemoTenant {
  const { tenantId } = useApp();
  const pathname = usePathname();
  const selected = demoTenants.find((t) => t.id === tenantId) ?? demoTenants[0];
  const routeVertical = verticalForPath(pathname);
  if (!routeVertical || routeVertical === selected.vertical) return selected;
  return demoTenants.find((t) => t.vertical === routeVertical) ?? selected;
}

export const useVertical = (): VerticalType => useTenant().vertical;
export const useDeal = () => useTenant().deal;

export function useSwitchTenant() {
  const { setTenantId, addToast } = useApp();
  const router = useRouter();
  return useCallback(
    (t: DemoTenant) => {
      setTenantId(t.id);
      router.push(verticalMeta[t.vertical].home);
      addToast(`Workspace: ${t.name}`, 'info');
    },
    [setTenantId, router, addToast],
  );
}

/** Elegir tenant por vertical (paleta de comandos, links entre workspaces). */
export function tenantForVertical(v: VerticalType) {
  return demoTenants.find((t) => t.vertical === v) ?? demoTenants[0];
}

function initials(name: string) {
  const w = name.trim().split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] ?? '') + (w[1]?.[0] ?? w[0]?.[1] ?? '')).toUpperCase();
}

/** Marca efectiva del partner: valores por defecto + lo editado en Configuración. */
export function useBranding() {
  const tenant = useTenant();
  const { brandOverrides } = useApp();
  const o = brandOverrides[tenant.id] ?? {};
  return {
    tenantId: tenant.id,
    name: o.name || tenant.name,
    shortName: o.name ? initials(o.name) : tenant.shortName,
    logoUrl: o.logoUrl ?? tenant.branding.logoUrl,
    isoUrl: o.isoUrl ?? tenant.branding.isoUrl,
    brandColor: o.brandColor || tenant.branding.brandColor,
    welcome: o.welcome || tenant.branding.welcome,
    customized: Object.keys(o).length > 0,
  };
}

/**
 * Rol efectivo. Empresas y coaches tienen un solo usuario (Dirección);
 * los roles por sede aplican a cadenas de gimnasios.
 */
export function useRole() {
  const { role, roleLocationId } = useApp();
  const tenant = useTenant();
  const effective = tenant.vertical === 'GYM_CHAIN' ? role : 'DIRECCION';
  const def = ROLES[effective];
  return {
    role: effective,
    def,
    locationId: def.locationLocked ? roleLocationId : null,
    can: (p: Permission) => can(effective, p),
    canVisit: (path: string) => canVisit(effective, path),
  };
}

/** Capas activas del partner (las define GRAVL en el onboarding). */
export function useModules() {
  const tenant = useTenant();
  return { config: tenant.modules, isOn: (id: ModuleId) => isOn(tenant.modules, id) };
}
