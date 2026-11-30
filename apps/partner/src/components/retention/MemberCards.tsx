'use client';

import React from 'react';
import { locationName, memberWeeklyHistory } from '@gravl/mock-data';
import { cancelIntentLabel, daysSince, denyReasonLabel, fmtRelative, policyFor, type B2BMemberTelemetry } from '@gravl/domain';
import { Avatar, Badge, Button, cn } from '@gravl/ui';
import { Check, Lock, PhoneCall, Send } from 'lucide-react';
import type { RowCtx } from './columns';
import { statusMeta, riskColor } from './memberUi';

/** La situación de un socio en una frase: lo más urgente primero. */
function situation({ m, access }: RowCtx): { tone: 'crimson' | 'amber' | 'emerald' | 'volt' | 'neutral'; label: string } {
  if (m.cancelIntent) return { tone: 'crimson', label: cancelIntentLabel[m.cancelIntent] };
  if (!access.allowed) return { tone: 'amber', label: `No puede entrar · ${denyReasonLabel[access.reasons[0]].toLowerCase()}` };
  const s = statusMeta[m.status];
  return { tone: s.tone as 'crimson' | 'amber' | 'emerald' | 'volt', label: s.label };
}

export default function MemberCards({
  rows, ctx, nudgedAt, canContact, selected, onToggle, onOpen,
}: {
  rows: B2BMemberTelemetry[];
  ctx: (m: B2BMemberTelemetry) => RowCtx;
  nudgedAt: Record<string, string>;
  canContact: boolean;
  selected: Set<string>;
  onToggle: (id: string) => void;
  onOpen: (m: B2BMemberTelemetry) => void;
}) {
  return (
    <ul className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {rows.map((m) => {
        const c = ctx(m);
        const sit = situation(c);
        const nudged = nudgedAt[m.userId];
        const canNudge = canContact && c.decision.allowed && !nudged;
        const staff = c.decision.channel === 'STAFF';
        const history = memberWeeklyHistory(m);
        const maxH = Math.max(m.weeklyTarget, ...history, 1);
        const d = daysSince(m.lastWorkoutAt);
        const plan = policyFor(c.deal, m.planId).plan;
        const isSel = selected.has(m.userId);
        return (
          <li key={m.userId}>
            <article
              onClick={() => onOpen(m)}
              className={cn('gravl-card gravl-card-interactive group relative flex h-full cursor-pointer flex-col p-4', isSel && 'ring-2 ring-gravl-lime')}
            >
              <div className="flex items-start gap-3">
                <Avatar name={m.fullName} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-gravl-text">{m.fullName}</p>
                  <p className="truncate text-xs text-gravl-text-muted">{locationName(m.locationId)}{plan ? ` · ${plan.label}` : ''}</p>
                </div>
                <div className="text-right">
                  <p className="gravl-num text-[26px] leading-none" style={{ color: riskColor(m.churnRisk) }}>{m.churnRisk}%</p>
                  <p className="mt-0.5 text-[10px] text-gravl-text-muted">riesgo</p>
                </div>
              </div>

              <div className="mt-3"><Badge tone={sit.tone}>{sit.label}</Badge></div>

              <div className="mt-4 flex h-9 items-end gap-1" aria-hidden>
                {history.map((v, i) => (
                  <span key={i} className={cn('flex-1 rounded-[3px]', v >= m.weeklyTarget ? 'bg-gravl-lime' : v === 0 ? 'bg-gravl-text/[0.07]' : 'bg-gravl-text/25')} style={{ height: `${Math.max(3, (v / maxH) * 36)}px` }} />
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-gravl-text-muted">
                <span className={cn(d >= 14 ? 'font-semibold text-gravl-crimson' : d >= 5 ? 'text-gravl-amber' : '')}>{d === 0 ? 'Entrenó hoy' : d === 1 ? 'Entrenó ayer' : `Hace ${d} días`}</span>
                {' · '}{m.workoutsThisWeek} de {m.weeklyTarget} esta semana
              </p>

              <div className="min-h-4 flex-1" />
              <div className="flex items-center justify-between gap-2 border-t border-gravl-line pt-3" onClick={(e) => e.stopPropagation()}>
                {nudged ? (
                  <span className="flex items-center gap-1 text-xs font-semibold text-gravl-emerald"><Check size={13} aria-hidden /> Contactado {fmtRelative(nudged)}</span>
                ) : canNudge ? (
                  <>
                    <label className="flex items-center gap-2 text-xs text-gravl-text-muted">
                      <input type="checkbox" checked={isSel} onChange={() => onToggle(m.userId)} className="h-4 w-4 accent-[var(--color-gravl-ink)]" aria-label={`Seleccionar a ${m.fullName}`} />
                      Seleccionar
                    </label>
                    <Button size="sm" variant={staff ? 'ink' : 'secondary'} icon={staff ? PhoneCall : Send} onClick={() => onOpen(m)}>{staff ? 'Derivar' : 'Nudge'}</Button>
                  </>
                ) : (
                  <span title={c.decision.reason} className="flex items-center gap-1 text-xs text-gravl-text-muted">
                    {c.decision.short !== 'Viene bien' && <Lock size={12} aria-hidden />} {c.decision.short ?? c.decision.reason}
                  </span>
                )}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
