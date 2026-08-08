import { describe, it, expect } from 'vitest';
import { parseVenueDateTime, toVenueTime, isDstTransition, addMinutesToIso } from '../timezoneUtils';
import { calculateAvailableSlots } from '../availabilityEngine';
import { generateSeedData } from '../../db/seedData';
import { AvailabilityRequest, VenueContext } from '../types';
import { DateTime } from 'luxon';

describe('Timezone & Zomertijd/Wintertijd (DST) Afhandeling — Extended Tests', () => {
  const seed = generateSeedData();
  const venueA = seed.venues[0];

  const contextA: VenueContext = {
    timezone: 'Europe/Amsterdam',
    tables: seed.tables.filter((t) => t.venue_id === venueA.id),
    opening_windows: [
      { id: 'w-dst', venue_id: venueA.id, weekday: 0, open_time: '00:00', close_time: '23:59', service_type: 'diner' },
    ],
    closures: [],
    policy: seed.policies[0],
    existing_reservations: [],
  };

  it('1. Herkent de overgang naar Zomertijd (Maart: UTC+1 naar UTC+2)', () => {
    const springDst = isDstTransition('2026-03-29', 'Europe/Amsterdam');
    expect(springDst.isDst).toBe(true);
    expect(springDst.offsetMinutes).toBe(120); // +02:00 offset

    const dt = parseVenueDateTime('2026-03-29', '19:00', 'Europe/Amsterdam');
    expect(dt.offset).toBe(120);
    expect(dt.toISO()).toContain('+02:00');
  });

  it('2. Herkent de overgang naar Wintertijd (Oktober: UTC+2 naar UTC+1)', () => {
    const autumnDst = isDstTransition('2026-10-25', 'Europe/Amsterdam');
    expect(autumnDst.isDst).toBe(false);
    expect(autumnDst.offsetMinutes).toBe(60); // +01:00 offset

    const dt = parseVenueDateTime('2026-10-25', '19:00', 'Europe/Amsterdam');
    expect(dt.offset).toBe(60);
    expect(dt.toISO()).toContain('+01:00');
  });

  it('3. Berekent correcte timestamptz ISO-strings op de dag van de zomertijdovergang', () => {
    const req: AvailabilityRequest = {
      venue_id: venueA.id,
      date: '2026-03-29',
      party_size: 2,
    };

    const result = calculateAvailableSlots(req, contextA);
    expect(result.is_open).toBe(true);

    const slot1900 = result.available_slots.find((s) => s.start_time.includes('19:00'));
    expect(slot1900).toBeDefined();
    expect(slot1900?.start_time).toContain('+02:00');

    const venueTimeObj = toVenueTime(slot1900!.start_time, 'Europe/Amsterdam');
    expect(venueTimeObj.hour).toBe(19);
    expect(venueTimeObj.minute).toBe(0);
  });

  it('4. Berekent een reservering die exact OVER de DST-grens heen gaat (Zomertijd 02:00 -> 03:00 sprong)', () => {
    // On March 29, 2026 at 02:00, clocks jump forward to 03:00 (+01:00 -> +02:00).
    // A 120-minute reservation starting at 01:00 (+01:00) should end at 04:00 (+02:00).
    const startIso = '2026-03-29T01:00:00.000+01:00';
    const endIso = addMinutesToIso(startIso, 120, 'Europe/Amsterdam');

    const endDt = DateTime.fromISO(endIso, { setZone: true }).setZone('Europe/Amsterdam');
    expect(endDt.hour).toBe(4); // 01:00 + 2 real hours across 1h DST jump = 04:00 local time
    expect(endDt.offset).toBe(120); // Now in +02:00 offset!
  });

  it('5. Berekent een reservering die exact OVER de Wintertijd DST-grens heen gaat (Oktober 03:00 -> 02:00 sprong)', () => {
    // On October 25, 2026 at 03:00, clocks jump backward to 02:00 (+02:00 -> +01:00).
    // A 120-minute reservation starting at 01:30 (+02:00) should end at 02:30 (+01:00).
    const startIso = '2026-10-25T01:30:00.000+02:00';
    const endIso = addMinutesToIso(startIso, 120, 'Europe/Amsterdam');

    const endDt = DateTime.fromISO(endIso, { setZone: true }).setZone('Europe/Amsterdam');
    expect(endDt.hour).toBe(2); // 01:30 + 2 real hours minus 1h DST backward shift = 02:30 local time
    expect(endDt.offset).toBe(60); // Now in +01:00 offset!
  });
});
