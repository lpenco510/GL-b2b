'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { locationName, memberAccess, members, nudgeTemplates } from '@gravl/mock-data';
import { inSegment, membersInScope, segmentCount, type MemberSegment } from '@gravl/mock-data';
import { cancelIntentLabel, denyReasonLabel, nudgeDecisionFor, policyFor, type Deal } from '@gravl/domain';
import { useDeal, useRole } from '@/components/layout/useTenant';
import { csvCell } from '@gravl/auth';
import { daysSince, fmtInt, fmtRelative } from '@gravl/domain';
import { cn } from '@gravl/ui';
import { Avatar, Button, Card, CardHeader, EmptyState, PageHeader, ProgressBar, Toggle } from '@gravl/ui';
import { Modal } from '@gravl/ui';
import MemberDrawer from '@/components/retention/MemberDrawer';
import NudgeComposer from '@/components/retention/NudgeComposer';
import { riskColor } from '@/components/retention/memberUi';
import type { B2BMemberTelemetry } from '@gravl/domain';
import {
  AlertTriangle, ArrowDownUp, Bell, Check, Lock, Moon, PhoneCall, ChevronLeft, ChevronRight, Download, Flame, Search, Send,
  UserPlus, Users, Zap, type LucideIcon,
} from 'lucide-react';

const PAGE_SIZE = 25;

type SegmentDef = { key: MemberSegment; label: string; icon: LucideIcon; color: string; hint: string };
const SEG: Record<MemberSegment, SegmentDef> = {
  ALL: { key: 'ALL', label: 'Todos', icon: Users, color: 'var(--color-gravl-text-secondary)', hint: 'Todos los socios con la app vinculada. Arriba, los que conviene contactar hoy.' },
  ON_FIRE: { key: 'ON_FIRE', label: 'On Fire', icon: Flame, color: 'var(--color-gravl-volt)', hint: '3+ sesiones y racha ≥4 sem.' },
  ACTIVE: { key: 'ACTIVE', label: 'Activos', icon: Zap, color: 'var(--color-gravl-emerald)', hint: 'Entrenaron en los últimos días' },
  NEEDS_NUDGE: { key: 'NEEDS_NUDGE', label: 'Necesitan nudge', icon: Bell, color: 'var(--color-gravl-amber)', hint: '5–13 días sin entrenar' },
  AT_RISK: { key: 'AT_RISK', label: 'En riesgo', icon: AlertTriangle, color: 'var(--color-gravl-crimson)', hint: '14+ días sin entrenar' },
  CANCEL_INTENT: { key: 'CANCEL_INTENT', label: 'Intención de baja', icon: PhoneCall, color: 'var(--color-gravl-crimson)', hint: 'Baja, débito rechazado o congelamiento' },
  DORMANT: { key: 'DORMANT', label: 'Protegidos', icon: Moon, color: 'var(--color-gravl-cyan)', hint: 'Pagan abono fijo y no vienen. Por acuerdo no se contactan: recordarles que pagan dispara la baja.' },
  NEW_JOINERS: { key: 'NEW_JOINERS', label: 'Altas < 5 sesiones', icon: UserPlus, color: 'var(--color-gravl-cyan)', hint: 'Primer mes bajo el hito' },
};
/** Qué segmentos importan depende de cómo gana plata el partner. */
const segmentsFor = (deal: Deal): SegmentDef[] =>
  (deal.planPolicies?.length
    ? (['ALL', 'CANCEL_INTENT', 'AT_RISK', 'NEEDS_NUDGE', 'NEW_JOINERS', 'DORMANT', 'ON_FIRE'] as const)
    : deal.monetization === 'BREAKAGE'
    ? (['ALL', 'CANCEL_INTENT', 'DORMANT', 'ACTIVE', 'ON_FIRE'] as const)
    : (['ALL', 'CANCEL_INTENT', 'AT_RISK', 'NEEDS_NUDGE', 'NEW_JOINERS', 'ACTIVE', 'ON_FIRE'] as const)
  ).map((k) => SEG[k]);

type SortKey = 'action' | 'risk' | 'lastWorkout' | 'name';
const sortOptions: { value: SortKey; label: string }[] = [
  { value: 'action', label: 'Para contactar primero' },
  { value: 'risk', label: 'Riesgo de baja' },
  { value: 'lastWorkout', label: 'Última sesión' },
  { value: 'name', label: 'Nombre' },
];


/** Lee intents de la URL (?segment=, ?member=) dentro de un Suspense para no bloquear el prerender. */
function UrlIntents({ onSegment, onMember }: { onSegment: (s: MemberSegment) => void; onMember: (m: B2BMemberTelemetry) => void }) {
  const params = useSearchParams();
  const segment = params.get('segment');
  const memberId = params.get('member');
  useEffect(() => {
    if (segment && segment in SEG) onSegment(segment as MemberSegment);
  }, [segment, onSegment]);
  useEffect(() => {
    const m = memberId ? members.find((x) => x.userId === memberId) : undefined;
    if (m) onMember(m);
  }, [memberId, onMember]);
  return null;
}

function exportCsv(rows: B2BMemberTelemetry[]) {
  const header = ['ID', 'Nombre', 'Sede', 'Estado', 'Riesgo %', 'Última sesión', 'Sesiones 30d', 'Racha (sem)', 'Strength Score', 'Δ30d'];
  const lines = rows.map((m) =>
    [m.userId, m.fullName, locationName(m.locationId), m.status, m.churnRisk, m.lastWorkoutAt.slice(0, 10), m.workoutsLast30Days, m.currentStreakWeeks, m.strengthScore, m.strengthScoreDelta30d]
      .map(csvCell)
      .join(','),
  );
  const url = URL.createObjectURL(new Blob([`﻿${[header.join(','), ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `gravl-socios-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function RetentionPage() {
  const { selectedLocationId, addToast, nudgedAt, markNudged, nudgeRules, toggleNudgeRule } = useApp();
  const deal = useDeal();
  const role = useRole();
  const canExport = role.can('members.export');
  const canContact = role.can('members.contact');
  const segments = segmentsFor(deal);
  const decide = (m: B2BMemberTelemetry) => nudgeDecisionFor(m, deal, { lastNudgedAt: nudgedAt[m.userId] });
  const isNudgeable = (m: B2BMemberTelemetry) => decide(m).allowed;
  const [segment, setSegment] = useState<MemberSegment>('ALL');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('action');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [drawerMember, setDrawerMember] = useState<B2BMemberTelemetry | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkTemplate, setBulkTemplate] = useState(nudgeTemplates[0].id);

  const scoped = useMemo(() => membersInScope(selectedLocationId), [selectedLocationId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = scoped.filter((m) => inSegment(m, segment, deal) && (!q || m.fullName.toLowerCase().includes(q)));
    const actionable = (m: B2BMemberTelemetry) => (nudgeDecisionFor(m, deal, { lastNudgedAt: nudgedAt[m.userId] }).allowed && !nudgedAt[m.userId] ? 1 : 0);
    const sorters: Record<SortKey, (a: B2BMemberTelemetry, b: B2BMemberTelemetry) => number> = {
      action: (a, b) => actionable(b) - actionable(a) || b.churnRisk - a.churnRisk,
      risk: (a, b) => b.churnRisk - a.churnRisk,
      lastWorkout: (a, b) => a.lastWorkoutAt.localeCompare(b.lastWorkoutAt),
      name: (a, b) => a.fullName.localeCompare(b.fullName, 'es'),
    };
    return [...list].sort(sorters[sort]);
  }, [scoped, segment, query, sort, deal, nudgedAt]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const rows = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const selectedMembers = filtered.filter((m) => selected.has(m.userId));
  const pageNudgeable = rows.filter((m) => isNudgeable(m) && !nudgedAt[m.userId]);
  const allPageSelected = pageNudgeable.length > 0 && pageNudgeable.every((m) => selected.has(m.userId));
  const nudgeableInSegment = filtered.filter((m) => isNudgeable(m) && !nudgedAt[m.userId]);

  const changeSegment = React.useCallback((s: MemberSegment) => {
    setSegment(s);
    setPage(0);
    setSelected(new Set());
  }, []);
  const openMember = React.useCallback((m: B2BMemberTelemetry) => setDrawerMember(m), []);

  const toggleRow = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const sendBulk = () => {
    const ids = selectedMembers.map((m) => m.userId);
    markNudged(ids);
    setSelected(new Set());
    setBulkOpen(false);
    addToast(`${fmtInt(ids.length)} nudges programados en el horario habitual de cada socio.`, 'success');
  };

  return (
    <div className="gravl-stagger space-y-6">
      <Suspense fallback={null}>
        <UrlIntents onSegment={changeSegment} onMember={openMember} />
      </Suspense>

      <PageHeader
        eyebrow="Retención"
        title={<>Socios<span className="text-gravl-text-muted">.</span></>}
        description="Quién entrena, quién se está enfriando y a quién conviene contactar hoy, según el plan de cada uno."
        actions={
          canExport ? (
            <Button icon={Download} onClick={() => exportCsv(filtered)} disabled={!filtered.length}>
              Exportar {fmtInt(filtered.length)}
            </Button>
          ) : undefined
        }
      />

      {/* Segmentos: una barra, no un tablero (los números grandes viven en el Command Center) */}
      <div>
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:flex-wrap lg:overflow-visible" role="tablist" aria-label="Segmentos de socios">
          {segments.map((s) => {
            const count = segmentCount(selectedLocationId, s.key, deal);
            const active = segment === s.key;
            const Icon = s.icon;
            return (
              <button
                key={s.key}
                role="tab"
                aria-selected={active}
                onClick={() => changeSegment(s.key)}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors duration-200',
                  active ? 'bg-gravl-ink text-white dark:bg-gravl-lime dark:text-gravl-ink' : 'text-gravl-text-secondary hover:bg-gravl-text/[0.05] hover:text-gravl-text',
                )}
              >
                <Icon size={14} aria-hidden style={active ? undefined : { color: s.color }} />
                {s.label}
                <span className={cn('tabular-nums rounded-md px-1.5 text-[11px]', active ? 'bg-white/15 dark:bg-gravl-ink/15' : 'bg-gravl-text/[0.07]')}>{fmtInt(count)}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 px-1 text-xs text-gravl-text-muted">{SEG[segment].hint}</p>
      </div>

      {/* Tabla */}
      <Card>
        <div className="flex flex-col gap-3 border-b border-gravl-line p-4 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Buscar socios</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gravl-text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Buscar por nombre…"
              className="gravl-input pl-9"
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-gravl-text-secondary">
            <ArrowDownUp size={14} aria-hidden />
            <span className="sr-only lg:not-sr-only">Ordenar por</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="gravl-input w-auto py-2 text-xs font-semibold">
              {sortOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
          {canContact && nudgeableInSegment.length > 0 && selected.size === 0 && (
            <Button
              size="sm"
              variant="primary"
              icon={Send}
              onClick={() => {
                setSelected(new Set(nudgeableInSegment.map((m) => m.userId)));
                setBulkOpen(true);
              }}
            >
              Contactar a {fmtInt(nudgeableInSegment.length)}
            </Button>
          )}
        </div>

        {selected.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gravl-line bg-gravl-lime/[0.12] px-4 py-2.5">
            <p className="text-xs font-semibold text-gravl-text">
              <span className="tabular-nums">{fmtInt(selected.size)}</span> seleccionados
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Limpiar</Button>
              <Button size="sm" variant="primary" icon={Send} onClick={() => setBulkOpen(true)}>Enviar nudge</Button>
            </div>
          </div>
        )}

        {rows.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No hay socios en este filtro"
            description={query ? `Nada coincide con “${query}”. Probá con otro nombre o segmento.` : 'Cambiá de segmento o de sede para ver más socios.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full sm:min-w-[640px]">
              <caption className="sr-only">Socios del segmento seleccionado</caption>
              <thead>
                <tr className="border-b border-gravl-line text-left">
                  {canContact && (
                    <th scope="col" className="w-10 px-3 py-3 sm:px-4">
                      <input
                        type="checkbox"
                        aria-label="Seleccionar socios contactables de esta página"
                        checked={allPageSelected}
                        disabled={!pageNudgeable.length}
                        onChange={() =>
                          setSelected((prev) => {
                            const next = new Set(prev);
                            pageNudgeable.forEach((m) => (allPageSelected ? next.delete(m.userId) : next.add(m.userId)));
                            return next;
                          })
                        }
                        className="h-4 w-4 accent-[var(--color-gravl-ink)] disabled:opacity-30"
                      />
                    </th>
                  )}
                  <th scope="col" className={cn('gravl-label py-3 pr-3', !canContact && 'pl-5')}>Socio</th>
                  <th scope="col" className="gravl-label hidden px-3 py-3 sm:table-cell">Última sesión</th>
                  <th scope="col" className="gravl-label hidden px-3 py-3 sm:table-cell">Riesgo</th>
                  <th scope="col" className="gravl-label px-3 py-3 text-right sm:px-4"><span className="sm:hidden">Acción</span><span className="hidden sm:inline">Próximo paso</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => {
                  const days = daysSince(m.lastWorkoutAt);
                  const nudged = nudgedAt[m.userId];
                  const decision = decide(m);
                  const canNudge = canContact && decision.allowed && !nudged;
                  const planLabel = deal.planPolicies ? policyFor(deal, m.planId).plan?.label : undefined;
                  const access = memberAccess(m);
                  return (
                    <tr
                      key={m.userId}
                      onClick={() => setDrawerMember(m)}
                      className={cn('gravl-row cursor-pointer border-b border-gravl-line last:border-0', selected.has(m.userId) && 'bg-gravl-lime/[0.08]')}
                    >
                      {canContact && (
                        <td className="px-3 py-3 sm:px-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            aria-label={`Seleccionar a ${m.fullName}`}
                            checked={selected.has(m.userId)}
                            disabled={!canNudge}
                            onChange={() => toggleRow(m.userId)}
                            className="h-4 w-4 accent-[var(--color-gravl-ink)] disabled:opacity-30"
                          />
                        </td>
                      )}
                      <td className={cn('py-3 pr-3', !canContact && 'pl-5')}>
                        <div className="flex items-center gap-3">
                          <span className="hidden sm:block"><Avatar name={m.fullName} size={34} /></span>
                          <div className="min-w-0">
                            <button
                              className="truncate text-left text-[14px] font-semibold text-gravl-text hover:underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDrawerMember(m);
                              }}
                            >
                              {m.fullName}
                            </button>
                            <p className="truncate text-xs text-gravl-text-muted">
                              {m.cancelIntent ? (
                                <span className="font-medium text-gravl-crimson">{cancelIntentLabel[m.cancelIntent]}</span>
                              ) : !access.allowed ? (
                                <span className="font-medium text-gravl-amber">No puede entrar · {denyReasonLabel[access.reasons[0]].toLowerCase()}</span>
                              ) : (
                                <>
                                  {selectedLocationId === 'all' && `${locationName(m.locationId)} · `}
                                  {planLabel ? `Plan ${planLabel}` : `${m.workoutsLast30Days} sesiones en 30 días`}
                                </>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className={cn('tabular-nums hidden whitespace-nowrap px-3 py-3 text-[13px] sm:table-cell', days >= 14 ? 'font-semibold text-gravl-crimson' : days >= 5 ? 'text-gravl-amber' : 'text-gravl-text-secondary')}>
                        {days === 0 ? 'Hoy' : days === 1 ? 'Ayer' : `Hace ${days} d`}
                      </td>
                      <td className="hidden px-3 py-3 sm:table-cell">
                        <div className="flex w-28 items-center gap-2">
                          <span className="flex-1"><ProgressBar value={m.churnRisk} color={riskColor(m.churnRisk)} label={`Riesgo ${m.churnRisk}%`} /></span>
                          <span className="tabular-nums w-9 text-right text-xs font-bold" style={{ color: riskColor(m.churnRisk) }}>{m.churnRisk}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right sm:px-4" onClick={(e) => e.stopPropagation()}>
                        {nudged ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-gravl-emerald">
                            <Check size={13} aria-hidden /> Contactado {fmtRelative(nudged)}
                          </span>
                        ) : canNudge ? (
                          <Button size="sm" variant={decision.channel === 'STAFF' ? 'ink' : 'secondary'} icon={decision.channel === 'STAFF' ? PhoneCall : Send} aria-label={`${decision.channel === 'STAFF' ? 'Derivar' : 'Enviar nudge a'} ${m.fullName}`} onClick={() => setDrawerMember(m)}>
                            <span className="hidden sm:inline">{decision.channel === 'STAFF' ? 'Derivar' : 'Nudge'}</span>
                          </Button>
                        ) : !canContact && decision.allowed ? (
                          <span className="text-xs text-gravl-text-muted">{decision.channel === 'STAFF' ? 'Derivar a la sede' : 'Para contactar'}</span>
                        ) : (
                          <span title={decision.reason} className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-gravl-text-muted">
                            {decision.short !== 'Viene bien' && <Lock size={12} aria-hidden />} {decision.short ?? decision.reason}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col items-center justify-between gap-3 border-t border-gravl-line px-4 py-3 text-xs text-gravl-text-muted sm:flex-row">
          <p className="tabular-nums">
            {filtered.length ? `${fmtInt(currentPage * PAGE_SIZE + 1)}–${fmtInt(Math.min(filtered.length, (currentPage + 1) * PAGE_SIZE))} de ${fmtInt(filtered.length)} socios` : '0 socios'}
          </p>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" aria-label="Página anterior" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>
              <ChevronLeft size={16} />
            </Button>
            <span className="tabular-nums px-2">{currentPage + 1} / {pageCount}</span>
            <Button size="icon" variant="ghost" aria-label="Página siguiente" disabled={currentPage >= pageCount - 1} onClick={() => setPage(currentPage + 1)}>
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      </Card>

      {/* Reglas automáticas: filas, no tarjetas */}
      <Card className="p-5 sm:p-6">
        <CardHeader icon={Zap} title="Automático" subtitle="Nudges que salen solos, siempre respetando la política de cada plan. Medimos cuántos vuelven en 72 h." />
        <ul className="mt-4 divide-y divide-gravl-line">
          {nudgeRules.map((rule) => (
            <li key={rule.id} className="flex items-center gap-4 py-3">
              <div className="min-w-0 flex-1">
                <p className={cn('text-[14px] font-semibold', rule.enabled ? 'text-gravl-text' : 'text-gravl-text-muted')}>{rule.name}</p>
                <p className="text-xs leading-relaxed text-gravl-text-muted">{rule.description}</p>
              </div>
              {rule.recoveryRate > 0 && (
                <span className="hidden shrink-0 text-right sm:block">
                  <span className="tabular-nums block text-[14px] font-bold text-gravl-text">{rule.recoveryRate}%</span>
                  <span className="block text-[11px] text-gravl-text-muted">vuelven en 72 h</span>
                </span>
              )}
              <Toggle
                checked={rule.enabled}
                label={`${rule.enabled ? 'Desactivar' : 'Activar'} ${rule.name}`}
                onChange={() => {
                  if (!canContact) return;
                  toggleNudgeRule(rule.id);
                  addToast(`${rule.name}: ${rule.enabled ? 'pausada' : 'activada'}.`, rule.enabled ? 'warning' : 'success');
                }}
              />
            </li>
          ))}
        </ul>
      </Card>

      <MemberDrawer member={drawerMember} onClose={() => setDrawerMember(null)} />

      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title={`Enviar nudge a ${fmtInt(selectedMembers.length)} socios`}
        description="Cada socio recibe el mensaje personalizado con su nombre, en su horario habitual de entrenamiento."
        footer={
          <>
            <Button variant="ghost" onClick={() => setBulkOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" icon={Send} onClick={sendBulk} disabled={!selectedMembers.length}>
              Programar {fmtInt(selectedMembers.length)} nudges
            </Button>
          </>
        }
      >
        <NudgeComposer templateId={bulkTemplate} onTemplate={setBulkTemplate} member={selectedMembers[0]} />
        <p className="mt-4 text-[11px] text-gravl-text-muted">
          Vista previa con {selectedMembers[0]?.fullName ?? 'el primer socio'}. Frecuencia máxima: 1 nudge cada 7 días por socio.
        </p>
      </Modal>
    </div>
  );
}
