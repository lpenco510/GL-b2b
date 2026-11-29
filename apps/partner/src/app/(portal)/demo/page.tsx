'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { demoTenants } from '@gravl/mock-data';
import { decodePreset, type ProspectPreset } from '@gravl/domain';
import { GravlIcon } from '@gravl/ui';
import { verticalMeta } from '@/components/layout/nav';

/**
 * Aplica una demo personalizada (link generado en la consola → "Demo para prospecto").
 * El preset viaja en el link, se valida y se guarda en este navegador. Nada se envía a un servidor.
 */
function ApplyPreset() {
  const params = useSearchParams();
  const router = useRouter();
  const { setTenantId, setBrandOverride } = useApp();
  const [preset] = useState<ProspectPreset | null>(() => decodePreset(params.get('p')));

  useEffect(() => {
    if (!preset) return;
    const tenant = demoTenants.find((t) => t.vertical === preset.vertical) ?? demoTenants[0];
    setTenantId(tenant.id);
    setBrandOverride(tenant.id, {
      name: preset.name,
      brandColor: preset.brandColor,
      welcome: preset.welcome,
      // '' = sin imagen: no hereda el logo del partner de ejemplo
      logoUrl: preset.logoUrl ?? '',
      isoUrl: preset.isoUrl ?? '',
    });
    const t = setTimeout(() => router.replace(verticalMeta[tenant.vertical].home), 1400);
    return () => clearTimeout(t);
  }, [preset, router, setTenantId, setBrandOverride]);

  if (!preset) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="text-lg font-semibold text-gravl-text">El link de demo no es válido.</p>
        <p className="mt-1 text-sm text-gravl-text-muted">Generá uno nuevo desde la consola → Demo para prospecto.</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <div className="flex items-center gap-4 animate-slide-up">
        <GravlIcon size={56} />
        <span className="gravl-num text-[40px] text-gravl-text-muted">×</span>
        {preset.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preset.logoUrl} alt={preset.name} className="h-14 w-auto max-w-[220px] rounded-xl bg-white object-contain p-2 ring-1 ring-gravl-line" />
        ) : (
          <span className="flex h-14 items-center rounded-xl px-4 text-xl font-bold text-white" style={{ background: preset.brandColor }}>{preset.name}</span>
        )}
      </div>
      <p className="mt-8 text-[32px] font-bold tracking-[-0.03em] text-gravl-text [animation-delay:120ms] animate-slide-up">Preparando la demo de {preset.name}</p>
      <div className="mt-6 h-1 w-56 overflow-hidden rounded-full bg-gravl-text/10">
        <div className="gravl-grow h-full rounded-full" style={{ background: preset.brandColor, animationDuration: '1.3s' }} />
      </div>
    </div>
  );
}

export default function DemoPage() {
  return (
    <Suspense fallback={null}>
      <ApplyPreset />
    </Suspense>
  );
}
