'use client';

import React, { useMemo, useState } from 'react';
import {
  MODULES,
  deliverablesFor,
  layerLabel,
  modeLabel,
  recommendModules,
  validateModules,
  type BuildStatus,
  type DiscoveryAnswers,
  type ModuleConfig,
  type ModuleMode,
} from '@gravl/domain';
import { Badge, Button, Card, CardHeader, PageHeader, Toggle, cn } from '@gravl/ui';
import { AlertTriangle, Check, ClipboardList, Copy, Layers, ListChecks, RotateCcw } from 'lucide-react';

const QUESTIONS: { key: keyof DiscoveryAnswers; q: string; hint?: string; dependsOn?: keyof DiscoveryAnswers }[] = [
  { key: 'hasManagementSystem', q: '¿Tiene sistema de gestión de socios?', hint: 'Altas, bajas y planes en un software propio o de terceros.' },
  { key: 'hasAccessControl', q: '¿Tiene carnet, QR o molinete propio?' },
  { key: 'requiresMedical', q: '¿Pide apto médico?', hint: 'En CABA y PBA es obligatorio.' },
  { key: 'hasRecurringBilling', q: '¿Ya cobra con débito automático?' },
  { key: 'needsInvoicing', q: '¿Necesita factura electrónica por cada cobro?' },
  { key: 'hasInvoicing', q: '¿La facturación ya está resuelta?', dependsOn: 'needsInvoicing' },
  { key: 'offersClasses', q: '¿Ofrece clases grupales con cupo?' },
  { key: 'hasBookings', q: '¿Las reservas ya están resueltas en otro sistema?', dependsOn: 'offersClasses' },
];

const PRESETS: { label: string; a: DiscoveryAnswers }[] = [
  { label: 'Cadena grande (tipo SportClub)', a: { hasManagementSystem: true, hasAccessControl: true, requiresMedical: true, hasRecurringBilling: true, needsInvoicing: true, hasInvoicing: true, offersClasses: true, hasBookings: true } },
  { label: 'Gimnasio independiente', a: { hasManagementSystem: false, hasAccessControl: false, requiresMedical: true, hasRecurringBilling: false, needsInvoicing: true, hasInvoicing: false, offersClasses: false, hasBookings: false } },
  { label: 'Box / estudio con clases', a: { hasManagementSystem: true, hasAccessControl: false, requiresMedical: true, hasRecurringBilling: true, needsInvoicing: true, hasInvoicing: true, offersClasses: true, hasBookings: false } },
];

const modeTone: Record<ModuleMode, 'ink' | 'cyan' | 'neutral'> = { GRAVL: 'ink', INTEGRATED: 'cyan', OFF: 'neutral' };
const buildTone: Record<BuildStatus, 'emerald' | 'volt' | 'amber'> = { DISPONIBLE: 'emerald', DEMO: 'volt', ROADMAP: 'amber' };
const buildLabel: Record<BuildStatus, string> = { DISPONIBLE: 'Listo', DEMO: 'En demo', ROADMAP: 'Por construir' };

export default function OnboardingPage() {
  const [client, setClient] = useState('');
  const [answers, setAnswers] = useState<DiscoveryAnswers>(PRESETS[0].a);
  const [overrides, setOverrides] = useState<Partial<ModuleConfig>>({});
  const [copied, setCopied] = useState(false);

  const recommended = useMemo(() => recommendModules(answers), [answers]);
  const config = useMemo<ModuleConfig>(() => ({ ...recommended, ...overrides }), [recommended, overrides]);
  const errors = validateModules(config);
  const plan = deliverablesFor(config);
  const toBuild = plan.filter((p) => p.build === 'ROADMAP');

  const markdown = useMemo(() => {
    const lines = [`# Plan de onboarding · ${client || 'Cliente'}`, '', '## Capas', ''];
    for (const p of plan) lines.push(`- **${p.module.name}** — ${modeLabel[p.mode]}${p.build ? ` (${buildLabel[p.build]})` : ''}`);
    lines.push('', '## Entregables', '');
    for (const p of plan) for (const i of p.items) lines.push(`- [ ] ${i} _(${p.module.name})_`);
    if (toBuild.length) lines.push('', '## A construir antes de prometer fecha', '', ...toBuild.map((p) => `- ${p.module.name} · ${modeLabel[p.mode]}`));
    return lines.join('\n');
  }, [client, plan, toBuild]);

  const set = (k: keyof DiscoveryAnswers, v: boolean) => {
    setAnswers((a) => ({ ...a, [k]: v }));
    setOverrides({});
  };

  return (
    <div className="gravl-stagger space-y-6">
      <PageHeader
        eyebrow="Comercial"
        title={<>Onboarding<span className="text-gravl-text-muted">.</span></>}
        description="Del discovery a lo que hay que entregar. Las respuestas definen qué capas provee GRAVL, cuáles se integran con lo que el cliente ya tiene y cuáles no aplican."
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="space-y-4 p-5 sm:p-6 xl:col-span-5">
          <CardHeader icon={ClipboardList} title="1 · Discovery" subtitle="Ocho preguntas. Se completan en la primera reunión." />
          <input className="gravl-input" placeholder="Nombre del cliente" value={client} maxLength={40} onChange={(e) => setClient(e.target.value)} aria-label="Nombre del cliente" />
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => {
                  setAnswers(p.a);
                  setOverrides({});
                }}
                className="rounded-lg border border-gravl-line px-2.5 py-1 text-xs font-semibold text-gravl-text-secondary transition-colors hover:border-gravl-text/30 hover:text-gravl-text"
              >
                {p.label}
              </button>
            ))}
          </div>
          <ul className="divide-y divide-gravl-line">
            {QUESTIONS.map((q) => {
              const disabled = q.dependsOn ? !answers[q.dependsOn] : false;
              return (
                <li key={q.key} className={cn('flex items-center justify-between gap-4 py-3', disabled && 'opacity-40')}>
                  <div>
                    <p className="text-[13px] font-semibold text-gravl-text">{q.q}</p>
                    {q.hint && <p className="text-xs text-gravl-text-muted">{q.hint}</p>}
                  </div>
                  <Toggle checked={answers[q.key]} onChange={(v) => !disabled && set(q.key, v)} label={q.q} />
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="p-5 sm:p-6 xl:col-span-7">
          <CardHeader icon={Layers} title="2 · Capas" subtitle="Recomendadas según el discovery. Se pueden ajustar con el cliente." action={Object.keys(overrides).length ? <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => setOverrides({})}>Volver a la recomendación</Button> : undefined} />
          <div className="mt-4 space-y-5">
            {([0, 1, 2] as const).map((layer) => (
              <div key={layer}>
                <p className="gravl-label mb-2">{layerLabel[layer]}</p>
                <ul className="space-y-1.5">
                  {MODULES.filter((m) => m.layer === layer).map((m) => (
                    <li key={m.id} className="flex flex-col gap-2 rounded-xl border border-gravl-line px-3 py-2.5 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold text-gravl-text">{m.name}</p>
                        <p className="text-xs text-gravl-text-muted">{m.does}</p>
                        {m.providedVia && config[m.id] === 'GRAVL' && <p className="mt-0.5 text-[11px] text-gravl-text-muted">↳ {m.providedVia}</p>}
                      </div>
                      <div className="flex shrink-0 gap-1" role="radiogroup" aria-label={m.name}>
                        {m.modes.map((mode) => (
                          <button
                            key={mode}
                            role="radio"
                            aria-checked={config[m.id] === mode}
                            onClick={() => setOverrides((o) => ({ ...o, [m.id]: mode }))}
                            className={cn(
                              'rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors',
                              config[m.id] === mode
                                ? mode === 'GRAVL' ? 'bg-gravl-ink text-gravl-lime dark:bg-gravl-lime dark:text-gravl-ink' : mode === 'INTEGRATED' ? 'bg-gravl-cyan/15 text-gravl-cyan' : 'bg-gravl-text/10 text-gravl-text'
                                : 'text-gravl-text-muted hover:bg-gravl-text/[0.05]',
                            )}
                          >
                            {mode === 'GRAVL' ? 'GRAVL' : mode === 'INTEGRATED' ? 'Integrar' : 'No'}
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {errors.length > 0 && (
            <ul className="mt-4 space-y-1 rounded-xl bg-gravl-crimson/[0.07] p-3">
              {errors.map((e) => <li key={e} className="flex items-center gap-2 text-xs font-semibold text-gravl-crimson"><AlertTriangle size={13} aria-hidden /> {e}</li>)}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <CardHeader
          icon={ListChecks}
          title="3 · Entregables"
          subtitle="Lo que se le promete al cliente. Lo que está «Por construir» no tiene fecha hasta que el equipo lo estime."
          action={
            <Button
              variant="primary"
              icon={copied ? Check : Copy}
              disabled={errors.length > 0}
              onClick={() =>
                navigator.clipboard?.writeText(markdown).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                })
              }
            >
              {copied ? 'Copiado' : 'Copiar plan'}
            </Button>
          }
        />
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {plan.map((p) => (
            <div key={p.module.id} className="rounded-xl border border-gravl-line p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[14px] font-semibold text-gravl-text">{p.module.name}</p>
                {p.build && <Badge tone={buildTone[p.build]}>{buildLabel[p.build]}</Badge>}
              </div>
              <Badge tone={modeTone[p.mode]} className="mt-1.5">{modeLabel[p.mode]}</Badge>
              <ul className="mt-3 space-y-1.5">
                {p.items.map((i) => (
                  <li key={i} className="flex gap-2 text-[13px] leading-snug text-gravl-text-secondary">
                    <Check size={13} className="mt-0.5 shrink-0 text-gravl-text-muted" aria-hidden /> {i}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {toBuild.length > 0 && (
          <p className="mt-4 flex items-start gap-2 text-[13px] text-gravl-text-secondary">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-gravl-amber" aria-hidden />
            Este cliente necesita {toBuild.length} {toBuild.length === 1 ? 'capa que todavía no existe' : 'capas que todavía no existen'}: {toBuild.map((p) => p.module.name).join(', ')}. Venderlo como roadmap, nunca como disponible.
          </p>
        )}
      </Card>
    </div>
  );
}
