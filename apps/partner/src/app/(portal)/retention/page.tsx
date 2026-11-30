'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { locationName, memberAccess, members, nudgeTemplates } from '@gravl/mock-data';
import { inSegment, membersInScope, segmentCount, type MemberSegment } from '@gravl/mock-data';
import { cancelIntentLabel, denyReasonLabel, nudgeDecisionFor, policyFor, type Deal } from '@gravl/domain';
import { useDeal, useRole } from '@/components/layout/useTenant';
import { csvCell } from '@gravl/auth';
import { fmtInt, fmtPct, fmtRelative } from '@gravl/domain';
import { cn, tint } from '@gravl/ui';
import { Avatar, Button, Card, CardHeader, EmptyState, PageHeader, Toggle } from '@gravl/ui';
import { Modal } from '@gravl/ui';
import MemberDrawer from '@/components/retention/MemberDrawer';
import MemberCards from '@/components/retention/MemberCards';
import NudgeComposer from '@/components/retention/NudgeComposer';
import { COLUMNS, DEFAULT_COLUMNS, columnById, type ColumnId, type RowCtx } from '@/components/retention/columns';
import {
  ColumnsMenu, EMPTY_FILTERS, FilterChips, FiltersMenu, ViewToggle, applyFilters, type MemberFilters, type ViewMode,
} from '@/components/retention/ViewControls';
import type { B2BMemberTelemetry } from '@gravl/domain';
import {
  AlertTriangle, ArrowDownUp, Bell, Check, ChevronDown, ChevronUp, Lock, Moon, PhoneCall, ChevronLeft, ChevronRight, Download, Flame, Search, Send,
  UserPlus, Users, Zap, type LucideIcon,
} from 'lucide-react';

const PAGE_SIZE = 24;
const PREFS_KEY = 'gravl-socios-vista';

type SegmentDef = { key: MemberSegment; label: string; icon: LucideIcon; color: string; hint: string; short: string };
const SEG: Record<MemberSegment, SegmentDef> = {
  ALL: { key: 'ALL', label: 'Todos', icon: Users, color: 'var(--color-gravl-text-secondary)', hint: 'Todos los socios con la app vinculada. Arriba, los que conviene contactar hoy.', short: 'Con la app vinculada' },
  ON_FIRE: { key: 'ON_FIRE', label: 'On Fire', icon: Flame, color: 'var(--color-gravl-volt)', hint: '3+ sesiones y racha ≥4 sem.', short: 'Racha de 4+ semanas' },
  ACTIVE: { key: 'ACTIVE', label: 'Activos', icon: Zap, color: 'var(--color-gravl-emerald)', hint: 'Entrenaron en los últimos días', short: 'Entrenaron hace poco' },
  NEEDS_NUDGE: { key: 'NEEDS_NUDGE', label: 'Necesitan nudge', icon: Bell, color: 'var(--color-gravl-amber)', hint: '5–13 días sin entrenar', short: '5 a 13 días sin venir' },
  AT_RISK: { key: 'AT_RISK', label: 'En riesgo', icon: AlertTriangle, color: 'var(--color-gravl-crimson)', hint: '14+ días sin entrenar', short: '14+ días sin venir' },
  CANCEL_INTENT: { key: 'CANCEL_INTENT', label: 'Intención de baja', icon: PhoneCall, color: 'var(--color-gravl-crimson)', hint: 'Baja, débito rechazado o congelamiento', short: 'Baja, débito o congelar' },
  DORMANT: { key: 'DORMANT', label: 'Protegidos', icon: Moon, color: 'var(--color-gravl-cyan)', hint: 'Pagan abono fijo y no vienen. Por acuerdo no se contactan: recordarles que pagan dispara la baja.', short: 'Abono fijo: no se tocan' },
  NEW_JOINERS: { key: 'NEW_JOINERS', label: 'Altas < 5 sesiones', icon: UserPlus, color: 'var(--color-gravl-cyan)', hint: 'Primer mes bajo el hito', short: 'Primer mes flojo' },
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
  // El Strength Score solo sale si el socio compartió su rendimiento.
  const lines = rows.map((m) =>
    [m.userId, m.fullName, locationName(m.locationId), m.status, m.churnRisk, m.lastWorkoutAt.slice(0, 10), m.workoutsLast30Days, m.currentStreakWeeks,
      ...(m.consents.includes('PERFORMANCE') ? [m.strengthScore, m.strengthScoreDelta30d] : ['', ''])]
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
  const [segment, setSegment] = useState<MemberSegment>('ALL');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey | ColumnId>('action');
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [drawerMember, setDrawerMember] = useState<B2BMemberTelemetry | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkTemplate, setBulkTemplate] = useState(nudgeTemplates[0].id);
  const [view, setView] = useState<ViewMode>('cards');
  const [columns, setColumns] = useState<ColumnId[]>(DEFAULT_COLUMNS);
  const [filters, setFilters] = useState<MemberFilters>(EMPTY_FILTERS);

  // Vista y columnas: preferencia de cada persona, guardada en su navegador.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as { view?: ViewMode; columns?: ColumnId[] } | null;
      const valid = saved?.columns?.filter((c) => COLUMNS.some((x) => x.id === c));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved?.view === 'cards' || saved?.view === 'table') setView(saved.view);
      if (valid?.length) setColumns(valid);
    } catch {
      /* preferencia inválida: valores por defecto */
    }
  }, []);
  const savePrefs = (next: { view?: ViewMode; columns?: ColumnId[] }) => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ view, columns, ...next }));
    } catch {
      /* sin almacenamiento */
    }
  };

  const ctx = React.useCallback(
    (m: B2BMemberTelemetry): RowCtx => ({ m, deal, decision: nudgeDecisionFor(m, deal, { lastNudgedAt: nudgedAt[m.userId] }), access: memberAccess(m) }),
    [deal, nudgedAt],
  );

  const scoped = useMemo(() => membersInScope(selectedLocationId), [selectedLocationId]);
  const total = scoped.length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = scoped.filter((m) => inSegment(m, segment, deal) && applyFilters(m, filters) && (!q || m.fullName.toLowerCase().includes(q)));
    const actionable = (m: B2BMemberTelemetry) => (nudgeDecisionFor(m, deal, { lastNudgedAt: nudgedAt[m.userId] }).allowed && !nudgedAt[m.userId] ? 1 : 0);
    const base: Record<SortKey, (a: B2BMemberTelemetry, b: B2BMemberTelemetry) => number> = {
      action: (a, b) => actionable(b) - actionable(a) || b.churnRisk - a.churnRisk,
      risk: (a, b) => b.churnRisk - a.churnRisk,
      lastWorkout: (a, b) => a.lastWorkoutAt.localeCompare(b.lastWorkoutAt),
      name: (a, b) => a.fullName.localeCompare(b.fullName, 'es'),
    };
    const fn = (base as Record<string, typeof base.risk>)[sort] ?? COLUMNS.find((c) => c.id === sort)?.sort ?? base.action;
    return [...list].sort((a, b) => fn(a, b) * sortDir);
  }, [scoped, segment, query, sort, sortDir, deal, filters, nudgedAt]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const rows = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const selectedMembers = filtered.filter((m) => selected.has(m.userId));
  const isContactable = (m: B2BMemberTelemetry) => canContact && ctx(m).decision.allowed && !nudgedAt[m.userId];
  const pageNudgeable = rows.filter(isContactable);
  const allPageSelected = pageNudgeable.length > 0 && pageNudgeable.every((m) => selected.has(m.userId));
  const nudgeableInSegment = filtered.filter(isContactable);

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

  const sortBy = (key: SortKey | ColumnId) => {
    if (sort === key) setSortDir((d) => (d === 1 ? -1 : 1));
    else {
      setSort(key);
      setSortDir(1);
    }
    setPage(0);
  };

  const sendBulk = () => {
    const ids = selectedMembers.map((m) => m.userId);
    markNudged(ids);
    setSelected(new Set());
    setBulkOpen(false);
    addToast(`${fmtInt(ids.length)} nudges programados en el horario habitual de cada socio.`, 'success');
  };

  const shownColumns = columns.filter((c) => c !== 'sede' || selectedLocationId === 'all').map(columnById);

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

      {/* Segmentos: la situación de los socios, en tarjetas */}
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 md:grid md:grid-cols-4 md:overflow-visible md:pb-0 xl:grid-cols-[repeat(var(--n),minmax(0,1fr))]" style={{ '--n': segments.length } as React.CSSProperties} role="tablist" aria-label="Segmentos de socios">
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
              title={s.hint}
              className={cn('gravl-card gravl-card-interactive relative w-[150px] shrink-0 overflow-hidden p-4 text-left md:w-auto', active && 'ring-1')}
              style={active ? { borderColor: tint(s.color, 45), boxShadow: `0 0 0 1px ${tint(s.color, 30)}, 0 14px 30px -14px ${tint(s.color, 35)}` } : undefined}
            >
              {active && <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: s.color }} aria-hidden />}
              <span className="flex items-start gap-1.5 text-[11px] font-bold uppercase leading-tight tracking-wide" style={{ color: s.color }}>
                <Icon size={13} className="mt-px shrink-0" aria-hidden /> {s.label}
              </span>
              <span className="gravl-num mt-2 block text-[32px] text-gravl-text">{fmtInt(count)}</span>
              <span className="mt-0.5 block text-[11px] leading-snug text-gravl-text-muted">
                {s.key !== 'ALL' && <span className="tabular-nums font-semibold text-gravl-text-secondary">{fmtPct((count / Math.max(1, total)) * 100)} · </span>}
                {s.short}
              </span>
            </button>
          );
        })}
      </div>

      {/* Lista */}
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-gravl-line p-4">
          <label className="relative min-w-[180px] flex-1">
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
              className="gravl-input h-10 pl-9"
            />
          </label>
          <label className="relative flex h-10 items-center gap-2 rounded-xl border border-gravl-line pl-3 pr-2 text-[13px] text-gravl-text-secondary hover:border-gravl-text/25">
            <ArrowDownUp size={14} aria-hidden />
            <span className="sr-only">Ordenar por</span>
            <select
              value={sortOptions.some((o) => o.value === sort) ? sort : ''}
              onChange={(e) => sortBy(e.target.value as SortKey)}
              className="appearance-none bg-transparent pr-1 text-[13px] font-semibold text-gravl-text focus:outline-none"
            >
              {!sortOptions.some((o) => o.value === sort) && <option value="">{columnById(sort as ColumnId)?.label}</option>}
              {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <FiltersMenu value={filters} onChange={(f) => { setFilters(f); setPage(0); }} deal={deal} showSede={selectedLocationId === 'all'} />
          {view === 'table' && <ColumnsMenu value={columns} onChange={(c) => { setColumns(c); savePrefs({ columns: c }); }} />}
          <ViewToggle value={view} onChange={(v) => { setView(v); savePrefs({ view: v }); }} />
          {canContact && nudgeableInSegment.length > 0 && selected.size === 0 && (
            <Button
              variant="primary"
              icon={Send}
              className="h-10"
              onClick={() => {
                setSelected(new Set(nudgeableInSegment.map((m) => m.userId)));
                setBulkOpen(true);
              }}
            >
              Contactar a {fmtInt(nudgeableInSegment.length)}
            </Button>
          )}
        </div>

        <FilterChips value={filters} onChange={(f) => { setFilters(f); setPage(0); }} deal={deal} />

        {selected.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gravl-line bg-gravl-lime/[0.12] px-4 py-2.5">
            <p className="text-xs font-semibold text-gravl-text">
              <span className="tabular-nums">{fmtInt(selected.size)}</span> seleccionados
              {view === 'table' && pageNudgeable.length > 0 && !allPageSelected && (
                <button className="ml-3 underline-offset-2 hover:underline" onClick={() => setSelected((p) => new Set([...p, ...pageNudgeable.map((m) => m.userId)]))}>Sumar los de esta página</button>
              )}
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
            title="No hay socios con estos filtros"
            description={query ? `Nada coincide con “${query}”. Probá con otro nombre, segmento o filtro.` : 'Cambiá de segmento, de sede o quitá algún filtro.'}
          />
        ) : view === 'cards' ? (
          <MemberCards rows={rows} ctx={ctx} nudgedAt={nudgedAt} canContact={canContact} selected={selected} onToggle={toggleRow} onOpen={setDrawerMember} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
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
                  <SortTh label="Socio" active={sort === 'name'} dir={sortDir} onClick={() => sortBy('name')} className={cn('pr-3', !canContact && 'pl-5')} />
                  {shownColumns.map((c) => (
                    <SortTh key={c.id} label={c.label} active={sort === c.id} dir={sortDir} onClick={c.sort ? () => sortBy(c.id) : undefined} className="px-3" />
                  ))}
                  <th scope="col" className="gravl-label px-3 py-3 text-right sm:px-4">Próximo paso</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => {
                  const c = ctx(m);
                  const nudged = nudgedAt[m.userId];
                  const canNudge = canContact && c.decision.allowed && !nudged;
                  const plan = policyFor(deal, m.planId).plan;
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
                            <p className="truncate text-[14px] font-semibold text-gravl-text">{m.fullName}</p>
                            <p className="truncate text-xs text-gravl-text-muted">
                              {m.cancelIntent && !columns.includes('intent') ? (
                                <span className="font-medium text-gravl-crimson">{cancelIntentLabel[m.cancelIntent]}</span>
                              ) : !c.access.allowed && !columns.includes('access') ? (
                                <span className="font-medium text-gravl-amber">No puede entrar · {denyReasonLabel[c.access.reasons[0]].toLowerCase()}</span>
                              ) : (
                                <>
                                  {selectedLocationId === 'all' && !columns.includes('sede') && `${locationName(m.locationId)} · `}
                                  {plan && !columns.includes('plan') ? `Plan ${plan.label}` : `Socio ${m.externalMemberId}`}
                                </>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>
                      {shownColumns.map((col) => (
                        <td key={col.id} className="px-3 py-3">{col.render(c)}</td>
                      ))}
                      <td className="px-3 py-3 text-right sm:px-4" onClick={(e) => e.stopPropagation()}>
                        {nudged ? (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-gravl-emerald">
                            <Check size={13} aria-hidden /> Contactado {fmtRelative(nudged)}
                          </span>
                        ) : canNudge ? (
                          <Button size="sm" variant={c.decision.channel === 'STAFF' ? 'ink' : 'secondary'} icon={c.decision.channel === 'STAFF' ? PhoneCall : Send} aria-label={`${c.decision.channel === 'STAFF' ? 'Derivar' : 'Enviar nudge a'} ${m.fullName}`} onClick={() => setDrawerMember(m)}>
                            <span className="hidden sm:inline">{c.decision.channel === 'STAFF' ? 'Derivar' : 'Nudge'}</span>
                          </Button>
                        ) : !canContact && c.decision.allowed ? (
                          <span className="text-xs text-gravl-text-muted">{c.decision.channel === 'STAFF' ? 'Derivar a la sede' : 'Para contactar'}</span>
                        ) : (
                          <span title={c.decision.reason} className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-gravl-text-muted">
                            {c.decision.short !== 'Viene bien' && <Lock size={12} aria-hidden />} {c.decision.short ?? c.decision.reason}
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

      {/* Reglas automáticas */}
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
            <Button variant="ghost" onClick={() => setBulkOpen(false)}>Cancelar</Button>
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

/** Encabezado de columna que ordena al tocarlo (si la columna se puede ordenar). */
function SortTh({ label, active, dir, onClick, className }: { label: string; active: boolean; dir: 1 | -1; onClick?: () => void; className?: string }) {
  return (
    <th scope="col" className={cn('py-3', className)} aria-sort={active ? (dir === 1 ? 'ascending' : 'descending') : undefined}>
      {onClick ? (
        <button onClick={onClick} className={cn('gravl-label inline-flex items-center gap-1 whitespace-nowrap hover:text-gravl-text', active && 'text-gravl-text')}>
          {label}
          {active && (dir === 1 ? <ChevronDown size={12} aria-hidden /> : <ChevronUp size={12} aria-hidden />)}
        </button>
      ) : (
        <span className="gravl-label whitespace-nowrap">{label}</span>
      )}
    </th>
  );
}
