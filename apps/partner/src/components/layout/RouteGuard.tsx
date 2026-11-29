'use client';

import React, { type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { moduleById, modeLabel } from '@gravl/domain';
import { Button, Card } from '@gravl/ui';
import { Layers, Lock } from 'lucide-react';
import { moduleForPath } from './nav';
import { useBranding, useModules, useRole } from './useTenant';

/**
 * Muestra la pantalla solo si el rol la permite y la capa está activa.
 * En producción la Partner API también rechaza el pedido: esto es la capa visible, no la única.
 */
export default function RouteGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  const { def, canVisit } = useRole();
  const { isOn } = useModules();
  const brand = useBranding();
  const moduleId = moduleForPath(pathname);

  if (!canVisit(pathname)) {
    return (
      <Blocked icon={Lock} title="Tu rol no tiene acceso a esta sección" action={<Link href={def.home}><Button variant="primary">Ir a mi inicio</Button></Link>}>
        Entraste como <strong className="text-gravl-text">{def.name}</strong>: {def.scope.toLowerCase()}. Si necesitás verla, pedíselo a Dirección.
      </Blocked>
    );
  }

  if (moduleId && !isOn(moduleId)) {
    const m = moduleById(moduleId);
    return (
      <Blocked icon={Layers} title={`${m.name}: capa no activa`} action={<Link href={def.home}><Button>Volver al inicio</Button></Link>}>
        {m.does} Para {brand.name} se puede activar como «{modeLabel.GRAVL}»{m.modes.includes('INTEGRATED') ? ` o «${modeLabel.INTEGRATED}»` : ''}. Lo coordina GRAVL en el onboarding.
      </Blocked>
    );
  }

  return <>{children}</>;
}

function Blocked({ icon: Icon, title, children, action }: { icon: typeof Lock; title: string; children: ReactNode; action: ReactNode }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="max-w-lg animate-slide-up p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gravl-text/[0.06] text-gravl-text">
          <Icon size={20} aria-hidden />
        </span>
        <h1 className="mt-4 text-xl font-bold tracking-[-0.02em] text-gravl-text">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-gravl-text-secondary">{children}</p>
        <div className="mt-6 flex justify-center">{action}</div>
      </Card>
    </div>
  );
}
