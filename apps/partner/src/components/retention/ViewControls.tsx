'use client';

import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { locations, memberAccess } from '@gravl/mock-data';
import { daysSince, type B2BMemberTelemetry, type Deal } from '@gravl/domain';
import { Badge, cn } from '@gravl/ui';
import { Check, Columns3, LayoutGrid, List, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { COLUMNS, COLUMN_PRESETS, type ColumnId } from './columns';

/** Menú desplegable liviano: Esc o click afuera lo cierran. */
function Popover({ trigger, children, align = 'right', width = 300 }: { trigger: (open: boolean) => ReactNode; children: ReactNode; align?: 'left' | 'right'; width?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((o) => !o)}>{trigger(open)}</div>
      {open && (
        <div className={cn('gravl-glass absolute top-full z-40 mt-2 max-h-[70vh] animate-slide-up overflow-y-auto p-3', align === 'right' ? 'right-0' : 'left-0')} style={{ width: `min(${width}px, calc(100vw - 2rem))` }}>
          {children}
        </div>
      )}
    </div>
  );
}

const triggerCls = (active: boolean) =>
  cn(
    'flex h-10 items-center gap-2 rounded-xl border px-3 text-[13px] font-semibold transition-colors duration-200',
    active ? 'border-gravl-text/40 bg-gravl-text/[0.05] text-gravl-text' : 'border-gravl-line text-gravl-text-secondary hover:border-gravl-text/25 hover:text-gravl-text',
  );

// ─── Vista: lista o tarjetas ───────────────────────────────────────
export type ViewMode = 'cards' | 'table';
export function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  return (
    <div role="radiogroup" aria-label="Vista" className="flex h-10 items-center rounded-xl border border-gravl-line p-0.5">
      {([['cards', LayoutGrid, 'Tarjetas'], ['table', List, 'Lista']] as const).map(([v, Icon, label]) => (
        <button
          key={v}
          role="radio"
          aria-checked={value === v}
          aria-label={label}
          title={label}
          onClick={() => onChange(v)}
          className={cn('flex h-full items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] font-semibold transition-colors', value === v ? 'bg-gravl-ink text-white dark:bg-gravl-lime dark:text-gravl-ink' : 'text-gravl-text-muted hover:text-gravl-text')}
        >
          <Icon size={15} aria-hidden /> <span className="hidden md:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}

// ─── Columnas ──────────────────────────────────────────────────────
export function ColumnsMenu({ value, onChange }: { value: ColumnId[]; onChange: (v: ColumnId[]) => void }) {
  const toggle = (id: ColumnId) => onChange(value.includes(id) ? value.filter((c) => c !== id) : COLUMNS.map((c) => c.id).filter((c) => c === id || value.includes(c)));
  const groups = [...new Set(COLUMNS.map((c) => c.group))];
  return (
    <Popover
      width={280}
      trigger={(open) => (
        <button className={triggerCls(open)} aria-label="Elegir columnas">
          <Columns3 size={15} aria-hidden /> <span className="hidden sm:inline">Columnas</span>
          <span className="tabular-nums rounded-md bg-gravl-text/[0.07] px-1.5 text-[11px]">{value.length}</span>
        </button>
      )}
    >
      <p className="gravl-label mb-2">Vistas rápidas</p>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {COLUMN_PRESETS.map((p) => {
          const on = p.columns.length === value.length && p.columns.every((c) => value.includes(c));
          return (
            <button key={p.id} onClick={() => onChange(p.columns)} className={cn('rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors', on ? 'bg-gravl-ink text-white dark:bg-gravl-lime dark:text-gravl-ink' : 'bg-gravl-text/[0.05] text-gravl-text-secondary hover:text-gravl-text')}>
              {p.label}
            </button>
          );
        })}
      </div>
      {groups.map((g) => (
        <div key={g} className="mb-2">
          <p className="gravl-label mb-1">{g}</p>
          {COLUMNS.filter((c) => c.group === g).map((c) => {
            const on = value.includes(c.id);
            return (
              <label key={c.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-[13px] text-gravl-text hover:bg-gravl-text/[0.04]">
                <span className={cn('flex h-4 w-4 items-center justify-center rounded border transition-colors', on ? 'border-gravl-ink bg-gravl-ink text-gravl-lime dark:border-gravl-lime dark:bg-gravl-lime dark:text-gravl-ink' : 'border-gravl-text/30')}>
                  {on && <Check size={11} strokeWidth={3} aria-hidden />}
                </span>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(c.id)} />
                {c.label}
              </label>
            );
          })}
        </div>
      ))}
      <p className="mt-1 text-[11px] text-gravl-text-muted">Socio y Próximo paso siempre se ven. Tu elección queda guardada en este navegador.</p>
    </Popover>
  );
}

// ─── Filtros ───────────────────────────────────────────────────────
export interface MemberFilters {
  sede: string; // 'all' o id
  plans: string[];
  access: 'all' | 'allowed' | 'blocked';
  minRisk: number;
  inactiveDays: 0 | 7 | 14 | 30;
  messaging: 'all' | 'yes' | 'no';
}
export const EMPTY_FILTERS: MemberFilters = { sede: 'all', plans: [], access: 'all', minRisk: 0, inactiveDays: 0, messaging: 'all' };

export function applyFilters(m: B2BMemberTelemetry, f: MemberFilters) {
  if (f.sede !== 'all' && m.locationId !== f.sede) return false;
  if (f.plans.length && !f.plans.includes(m.planId ?? '')) return false;
  if (f.access !== 'all' && memberAccess(m).allowed !== (f.access === 'allowed')) return false;
  if (m.churnRisk < f.minRisk) return false;
  if (f.inactiveDays && daysSince(m.lastWorkoutAt) < f.inactiveDays) return false;
  if (f.messaging !== 'all' && m.consents.includes('PARTNER_MESSAGING') !== (f.messaging === 'yes')) return false;
  return true;
}

/** Filtros activos, en palabras, para mostrarlos como etiquetas que se pueden quitar. */
export function activeFilterChips(f: MemberFilters, deal: Deal): { key: keyof MemberFilters; label: string }[] {
  const out: { key: keyof MemberFilters; label: string }[] = [];
  if (f.sede !== 'all') out.push({ key: 'sede', label: locations.find((l) => l.id === f.sede)?.shortName ?? f.sede });
  if (f.plans.length) out.push({ key: 'plans', label: `Plan ${f.plans.map((p) => deal.planPolicies?.find((x) => x.planId === p)?.label ?? p).join(', ')}` });
  if (f.access !== 'all') out.push({ key: 'access', label: f.access === 'allowed' ? 'Pueden entrar' : 'No pueden entrar' });
  if (f.minRisk) out.push({ key: 'minRisk', label: `Riesgo ≥ ${f.minRisk}%` });
  if (f.inactiveDays) out.push({ key: 'inactiveDays', label: `${f.inactiveDays}+ días sin entrenar` });
  if (f.messaging !== 'all') out.push({ key: 'messaging', label: f.messaging === 'yes' ? 'Aceptan mensajes' : 'Sin permiso de mensajes' });
  return out;
}

function Chips<T extends string | number>({ options, value, onChange }: { options: { v: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={String(o.v)} onClick={() => onChange(o.v)} className={cn('rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors', value === o.v ? 'bg-gravl-ink text-white dark:bg-gravl-lime dark:text-gravl-ink' : 'bg-gravl-text/[0.05] text-gravl-text-secondary hover:text-gravl-text')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function FiltersMenu({ value, onChange, deal, showSede }: { value: MemberFilters; onChange: (v: MemberFilters) => void; deal: Deal; showSede: boolean }) {
  const count = activeFilterChips(value, deal).length;
  const set = <K extends keyof MemberFilters>(k: K, v: MemberFilters[K]) => onChange({ ...value, [k]: v });
  return (
    <Popover
      width={320}
      trigger={(open) => (
        <button className={triggerCls(open || count > 0)} aria-label="Filtros">
          <SlidersHorizontal size={15} aria-hidden /> <span className="hidden sm:inline">Filtros</span>
          {count > 0 && <span className="tabular-nums rounded-md bg-gravl-lime px-1.5 text-[11px] text-gravl-ink">{count}</span>}
        </button>
      )}
    >
      <div className="space-y-4">
        {showSede && (
          <div>
            <p className="gravl-label mb-1.5">Sede</p>
            <select className="gravl-input h-9 py-0 text-[13px]" value={value.sede} onChange={(e) => set('sede', e.target.value)} aria-label="Sede">
              <option value="all">Todas</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.shortName} · {l.tier}</option>)}
            </select>
          </div>
        )}
        {deal.planPolicies && (
          <div>
            <p className="gravl-label mb-1.5">Plan</p>
            <div className="flex flex-wrap gap-1.5">
              {deal.planPolicies.map((p) => {
                const on = value.plans.includes(p.planId);
                return (
                  <button key={p.planId} onClick={() => set('plans', on ? value.plans.filter((x) => x !== p.planId) : [...value.plans, p.planId])} className={cn('rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors', on ? 'bg-gravl-ink text-white dark:bg-gravl-lime dark:text-gravl-ink' : 'bg-gravl-text/[0.05] text-gravl-text-secondary hover:text-gravl-text')}>
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div>
          <p className="gravl-label mb-1.5">Sin entrenar hace</p>
          <Chips options={[{ v: 0 as const, label: 'Cualquiera' }, { v: 7 as const, label: '7+ días' }, { v: 14 as const, label: '14+' }, { v: 30 as const, label: '30+' }]} value={value.inactiveDays} onChange={(v) => set('inactiveDays', v)} />
        </div>
        <div>
          <p className="gravl-label mb-1.5 flex justify-between"><span>Riesgo mínimo</span><span className="tabular-nums text-gravl-text">{value.minRisk}%</span></p>
          <input type="range" min={0} max={90} step={10} value={value.minRisk} onChange={(e) => set('minRisk', Number(e.target.value))} className="w-full accent-[var(--color-gravl-ink)] dark:accent-[var(--color-gravl-lime)]" aria-label="Riesgo mínimo" />
        </div>
        <div>
          <p className="gravl-label mb-1.5">Acceso</p>
          <Chips options={[{ v: 'all' as const, label: 'Todos' }, { v: 'allowed' as const, label: 'Pueden entrar' }, { v: 'blocked' as const, label: 'No pueden' }]} value={value.access} onChange={(v) => set('access', v)} />
        </div>
        <div>
          <p className="gravl-label mb-1.5">Mensajes del gimnasio</p>
          <Chips options={[{ v: 'all' as const, label: 'Todos' }, { v: 'yes' as const, label: 'Aceptan' }, { v: 'no' as const, label: 'No aceptan' }]} value={value.messaging} onChange={(v) => set('messaging', v)} />
        </div>
        {count > 0 && (
          <button onClick={() => onChange(EMPTY_FILTERS)} className="flex items-center gap-1.5 text-xs font-semibold text-gravl-text-secondary hover:text-gravl-text">
            <RotateCcw size={13} aria-hidden /> Limpiar filtros
          </button>
        )}
      </div>
    </Popover>
  );
}

export function FilterChips({ value, onChange, deal }: { value: MemberFilters; onChange: (v: MemberFilters) => void; deal: Deal }) {
  const chips = activeFilterChips(value, deal);
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-gravl-line px-4 py-2.5">
      {chips.map((c) => (
        <button key={c.key} onClick={() => onChange({ ...value, [c.key]: EMPTY_FILTERS[c.key] })} className="group" aria-label={`Quitar filtro ${c.label}`}>
          <Badge tone="neutral" className="gap-1.5 py-1 pl-2 pr-1.5 text-[12px] transition-colors group-hover:bg-gravl-text/10">
            {c.label} <X size={12} aria-hidden />
          </Badge>
        </button>
      ))}
      <button onClick={() => onChange(EMPTY_FILTERS)} className="ml-1 text-xs font-semibold text-gravl-text-muted hover:text-gravl-text">Limpiar</button>
    </div>
  );
}
