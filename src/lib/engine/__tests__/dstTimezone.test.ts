import { describe, it, expect } from 'vitest';
import { parseVenueDateTime, toVenueTime, isDstTransition } from '../timezoneUtils';
import { calculateAvailableSlots } from '../availabilityEngine';
import { generateSeedData } from '../../db/seedData';
import { AvailabilityRequest, VenueContext } from '../types';

describe('Timezone & Zomertijd/Wintertijd (DST) Afhandeling', () => {
  const seed = generateSeedData();
  const venueA = seed.venues[0];

  const contextA: VenueContext = {
    timezone: 'Europe/Amsterdam',
    tables: seed.tables.filter((t) => t.venue_id === venueA.id),
    opening_windows: [
      // Open every day for testing DST
      { id: 'w-dst', venue_id: venueA.id, weekday: 0, open_time: '12:00', close_time: '23:00', service_type: 'diner' },
    ],
    closures: [],
    policy: seed.policies[0],
    existing_reservations: [],
  };

  it('herkent de overgang naar Zomertijd (Maart: UTC+1 naar UTC+2)', () => {
    // March 29, 2026: Clocks shift forward 02:00 -> 03:00 in Europe/Amsterdam
    const springDst = isDstTransition('2026-03-29', 'Europe/Amsterdam');
    expect(springDst.isDst).toBe(true);
    expect(springDst.offsetMinutes).toBe(120); // +02:00 offset

    const dt = parseVenueDateTime('2026-03-29', '19:00', 'Europe/Amsterdam');
    expect(dt.offset).toBe(120);
    expect(dt.toISO()).toContain('+02:00');
  });

  it('herkent de overgang naar Wintertijd (Oktober: UTC+2 naar UTC+1)', () => {
    // October 25, 2026: Clocks shift backward 03:00 -> 02:00 in Europe/Amsterdam
    const autumnDst = isDstTransition('2026-10-25', 'Europe/Amsterdam');
    expect(autumnDst.isDst).toBe(false);
    expect(autumnDst.offsetMinutes).toBe(60); // +01:00 offset

    const dt = parseVenueDateTime('2026-10-25', '19:00', 'Europe/Amsterdam');
    expect(dt.offset).toBe(60);
    expect(dt.toISO()).toContain('+01:00');
  });

  it('berekent correcte timestamptz ISO-strings op de dag van de zomertijdovergang', () => {
    // Sunday March 29, 2026 (Day of Spring DST shift)
    const req: AvailabilityRequest = {
      venue_id: venueA.id,
      date: '2026-03-29',
      party_size: 2,
    };

    const result = calculateAvailableSlots(req, contextA);
    expect(result.is_open).toBe(true);

    const slot1900 = result.available_slots.find((s) => s.start_time.includes('19:00'));
    expect(slot1900).toBeDefined();
    // Must contain +02:00 offset for summer time
    expect(slot1900?.start_time).toContain('+02:00');

    const venueTimeObj = toVenueTime(slot1900!.start_time, 'Europe/Amsterdam');
    expect(venueTimeObj.hour).toBe(19);
    expect(venueTimeObj.minute).toBe(0);
  });
});
