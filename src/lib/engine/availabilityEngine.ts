import { DateTime } from 'luxon';
import { Table, OpeningWindow, Closure, Policy, Reservation } from '../db/types';
import { AvailabilityRequest, AvailabilityResult, AvailableSlot, TableCombination, VenueContext } from './types';
import { parseVenueDateTime, toVenueTime, addMinutesToIso } from './timezoneUtils';

/**
 * Check if the venue is closed on a specific date due to closures.
 */
export function checkClosures(dateStr: string, closures: Closure[], zone: string = 'Europe/Amsterdam'): Closure | undefined {
  const targetDt = parseVenueDateTime(dateStr, '12:00', zone);
  
  return closures.find((c) => {
    const fromDt = DateTime.fromISO(c.date_from).setZone(zone);
    const toDt = DateTime.fromISO(c.date_to).setZone(zone);
    return targetDt >= fromDt.startOf('day') && targetDt <= toDt.endOf('day');
  });
}

/**
 * Get matching opening windows for a specific date and weekday.
 */
export function getOpeningWindowsForDate(dateStr: string, windows: OpeningWindow[], zone: string = 'Europe/Amsterdam'): OpeningWindow[] {
  const venueTime = toVenueTime(parseVenueDateTime(dateStr, '12:00', zone).toJSDate(), zone);
  
  return windows.filter((w) => {
    if (w.weekday !== venueTime.weekday) return false;
    if (w.valid_from && dateStr < w.valid_from) return false;
    if (w.valid_to && dateStr > w.valid_to) return false;
    return true;
  });
}

/**
 * Finds all valid single tables or table combinations for a given party size.
 */
export function findTableCombinations(
  partySize: number,
  tables: Table[],
  areaPref?: string
): TableCombination[] {
  const activeTables = tables.filter((t) => t.active);
  const filteredTables = areaPref
    ? activeTables.filter((t) => t.area_id === areaPref || t.number.toLowerCase().includes(areaPref.toLowerCase()))
    : activeTables;

  const results: TableCombination[] = [];

  // 1. Single tables that fit partySize
  for (const t of filteredTables) {
    if (t.min_seats <= partySize && t.max_seats >= partySize) {
      results.push({
        table_ids: [t.id],
        table_numbers: [t.number],
        total_max_seats: t.max_seats,
        total_min_seats: t.min_seats,
        area_id: t.area_id,
      });
    }
  }

  // Sort single table matches by best fit (minimizing excess seats)
  results.sort((a, b) => a.total_max_seats - b.total_max_seats);

  // 2. Pair combinations if no single table or as secondary option
  for (let i = 0; i < activeTables.length; i++) {
    for (let j = i + 1; j < activeTables.length; j++) {
      const t1 = activeTables[i];
      const t2 = activeTables[j];
      
      if (t1.area_id !== t2.area_id) continue;
      
      const isCombinable = (t1.combinable_with && t1.combinable_with.includes(t2.id)) ||
                          (t2.combinable_with && t2.combinable_with.includes(t1.id));
      
      if (isCombinable) {
        const combinedMax = t1.max_seats + t2.max_seats;
        const combinedMin = Math.min(t1.min_seats, t2.min_seats);
        
        if (combinedMin <= partySize && combinedMax >= partySize) {
          results.push({
            table_ids: [t1.id, t2.id],
            table_numbers: [t1.number, t2.number],
            total_max_seats: combinedMax,
            total_min_seats: combinedMin,
            area_id: t1.area_id,
          });
        }
      }
    }
  }

  return results;
}

/**
 * Checks if table(s) are free during candidate time including turnaround buffer_min.
 */
export function areTablesAvailable(
  candidateStartIso: string,
  candidateBufferEndIso: string,
  tableIds: string[],
  existingReservations: Reservation[],
  bufferMin: number,
  zone: string = 'Europe/Amsterdam'
): boolean {
  const candidateStart = DateTime.fromISO(candidateStartIso).setZone(zone);
  const candidateBufferEnd = DateTime.fromISO(candidateBufferEndIso).setZone(zone);

  for (const res of existingReservations) {
    if (res.status === 'cancelled') continue;

    // Check table intersection
    const hasTableOverlap = res.table_ids.some((id) => tableIds.includes(id));
    if (!hasTableOverlap) continue;

    // Existing reservation range including its buffer_min
    const resStart = DateTime.fromISO(res.start_time).setZone(zone);
    const resBufferEnd = DateTime.fromISO(res.end_time).setZone(zone).plus({ minutes: bufferMin });

    // Range overlap check: [A_start, A_end) overlaps [B_start, B_end) if A_start < B_end AND A_end > B_start
    if (candidateStart < resBufferEnd && candidateBufferEnd > resStart) {
      return false; // Table occupied or in turnaround buffer!
    }
  }

  return true;
}

/**
 * Checks pacing: validates that max_concurrent_guests limit is not exceeded at any 15-min interval.
 */
export function evaluatePacing(
  candidateStartIso: string,
  candidateEndIso: string,
  partySize: number,
  existingReservations: Reservation[],
  maxConcurrentGuests: number,
  zone: string = 'Europe/Amsterdam'
): boolean {
  const startDt = DateTime.fromISO(candidateStartIso).setZone(zone);
  const endDt = DateTime.fromISO(candidateEndIso).setZone(zone);

  let currentTick = startDt;
  while (currentTick < endDt) {
    const tickIso = currentTick.toISO();
    
    // Sum party size of all active reservations running during this 15-min tick
    let currentConcurrentGuests = 0;
    for (const res of existingReservations) {
      if (res.status === 'cancelled') continue;
      const resStart = DateTime.fromISO(res.start_time).setZone(zone);
      const resEnd = DateTime.fromISO(res.end_time).setZone(zone);

      if (currentTick >= resStart && currentTick < resEnd) {
        currentConcurrentGuests += res.party_size;
      }
    }

    if (currentConcurrentGuests + partySize > maxConcurrentGuests) {
      return false; // Pacing limit exceeded
    }

    currentTick = currentTick.plus({ minutes: 15 });
  }

  return true;
}

/**
 * Core Deterministic Calculation Engine
 */
export function calculateAvailableSlots(
  request: AvailabilityRequest,
  context: VenueContext
): AvailabilityResult {
  const { date, party_size, area_pref } = request;
  const { timezone, tables, opening_windows, closures, policy, existing_reservations } = context;

  // 1. Closure Check
  const closure = checkClosures(date, closures, timezone);
  if (closure) {
    return {
      date,
      party_size,
      is_open: false,
      close_reason: closure.reason || 'De zaak is gesloten op deze datum.',
      available_slots: [],
      alternatives: { other_times: [], waitlist_recommended: false },
    };
  }

  // 2. Opening Windows Check
  const windows = getOpeningWindowsForDate(date, opening_windows, timezone);
  if (windows.length === 0) {
    return {
      date,
      party_size,
      is_open: false,
      close_reason: 'Geen openingstijden bekend voor deze dag.',
      available_slots: [],
      alternatives: { other_times: [], waitlist_recommended: false },
    };
  }

  // 3. Find Table Combinations that fit party_size
  const candidateCombinations = findTableCombinations(party_size, tables, area_pref);
  
  const slots: AvailableSlot[] = [];
  const diningDuration = policy.dining_duration_min;
  const bufferMin = policy.buffer_min; // Turnaround buffer

  // Iterate through opening windows (e.g. Lunch 12:00-15:00, Diner 17:00-22:00)
  for (const window of windows) {
    const windowStart = parseVenueDateTime(date, window.open_time, timezone);
    const windowClose = parseVenueDateTime(date, window.close_time, timezone);

    // Generate slots every 30 minutes
    let slotStart = windowStart;
    const lastPossibleStart = windowClose.minus({ minutes: diningDuration });

    while (slotStart <= lastPossibleStart) {
      const startIso = slotStart.toISO() ?? '';
      const endIso = addMinutesToIso(startIso, diningDuration, timezone);
      const bufferEndIso = addMinutesToIso(endIso, bufferMin, timezone);

      // Check pacing
      const pacingOk = evaluatePacing(
        startIso,
        endIso,
        party_size,
        existing_reservations,
        policy.max_concurrent_guests,
        timezone
      );

      if (!pacingOk) {
        slots.push({
          start_time: startIso,
          end_time: endIso,
          buffer_end_time: bufferEndIso,
          table_combination: candidateCombinations[0] || { table_ids: [], table_numbers: [], total_max_seats: 0, total_min_seats: 0, area_id: '' },
          available: false,
          block_reason: `Pacing-limiet van ${policy.max_concurrent_guests} gasten bereikt.`,
          machine_explanation: {
            code: 'PACING_LIMIT_EXCEEDED',
            details: `Maximum concurrent guest capacity (${policy.max_concurrent_guests}) reached at ${slotStart.toFormat('HH:mm')}.`,
          },
        });
        slotStart = slotStart.plus({ minutes: 30 });
        continue;
      }

      // Check candidate table availability
      let assignedCombination: TableCombination | null = null;

      if (candidateCombinations.length === 0) {
        slots.push({
          start_time: startIso,
          end_time: endIso,
          buffer_end_time: bufferEndIso,
          table_combination: { table_ids: [], table_numbers: [], total_max_seats: 0, total_min_seats: 0, area_id: '' },
          available: false,
          block_reason: `Geen geschikte tafel gevonden voor ${party_size} personen.`,
          machine_explanation: {
            code: 'TABLE_UNAVAILABLE',
            details: `No active table or table combination matches party size ${party_size}.`,
          },
        });
        slotStart = slotStart.plus({ minutes: 30 });
        continue;
      }

      for (const comb of candidateCombinations) {
        const free = areTablesAvailable(startIso, bufferEndIso, comb.table_ids, existing_reservations, bufferMin, timezone);
        if (free) {
          assignedCombination = comb;
          break; // Found best fit table!
        }
      }

      if (assignedCombination) {
        slots.push({
          start_time: startIso,
          end_time: endIso,
          buffer_end_time: bufferEndIso,
          table_combination: assignedCombination,
          available: true,
          machine_explanation: {
            code: 'AVAILABLE',
            details: `Table(s) ${assignedCombination.table_numbers.join('+')} assigned. Duration ${diningDuration}m + ${bufferMin}m buffer.`,
          },
        });
      } else {
        slots.push({
          start_time: startIso,
          end_time: endIso,
          buffer_end_time: bufferEndIso,
          table_combination: candidateCombinations[0],
          available: false,
          block_reason: `Alle tafels bezet of in buffer rond ${slotStart.toFormat('HH:mm')}.`,
          machine_explanation: {
            code: 'BUFFER_OVERLAP',
            details: `Target tables occupied or holding turnaround buffer of ${bufferMin}m.`,
          },
        });
      }

      slotStart = slotStart.plus({ minutes: 30 });
    }
  }

  const availableTimes = slots.filter((s) => s.available).map((s) => s.start_time);

  return {
    date,
    party_size,
    is_open: true,
    available_slots: slots,
    alternatives: {
      other_times: availableTimes,
      waitlist_recommended: availableTimes.length === 0 && policy.waitlist_enabled,
    },
  };
}
