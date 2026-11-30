'use client';

import React from 'react';
import { locationName } from '@gravl/mock-data';
import {
  cancelIntentLabel, daysSince, denyReasonLabel, medicalStatusLabel, policyFor,
  type AccessDecision, type B2BMemberTelemetry, type Deal, type NudgeDecision,
} from '@gravl/domain';
import { Badge, ProgressBar, cn } from '@gravl/ui';
import { StatusBadge, StreakDots, riskColor } from './memberUi';

/** Lo que una celda necesita saber del socio, calculado una sola vez por fila. */
export interface RowCtx {
  m: B2BMemberTelemetry;
  deal: Deal;
  decision: NudgeDecision;
  access: AccessDecision;
}

export type ColumnId =
  | 'lastWorkout' | 'risk' | 'status' | 'sede' | 'plan' | 'sessions30' | 'thisWeek' | 'streak'
  | 'access' | 'apto' | 'payment' | 'intent' | 'strength';

export interface ColumnDef {
  id: ColumnId;
  label: string;
  group: 'Retención' | 'Entrenamiento' | 'Operación';
  /** Para ordenar la tabla al tocar el encabezado. */
  sort?: (a: B2BMemberTelemetry, b: B2BMemberTelemetry) => number;
  render: (c: RowCtx) => React.ReactNode;
}

const days = (m: B2BMemberTelemetry) => daysSince(m.lastWorkoutAt);

export const COLUMNS: ColumnDef[] = [
  {
    id: 'lastWorkout', label: 'Última sesión', group: 'Retención', sort: (a, b) => a.lastWorkoutAt.localeCompare(b.lastWorkoutAt),
    render: ({ m }) => {
      const d = days(m);
      return <span className={cn('tabular-nums whitespace-nowrap text-[13px]', d >= 14 ? 'font-semibold text-gravl-crimson' : d >= 5 ? 'text-gravl-amber' : 'text-gravl-text-secondary')}>{d === 0 ? 'Hoy' : d === 1 ? 'Ayer' : `Hace ${d} d`}</span>;
    },
  },
  {
    id: 'risk', label: 'Riesgo', group: 'Retención', sort: (a, b) => b.churnRisk - a.churnRisk,
    render: ({ m }) => (
      <span className="flex w-28 items-center gap-2">
        <span className="flex-1"><ProgressBar value={m.churnRisk} color={riskColor(m.churnRisk)} label={`Riesgo ${m.churnRisk}%`} /></span>
        <span className="tabular-nums w-9 text-right text-xs font-bold" style={{ color: riskColor(m.churnRisk) }}>{m.churnRisk}%</span>
      </span>
    ),
  },
  { id: 'status', label: 'Estado', group: 'Retención', render: ({ m }) => <StatusBadge status={m.status} /> },
  {
    id: 'intent', label: 'Intención de baja', group: 'Retención',
    render: ({ m }) => (m.cancelIntent ? <Badge tone="crimson">{cancelIntentLabel[m.cancelIntent]}</Badge> : <span className="text-xs text-gravl-text-muted">—</span>),
  },
  { id: 'sede', label: 'Sede', group: 'Operación', sort: (a, b) => locationName(a.locationId).localeCompare(locationName(b.locationId)), render: ({ m }) => <span className="whitespace-nowrap text-[13px] text-gravl-text-secondary">{locationName(m.locationId)}</span> },
  {
    id: 'plan', label: 'Plan', group: 'Operación',
    render: ({ m, deal }) => {
      const p = policyFor(deal, m.planId);
      return p.plan ? <Badge tone={p.monetization === 'ATTENDANCE' ? 'volt' : 'neutral'}>{p.plan.label}</Badge> : <span className="text-xs text-gravl-text-muted">—</span>;
    },
  },
  {
    id: 'access', label: 'Acceso', group: 'Operación',
    render: ({ access }) => (access.allowed ? <Badge tone="emerald">Habilitado</Badge> : <Badge tone="crimson">{denyReasonLabel[access.reasons[0]]}</Badge>),
  },
  {
    id: 'apto', label: 'Apto', group: 'Operación',
    render: ({ m }) => <Badge tone={m.medical.status === 'VIGENTE' ? 'neutral' : m.medical.status === 'POR_VENCER' ? 'amber' : 'crimson'}>{medicalStatusLabel[m.medical.status]}</Badge>,
  },
  {
    id: 'payment', label: 'Cuota', group: 'Operación',
    render: ({ m }) => <Badge tone={m.paymentStatus === 'CURRENT' ? 'neutral' : m.paymentStatus === 'FAILED' ? 'crimson' : 'amber'}>{m.paymentStatus === 'CURRENT' ? 'Al día' : m.paymentStatus === 'FAILED' ? 'Rechazada' : 'Congelada'}</Badge>,
  },
  { id: 'sessions30', label: 'Sesiones 30 d', group: 'Entrenamiento', sort: (a, b) => b.workoutsLast30Days - a.workoutsLast30Days, render: ({ m }) => <span className="tabular-nums text-[13px] font-semibold text-gravl-text">{m.workoutsLast30Days}</span> },
  { id: 'thisWeek', label: 'Esta semana', group: 'Entrenamiento', render: ({ m }) => <span className="tabular-nums text-[13px] text-gravl-text-secondary">{m.workoutsThisWeek} de {m.weeklyTarget}</span> },
  { id: 'streak', label: 'Racha', group: 'Entrenamiento', sort: (a, b) => b.currentStreakWeeks - a.currentStreakWeeks, render: ({ m }) => <StreakDots weeks={m.currentStreakWeeks} /> },
  {
    id: 'strength', label: 'Strength Score', group: 'Entrenamiento',
    sort: (a, b) => (b.consents.includes('PERFORMANCE') ? b.strengthScore : -1) - (a.consents.includes('PERFORMANCE') ? a.strengthScore : -1),
    // Solo con consentimiento de rendimiento: sin él, no se muestra.
    render: ({ m }) =>
      m.consents.includes('PERFORMANCE') ? (
        <span className="tabular-nums text-[13px] font-semibold text-gravl-text">
          {m.strengthScore}
          <span className={cn('ml-1 text-xs font-normal', m.strengthScoreDelta30d > 0 ? 'text-gravl-emerald' : m.strengthScoreDelta30d < 0 ? 'text-gravl-crimson' : 'text-gravl-text-muted')}>
            {m.strengthScoreDelta30d > 0 ? '+' : ''}{m.strengthScoreDelta30d || '='}
          </span>
        </span>
      ) : (
        <span className="text-xs text-gravl-text-muted" title="El socio no compartió su rendimiento">Privado</span>
      ),
  },
];

export const columnById = (id: ColumnId) => COLUMNS.find((c) => c.id === id)!;

export const COLUMN_PRESETS: { id: string; label: string; columns: ColumnId[] }[] = [
  { id: 'retencion', label: 'Retención', columns: ['lastWorkout', 'risk', 'intent'] },
  { id: 'operacion', label: 'Operación', columns: ['sede', 'plan', 'access', 'apto', 'payment'] },
  { id: 'entrenamiento', label: 'Entrenamiento', columns: ['lastWorkout', 'sessions30', 'thisWeek', 'streak', 'strength'] },
];
export const DEFAULT_COLUMNS: ColumnId[] = COLUMN_PRESETS[0].columns;
