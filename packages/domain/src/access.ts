/**
 * Habilitación de acceso a una sede.
 *
 * GRAVL NO gestiona el apto médico ni el cobro: los LEE del sistema del gimnasio
 * (ERP / control de acceso) y calcula si el socio puede pasar el molinete, con el
 * motivo exacto si no puede. El QR sigue siendo el del carnet del gimnasio.
 *
 * Base legal del apto (Argentina): Ley 139 CABA (mod. Ley 5397: actualización anual
 * con ECG) y Ley 12.329 PBA. El gimnasio no puede permitir la actividad sin apto vigente.
 */

export type MedicalStatus = 'VIGENTE' | 'POR_VENCER' | 'VENCIDO' | 'FALTANTE';

export interface MedicalClearance {
  status: MedicalStatus;
  /** Fecha de vencimiento según el ERP (ISO). Ausente si FALTANTE. */
  expiresAt?: string;
  /** De dónde viene el dato. GRAVL no guarda el certificado. */
  source: 'ERP';
}

export type SedeTier = 'Flex' | 'Plus' | 'Total' | 'Elite';

export type DenyReason = 'APTO_VENCIDO' | 'APTO_FALTANTE' | 'CUOTA_IMPAGA' | 'MEMBRESIA_CONGELADA' | 'PLAN_NO_INCLUYE_SEDE';

export interface AccessDecision {
  allowed: boolean;
  /** Puede pasar, pero con un cargo adicional (ej. Flex en sede Plus/Total). */
  extraCharge: boolean;
  reasons: DenyReason[];
  /** Avisos que no bloquean (ej. apto por vencer). */
  warnings: ('APTO_POR_VENCER')[];
}

export const denyReasonLabel: Record<DenyReason, string> = {
  APTO_VENCIDO: 'Apto médico vencido',
  APTO_FALTANTE: 'Sin apto médico',
  CUOTA_IMPAGA: 'Cuota impaga',
  MEMBRESIA_CONGELADA: 'Membresía congelada',
  PLAN_NO_INCLUYE_SEDE: 'Su plan no incluye esta sede',
};

export const medicalStatusLabel: Record<MedicalStatus, string> = {
  VIGENTE: 'Vigente',
  POR_VENCER: 'Por vencer',
  VENCIDO: 'Vencido',
  FALTANTE: 'Falta',
};

/**
 * Qué categorías de sede incluye cada plan. Tomado de sportclub.com.ar:
 *  - Flex: "Acceso libre a sedes Flex y con costo adicional a Sedes Plus y Total".
 *  - Plus: no incluye sedes Total ni Elite.
 *  - Total: no incluye sedes Elite.
 * Configurable por partner: cada cadena define su propia tabla.
 */
export const planTierAccess: Record<string, { included: SedeTier[]; withExtraCharge: SedeTier[] }> = {
  flex: { included: ['Flex'], withExtraCharge: ['Plus', 'Total'] },
  plus: { included: ['Flex', 'Plus'], withExtraCharge: [] },
  total: { included: ['Flex', 'Plus', 'Total'], withExtraCharge: [] },
  elite: { included: ['Flex', 'Plus', 'Total', 'Elite'], withExtraCharge: [] },
};

/** Días de anticipación para avisar que el apto vence. */
export const APTO_WARNING_DAYS = 30;

export function accessDecision(input: {
  medical: MedicalClearance;
  paymentStatus: 'CURRENT' | 'FAILED' | 'FROZEN';
  planId?: string;
  sedeTier?: SedeTier;
}): AccessDecision {
  const reasons: DenyReason[] = [];
  const warnings: AccessDecision['warnings'] = [];

  if (input.medical.status === 'VENCIDO') reasons.push('APTO_VENCIDO');
  if (input.medical.status === 'FALTANTE') reasons.push('APTO_FALTANTE');
  if (input.medical.status === 'POR_VENCER') warnings.push('APTO_POR_VENCER');
  if (input.paymentStatus === 'FAILED') reasons.push('CUOTA_IMPAGA');
  if (input.paymentStatus === 'FROZEN') reasons.push('MEMBRESIA_CONGELADA');

  let extraCharge = false;
  if (input.planId && input.sedeTier) {
    const rule = planTierAccess[input.planId];
    if (rule && !rule.included.includes(input.sedeTier)) {
      if (rule.withExtraCharge.includes(input.sedeTier)) extraCharge = true;
      else reasons.push('PLAN_NO_INCLUYE_SEDE');
    }
  }
  return { allowed: reasons.length === 0, extraCharge, reasons, warnings };
}
