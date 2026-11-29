/**
 * Tenants de demo y portafolio de partners.
 * - `demoTenants`: los workspaces que se pueden recorrer en el portal del partner.
 * - `portfolio`: la cartera completa que ve GRAVL en la consola interna.
 */
import { dealFromPlaybook, POLICY_ATTENDANCE, POLICY_BREAKAGE, type Deal, type MarketCode, type ModuleConfig, type PartnerRole, type PartnerSegment, type VerticalType } from '@gravl/domain';
import { locations } from './dataset';

export interface DemoTenant {
  id: string;
  name: string;
  shortName: string;
  vertical: VerticalType;
  subtitle: string;
  accent: string;
  /** Marca del partner (co-branding). Editable en Configuración. */
  branding: { logoUrl?: string; isoUrl?: string; brandColor: string; welcome: string };
  deal: Deal;
  /** Capas activas y de dónde sale cada una (ver docs/1-producto/capas.md). La define GRAVL en el onboarding. */
  modules: ModuleConfig;
}

const CORE_ONLY: ModuleConfig = {
  TRAINING: 'GRAVL', COMMUNITY: 'GRAVL', EQUIPMENT: 'OFF', MEMBERS: 'OFF', ACCESS: 'OFF', BILLING: 'OFF', INVOICING: 'OFF', BOOKINGS: 'OFF',
};

function deal(segment: PartnerSegment, partnerId: string, market: MarketCode, signedAt: string, patch: Partial<Deal> = {}): Deal {
  return { ...dealFromPlaybook(segment, partnerId, market, signedAt), ...patch };
}

export const demoTenants: DemoTenant[] = [
  {
    id: 'p_sportclub', name: 'SportClub', shortName: 'SC', vertical: 'GYM_CHAIN', subtitle: 'Piloto · 12 sedes AMBA', accent: '#d2fe0b',
    branding: { logoUrl: '/partners/sportclub-logo.png', isoUrl: '/partners/sportclub-iso.png', brandColor: '#e30613', welcome: 'SportClub × GRAVL: tu plan de fuerza, en cualquier sede.' },
    deal: deal('REGIONAL_CHAIN', 'p_sportclub', 'AR', '2026-12-01T00:00:00Z', {
      whiteLabel: false,
      specialTerms: [
        'Piloto de 90 días en 12 sedes AMBA con grupo de control',
        'Acceso con el carnet SportClub: el socio vincula su cuenta GRAVL una sola vez',
        'Revisión de resultados por plan (Flex / Plus / Total) al día 90',
      ],
      planPolicies: [
        {
          planId: 'flex', label: 'Flex', billing: 'BASE_PLUS_USAGE', monetization: 'ATTENDANCE', contactPolicy: POLICY_ATTENDANCE,
          rationale: 'Tarifa base + uso: cada visita es ingreso. Conviene reactivar al que dejó de venir.',
        },
        {
          planId: 'plus', label: 'Plus', billing: 'FIXED', monetization: 'BREAKAGE', contactPolicy: POLICY_BREAKAGE,
          rationale: 'Abono fijo: el que paga y no viene no se toca. Se actúa sobre la intención de baja.',
        },
        {
          planId: 'total', label: 'Total', billing: 'FIXED', monetization: 'BREAKAGE', contactPolicy: POLICY_BREAKAGE,
          rationale: 'Abono fijo premium: proteger la renovación; la intención de baja la atiende la sede.',
        },
      ],
    }),
    // SportClub ya tiene sistema de gestión, carnet QR, débito y facturación: GRAVL se integra y no duplica nada.
    modules: {
      TRAINING: 'GRAVL', COMMUNITY: 'GRAVL', EQUIPMENT: 'GRAVL',
      MEMBERS: 'INTEGRATED', ACCESS: 'INTEGRATED', BILLING: 'INTEGRATED', INVOICING: 'OFF', BOOKINGS: 'OFF',
    },
  },
  {
    id: 'p_nimbus', name: 'Nimbus Tech LATAM', shortName: 'NT', vertical: 'CORPORATE_WELLNESS', subtitle: 'Empresa ficticia · 262 empleados', accent: '#38BDF8',
    branding: { brandColor: '#2563eb', welcome: 'Tu beneficio de entrenamiento en Nimbus.' },
    deal: deal('CORPORATE', 'p_nimbus', 'AR', '2026-02-01T00:00:00Z', { specialTerms: ['Reporte trimestral para dirección'] }),
    modules: CORE_ONLY,
  },
  {
    id: 'p_fuerza', name: 'Fuerza Studio', shortName: 'FS', vertical: 'COACH_STUDIO', subtitle: 'Coach ficticio · 24 clientes', accent: '#A78BFA',
    branding: { brandColor: '#7c3aed', welcome: 'Entrená con el plan de tu coach.' },
    deal: deal('COACH', 'p_fuerza', 'AR', '2026-09-10T00:00:00Z'),
    modules: CORE_ONLY,
  },
];

export interface PartnerUser {
  id: string;
  name: string;
  email: string;
  role: PartnerRole;
  /** Sede asignada (Gerente y Recepción). */
  locationId?: string;
  lastSeen: string;
  mfa: boolean;
}

const firstNames = ['Lucía', 'Martín', 'Sofía', 'Diego', 'Valentina', 'Joaquín', 'Camila', 'Tomás', 'Florencia', 'Nicolás', 'Agustina', 'Facundo'];
const lastNames = ['García', 'Fernández', 'López', 'Martínez', 'Romero', 'Sosa', 'Álvarez', 'Torres', 'Ruiz', 'Díaz', 'Acosta', 'Benítez'];
const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const mkUser = (i: number, role: PartnerRole, locationId?: string): PartnerUser => {
  const name = `${firstNames[i % 12]} ${lastNames[(i * 5 + 3) % 12]}`;
  return {
    id: `u_${i}`, name, role, locationId,
    email: `${slug(name.split(' ')[0])}.${slug(name.split(' ')[1])}@sportclub.example`,
    lastSeen: new Date(Date.UTC(2026, 10, 23, 21 - (i % 9), (i * 7) % 60)).toISOString(),
    mfa: role === 'DIRECCION' || i % 3 !== 0,
  };
};

/** Equipo de SportClub en el portal (ficticio): 2 de dirección, 1 gerente y 2 recepcionistas por sede. */
export const partnerUsers: PartnerUser[] = [
  mkUser(0, 'DIRECCION'),
  mkUser(1, 'DIRECCION'),
  ...locations.flatMap((l, i) => [mkUser(2 + i * 3, 'GERENTE_SEDE', l.id), mkUser(3 + i * 3, 'RECEPCION', l.id), mkUser(4 + i * 3, 'RECEPCION', l.id)]),
];

export interface PortfolioPartner {
  id: string;
  name: string;
  segment: PartnerSegment;
  market: MarketCode;
  activeUsers: number;
  eligible: number;
  locations: number;
  mrrUsd: number;
  /** 0–100: uso, tendencia, tickets y pagos. */
  health: number;
  /** Net revenue retention últimos 12 meses (%). */
  nrr: number;
  renewsAt: string;
  stage: 'ACTIVE' | 'PILOT' | 'AT_RISK' | 'NEGOTIATION';
  owner: string;
}

export const portfolio: PortfolioPartner[] = [
  { id: 'p_sportclub', name: 'SportClub (piloto)', segment: 'REGIONAL_CHAIN', market: 'AR', activeUsers: 3600, eligible: 21400, locations: 12, mrrUsd: 0, health: 0, nrr: 0, renewsAt: '2027-03-01', stage: 'PILOT', owner: '—' },
  { id: 'p_mrfit', name: 'MrFit MX', segment: 'REGIONAL_CHAIN', market: 'MX', activeUsers: 0, eligible: 0, locations: 0, mrrUsd: 0, health: 0, nrr: 0, renewsAt: '—', stage: 'ACTIVE', owner: 'Cliente citado en gravl.ai/empresas' },
  { id: 'p_nimbus', name: 'Nimbus Tech LATAM', segment: 'CORPORATE', market: 'AR', activeUsers: 168, eligible: 262, locations: 0, mrrUsd: 1048, health: 77, nrr: 100, renewsAt: '2027-02-01', stage: 'ACTIVE', owner: 'Martín' },
  { id: 'p_fuerza', name: 'Fuerza Studio', segment: 'COACH', market: 'AR', activeUsers: 24, eligible: 24, locations: 0, mrrUsd: 43, health: 90, nrr: 130, renewsAt: '2026-12-10', stage: 'ACTIVE', owner: 'Self-serve' },
  { id: 'p_crossbox', name: 'Box Andino', segment: 'BOUTIQUE', market: 'CL', activeUsers: 310, eligible: 420, locations: 2, mrrUsd: 930, health: 88, nrr: 112, renewsAt: '2027-05-15', stage: 'PILOT', owner: 'Martín' },
  { id: 'p_academia', name: 'Academia Força', segment: 'REGIONAL_CHAIN', market: 'BR', activeUsers: 2100, eligible: 9800, locations: 11, mrrUsd: 5250, health: 64, nrr: 96, renewsAt: '2027-01-20', stage: 'AT_RISK', owner: 'Carla' },
  { id: 'p_megamx', name: 'MegaGym MX', segment: 'HIGH_VOLUME', market: 'MX', activeUsers: 0, eligible: 120000, locations: 85, mrrUsd: 0, health: 0, nrr: 0, renewsAt: '2027-01-01', stage: 'NEGOTIATION', owner: 'Carla' },
  { id: 'p_bancosur', name: 'Banco Sur', segment: 'CORPORATE', market: 'CL', activeUsers: 640, eligible: 1500, locations: 0, mrrUsd: 6000, health: 58, nrr: 92, renewsAt: '2026-12-31', stage: 'AT_RISK', owner: 'Martín' },
  { id: 'p_studiobcn', name: 'Studio Barcelona', segment: 'BOUTIQUE', market: 'ES', activeUsers: 0, eligible: 600, locations: 1, mrrUsd: 0, health: 0, nrr: 0, renewsAt: '2027-02-01', stage: 'NEGOTIATION', owner: 'Lucía' },
];
