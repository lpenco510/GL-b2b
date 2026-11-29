'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { locations } from '@gravl/mock-data';
import { ROLES, type PartnerRole } from '@gravl/domain';
import { cn } from '@gravl/ui';
import { Check, ChevronDown, Eye } from 'lucide-react';
import { useRole } from './useTenant';

/**
 * "Ver como": en la demo permite recorrer el portal con cada rol.
 * En producción no existe: el rol viene de la cuenta de cada persona.
 */
export default function RoleSwitcher() {
  const { setRole, roleLocationId, addToast } = useApp();
  const { role } = useRole();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loc, setLoc] = useState(roleLocationId);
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

  const pick = (r: PartnerRole) => {
    setRole(r, loc);
    setOpen(false);
    router.push(ROLES[r].home);
    const sede = locations.find((l) => l.id === loc)?.shortName;
    addToast(`Viendo como ${ROLES[r].name}${ROLES[r].locationLocked ? ` · ${sede}` : ''}`, 'info');
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Ver el portal como otro rol (solo en la demo)"
        aria-label={`Ver como: ${ROLES[role].name}`}
        className="flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-dashed border-gravl-text/25 px-2.5 text-[12px] font-semibold text-gravl-text-secondary transition-colors duration-200 hover:border-gravl-text/45 hover:text-gravl-text"
      >
        <Eye size={14} aria-hidden />
        <span className="hidden 2xl:inline">Ver como:</span>
        <span className="hidden text-gravl-text sm:inline">{ROLES[role].name}</span>
        <ChevronDown size={13} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="gravl-glass absolute right-0 top-full z-50 mt-2 w-72 animate-slide-up p-1.5">
          <p className="gravl-label px-2.5 pb-1.5 pt-1">Ver el portal como</p>
          {(Object.keys(ROLES) as PartnerRole[]).map((r) => (
            <button
              key={r}
              role="menuitemradio"
              aria-checked={r === role}
              onClick={() => pick(r)}
              className={cn('flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition-colors duration-150', r === role ? 'bg-gravl-text/[0.06]' : 'hover:bg-gravl-text/[0.04]')}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-gravl-text">{ROLES[r].name}</span>
                <span className="block text-[11px] leading-snug text-gravl-text-muted">{ROLES[r].scope}</span>
              </span>
              {r === role && <Check size={14} className="mt-0.5 text-gravl-text" aria-hidden />}
            </button>
          ))}
          <label className="mt-1 block border-t border-gravl-line px-2.5 pb-1 pt-2.5">
            <span className="gravl-label">Sede de Gerente y Recepción</span>
            <select value={loc} onChange={(e) => setLoc(e.target.value)} className="gravl-input mt-1.5 h-9 py-0 text-[13px]">
              {locations.map((l) => (
                <option key={l.id} value={l.id}>{l.shortName} · {l.tier}</option>
              ))}
            </select>
          </label>
          <p className="px-2.5 pb-1.5 pt-2 text-[11px] leading-snug text-gravl-text-muted">Solo en la demo. En producción cada persona entra con su cuenta y su rol.</p>
        </div>
      )}
    </div>
  );
}
