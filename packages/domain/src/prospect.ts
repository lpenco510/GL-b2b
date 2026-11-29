/**
 * Demo personalizada para un prospecto: se codifica en el link (?p=...) para que
 * no haga falta base de datos ni deploy. El portal la valida antes de aplicarla.
 */
import type { VerticalType } from './types';

export interface ProspectPreset {
  v: 1;
  name: string;
  vertical: VerticalType;
  brandColor: string;
  welcome: string;
  /** data:image/... (comprimida en la consola) o URL https. */
  logoUrl?: string;
  isoUrl?: string;
}

const MAX_IMAGE_CHARS = 60_000;

function b64urlEncode(s: string) {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(s: string) {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(pad);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodePreset(p: ProspectPreset): string {
  return b64urlEncode(JSON.stringify(p));
}

const isImage = (u: unknown): u is string =>
  typeof u === 'string' && u.length <= MAX_IMAGE_CHARS && (/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(u) || /^https:\/\/[^\s"'<>]+$/.test(u));

/** Decodifica y valida. Cualquier campo inválido se descarta: nunca se confía en el link. */
export function decodePreset(raw: string | null | undefined): ProspectPreset | null {
  if (!raw || raw.length > 200_000) return null;
  try {
    const o = JSON.parse(b64urlDecode(raw)) as Record<string, unknown>;
    const name = typeof o.name === 'string' ? o.name.trim().slice(0, 40) : '';
    if (!name) return null;
    const vertical = (['GYM_CHAIN', 'CORPORATE_WELLNESS', 'COACH_STUDIO'] as const).find((v) => v === o.vertical) ?? 'GYM_CHAIN';
    return {
      v: 1,
      name,
      vertical,
      brandColor: typeof o.brandColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.brandColor) ? o.brandColor : '#080e18',
      welcome: typeof o.welcome === 'string' ? o.welcome.slice(0, 90) : `${name} × GRAVL`,
      logoUrl: isImage(o.logoUrl) ? o.logoUrl : undefined,
      isoUrl: isImage(o.isoUrl) ? o.isoUrl : undefined,
    };
  } catch {
    return null;
  }
}
