import { DateTime } from 'luxon';

/**
 * Timezone utilities using Luxon for accurate timestamptz calculations
 * and Daylight Saving Time (DST) transition handling in venue timezones (e.g., Europe/Amsterdam).
 */

export interface VenueTime {
  iso: string; // ISO 8601 string with offset (e.g. 2026-03-29T18:00:00.000+02:00)
  dateTime: DateTime;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekday: number; // 0=Sunday, 1=Monday, ..., 6=Saturday
  offsetMinutes: number;
}

/**
 * Parse an ISO date string or date + time string in the venue's timezone.
 */
export function parseVenueDateTime(
  dateStr: string, // 'YYYY-MM-DD' or ISO string
  timeStr: string = '00:00', // 'HH:mm'
  zone: string = 'Europe/Amsterdam'
): DateTime {
  if (dateStr.includes('T')) {
    return DateTime.fromISO(dateStr, { setZone: true }).setZone(zone);
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);
  
  return DateTime.fromObject(
    { year, month, day, hour, minute, second: 0, millisecond: 0 },
    { zone }
  );
}

/**
 * Converts a JS Date or ISO string into a rich VenueTime object in the specified timezone.
 */
export function toVenueTime(isoOrDate: string | Date, zone: string = 'Europe/Amsterdam'): VenueTime {
  const dt = typeof isoOrDate === 'string' 
    ? DateTime.fromISO(isoOrDate).setZone(zone)
    : DateTime.fromJSDate(isoOrDate).setZone(zone);

  // Luxon weekday: 1=Mon, ..., 7=Sun -> convert to 0=Sun, 1=Mon, ..., 6=Sat
  const weekday = dt.weekday === 7 ? 0 : dt.weekday;

  return {
    iso: dt.toISO() ?? '',
    dateTime: dt,
    year: dt.year,
    month: dt.month,
    day: dt.day,
    hour: dt.hour,
    minute: dt.minute,
    weekday,
    offsetMinutes: dt.offset,
  };
}

/**
 * Add minutes to an ISO timestamptz string, returning an ISO string preserving the zone offset.
 */
export function addMinutesToIso(isoStr: string, minutes: number, zone: string = 'Europe/Amsterdam'): string {
  const dt = DateTime.fromISO(isoStr, { setZone: true }).setZone(zone);
  return dt.plus({ minutes }).toISO() ?? '';
}

/**
 * Checks if a given datetime falls within a DST transition boundary (e.g. spring forward or autumn back).
 */
export function isDstTransition(dateStr: string, zone: string = 'Europe/Amsterdam'): {
  isDst: boolean;
  offsetName: string;
  offsetMinutes: number;
} {
  const dt = parseVenueDateTime(dateStr, '12:00', zone);
  return {
    isDst: dt.isInDST,
    offsetName: dt.offsetNameShort ?? '',
    offsetMinutes: dt.offset,
  };
}
