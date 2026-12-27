import { useMemo } from 'react';

export interface LocalDateParts {
  year: number;
  /** 0-indexed month (0 = January, 11 = December) */
  month: number;
  day: number;
}

export interface TimeZoneOverrideInput {
  source?: string;
  timeZone?: string;
}

export function getDeviceTimeZone(): string {
  if (typeof Intl === 'undefined') return 'UTC';
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/**
 * Resolve the user's real active IANA timezone.
 * - Uses an explicit GPS/IP/manual timezone override when provided.
 * - Otherwise always falls back to the browser's live device timezone
 *   (`Intl.DateTimeFormat().resolvedOptions().timeZone`).
 */
export function resolveUserTimeZone(
  override?: TimeZoneOverrideInput | string | null,
): string {
  if (typeof override === 'string') {
    const trimmed = override.trim();
    if (trimmed) return trimmed;
    return getDeviceTimeZone();
  }
  if (
    override?.timeZone &&
    (override.source === 'gps' || override.source === 'ip' || override.source === 'manual')
  ) {
    return override.timeZone;
  }
  return getDeviceTimeZone();
}

function toDate(dateOrMs: Date | number): Date {
  return dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs);
}

export function getLocalDateParts(
  dateOrMs: Date | number,
  timeZone: string = getDeviceTimeZone(),
): LocalDateParts {
  const date = toDate(dateOrMs);
  const safeTz = timeZone || getDeviceTimeZone();
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: safeTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const y = Number(parts.find((p) => p.type === 'year')?.value);
    const m = Number(parts.find((p) => p.type === 'month')?.value);
    const d = Number(parts.find((p) => p.type === 'day')?.value);
    if (Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)) {
      return { year: y, month: m - 1, day: d };
    }
  } catch {
    // fallback to device Date getters
  }
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
  };
}

export function formatLocalDateDDMMYY(
  dateOrMs: Date | number,
  timeZone: string = getDeviceTimeZone(),
): string {
  const { year, month, day } =
    typeof dateOrMs === 'number' || dateOrMs instanceof Date
      ? getLocalDateParts(dateOrMs, timeZone)
      : getLocalDateParts(Date.now(), timeZone);
  return `${String(day).padStart(2, '0')}.${String(month + 1).padStart(2, '0')}.${String(year).slice(-2)}`;
}

export function formatDatePartsDDMMYY(parts: LocalDateParts): string {
  return `${String(parts.day).padStart(2, '0')}.${String(parts.month + 1).padStart(2, '0')}.${String(parts.year).slice(-2)}`;
}

export function getLocalHour(
  dateOrMs: Date | number,
  timeZone: string = getDeviceTimeZone(),
): number {
  const date = toDate(dateOrMs);
  const safeTz = timeZone || getDeviceTimeZone();
  try {
    const raw = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hour12: false,
      timeZone: safeTz,
    }).format(date);
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed)) return parsed % 24;
  } catch {
    // fallback to device hour
  }
  return date.getHours();
}

export function formatLocalClock(
  dateOrMs: Date | number,
  timeZone: string = getDeviceTimeZone(),
  options?: {
    bcp47?: string;
    hour12?: boolean;
    withSeconds?: boolean;
  },
): string {
  const date = toDate(dateOrMs);
  const safeTz = timeZone || getDeviceTimeZone();
  try {
    return new Intl.DateTimeFormat(options?.bcp47 || 'en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      ...(options?.withSeconds ? { second: '2-digit' } : {}),
      hour12: options?.hour12 ?? false,
      timeZone: safeTz,
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, options?.withSeconds ? 8 : 5);
  }
}

export function getTimeZoneShortLabel(
  dateOrMs: Date | number,
  timeZone: string = getDeviceTimeZone(),
): string {
  const date = toDate(dateOrMs);
  const safeTz = timeZone || getDeviceTimeZone();
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: safeTz,
      timeZoneName: 'short',
    }).formatToParts(date);
    const abbr = parts.find((p) => p.type === 'timeZoneName')?.value?.trim();
    if (abbr) return abbr;
  } catch {
    // fallback to IANA ID
  }
  return safeTz;
}

export function formatTimeZoneLabel(
  dateOrMs: Date | number,
  timeZone: string = getDeviceTimeZone(),
): string {
  const safeTz = timeZone || getDeviceTimeZone();
  const short = getTimeZoneShortLabel(dateOrMs, safeTz);
  if (!short || short === safeTz) return safeTz;
  return `${short} · ${safeTz}`;
}

export function useUserTimezone(override?: TimeZoneOverrideInput | string | null) {
  const userTimezone = useMemo(() => resolveUserTimeZone(override), [override]);

  return useMemo(
    () => ({
      userTimezone,
      shortLabel: getTimeZoneShortLabel(Date.now(), userTimezone),
      label: formatTimeZoneLabel(Date.now(), userTimezone),
      getDateParts: (dateOrMs: Date | number = Date.now()) =>
        getLocalDateParts(dateOrMs, userTimezone),
      formatDateDDMMYY: (dateOrMs: Date | number = Date.now()) =>
        formatLocalDateDDMMYY(dateOrMs, userTimezone),
      formatClock: (
        dateOrMs: Date | number = Date.now(),
        options?: { bcp47?: string; hour12?: boolean; withSeconds?: boolean },
      ) => formatLocalClock(dateOrMs, userTimezone, options),
      getHour: (dateOrMs: Date | number = Date.now()) => getLocalHour(dateOrMs, userTimezone),
      getShortLabel: (dateOrMs: Date | number = Date.now()) =>
        getTimeZoneShortLabel(dateOrMs, userTimezone),
      getLabel: (dateOrMs: Date | number = Date.now()) =>
        formatTimeZoneLabel(dateOrMs, userTimezone),
    }),
    [userTimezone],
  );
}
