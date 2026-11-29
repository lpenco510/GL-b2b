'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { useBranding, useModules, useRole } from '@/components/layout/useTenant';
import MemberLookup from '@/components/access/MemberLookup';
import { accessLog, accessStats, locationName } from '@gravl/mock-data';
import { DAY_MS, REFERENCE_NOW, denyReasonLabel, fmtDate, fmtInt, fmtRelative, medicalStatusLabel, type DenyReason } from '@gravl/domain';
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, KpiTile, PageHeader, Segmented, cn, type Tone } from '@gravl/ui';
import { ArrowRight, BellRing, Check, DoorOpen, FileWarning, ScanLine, ShieldCheck, ShieldX } from 'lucide-react';

const reasonTone: Record<DenyReason, Tone> = {
  APTO_VENCIDO: 'crimson',
  APTO_FALTANTE: 'crimson',
  CUOTA_IMPAGA: 'amber',
  MEMBRESIA_CONGELADA: 'neutral',
  PLAN_NO_INCLUYE_SEDE: 'violet',
};

type Filter = 'ALL' | 'APTO' | 'CUOTA' | 'PLAN';

export default function AccessPage() {
  const { selectedLocationId, addToast } = useApp();
  const brand = useBranding();
  const { can, locationId: roleSede, role } = useRole();
  const { config } = useModules();
  const canContact = can('members.contact');
  const nativeAccess = config.ACCESS === 'GRAVL';
  const steps = nativeAccess
    ? [
        { n: 1, t: 'Cargás el apto', d: 'Estado y vencimiento del apto de cada socio. El certificado queda en tu archivo, no en GRAVL.' },
        { n: 2, t: 'GRAVL decide', d: 'Apto vigente + cuota al día + plan válido para esa sede. Con el motivo exacto si no.' },
        { n: 3, t: 'El socio muestra su QR', d: 'El carnet vive en la app GRAVL. Recepción lo valida con una tablet o un lector.' },
      ]
    : [
        { n: 1, t: 'Tu sistema informa', d: 'Apto médico (vigencia), estado de la cuota y plan de cada socio.' },
        { n: 2, t: 'GRAVL decide', d: 'Apto vigente + cuota al día + plan válido para esa sede. Con el motivo exacto si no.' },
        { n: 3, t: 'El carnet abre (o explica)', d: `El QR sigue siendo el del carnet de ${brand.name}. Si rechaza, el socio ve por qué en la app.` },
      ];
  const [filter, setFilter] = useState<Filter>('ALL');
  const [reminded, setReminded] = useState<Set<string>>(new Set());
  const stats = useMemo(() => accessStats(selectedLocationId), [selectedLocationId]);
  const log = useMemo(() => accessLog(selectedLocationId).slice(0, 40), [selectedLocationId]);
  const enabledPct = stats.total ? (stats.enabled / stats.total) * 100 : 0;

  const blocked = stats.blocked.filter(({ d }) =>
    filter === 'ALL' ? true
      : filter === 'APTO' ? d.reasons.some((r) => r.startsWith('APTO'))
      : filter === 'CUOTA' ? d.reasons.some((r) => r === 'CUOTA_IMPAGA' || r === 'MEMBRESIA_CONGELADA')
      : d.reasons.includes('PLAN_NO_INCLUYE_SEDE'),
  );
  const denied = stats.deniedToday;
  const denyBreakdown = (Object.keys(denyReasonLabel) as DenyReason[])
    .map((r) => ({ r, n: denied.filter((e) => e.decision.reasons.includes(r)).length }))
    .filter((x) => x.n > 0);

  const remind = (ids: string[], what: string) => {
    setReminded((prev) => new Set([...prev, ...ids]));
    addToast(`${fmtInt(ids.length)} ${what} enviados desde la app, con la marca del gimnasio.`, 'success');
  };
  const pendingExpiring = stats.expiringSoon.filter((m) => !reminded.has(m.userId));

  return (
    <div className="gravl-stagger space-y-6">
      <PageHeader
        eyebrow="Operación"
        title={<>Accesos & apto<span className="text-gravl-text-muted">.</span></>}
        description={nativeAccess ? 'Quién puede entrar hoy y, si no puede, por qué. El apto y la cuota se cargan en GRAVL y el carnet QR vive en la app.' : 'Quién puede pasar el molinete hoy y, si no puede, por qué. El apto y la cuota los informa tu sistema; GRAVL decide la habilitación y se la devuelve al carnet.'}
      />

      {role === 'RECEPCION' && (
        <Suspense fallback={null}>
          <MemberLookup sedeId={roleSede} />
        </Suspense>
      )}

      {/* Cómo funciona */}
      {role !== 'RECEPCION' && (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {steps.map((s) => (
          <div key={s.n} className="flex gap-3 rounded-[var(--radius-gravl)] border border-dashed border-gravl-line p-4">
            <span className="gravl-num mt-0.5 text-[28px] text-gravl-text-muted">{s.n}</span>
            <div>
              <p className="text-[14px] font-semibold text-gravl-text">{s.t}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-gravl-text-muted">{s.d}</p>
            </div>
          </div>
        ))}
      </div>
      )}

      {role !== 'RECEPCION' && (
        <Suspense fallback={null}>
          <MemberLookup sedeId={roleSede} />
        </Suspense>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile label="Habilitados para entrar" value={Math.round(enabledPct)} unit="%" delta={`${fmtInt(stats.enabled)} de ${fmtInt(stats.total)} socios`} deltaDirection="none" source={nativeAccess ? 'GRAVL · apto y cuota' : 'ERP · apto y cuota'} emphasis />
        <KpiTile label="Ingresos hoy" value={stats.entriesToday} delta={stats.extraChargeToday ? `${stats.extraChargeToday} con cargo adicional (Flex)` : 'sin cargos adicionales'} deltaDirection="none" icon={DoorOpen} source="molinetes / carnet" />
        <KpiTile label="Rechazos hoy" value={denied.length} delta={denyBreakdown.map((x) => `${x.n} ${denyReasonLabel[x.r].toLowerCase()}`).slice(0, 2).join(' · ') || 'ninguno'} deltaDirection="none" icon={ShieldX} color="var(--color-gravl-crimson)" />
        <KpiTile label="Aptos por vencer · 30 días" value={stats.expiringSoon.length} delta={`${fmtInt(stats.expired.length)} vencidos · ${fmtInt(stats.missing.length)} sin apto`} deltaDirection="none" icon={FileWarning} color="var(--color-gravl-amber)" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Molinete en vivo */}
        <Card className="flex flex-col p-5 sm:p-6 xl:col-span-5">
          <CardHeader icon={ScanLine} title="Molinete hoy" subtitle="Últimas pasadas del carnet, con la decisión de GRAVL." />
          <ul className="mt-4 max-h-[460px] flex-1 space-y-1.5 overflow-y-auto pr-1">
            {log.map((e) => (
              <li key={e.id} className="gravl-row flex items-center gap-3 rounded-lg px-2 py-2">
                <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full', e.decision.allowed ? 'bg-gravl-emerald/12 text-gravl-emerald' : 'bg-gravl-crimson/12 text-gravl-crimson')}>
                  {e.decision.allowed ? <Check size={14} aria-hidden /> : <ShieldX size={14} aria-hidden />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-gravl-text">{e.memberName}</p>
                  <p className="truncate text-xs text-gravl-text-muted">
                    {locationName(e.locationId)} · {fmtRelative(e.at)}
                    {e.decision.extraCharge && ' · cargo adicional'}
                  </p>
                </div>
                {!e.decision.allowed && <Badge tone={reasonTone[e.decision.reasons[0]]}>{denyReasonLabel[e.decision.reasons[0]]}</Badge>}
              </li>
            ))}
          </ul>
        </Card>

        {/* Aptos por vencer */}
        <Card className="flex flex-col p-5 sm:p-6 xl:col-span-7">
          <CardHeader
            icon={BellRing}
            title="Aptos que vencen en 30 días"
            subtitle="Un recordatorio a tiempo evita que el socio se entere en el molinete."
            action={
              !canContact ? undefined : pendingExpiring.length > 0 ? (
                <Button size="sm" variant="primary" onClick={() => remind(pendingExpiring.map((m) => m.userId), 'recordatorios de apto')}>
                  Recordar a {fmtInt(pendingExpiring.length)}
                </Button>
              ) : (
                <Badge tone="emerald" icon={Check}>Recordatorios enviados</Badge>
              )
            }
          />
          <div className="mt-4 -mx-2 max-h-[420px] overflow-auto">
            <table className="w-full min-w-[520px] text-[13px]">
              <caption className="sr-only">Socios con apto por vencer</caption>
              <thead>
                <tr className="text-left">
                  <th scope="col" className="gravl-label px-2 pb-2">Socio</th>
                  <th scope="col" className="gravl-label px-2 pb-2">Sede</th>
                  <th scope="col" className="gravl-label px-2 pb-2">Vence</th>
                  <th scope="col" className="gravl-label px-2 pb-2 text-right">Recordatorio</th>
                </tr>
              </thead>
              <tbody>
                {[...stats.expiringSoon]
                  .sort((a, b) => (a.medical.expiresAt ?? '').localeCompare(b.medical.expiresAt ?? ''))
                  .slice(0, 30)
                  .map((m) => {
                    const days = m.medical.expiresAt ? Math.max(0, Math.ceil((new Date(m.medical.expiresAt).getTime() - REFERENCE_NOW.getTime()) / DAY_MS)) : 0;
                    return (
                      <tr key={m.userId} className="gravl-row border-t border-gravl-line">
                        <td className="px-2 py-2.5">
                          <span className="flex items-center gap-2">
                            <Avatar name={m.fullName} size={26} />
                            <span className="font-semibold text-gravl-text">{m.fullName}</span>
                          </span>
                        </td>
                        <td className="px-2 py-2.5 text-gravl-text-secondary">{locationName(m.locationId)}</td>
                        <td className="px-2 py-2.5 text-gravl-text-secondary">{m.medical.expiresAt ? fmtDate(m.medical.expiresAt) : '—'}{days > 0 && <span className="ml-1 text-xs text-gravl-text-muted">· {days} d</span>}</td>
                        <td className="px-2 py-2.5 text-right">
                          {!canContact ? (
                            <span className="text-xs text-gravl-text-muted">—</span>
                          ) : reminded.has(m.userId) ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-gravl-emerald"><Check size={13} aria-hidden /> Enviado</span>
                          ) : (
                            <Button size="sm" variant="ghost" onClick={() => remind([m.userId], 'recordatorio')}>Recordar</Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* No pueden entrar */}
      <Card>
        <div className="flex flex-col gap-3 border-b border-gravl-line p-5 md:flex-row md:items-center md:justify-between">
          <CardHeader icon={ShieldX} title={`No pueden entrar hoy · ${fmtInt(stats.blocked.length)}`} subtitle="Socios con GRAVL que el molinete rechazaría en su sede." />
          <Segmented<Filter>
            label="Motivo"
            size="sm"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'ALL', label: 'Todos' },
              { value: 'APTO', label: 'Apto' },
              { value: 'CUOTA', label: 'Cuota' },
              { value: 'PLAN', label: 'Plan' },
            ]}
          />
        </div>
        {blocked.length === 0 ? (
          <EmptyState icon={ShieldCheck} title="Nadie bloqueado por este motivo" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-[13px]">
              <caption className="sr-only">Socios bloqueados</caption>
              <thead>
                <tr className="text-left">
                  <th scope="col" className="gravl-label px-5 py-3">Socio</th>
                  <th scope="col" className="gravl-label px-3 py-3">Sede · plan</th>
                  <th scope="col" className="gravl-label px-3 py-3">Apto</th>
                  <th scope="col" className="gravl-label px-3 py-3">Motivo</th>
                  <th scope="col" className="gravl-label px-5 py-3 text-right">Qué hacer</th>
                </tr>
              </thead>
              <tbody>
                {blocked.slice(0, 40).map(({ m, d }) => {
                  const apto = d.reasons.some((r) => r.startsWith('APTO'));
                  return (
                    <tr key={m.userId} className="gravl-row border-t border-gravl-line">
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-2.5">
                          <Avatar name={m.fullName} size={28} />
                          <span className="font-semibold text-gravl-text">{m.fullName}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3 text-gravl-text-secondary">
                        {locationName(m.locationId)} · <span className="capitalize">{m.planId}</span>
                      </td>
                      <td className="px-3 py-3 text-gravl-text-secondary">{medicalStatusLabel[m.medical.status]}</td>
                      <td className="px-3 py-3">
                        <span className="flex flex-wrap gap-1">
                          {d.reasons.map((r) => <Badge key={r} tone={reasonTone[r]}>{denyReasonLabel[r]}</Badge>)}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {!canContact ? (
                          <span className="text-xs text-gravl-text-muted">Ver con Gerencia</span>
                        ) : reminded.has(m.userId) ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-gravl-emerald"><Check size={13} aria-hidden /> Avisado</span>
                        ) : (
                          <Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => remind([m.userId], apto ? 'aviso de apto' : 'aviso a la sede')}>
                            {apto ? 'Pedir apto' : 'Avisar a la sede'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="text-xs text-gravl-text-muted">
        Base legal: Ley 139 CABA (mod. Ley 5397, actualización anual con ECG) y Ley 12.329 PBA: el gimnasio no puede permitir la actividad sin apto vigente.
        GRAVL no recibe ni guarda el certificado: solo el estado y la fecha que informa tu sistema.
      </p>
    </div>
  );
}
