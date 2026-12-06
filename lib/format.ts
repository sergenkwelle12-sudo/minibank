/** 185000 → "185 000 FCFA" (same format as the PHP version) */
export function fcfa(amount: number | string): string {
  return `${Math.round(Number(amount)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

const zone = { timeZone: 'Africa/Douala' } as const;

/** "06 Dec 2026" */
export function day(d: Date | string): string {
  return new Intl.DateTimeFormat('en-GB', { ...zone, day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(d));
}

/** "06 Dec 2026, 14:05" */
export function dayTime(d: Date | string): string {
  return `${day(d)}, ${new Intl.DateTimeFormat('en-GB', { ...zone, hour: '2-digit', minute: '2-digit' }).format(new Date(d))}`;
}

export function ucfirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Reads an amount from a form: a positive number with at most 2 decimals, or null. */
export function parseAmount(value: FormDataEntryValue | null): number | null {
  if (typeof value !== 'string' || !/^\d+(\.\d{1,2})?$/.test(value.trim())) return null;
  const n = Number(value);
  return n > 0 ? n : null;
}
