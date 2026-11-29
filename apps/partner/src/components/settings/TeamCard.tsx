'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { locations, locationName } from '@gravl/mock-data';
import { ROLES, fmtRelative, type PartnerRole, type Permission } from '@gravl/domain';
import { Avatar, Badge, Button, Card, CardHeader, Segmented, cn } from '@gravl/ui';
import { Check, Minus, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Equipo del partner: quién entra, con qué rol y a qué sede. */
export function TeamCard() {
  const { team, upsertUser, removeUser, addToast } = useApp();
  const [filter, setFilter] = useState<'ALL' | PartnerRole>('ALL');
  const [inviting, setInviting] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<PartnerRole>('RECEPCION');
  const [loc, setLoc] = useState(locations[0].id);
  const [error, setError] = useState<string>();

  const shown = useMemo(() => team.filter((u) => filter === 'ALL' || u.role === filter), [team, filter]);
  const count = (r: PartnerRole) => team.filter((u) => u.role === r).length;
  const directors = count('DIRECCION');

  const invite = () => {
    const e = email.trim().toLowerCase();
    if (!EMAIL_RE.test(e)) return setError('Revisá el email.');
    if (team.some((u) => u.email === e)) return setError('Esa persona ya tiene acceso.');
    upsertUser({
      id: `u_new_${Date.now()}`, name: e.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), email: e,
      role, locationId: ROLES[role].locationLocked ? loc : undefined, lastSeen: '', mfa: false,
    });
    addToast(`Invitación enviada a ${e} como ${ROLES[role].name}.`);
    setEmail('');
    setError(undefined);
    setInviting(false);
  };

  return (
    <Card className="p-5 sm:p-6">
      <CardHeader
        icon={Users}
        title="Equipo"
        subtitle="Cada persona entra con su cuenta y ve solo lo que su rol permite."
        action={<Button size="sm" variant={inviting ? 'ghost' : 'primary'} icon={UserPlus} onClick={() => setInviting((v) => !v)}>{inviting ? 'Cancelar' : 'Invitar'}</Button>}
      />

      {inviting && (
        <form
          className="mt-4 grid animate-slide-up grid-cols-1 gap-3 rounded-xl border border-gravl-line bg-gravl-text/[0.02] p-4 sm:grid-cols-[1fr_auto_auto_auto]"
          onSubmit={(ev) => {
            ev.preventDefault();
            invite();
          }}
        >
          <input aria-label="Email" type="email" autoFocus className="gravl-input" placeholder="nombre@empresa.com" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} />
          <select aria-label="Rol" className="gravl-input" value={role} onChange={(e) => setRole(e.target.value as PartnerRole)}>
            {(Object.keys(ROLES) as PartnerRole[]).map((r) => <option key={r} value={r}>{ROLES[r].name}</option>)}
          </select>
          <select aria-label="Sede" className="gravl-input disabled:opacity-40" value={loc} onChange={(e) => setLoc(e.target.value)} disabled={!ROLES[role].locationLocked}>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.shortName}</option>)}
          </select>
          <Button type="submit" variant="ink">Enviar invitación</Button>
          {error && <p className="text-xs font-medium text-gravl-crimson sm:col-span-4">{error}</p>}
        </form>
      )}

      <div className="mt-4 overflow-x-auto">
        <Segmented<'ALL' | PartnerRole>
          label="Filtrar por rol"
          size="sm"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'ALL', label: `Todos · ${team.length}` },
            { value: 'DIRECCION', label: `Dirección · ${count('DIRECCION')}` },
            { value: 'GERENTE_SEDE', label: `Gerentes · ${count('GERENTE_SEDE')}` },
            { value: 'RECEPCION', label: `Recepción · ${count('RECEPCION')}` },
          ]}
        />
      </div>

      <ul className="mt-3 max-h-[420px] divide-y divide-gravl-line overflow-y-auto">
        {shown.map((u) => {
          const lastDirector = u.role === 'DIRECCION' && directors <= 1;
          return (
            <li key={u.id} className="gravl-row flex flex-wrap items-center gap-3 px-2 py-2.5">
              <Avatar name={u.name} size={32} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-gravl-text">{u.name}</p>
                <p className="truncate text-xs text-gravl-text-muted">
                  {u.email} · {u.lastSeen ? `activo ${fmtRelative(u.lastSeen)}` : 'invitación pendiente'}
                </p>
              </div>
              {u.locationId && <span className="hidden text-xs text-gravl-text-secondary md:inline">{locationName(u.locationId)}</span>}
              {u.mfa ? <Badge tone="emerald" icon={ShieldCheck}>MFA</Badge> : <Badge tone="amber">Sin MFA</Badge>}
              <select
                aria-label={`Rol de ${u.name}`}
                value={u.role}
                disabled={lastDirector}
                title={lastDirector ? 'Tiene que quedar al menos una persona en Dirección' : undefined}
                onChange={(e) => {
                  const r = e.target.value as PartnerRole;
                  upsertUser({ ...u, role: r, locationId: ROLES[r].locationLocked ? (u.locationId ?? locations[0].id) : undefined });
                  addToast(`${u.name} ahora es ${ROLES[r].name}.`, 'info');
                }}
                className="rounded-lg border border-gravl-line bg-gravl-card px-2 py-1 text-xs font-semibold text-gravl-text disabled:opacity-50"
              >
                {(Object.keys(ROLES) as PartnerRole[]).map((r) => <option key={r} value={r}>{ROLES[r].name}</option>)}
              </select>
              <button
                aria-label={`Quitar acceso a ${u.name}`}
                disabled={lastDirector}
                onClick={() => {
                  removeUser(u.id);
                  addToast(`${u.name} ya no tiene acceso.`, 'warning', { label: 'Deshacer', onClick: () => upsertUser(u) });
                }}
                className="rounded-lg p-1.5 text-gravl-text-muted transition-colors hover:bg-gravl-crimson/10 hover:text-gravl-crimson disabled:pointer-events-none disabled:opacity-30"
              >
                <Trash2 size={14} />
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

const permissionRows: { p: Permission; label: string }[] = [
  { p: 'dashboard.view', label: 'Command Center' },
  { p: 'members.view', label: 'Ver socios y riesgo de baja' },
  { p: 'members.contact', label: 'Enviar nudges / derivar a la sede' },
  { p: 'members.export', label: 'Exportar datos' },
  { p: 'access.view', label: 'Accesos & apto' },
  { p: 'access.lookup', label: 'Validar un socio en el ingreso' },
  { p: 'equipment.edit', label: 'Poner máquinas en mantenimiento' },
  { p: 'community.manage', label: 'Crear retos' },
  { p: 'deal.view', label: 'Ver el acuerdo con GRAVL' },
  { p: 'settings.users', label: 'Marca y equipo' },
];

/** Qué puede hacer cada rol. La misma tabla la aplica la Partner API. */
export function PermissionMatrix() {
  const roles = Object.values(ROLES);
  return (
    <Card className="p-5 sm:p-6">
      <CardHeader icon={ShieldCheck} title="Qué puede hacer cada rol" subtitle="Gerente y Recepción ven solo su sede." />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left">
              <th className="gravl-label pb-2 font-semibold">Permiso</th>
              {roles.map((r) => <th key={r.id} className="gravl-label pb-2 text-center font-semibold">{r.name}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-gravl-line">
            {permissionRows.map((row) => (
              <tr key={row.p}>
                <td className="py-2 pr-3 text-gravl-text-secondary">{row.label}</td>
                {roles.map((r) => {
                  const ok = r.permissions.includes(row.p);
                  return (
                    <td key={r.id} className="py-2 text-center">
                      <span className={cn('inline-flex h-6 w-6 items-center justify-center rounded-md', ok ? 'bg-gravl-lime/40 text-gravl-ink dark:bg-gravl-lime/15 dark:text-gravl-lime' : 'text-gravl-text-muted/50')}>
                        {ok ? <Check size={13} aria-label="Sí" /> : <Minus size={13} aria-label="No" />}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
