const twoDigits = (value: number) => String(value).padStart(2, '0');

const LOCALE = 'pt-BR';

export const formatNumber = (value: number, decimals = 1) =>
  value.toLocaleString(LOCALE, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export const formatKm = (value: number) => `${formatNumber(value)} km`;
export const formatVolume = (value: number) => `${formatNumber(value)} m³`;
export const formatWeight = (value: number) => `${formatNumber(value, 0)} kg`;
/** Up to three decimals, for small packages: 0,025 m³. */
export const formatPackageVolume = (value: number) => `${formatNumber(value, 3)} m³`;
export const formatMoney = (value: number) => value.toLocaleString(LOCALE, { style: 'currency', currency: 'BRL' });
export const formatPercent = (value: number) => `${Math.round(value)}%`;

export function formatTime(minutes: number) {
  const total = Math.round(minutes);
  return `${twoDigits(Math.floor(total / 60) % 24)}:${twoDigits(total % 60)}`;
}

export function formatDuration(minutes: number) {
  const total = Math.round(minutes);
  return `${Math.floor(total / 60)}h${twoDigits(total % 60)}`;
}

export const formatTimeRange = (start: number, end: number) => `${formatTime(start)}–${formatTime(end)}`;

/** UTC keeps the day stable in any time zone. */
export const formatDate = (isoDate: string) =>
  new Date(isoDate).toLocaleDateString(LOCALE, { timeZone: 'UTC' });

export function formatKmDifference(difference: number) {
  if (Math.abs(difference) < 0.05) return 'mesma distância';
  return `${difference > 0 ? '+' : '−'}${formatKm(Math.abs(difference))}`;
}

export const pluralize = (count: number, singular: string) =>
  `${count} ${singular}${count === 1 ? '' : 's'}`;

export function parseTime(text: string) {
  const [hours, minutes] = text.split(':').map(Number);
  return hours * 60 + minutes;
}
