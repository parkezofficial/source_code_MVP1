/** Formats a numeric rupee amount with Indian locale grouping and no decimals. */
export function formatMoney(value: number): string {
  const safeValue = Math.max(0, Math.round(value));
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(safeValue)}`;
}

/** Formats a duration in seconds into `HH:MM:SS` for live session clocks. */
export function formatClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
}

/** Formats a countdown in seconds into `MM:SS` for short grace/request windows. */
export function formatShortTime(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Formats whole minutes into a compact human-readable duration (`hr` / `min`). */
export function formatDuration(minutes: number): string {
  const safeMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safeMinutes / 60);
  const rest = safeMinutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} hr${hours === 1 ? '' : 's'}` : `${hours} hr ${rest} min`;
}

/** Builds a sanitized `tel:` deep link URI from a display phone string. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
