'use client';

import React from 'react';
import { MODULES, layerLabel, modeLabel, type BuildStatus, type ModuleMode } from '@gravl/domain';
import { Badge, Card, CardHeader, cn } from '@gravl/ui';
import { Layers } from 'lucide-react';
import { useModules } from '@/components/layout/useTenant';

const modeTone: Record<ModuleMode, 'ink' | 'cyan' | 'neutral'> = { GRAVL: 'ink', INTEGRATED: 'cyan', OFF: 'neutral' };
const buildLabel: Record<BuildStatus, string> = { DISPONIBLE: 'Disponible', DEMO: 'En demo', ROADMAP: 'Próximamente' };

/** Capas contratadas y de dónde sale cada una. Solo lectura: se definen con GRAVL en el onboarding. */
export function ModulesCard({ partnerName }: { partnerName: string }) {
  const { config } = useModules();
  const layers = [0, 1, 2] as const;
  return (
    <Card className="p-5 sm:p-6">
      <CardHeader icon={Layers} title="Capas del sistema" subtitle={`Qué hace GRAVL para ${partnerName} y qué se integra con lo que ya usan.`} />
      <div className="mt-4 space-y-5">
        {layers.map((layer) => (
          <div key={layer}>
            <p className="gravl-label mb-2">{layerLabel[layer]}</p>
            <ul className="space-y-1.5">
              {MODULES.filter((m) => m.layer === layer).map((m) => {
                const mode = config[m.id];
                const build = mode === 'OFF' ? null : m.build[mode];
                return (
                  <li key={m.id} className={cn('flex items-start gap-3 rounded-xl border border-gravl-line px-3 py-2.5', mode === 'OFF' && 'opacity-55')}>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-gravl-text">{m.name}</p>
                      <p className="text-xs leading-snug text-gravl-text-muted">{m.does}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge tone={modeTone[mode]}>{modeLabel[mode]}</Badge>
                      {build && <span className="text-[10px] font-medium text-gravl-text-muted">{buildLabel[build]}</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-gravl-text-muted">Para activar una capa nueva, hablá con tu contacto de GRAVL.</p>
    </Card>
  );
}
