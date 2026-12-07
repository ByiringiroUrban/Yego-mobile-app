const RWF = new Intl.NumberFormat('en-RW', {
  maximumFractionDigits: 0,
});

/** 4200 -> "RWF 4,200" */
export function formatCurrency(amount: number, withSuffix = false): string {
  const rounded = Math.round(amount);
  return withSuffix ? `${RWF.format(rounded)} RWF` : `RWF ${RWF.format(rounded)}`;
}

/** Compact money for dense tiles: 4200 -> "4.2k" */
export function formatCompactCurrency(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1000) return `${(amount / 1000).toFixed(1)}k`;
  return `${Math.round(amount)}`;
}

/** Rounds a fare to the nearest 50 RWF so mock prices read like real tariffs. */
export function roundFare(amount: number): number {
  return Math.round(amount / 50) * 50;
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

export function formatDuration(minutes: number): string {
  const mins = Math.max(1, Math.round(minutes));
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** "2 min" style ETA used on live surfaces. */
export function formatEta(minutes: number): string {
  const mins = Math.max(0, Math.round(minutes));
  if (mins === 0) return 'Arriving';
  return `${mins} min`;
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} d ago`;
  return formatDateShort(iso);
}

export function formatPhone(dial: string, phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const grouped = digits.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
  return `${dial} ${grouped}`.trim();
}

export function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function maskPhone(dial: string, phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return `${dial} ${digits}`;
  return `${dial} ${digits.slice(0, 3)} ••• ${digits.slice(-3)}`;
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : plural ?? `${singular}s`;
}
