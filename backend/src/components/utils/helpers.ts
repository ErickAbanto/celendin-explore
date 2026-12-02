export function cleanText(value: unknown, max: number): string {
  return String(value ?? '').trim().slice(0, max);
}

export function slugifyId(prefix: string, text: unknown): string {
  const base = String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const suffix = Date.now().toString(36).slice(-4);
  return `${prefix}-${base || 'item'}-${suffix}`;
}

export function toPlainObject<T extends { imagen?: string }>(
  doc: (T & { toObject?: () => T }) | null
): T | null {
  if (!doc) return doc;
  const obj: T = doc.toObject ? doc.toObject() : { ...doc };
  if (typeof obj.imagen === 'string' && obj.imagen.startsWith('/images/')) {
    obj.imagen = '';
  }
  return obj;
}

export function normalizePhonePair(
  rawInput: unknown,
  whatsappInput: unknown,
  fallback = '51976000000'
): { telefono: string; whatsapp: string } {
  const rawPhone = cleanText(rawInput || whatsappInput || `+${fallback}`, 25);
  const digitsOnly = String(whatsappInput || rawPhone).replace(/\D/g, '');
  const whatsapp =
    digitsOnly.length === 9 && digitsOnly.startsWith('9')
      ? `51${digitsOnly}`
      : digitsOnly || fallback;
  const telefono = rawPhone.startsWith('+') ? rawPhone : `+${whatsapp}`;
  return { telefono, whatsapp };
}

export function computeAverageRating(
  ratingSum: number,
  resenasCount: number
): string {
  return resenasCount > 0 ? (ratingSum / resenasCount).toFixed(1) : '0.0';
}
