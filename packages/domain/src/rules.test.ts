// Tests de las reglas de negocio. Correr con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nudgeDecision, revenueAtRiskUsd } from './engagement.ts';
import { playbooks } from './deals.ts';
import { approvalFor, gravlGrossMargin, monthlyInvoiceUsd } from './pricing.ts';
import type { B2BMemberTelemetry } from './types.ts';

const NOW = new Date('2026-11-23T19:00:00-03:00');
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();
const member = (over: Partial<B2BMemberTelemetry> = {}): B2BMemberTelemetry => ({
  userId: 'm1', gravlUserId: 'g1', externalMemberId: 'e1', consents: ['ACTIVITY', 'PARTNER_MESSAGING'], medical: { status: 'VIGENTE', source: 'ERP' },
  paymentStatus: 'CURRENT', fullName: 'Test', locationId: 'l1', joinedAt: daysAgo(200), workoutsFirst30Days: 8,
  workoutsLast30Days: 0, workoutsThisWeek: 0, weeklyTarget: 3, currentStreakWeeks: 0, strengthScore: 200,
  strengthScoreDelta30d: 0, macrosActive: false, lastWorkoutAt: daysAgo(30), status: 'AT_RISK', churnRisk: 80, ...over,
});
const attendance = playbooks.REGIONAL_CHAIN.defaultContactPolicy;
const breakage = playbooks.HIGH_VOLUME.defaultContactPolicy;

test('asistencia: el socio inactivo recibe push', () => {
  const d = nudgeDecision(member(), attendance, { now: NOW });
  assert.equal(d.allowed, true);
  assert.equal(d.channel, 'PUSH');
});

test('débito automático: NO se contacta al durmiente que paga', () => {
  assert.equal(nudgeDecision(member(), breakage, { now: NOW }).allowed, false);
});

test('débito automático: la intención de baja va a staff', () => {
  const d = nudgeDecision(member({ cancelIntent: 'CANCEL_PAGE_VISIT' }), breakage, { now: NOW });
  assert.equal(d.allowed, true);
  assert.equal(d.channel, 'STAFF');
});

test('sin consentimiento nunca se contacta, aunque quiera darse de baja', () => {
  const d = nudgeDecision(member({ consents: ['ACTIVITY'], cancelIntent: 'CANCEL_PAGE_VISIT' }), attendance, { now: NOW });
  assert.equal(d.allowed, false);
});

test('límite de frecuencia', () => {
  assert.equal(nudgeDecision(member(), attendance, { now: NOW, lastNudgedAt: daysAgo(2) }).allowed, false);
});

test('en débito automático la inactividad no es ingreso en riesgo', () => {
  assert.equal(revenueAtRiskUsd([member()], 'BREAKAGE', 30), 0);
  assert.ok(revenueAtRiskUsd([member()], 'ATTENDANCE', 30) > 0);
});

test('factura respeta el mínimo mensual', () => {
  const p = { ...playbooks.HIGH_VOLUME.defaultPricing, discountPct: 0 };
  const u = { activeUsers: 100, eligible: 0, locations: 1, coachClients: 0, proUpsellRevenueUsd: 0 };
  assert.equal(monthlyInvoiceUsd(p, u), p.minimumMonthlyUsd);
});

test('descuentos grandes requieren aprobación', () => {
  const p = { ...playbooks.REGIONAL_CHAIN.defaultPricing, discountPct: 35 };
  const u = { activeUsers: 1000, eligible: 0, locations: 3, coachClients: 0, proUpsellRevenueUsd: 0 };
  assert.equal(approvalFor(p, gravlGrossMargin(p, u)).level, 'CEO');
});

import { policyFor, POLICY_ATTENDANCE, POLICY_BREAKAGE, type Deal } from './deals.ts';
import { feesAtRisk } from './engagement.ts';

const sportclub = {
  monetization: 'ATTENDANCE', contactPolicy: POLICY_ATTENDANCE,
  planPolicies: [
    { planId: 'flex', label: 'Flex', billing: 'BASE_PLUS_USAGE', monetization: 'ATTENDANCE', contactPolicy: POLICY_ATTENDANCE, rationale: '' },
    { planId: 'total', label: 'Total', billing: 'FIXED', monetization: 'BREAKAGE', contactPolicy: POLICY_BREAKAGE, rationale: '' },
  ],
} as unknown as Deal;

test('misma cadena, distinto plan: Flex se reactiva, Total no', () => {
  assert.equal(nudgeDecision(member({ planId: 'flex' }), policyFor(sportclub, 'flex').contactPolicy, { now: NOW }).allowed, true);
  assert.equal(nudgeDecision(member({ planId: 'total' }), policyFor(sportclub, 'total').contactPolicy, { now: NOW }).allowed, false);
});

test('cuotas en riesgo: un durmiente de abono fijo no cuenta, uno de Flex sí', () => {
  assert.equal(feesAtRisk([member({ planId: 'total' })], sportclub), 0);
  assert.ok(feesAtRisk([member({ planId: 'flex' })], sportclub) > 0);
});

import { accessDecision } from './access.ts';

test('acceso: apto vencido bloquea aunque la cuota esté al día', () => {
  const d = accessDecision({ medical: { status: 'VENCIDO', source: 'ERP' }, paymentStatus: 'CURRENT', planId: 'total', sedeTier: 'Total' });
  assert.equal(d.allowed, false);
  assert.deepEqual(d.reasons, ['APTO_VENCIDO']);
});

test('acceso: Flex en sede Plus pasa con cargo adicional; Plus en sede Total no pasa', () => {
  const flex = accessDecision({ medical: { status: 'VIGENTE', source: 'ERP' }, paymentStatus: 'CURRENT', planId: 'flex', sedeTier: 'Plus' });
  assert.equal(flex.allowed, true);
  assert.equal(flex.extraCharge, true);
  const plus = accessDecision({ medical: { status: 'VIGENTE', source: 'ERP' }, paymentStatus: 'CURRENT', planId: 'plus', sedeTier: 'Total' });
  assert.deepEqual(plus.reasons, ['PLAN_NO_INCLUYE_SEDE']);
});

test('acceso: apto por vencer avisa pero no bloquea', () => {
  const d = accessDecision({ medical: { status: 'POR_VENCER', source: 'ERP' }, paymentStatus: 'CURRENT' });
  assert.equal(d.allowed, true);
  assert.deepEqual(d.warnings, ['APTO_POR_VENCER']);
});

import { decodePreset, encodePreset } from './prospect.ts';

test('demo de prospecto: ida y vuelta, y descarta lo inválido', () => {
  const link = encodePreset({ v: 1, name: 'Megatlon', vertical: 'GYM_CHAIN', brandColor: '#ff6600', welcome: 'Hola', logoUrl: 'javascript:alert(1)' });
  const p = decodePreset(link)!;
  assert.equal(p.name, 'Megatlon');
  assert.equal(p.logoUrl, undefined);
  assert.equal(decodePreset('basura'), null);
});

// ─── Capas y roles ─────────────────────────────────────────────
import { recommendModules, validateModules, deliverablesFor, type DiscoveryAnswers } from './modules.ts';
import { can, canVisit } from './roles.ts';

const bigChain: DiscoveryAnswers = {
  hasManagementSystem: true, hasAccessControl: true, requiresMedical: true, hasRecurringBilling: true,
  needsInvoicing: true, hasInvoicing: true, offersClasses: true, hasBookings: true,
};
const smallGym: DiscoveryAnswers = {
  hasManagementSystem: false, hasAccessControl: false, requiresMedical: true, hasRecurringBilling: false,
  needsInvoicing: true, hasInvoicing: false, offersClasses: false, hasBookings: false,
};

test('capas: una cadena grande integra todo lo que ya tiene', () => {
  const cfg = recommendModules(bigChain);
  assert.equal(cfg.MEMBERS, 'INTEGRATED');
  assert.equal(cfg.ACCESS, 'INTEGRATED');
  assert.equal(cfg.TRAINING, 'GRAVL');
  assert.deepEqual(validateModules(cfg), []);
});

test('capas: un gimnasio sin sistema recibe las capas de GRAVL y sin reservas', () => {
  const cfg = recommendModules(smallGym);
  assert.equal(cfg.MEMBERS, 'GRAVL');
  assert.equal(cfg.ACCESS, 'GRAVL');
  assert.equal(cfg.INVOICING, 'GRAVL');
  assert.equal(cfg.BOOKINGS, 'OFF');
  assert.ok(deliverablesFor(cfg).some((d) => d.module.id === 'ACCESS' && d.items.some((i) => i.includes('Carnet QR'))));
});

test('capas: facturar sin cobros es una configuración inválida', () => {
  const cfg = { ...recommendModules(smallGym), BILLING: 'OFF' as const };
  assert.ok(validateModules(cfg).some((e) => e.includes('Cobros')));
});

test('roles: recepción valida socios pero no ve socios en riesgo ni el acuerdo', () => {
  assert.equal(can('RECEPCION', 'access.lookup'), true);
  assert.equal(canVisit('RECEPCION', '/retention'), false);
  assert.equal(canVisit('RECEPCION', '/plan'), false);
  assert.equal(canVisit('GERENTE_SEDE', '/plan'), false);
  assert.equal(canVisit('DIRECCION', '/settings'), true);
  assert.equal(canVisit('RECEPCION', '/demo'), true);
});
