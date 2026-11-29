/**
 * Capas del sistema.
 *
 * GRAVL B2B se vende por capas. La capa 0 (entrenamiento) va siempre: es lo que nadie más tiene.
 * Las capas de operación (socios, acceso, cobros, facturación, reservas) se activan según el cliente:
 *   - GRAVL       → la provee GRAVL (para el gimnasio que no tiene sistema).
 *   - INTEGRATED  → se conecta con el sistema que el cliente ya usa (SportClub).
 *   - OFF         → no aplica.
 * Las pantallas leen siempre lo mismo; lo único que cambia es de dónde sale el dato.
 */

export type ModuleId = 'TRAINING' | 'COMMUNITY' | 'EQUIPMENT' | 'MEMBERS' | 'ACCESS' | 'BILLING' | 'INVOICING' | 'BOOKINGS';
export type ModuleMode = 'GRAVL' | 'INTEGRATED' | 'OFF';
/** Qué tan construido está hoy. */
export type BuildStatus = 'DISPONIBLE' | 'DEMO' | 'ROADMAP';

export interface ModuleDef {
  id: ModuleId;
  layer: 0 | 1 | 2;
  name: string;
  /** Qué resuelve, en una línea. */
  does: string;
  modes: ModuleMode[];
  requires: ModuleId[];
  build: Record<Exclude<ModuleMode, 'OFF'>, BuildStatus | null>;
  /** Entregables por modo: lo que se le promete al cliente al firmar. */
  deliverables: Partial<Record<ModuleMode, string[]>>;
  /** Cuando GRAVL lo provee apoyado en un tercero regulado (no se reinventa). */
  providedVia?: string;
}

export const MODULES: ModuleDef[] = [
  {
    id: 'TRAINING', layer: 0, name: 'Entrenamiento y retención',
    does: 'App GRAVL con el equipamiento de cada sede, riesgo de baja por uso real y Copiloto.',
    modes: ['GRAVL'], requires: [], build: { GRAVL: 'DEMO', INTEGRATED: null },
    deliverables: { GRAVL: ['App GRAVL con la marca del cliente (co-branding)', 'Command Center y Socios', 'Copiloto con la política de cada plan', 'Kit QR de activación por sede'] },
  },
  {
    id: 'COMMUNITY', layer: 0, name: 'Comunidad y retos',
    does: 'Retos y ranking por sede con consentimiento del socio.',
    modes: ['GRAVL', 'OFF'], requires: ['TRAINING'], build: { GRAVL: 'DEMO', INTEGRATED: null },
    deliverables: { GRAVL: ['Retos con push de lanzamiento', 'Ranking mensual por sede'] },
  },
  {
    id: 'EQUIPMENT', layer: 0, name: 'Equipamiento',
    does: 'Inventario por sede, uso real de cada máquina y mantenimiento que la app respeta.',
    modes: ['GRAVL', 'OFF'], requires: ['TRAINING'], build: { GRAVL: 'DEMO', INTEGRATED: null },
    deliverables: { GRAVL: ['Relevamiento del inventario de cada sede', 'Panel de uso y mantenimiento'] },
  },
  {
    id: 'MEMBERS', layer: 1, name: 'Socios y planes',
    does: 'Altas, bajas, planes y qué sedes habilita cada plan.',
    modes: ['INTEGRATED', 'GRAVL'], requires: [], build: { GRAVL: 'ROADMAP', INTEGRATED: 'DEMO' },
    deliverables: {
      INTEGRATED: ['Conector con el sistema de gestión (API o export diario)', 'Vínculo carnet ↔ cuenta GRAVL'],
      GRAVL: ['Padrón de socios y planes en GRAVL', 'Importación inicial desde planilla'],
    },
  },
  {
    id: 'ACCESS', layer: 1, name: 'Acceso y apto médico',
    does: 'Quién puede entrar y por qué: apto vigente, cuota al día y plan válido para la sede.',
    modes: ['INTEGRATED', 'GRAVL', 'OFF'], requires: ['MEMBERS'], build: { GRAVL: 'ROADMAP', INTEGRATED: 'DEMO' },
    deliverables: {
      INTEGRATED: ['Lectura del estado del apto y la cuota desde su sistema', 'Panel Accesos & apto', 'Avisos de apto por vencer'],
      GRAVL: ['Carnet QR dentro de la app GRAVL', 'Validación en recepción (tablet o lector)', 'Carga del apto: estado y vencimiento', 'Panel Accesos & apto'],
    },
  },
  {
    id: 'BILLING', layer: 2, name: 'Cobros recurrentes',
    does: 'Débito automático, reintentos y morosidad.',
    modes: ['INTEGRATED', 'GRAVL', 'OFF'], requires: ['MEMBERS'], build: { GRAVL: 'ROADMAP', INTEGRATED: 'DEMO' },
    providedVia: 'Procesador de pagos local (p. ej. Mercado Pago o Stripe): GRAVL orquesta, no guarda tarjetas.',
    deliverables: {
      INTEGRATED: ['Lectura del estado de la cuota (al día / rechazada / congelada)'],
      GRAVL: ['Suscripciones con débito automático vía procesador', 'Reintentos y aviso de pago rechazado en la app'],
    },
  },
  {
    id: 'INVOICING', layer: 2, name: 'Facturación electrónica',
    does: 'Comprobantes legales de cada cobro (CAE en Argentina).',
    modes: ['INTEGRATED', 'GRAVL', 'OFF'], requires: ['BILLING'], build: { GRAVL: 'ROADMAP', INTEGRATED: 'ROADMAP' },
    providedVia: 'Proveedor de facturación electrónica por país: cada país tiene su norma.',
    deliverables: {
      INTEGRATED: ['Envío de cobros a su sistema de facturación'],
      GRAVL: ['Factura automática por cada cobro vía proveedor local'],
    },
  },
  {
    id: 'BOOKINGS', layer: 2, name: 'Reservas y clases',
    does: 'Cupos de clases grupales y turnos.',
    modes: ['INTEGRATED', 'GRAVL', 'OFF'], requires: ['MEMBERS'], build: { GRAVL: 'ROADMAP', INTEGRATED: 'ROADMAP' },
    deliverables: {
      INTEGRATED: ['Lectura de reservas para no recomendar entrenar en horario de clase llena'],
      GRAVL: ['Reservas de clases dentro de la app GRAVL'],
    },
  },
];

export type ModuleConfig = Record<ModuleId, ModuleMode>;

export const moduleById = (id: ModuleId) => MODULES.find((m) => m.id === id)!;

export const layerLabel: Record<ModuleDef['layer'], string> = {
  0: 'Capa 0 · GRAVL (siempre)',
  1: 'Capa 1 · Operación',
  2: 'Capa 2 · Administración',
};

export const modeLabel: Record<ModuleMode, string> = {
  GRAVL: 'Lo provee GRAVL',
  INTEGRATED: 'Se integra con su sistema',
  OFF: 'No aplica',
};

/** Problemas de una configuración: dependencias apagadas o modos que el módulo no admite. */
export function validateModules(cfg: ModuleConfig): string[] {
  const errors: string[] = [];
  for (const m of MODULES) {
    const mode = cfg[m.id];
    if (!m.modes.includes(mode)) errors.push(`${m.name}: el modo "${modeLabel[mode]}" no está disponible.`);
    if (mode === 'OFF') continue;
    for (const dep of m.requires) {
      if (cfg[dep] === 'OFF') errors.push(`${m.name} necesita ${moduleById(dep).name}.`);
    }
  }
  return errors;
}

export const isOn = (cfg: ModuleConfig, id: ModuleId) => cfg[id] !== 'OFF';

/** Respuestas del discovery que definen las capas. */
export interface DiscoveryAnswers {
  /** ¿Tiene sistema de gestión de socios? */
  hasManagementSystem: boolean;
  /** ¿Ya tiene carnet / QR / molinete propio? */
  hasAccessControl: boolean;
  /** ¿Pide apto médico? */
  requiresMedical: boolean;
  /** ¿Ya cobra con débito automático en un sistema propio o de terceros? */
  hasRecurringBilling: boolean;
  /** ¿Necesita facturar electrónicamente cada cobro? */
  needsInvoicing: boolean;
  /** ¿Tiene facturación resuelta? */
  hasInvoicing: boolean;
  /** ¿Ofrece clases grupales con cupo? */
  offersClasses: boolean;
  /** ¿Las reservas ya están resueltas en otro sistema? */
  hasBookings: boolean;
}

/** Recomendación de capas a partir del discovery. Es un punto de partida: se ajusta con el cliente. */
export function recommendModules(a: DiscoveryAnswers): ModuleConfig {
  const own = (has: boolean): ModuleMode => (has ? 'INTEGRATED' : 'GRAVL');
  return {
    TRAINING: 'GRAVL',
    COMMUNITY: 'GRAVL',
    EQUIPMENT: 'GRAVL',
    MEMBERS: own(a.hasManagementSystem),
    ACCESS: a.hasAccessControl ? 'INTEGRATED' : a.requiresMedical || !a.hasManagementSystem ? 'GRAVL' : 'OFF',
    BILLING: own(a.hasRecurringBilling),
    INVOICING: a.needsInvoicing ? own(a.hasInvoicing) : 'OFF',
    BOOKINGS: a.offersClasses ? own(a.hasBookings) : 'OFF',
  };
}

/** Lista de entregables de una configuración, en el orden en que se implementan. */
export function deliverablesFor(cfg: ModuleConfig): { module: ModuleDef; mode: ModuleMode; items: string[]; build: BuildStatus | null }[] {
  return MODULES.filter((m) => cfg[m.id] !== 'OFF').map((m) => {
    const mode = cfg[m.id];
    return { module: m, mode, items: m.deliverables[mode] ?? [], build: mode === 'OFF' ? null : m.build[mode] };
  });
}
