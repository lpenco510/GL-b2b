'use client';

import React, { useMemo, useRef, useState } from 'react';
import { encodePreset, type ProspectPreset, type VerticalType } from '@gravl/domain';
import { Badge, Button, Card, CardHeader, Field, GravlIcon, PageHeader, Segmented, cn } from '@gravl/ui';
import { Check, Copy, ExternalLink, ImageUp, Sparkles, Trash2, Wand2 } from 'lucide-react';

const PARTNER_URL = process.env.NEXT_PUBLIC_PARTNER_URL ?? 'http://localhost:3000';

const verticals: { value: VerticalType; label: string; hint: string }[] = [
  { value: 'GYM_CHAIN', label: 'Cadena de gimnasios', hint: 'Socios, accesos y apto, equipamiento, retos' },
  { value: 'CORPORATE_WELLNESS', label: 'Empresa', hint: 'Bienestar por área, participación, burnout' },
  { value: 'COACH_STUDIO', label: 'Coach', hint: 'Clientes, 1RM, form checks, conexión con GRAVL' },
];

/**
 * Comprime una imagen en el navegador (canvas → WebP) para que entre en el link.
 * Nunca se sube a ningún servidor.
 */
async function compressImage(file: File, maxW: number, maxH: number): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Subí una imagen (PNG, JPG, WebP o SVG).');
  if (file.size > 3 * 1024 * 1024) throw new Error('La imagen pesa más de 3 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('No se pudo leer la imagen.'));
      i.src = url;
    });
    const scale = Math.min(maxW / (img.naturalWidth || maxW), maxH / (img.naturalHeight || maxH), 1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round((img.naturalWidth || maxW) * scale));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || maxH) * scale));
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [0.9, 0.75, 0.6, 0.45]) {
      const data = canvas.toDataURL('image/webp', q);
      if (data.length < 45_000) return data;
    }
    throw new Error('La imagen quedó muy pesada. Probá con un logo más simple.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function ImagePicker({ label, value, onChange, maxW, maxH }: { label: string; value?: string; onChange: (v?: string) => void; maxW: number; maxH: number }) {
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-medium text-gravl-text-secondary">{label}</p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className={cn('group flex items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gravl-line bg-white transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-gravl-text/30', maxW > maxH ? 'h-16 w-48' : 'h-16 w-16')}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="max-h-[80%] max-w-[85%] object-contain" />
          ) : (
            <ImageUp size={18} className="text-gravl-ink/40 transition-transform group-hover:scale-110" aria-hidden />
          )}
        </button>
        {value && <Button size="sm" variant="ghost" icon={Trash2} onClick={() => onChange(undefined)}>Quitar</Button>}
      </div>
      <input
        ref={ref}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="sr-only"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            setError(undefined);
            onChange(await compressImage(f, maxW, maxH));
          } catch (err) {
            setError((err as Error).message);
          }
        }}
      />
      {error && <p className="mt-1 text-xs font-medium text-gravl-crimson">{error}</p>}
    </div>
  );
}

export default function ProspectDemoPage() {
  const [name, setName] = useState('');
  const [vertical, setVertical] = useState<VerticalType>('GYM_CHAIN');
  const [brandColor, setBrandColor] = useState('#e30613');
  const [welcome, setWelcome] = useState('');
  const [logoUrl, setLogoUrl] = useState<string>();
  const [isoUrl, setIsoUrl] = useState<string>();
  const [copied, setCopied] = useState<'link' | 'mail' | null>(null);

  const preset = useMemo<ProspectPreset | null>(
    () =>
      name.trim()
        ? { v: 1, name: name.trim(), vertical, brandColor, welcome: welcome.trim() || `${name.trim()} × GRAVL: tu entrenamiento, con tu gimnasio.`, logoUrl, isoUrl }
        : null,
    [name, vertical, brandColor, welcome, logoUrl, isoUrl],
  );
  const link = useMemo(() => (preset ? `${PARTNER_URL}/demo?p=${encodePreset(preset)}` : ''), [preset]);
  const mail = preset
    ? `Hola! Te dejo la demo de GRAVL armada con la marca de ${preset.name}:\n${link}\n\nTe paso la contraseña por separado. Es una demo con datos simulados para que veas cómo se vería con tus sedes y tus socios. Cualquier duda, coordinamos 30 minutos y la recorremos juntos.`
    : '';

  const copy = (what: 'link' | 'mail', text: string) =>
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(what);
      setTimeout(() => setCopied(null), 1600);
    });

  return (
    <div className="gravl-stagger space-y-6">
      <PageHeader
        eyebrow="Comercial"
        title={<>Demo para prospecto<span className="text-gravl-text-muted">.</span></>}
        description="En 2 minutos: nombre, logo y color del cliente, y le mandás un link con todo el sistema con su marca. Sin deploy, sin base de datos: la marca viaja dentro del link."
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="space-y-5 p-5 sm:p-6 xl:col-span-7">
          <CardHeader icon={Wand2} title="Datos del prospecto" />
          <Field label="Nombre" htmlFor="pd-name">
            <input id="pd-name" className="gravl-input" maxLength={40} placeholder="Ej.: Megatlon, Smart Fit, Coach Lu…" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-gravl-text-secondary">Tipo de cliente</p>
            <Segmented<VerticalType> label="Tipo de cliente" value={vertical} onChange={setVertical} options={verticals.map((v) => ({ value: v.value, label: v.label }))} />
            <p className="mt-1.5 text-xs text-gravl-text-muted">{verticals.find((v) => v.value === vertical)?.hint}</p>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <ImagePicker label="Logo horizontal" value={logoUrl} onChange={setLogoUrl} maxW={360} maxH={110} />
            <ImagePicker label="Isotipo (opcional)" value={isoUrl} onChange={setIsoUrl} maxW={128} maxH={128} />
          </div>
          <Field label="Color de marca" htmlFor="pd-color">
            <div className="flex items-center gap-3">
              <input id="pd-color" type="color" value={brandColor} onChange={(e) => setBrandColor(e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border border-gravl-line bg-transparent p-1" />
              <code className="text-sm text-gravl-text-secondary">{brandColor}</code>
            </div>
          </Field>
          <Field label="Mensaje de bienvenida en la app (opcional)" htmlFor="pd-welcome">
            <input id="pd-welcome" className="gravl-input" maxLength={90} value={welcome} onChange={(e) => setWelcome(e.target.value)} placeholder={name ? `${name} × GRAVL: tu entrenamiento, con tu gimnasio.` : ''} />
          </Field>
        </Card>

        <div className="space-y-5 xl:col-span-5">
          <Card className="p-5 sm:p-6">
            <CardHeader icon={Sparkles} title="Así lo va a ver" />
            <div className="mt-5 flex items-center justify-center gap-4 rounded-2xl bg-gravl-text/[0.04] p-6">
              <GravlIcon size={44} />
              <span className="gravl-num text-[28px] text-gravl-text-muted">×</span>
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="" className="h-11 w-auto max-w-[180px] rounded-lg bg-white object-contain p-1.5 ring-1 ring-gravl-line" />
              ) : (
                <span className="flex h-11 items-center rounded-lg px-3 font-bold text-white" style={{ background: brandColor }}>{name || 'Tu cliente'}</span>
              )}
            </div>
            <div className="mt-4 rounded-2xl bg-[#0b0b0d] p-4">
              <div className="rounded-xl bg-white p-3 text-[#080e18]">
                <p className="text-[10px] font-bold uppercase tracking-[0.06em]" style={{ color: brandColor }}>{name || 'Tu cliente'} · ahora</p>
                <p className="mt-1 text-[12px]">{preset?.welcome ?? 'Mensaje de bienvenida'}</p>
              </div>
            </div>
          </Card>

          <Card className={cn('p-5 sm:p-6 transition-opacity', !preset && 'opacity-50')}>
            <CardHeader icon={ExternalLink} title="Link de la demo" action={preset ? <Badge tone="volt">Listo</Badge> : undefined} />
            <div className="mt-4 rounded-xl bg-gravl-text/[0.04] p-3">
              <code className="line-clamp-2 break-all text-xs text-gravl-text-secondary">{link || 'Completá el nombre del prospecto.'}</code>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="primary" icon={copied === 'link' ? Check : Copy} disabled={!preset} onClick={() => copy('link', link)}>
                {copied === 'link' ? 'Copiado' : 'Copiar link'}
              </Button>
              <Button variant="secondary" icon={copied === 'mail' ? Check : Copy} disabled={!preset} onClick={() => copy('mail', mail)}>
                {copied === 'mail' ? 'Copiado' : 'Copiar mensaje'}
              </Button>
              <a href={link || undefined} target="_blank" rel="noreferrer" aria-disabled={!preset} className={cn(!preset && 'pointer-events-none')}>
                <Button variant="ghost" icon={ExternalLink} disabled={!preset} tabIndex={-1}>Abrir</Button>
              </a>
            </div>
            <p className="mt-3 text-xs text-gravl-text-muted">
              El prospecto entra con la contraseña del portal. La marca queda guardada en su navegador; en Configuración → Restaurar original se vuelve a SportClub.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
