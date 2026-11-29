'use client';

import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { locations, locationName, memberAccess, members } from '@gravl/mock-data';
import { DAY_MS, REFERENCE_NOW, denyReasonLabel, fmtDate, medicalStatusLabel, type DenyReason } from '@gravl/domain';
import { Avatar, Badge, Card, CardHeader, cn } from '@gravl/ui';
import { AlertTriangle, Check, ScanSearch, Search, ShieldX } from 'lucide-react';

const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Qué hace la recepción con cada motivo de rechazo. */
const nextStep: Record<DenyReason, string> = {
  APTO_VENCIDO: 'Pedile el apto renovado. Con el certificado nuevo se actualiza en el sistema y el carnet vuelve a abrir.',
  APTO_FALTANTE: 'No tiene apto cargado. Sin apto no puede entrenar (Ley 139 CABA / 12.329 PBA).',
  CUOTA_IMPAGA: 'El débito fue rechazado. Derivalo a administración o que actualice la tarjeta desde la app.',
  MEMBRESIA_CONGELADA: 'La membresía está congelada. Puede reactivarla en administración.',
  PLAN_NO_INCLUYE_SEDE: 'Su plan no incluye esta sede. Puede cambiar de plan o entrenar en una sede de su categoría.',
};

/**
 * Validar un socio en el ingreso: la herramienta de Recepción.
 * Busca en toda la red (un socio Flex puede venir a una sede Total) y decide para la sede de la recepción.
 */
export default function MemberLookup({ sedeId }: { sedeId: string | null }) {
  const params = useSearchParams();
  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [sede, setSede] = useState(sedeId ?? locations[0].id);
  const activeSede = sedeId ?? sede;

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (q.length < 2) return [];
    return members.filter((m) => normalize(m.fullName).includes(q) || (m.externalMemberId ?? '').toLowerCase().includes(q)).slice(0, 6);
  }, [query]);

  const picked = members.find((m) => m.userId === (pickedId ?? (results.length === 1 ? results[0].userId : null)));
  const decision = picked ? memberAccess(picked, activeSede) : null;
  const aptoDays = picked?.medical.expiresAt ? Math.ceil((new Date(picked.medical.expiresAt).getTime() - REFERENCE_NOW.getTime()) / DAY_MS) : null;

  return (
    <Card className="p-5 sm:p-6">
      <CardHeader icon={ScanSearch} title="Validar un socio" subtitle="Para cuando el carnet no abre o el socio pregunta por qué. Busca en toda la red." />
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Nombre o número de socio</span>
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gravl-text-muted" aria-hidden />
              <input
                className="gravl-input pl-9"
                placeholder="Nombre o nº de socio"
                value={query}
                maxLength={60}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPickedId(null);
                }}
              />
            </label>
            {sedeId ? (
              <span className="flex items-center rounded-xl border border-gravl-line px-3 text-[13px] font-semibold text-gravl-text">{locationName(sedeId)}</span>
            ) : (
              <select aria-label="Sede donde está entrando" className="gravl-input sm:w-44" value={sede} onChange={(e) => setSede(e.target.value)}>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.shortName} · {l.tier}</option>)}
              </select>
            )}
          </div>
          <ul className="mt-3 space-y-1">
            {results.map((m) => (
              <li key={m.userId}>
                <button
                  onClick={() => setPickedId(m.userId)}
                  className={cn('gravl-row flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left', picked?.userId === m.userId && 'bg-gravl-text/[0.05]')}
                >
                  <Avatar name={m.fullName} size={28} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-gravl-text">{m.fullName}</span>
                    <span className="block truncate text-xs text-gravl-text-muted">
                      Socio {m.externalMemberId} · {locationName(m.locationId)} · <span className="capitalize">{m.planId}</span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
            {query.trim().length >= 2 && results.length === 0 && <li className="px-2 py-3 text-sm text-gravl-text-muted">No hay socios con ese nombre o número.</li>}
          </ul>
        </div>

        <div aria-live="polite">
          {picked && decision ? (
            <div
              className={cn(
                'animate-slide-up rounded-2xl border p-5',
                decision.allowed ? 'border-gravl-emerald/30 bg-gravl-emerald/[0.06]' : 'border-gravl-crimson/30 bg-gravl-crimson/[0.06]',
              )}
            >
              <div className="flex items-center gap-3">
                <span className={cn('flex h-11 w-11 items-center justify-center rounded-full text-white', decision.allowed ? 'bg-gravl-emerald' : 'bg-gravl-crimson')}>
                  {decision.allowed ? <Check size={22} aria-hidden /> : <ShieldX size={22} aria-hidden />}
                </span>
                <div>
                  <p className="text-lg font-bold tracking-[-0.02em] text-gravl-text">{decision.allowed ? 'Puede pasar' : 'No puede pasar'}</p>
                  <p className="text-xs text-gravl-text-secondary">{picked.fullName} · en {locationName(activeSede)}</p>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg bg-gravl-card p-2"><dt className="text-gravl-text-muted">Apto</dt><dd className="font-semibold text-gravl-text">{medicalStatusLabel[picked.medical.status]}</dd></div>
                <div className="rounded-lg bg-gravl-card p-2"><dt className="text-gravl-text-muted">Cuota</dt><dd className="font-semibold text-gravl-text">{picked.paymentStatus === 'CURRENT' ? 'Al día' : picked.paymentStatus === 'FAILED' ? 'Rechazada' : 'Congelada'}</dd></div>
                <div className="rounded-lg bg-gravl-card p-2"><dt className="text-gravl-text-muted">Plan</dt><dd className="font-semibold capitalize text-gravl-text">{picked.planId ?? '—'}</dd></div>
              </dl>
              {decision.reasons.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {decision.reasons.map((r) => (
                    <li key={r} className="text-[13px] leading-relaxed text-gravl-text-secondary">
                      <Badge tone="crimson" className="mr-1.5">{denyReasonLabel[r]}</Badge>
                      {nextStep[r]}
                    </li>
                  ))}
                </ul>
              )}
              {decision.extraCharge && (
                <p className="mt-3 flex items-start gap-2 text-[13px] text-gravl-text-secondary"><AlertTriangle size={14} className="mt-0.5 shrink-0 text-gravl-amber" aria-hidden /> Su plan cubre esta sede con cargo adicional por visita.</p>
              )}
              {decision.warnings.includes('APTO_POR_VENCER') && aptoDays !== null && (
                <p className="mt-3 flex items-start gap-2 text-[13px] text-gravl-text-secondary">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0 text-gravl-amber" aria-hidden />
                  El apto vence el {fmtDate(picked.medical.expiresAt!)} ({aptoDays} {aptoDays === 1 ? 'día' : 'días'}). Recordáselo.
                </p>
              )}
            </div>
          ) : (
            <div className="flex h-full min-h-[180px] items-center justify-center rounded-2xl border border-dashed border-gravl-line p-5 text-center text-sm text-gravl-text-muted">
              Buscá un socio para ver si puede entrar y qué hacer si no.
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
