const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600], ['month', 30 * 24 * 3600], ['week', 7 * 24 * 3600],
  ['day', 24 * 3600], ['hour', 3600], ['minute', 60],
];
const format = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'short' });

/** "Edited just now", "Edited 3 hr. ago", "Edited yesterday" (in the browser's language) */
export function editedAgo(timestamp: number, now = Date.now()): string {
  const seconds = (timestamp - now) / 1000;
  if (Math.abs(seconds) < 60) return 'Edited just now';
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return `Edited ${format.format(Math.round(seconds / size), unit)}`;
  }
  return 'Edited just now';
}
