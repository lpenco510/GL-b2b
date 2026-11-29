'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { churnFactors, locationName, memberAccess, memberWeeklyHistory, nudgeTemplates } from '@gravl/mock-data';
import {
  NEVER_SHARED, cancelIntentLabel, consentLabel, daysSince, denyReasonLabel, fmtDate, fmtRelative, medicalStatusLabel, nudgeDecisionFor, policyFor,
  type B2BMemberTelemetry, type ConsentScope,
} from '@gravl/domain';
import { Avatar, Badge, Button, Drawer, cn } from '@gravl/ui';
import { useDeal, useRole } from '@/components/layout/useTenant';
import NudgeComposer from './NudgeComposer';
import { riskColor } from './memberUi';
import { Check, ChevronDown, Lock, PhoneCall, Send, ShieldCheck, ShieldX, X } from 'lucide-react';

const weightTone = { alto: 'crimson', medio: 'amber', bajo: 'emerald' } as const;

/**
 * Ficha del socio. Responde tres preguntas, en este orden:
 *   1. ¿Qué hago con este socio? (y por qué sí o por qué no)
 *   2. ¿Por qué está en riesgo?
 *   3. ¿Cómo viene entrenando?
 * El resto (vínculo, consentimientos) queda plegado.
 */
export default function MemberDrawer({ member, onClose }: { member: B2BMemberTelemetry | null; onClose: () => void }) {
  const { nudgedAt, markNudged, addToast } = useApp();
  const [templateId, setTemplateId] = useState(nudgeTemplates[0].id);
  const deal = useDeal();
  const canContact = useRole().can('members.contact');

  const m = member;
  const days = m ? daysSince(m.lastWorkoutAt) : 0;
  const history = m ? memberWeeklyHistory(m) : [];
  const maxH = Math.max(m?.weeklyTarget ?? 4, ...history, 1);
  const nudged = m ? nudgedAt[m.userId] : undefined;
  const decision = m ? nudgeDecisionFor(m, deal, { lastNudgedAt: nudged }) : undefined;
  const plan = m ? policyFor(deal, m.planId).plan : undefined;
  const staff = decision?.channel === 'STAFF';
  const access = m ? memberAccess(m) : undefined;
  const performance = m?.consents.includes('PERFORMANCE');

  const act = () => {
    if (!m) return;
    markNudged([m.userId]);
    addToast(staff ? `${m.fullName} derivado a la sede con oferta de retención.` : `Nudge enviado a ${m.fullName} con la marca de tu gimnasio.`, 'success');
  };

  return (
    <Drawer
      open={!!m}
      onClose={onClose}
      width={480}
      title={
        m && (
          <span className="flex items-center gap-3">
            <Avatar name={m.fullName} size={44} />
            <span className="min-w-0">
              <span className="block truncate text-lg tracking-[-0.02em]">{m.fullName}</span>
              <span className="mt-0.5 block truncate text-xs font-medium text-gravl-text-muted">
                {locationName(m.locationId)}{plan ? ` · Plan ${plan.label}` : ''} · desde {fmtDate(m.joinedAt)}
              </span>
            </span>
          </span>
        )
      }
      footer={
        m && canContact && decision?.allowed && !nudged ? (
          <Button variant="primary" icon={staff ? PhoneCall : Send} className="w-full justify-center" onClick={act}>
            {staff ? 'Derivar a la sede' : `Enviar nudge a ${m.fullName.split(' ')[0]}`}
          </Button>
        ) : undefined
      }
    >
      {m && decision && access && (
        <div className="space-y-6">
          {/* 1 · Qué hacer */}
          <section aria-label="Qué hacer" className="rounded-2xl border border-gravl-line bg-gravl-card p-4">
            <p className="gravl-label">Qué hacer</p>
            {nudged ? (
              <p className="mt-2 flex items-start gap-2 text-[14px] font-semibold text-gravl-emerald">
                <Check size={16} className="mt-0.5 shrink-0" aria-hidden /> Contactado {fmtRelative(nudged)}. Medimos si vuelve en 72 h.
              </p>
            ) : decision.allowed ? (
              <p className="mt-2 text-[14px] leading-relaxed text-gravl-text">
                {staff ? (
                  <><strong>Derivar a la sede</strong> con una oferta (congelar o bajar de plan) antes de que se dé de baja.</>
                ) : (
                  <><strong>Enviar un nudge</strong> con una sesión corta armada para su sede.</>
                )}
              </p>
            ) : (
              <p className="mt-2 flex items-start gap-2 text-[14px] leading-relaxed text-gravl-text-secondary">
                <Lock size={15} className="mt-0.5 shrink-0 text-gravl-text-muted" aria-hidden /> No contactar: {decision.reason.charAt(0).toLowerCase() + decision.reason.slice(1)}.
              </p>
            )}
            {m.cancelIntent && (
              <p className="mt-3 flex items-center gap-2 text-[13px] text-gravl-text-secondary">
                <Badge tone="crimson">Intención de baja</Badge> {cancelIntentLabel[m.cancelIntent]}
              </p>
            )}
            {plan && <p className="mt-3 border-t border-gravl-line pt-3 text-xs leading-relaxed text-gravl-text-muted">Plan {plan.label}: {plan.rationale}</p>}
          </section>

          {/* 2 · Riesgo */}
          <section aria-label="Riesgo de baja">
            <div className="flex items-baseline justify-between">
              <p className="gravl-label">Riesgo de baja · 30 días</p>
              <p className="gravl-num text-[30px]" style={{ color: riskColor(m.churnRisk) }}>{m.churnRisk}%</p>
            </div>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {churnFactors(m, days).map((f) => (
                <li key={f.label}><Badge tone={weightTone[f.weight]}>{f.label}</Badge></li>
              ))}
            </ul>
          </section>

          {/* 3 · Actividad */}
          <section aria-label="Actividad">
            <p className="gravl-label">Entrenamiento · últimas 8 semanas</p>
            <div className="mt-3 flex h-20 items-end gap-1.5" role="img" aria-label={`Sesiones por semana: ${history.join(', ')}. Objetivo ${m.weeklyTarget}.`}>
              {history.map((v, i) => (
                <div key={i} className="group flex flex-1 flex-col items-center gap-1">
                  <span className="tabular-nums text-[10px] text-gravl-text-muted opacity-0 transition-opacity group-hover:opacity-100">{v}</span>
                  <div
                    className={cn(
                      'gravl-rise w-full rounded-[5px]',
                      v >= m.weeklyTarget ? 'bg-gravl-lime' : v === 0 ? 'bg-gravl-text/[0.08]' : 'bg-gravl-text/25',
                    )}
                    style={{ height: `${Math.max(4, (v / maxH) * 56)}px`, animationDelay: `${i * 30}ms` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-gravl-text-muted"><span>hace 8 sem.</span><span>esta semana</span></div>
            <dl className="mt-4 grid grid-cols-3 divide-x divide-gravl-line rounded-xl border border-gravl-line">
              {[
                { l: 'Última sesión', v: days === 0 ? 'Hoy' : days === 1 ? 'Ayer' : `Hace ${days} d` },
                { l: 'Esta semana', v: `${m.workoutsThisWeek} de ${m.weeklyTarget}` },
                { l: 'Racha', v: m.currentStreakWeeks ? `${m.currentStreakWeeks} sem.` : '—' },
              ].map((s) => (
                <div key={s.l} className="px-3 py-2.5">
                  <dt className="text-[11px] text-gravl-text-muted">{s.l}</dt>
                  <dd className="tabular-nums mt-0.5 text-[14px] font-semibold text-gravl-text">{s.v}</dd>
                </div>
              ))}
            </dl>
            {performance && (
              <p className="mt-2 text-xs text-gravl-text-muted">
                Strength Score <span className="tabular-nums font-semibold text-gravl-text">{m.strengthScore}</span>{' '}
                <span className={m.strengthScoreDelta30d > 0 ? 'text-gravl-emerald' : m.strengthScoreDelta30d < 0 ? 'text-gravl-crimson' : 'text-gravl-text-muted'}>
                  ({m.strengthScoreDelta30d === 0 ? 'sin cambios' : `${m.strengthScoreDelta30d > 0 ? '+' : ''}${m.strengthScoreDelta30d}`} en 30 días)
                </span>
              </p>
            )}
          </section>

          {/* Acceso */}
          <section aria-label="Acceso" className={cn('flex items-start gap-3 rounded-xl px-3 py-2.5', access.allowed ? 'bg-gravl-emerald/[0.07]' : 'bg-gravl-crimson/[0.07]')}>
            {access.allowed ? <ShieldCheck size={16} className="mt-0.5 shrink-0 text-gravl-emerald" aria-hidden /> : <ShieldX size={16} className="mt-0.5 shrink-0 text-gravl-crimson" aria-hidden />}
            <p className="text-[13px] text-gravl-text-secondary">
              <span className={cn('font-semibold', access.allowed ? 'text-gravl-emerald' : 'text-gravl-crimson')}>{access.allowed ? 'Puede entrar' : 'No puede entrar'}</span>
              {' · '}Apto {medicalStatusLabel[m.medical.status].toLowerCase()}{m.medical.expiresAt ? ` (${fmtDate(m.medical.expiresAt)})` : ''}
              {access.reasons.length > 0 && ` · ${access.reasons.map((r) => denyReasonLabel[r]).join(', ')}`}
            </p>
          </section>

          {canContact && !nudged && decision.allowed && !staff && (
            <section aria-label="Mensaje">
              <p className="gravl-label mb-3">Mensaje</p>
              <NudgeComposer templateId={templateId} onTemplate={setTemplateId} member={m} />
            </section>
          )}

          {/* Plegado: vínculo y consentimiento */}
          <details className="group rounded-xl border border-gravl-line">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[13px] font-semibold text-gravl-text-secondary hover:text-gravl-text">
              Datos y consentimiento
              <ChevronDown size={15} className="transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="space-y-3 border-t border-gravl-line px-4 py-3">
              <dl className="grid grid-cols-2 gap-2 text-xs">
                <div><dt className="text-gravl-text-muted">Cuenta GRAVL</dt><dd className="font-mono text-gravl-text">{m.gravlUserId}</dd></div>
                <div><dt className="text-gravl-text-muted">Nº de socio</dt><dd className="font-mono text-gravl-text">{m.externalMemberId}</dd></div>
              </dl>
              <ul className="space-y-1">
                {(Object.keys(consentLabel) as ConsentScope[]).map((c) => {
                  const ok = m.consents.includes(c);
                  return (
                    <li key={c} className="flex items-center gap-2 text-xs">
                      {ok ? <Check size={12} className="text-gravl-emerald" aria-hidden /> : <X size={12} className="text-gravl-text-muted" aria-hidden />}
                      <span className={ok ? 'text-gravl-text-secondary' : 'text-gravl-text-muted line-through'}>{consentLabel[c]}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="text-[11px] leading-relaxed text-gravl-text-muted">
                La cuenta es del socio. Nunca se comparte: {NEVER_SHARED.join(', ').toLowerCase()}. Si se da de baja del gimnasio, el vínculo se corta y su historial sigue siendo suyo.
              </p>
            </div>
          </details>
        </div>
      )}
    </Drawer>
  );
}
