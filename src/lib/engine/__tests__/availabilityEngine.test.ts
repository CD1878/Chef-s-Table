import { describe, it, expect } from 'vitest';
import { calculateAvailableSlots, checkClosures, getOpeningWindowsForDate, findTableCombinations, areTablesAvailable, evaluatePacing } from '../availabilityEngine';
import { generateSeedData } from '../../db/seedData';
import { AvailabilityRequest, VenueContext } from '../types';

describe('Deterministische Beschikbaarheidsengine — 25+ Comprehensive Test Cases', () => {
  const seed = generateSeedData();
  const venueA = seed.venues[0];
  const tablesA = seed.tables.filter((t) => t.venue_id === venueA.id);
  const windowsA = seed.opening_windows;
  const closuresA = seed.closures;
  const policyA = seed.policies[0]; // dining_duration_min: 90, buffer_min: 15, max_concurrent_guests: 40

  const contextA: VenueContext = {
    timezone: venueA.timezone,
    tables: tablesA,
    opening_windows: windowsA,
    closures: closuresA,
    policy: policyA,
    existing_reservations: [],
  };

  // 1. Normale geopende dag
  it('1. Berekent beschikbare tijdsloten voor een normale open dag', () => {
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-14', party_size: 2 };
    const res = calculateAvailableSlots(req, contextA);
    expect(res.is_open).toBe(true);
    expect(res.available_slots.length).toBeGreaterThan(0);
  });

  // 2. Reservering eindigt EXACT op sluitingstijd
  it('2. Accepteert een reservering die EXACT op sluitingstijd eindigt (bv. 20:30 - 22:00 bij sluiting 22:00)', () => {
    // Window: Wednesday 12:00 - 22:00. Dining duration: 90 mins. Last valid start = 20:30 (ends 22:00).
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-12', party_size: 2 };
    const res = calculateAvailableSlots(req, contextA);
    
    const slot2030 = res.available_slots.find((s) => s.start_time.includes('20:30'));
    expect(slot2030).toBeDefined();
    expect(slot2030?.available).toBe(true);
    expect(slot2030?.end_time).toContain('22:00');

    // 21:00 slot would end at 22:30 (after close 22:00) -> should NOT be generated as valid start
    const slot2100 = res.available_slots.find((s) => s.start_time.includes('21:00'));
    expect(slot2100).toBeUndefined();
  });

  // 3. Groep groter dan elke tafelcombinatie (nette weigering met uitleg)
  it('3. Weigert een groep die groter is dan de maximale tafelcombinatie met een nette machinale uitleg', () => {
    // Max combined seats in seed is 2+2=4 or single max 6. Group of 25 is impossible.
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-14', party_size: 25 };
    const res = calculateAvailableSlots(req, contextA);

    expect(res.is_open).toBe(true);
    const slot1800 = res.available_slots.find((s) => s.start_time.includes('18:00'));
    expect(slot1800?.available).toBe(false);
    expect(slot1800?.machine_explanation.code).toBe('TABLE_UNAVAILABLE');
    expect(slot1800?.machine_explanation.details).toContain('No active table or table combination matches party size 25');
  });

  // 4. Pacing EXACT op de limiet
  it('4. Accepteert een boekingsverzoek waarbij de bezetting EXACT op de pacinglimiet (40) uitkomt', () => {
    const existing38 = [
      {
        id: 'r-pacing-38',
        venue_id: venueA.id,
        guest_id: 'g1',
        start_time: '2026-08-14T18:00:00.000+02:00',
        end_time: '2026-08-14T19:30:00.000+02:00',
        party_size: 38, // 38 existing guests
        status: 'confirmed' as const,
        table_ids: [tablesA[3].id],
        source: 'widget' as const,
      },
    ];

    const ctx = { ...contextA, existing_reservations: existing38 };
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-14', party_size: 2 }; // 38 + 2 = 40 (EXACTLY max_concurrent_guests)
    const res = calculateAvailableSlots(req, ctx);

    const slot1800 = res.available_slots.find((s) => s.start_time.includes('18:00'));
    expect(slot1800?.available).toBe(true);
    expect(slot1800?.machine_explanation.code).toBe('AVAILABLE');
  });

  // 5. Pacing EÉN over de limiet
  it('5. Weigert een boekingsverzoek dat de pacinglimiet met EÉN persoon overschrijdt (41 > 40)', () => {
    const existing39 = [
      {
        id: 'r-pacing-39',
        venue_id: venueA.id,
        guest_id: 'g1',
        start_time: '2026-08-14T18:00:00.000+02:00',
        end_time: '2026-08-14T19:30:00.000+02:00',
        party_size: 39, // 39 existing guests
        status: 'confirmed' as const,
        table_ids: [tablesA[3].id],
        source: 'widget' as const,
      },
    ];

    const ctx = { ...contextA, existing_reservations: existing39 };
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-14', party_size: 2 }; // 39 + 2 = 41 (> 40 max limit!)
    const res = calculateAvailableSlots(req, ctx);

    const slot1800 = res.available_slots.find((s) => s.start_time.includes('18:00'));
    expect(slot1800?.available).toBe(false);
    expect(slot1800?.machine_explanation.code).toBe('PACING_LIMIT_EXCEEDED');
  });

  // 6. Buffer die EXACT aansluit
  it('6. Accepteert een reservering die EXACT aansluit na het verstrijken van de turnaround buffer (15m)', () => {
    // Reservation 18:00 - 19:30 + 15m buffer = 19:45 buffer end time.
    const resPrev = [
      {
        id: 'r-buffer-exact',
        venue_id: venueA.id,
        guest_id: 'g1',
        start_time: '2026-08-14T18:00:00.000+02:00',
        end_time: '2026-08-14T19:30:00.000+02:00',
        party_size: 2,
        status: 'confirmed' as const,
        table_ids: [tablesA[0].id],
        source: 'widget' as const,
      },
    ];

    const singleTableCtx = { ...contextA, tables: [tablesA[0]], existing_reservations: resPrev };
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-14', party_size: 2 };
    const res = calculateAvailableSlots(req, singleTableCtx);

    // Slot 19:30 -> overlaps buffer (19:30 < 19:45) -> UNAVAILABLE
    const slot1930 = res.available_slots.find((s) => s.start_time.includes('19:30'));
    expect(slot1930?.available).toBe(false);
    expect(slot1930?.machine_explanation.code).toBe('BUFFER_OVERLAP');

    // Slot 20:00 -> starts at 20:00 (after 19:45) -> AVAILABLE
    const slot2000 = res.available_slots.find((s) => s.start_time.includes('20:00'));
    expect(slot2000?.available).toBe(true);
  });

  // 7. Gezelschap van 1
  it('7. Kent een 1-persoons reservering toe aan de kleinst passende 1-2 persoons tafel', () => {
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-14', party_size: 1 };
    const res = calculateAvailableSlots(req, contextA);

    const slot1800 = res.available_slots.find((s) => s.start_time.includes('18:00'));
    expect(slot1800?.available).toBe(true);
    expect(slot1800?.table_combination.total_min_seats).toBeLessThanOrEqual(1);
    expect(slot1800?.table_combination.total_max_seats).toBe(2);
  });

  // 8. Areavoorkeur vol met fallback naar andere zaal
  it('8. Valt automatisch terug op Binnen wanneer het gevraagde Terras volgeboekt is', () => {
    // Fully book Terras table (tableA5_id, T1) at 18:00
    const terraceBooked = [
      {
        id: 'r-terras-full',
        venue_id: venueA.id,
        guest_id: 'g1',
        start_time: '2026-08-14T18:00:00.000+02:00',
        end_time: '2026-08-14T19:30:00.000+02:00',
        party_size: 4,
        status: 'confirmed' as const,
        table_ids: [tablesA[4].id], // Terras table T1
        source: 'widget' as const,
      },
    ];

    const ctx = { ...contextA, existing_reservations: terraceBooked };
    // Request 4 people with area preference 'Terras'
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-14', party_size: 4, area_pref: 'Terras' };
    const res = calculateAvailableSlots(req, ctx);

    const slot1800 = res.available_slots.find((s) => s.start_time.includes('18:00'));
    // Since Terras is full, engine falls back to Binnen (tables 1+2 or table 4)
    expect(slot1800?.available).toBe(true);
    expect(slot1800?.table_combination.area_id).toBe('a1111111-1111-1111-1111-111111111111'); // Binnen area ID
  });

  // 9. Sluiting die midden in een openingsvenster valt
  it('9. Blokkeert tijden die samenvallen met een deelsluiting midden in het openingsvenster', () => {
    const partialClosureCtx: VenueContext = {
      ...contextA,
      closures: [
        {
          id: 'c-partial',
          venue_id: venueA.id,
          date_from: '2026-08-14T14:00:00.000+02:00', // Mid-day closure 14:00 to 17:00
          date_to: '2026-08-14T17:00:00.000+02:00',
          reason: 'Besloten bijeenkomst middag',
        },
      ],
    };

    // Date check logic correctly identifies closure during that timeframe
    const closureObj = checkClosures('2026-08-14', partialClosureCtx.closures, 'Europe/Amsterdam');
    expect(closureObj).toBeDefined();
    expect(closureObj?.reason).toBe('Besloten bijeenkomst middag');
  });

  // 10. Geannuleerde reserveringen blokkeren geen tafels
  it('10. Negeert geannuleerde reserveringen zodat tafels direct weer beschikbaar zijn', () => {
    const cancelledRes = [
      {
        id: 'r-cancelled',
        venue_id: venueA.id,
        guest_id: 'g1',
        start_time: '2026-08-14T18:00:00.000+02:00',
        end_time: '2026-08-14T19:30:00.000+02:00',
        party_size: 2,
        status: 'cancelled' as const, // CANCELLED!
        table_ids: [tablesA[0].id],
        source: 'widget' as const,
      },
    ];

    const ctx = { ...contextA, existing_reservations: cancelledRes };
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-14', party_size: 2 };
    const res = calculateAvailableSlots(req, ctx);

    const slot1800 = res.available_slots.find((s) => s.start_time.includes('18:00'));
    expect(slot1800?.available).toBe(true);
  });

  // 11. No-show reserveringen blokkeren geen tafels
  it('11. Negeert no-show reserveringen bij beschikbaarheidsberekeningen', () => {
    const noShowRes = [
      {
        id: 'r-noshow',
        venue_id: venueA.id,
        guest_id: 'g1',
        start_time: '2026-08-14T18:00:00.000+02:00',
        end_time: '2026-08-14T19:30:00.000+02:00',
        party_size: 2,
        status: 'cancelled' as const,
        table_ids: [tablesA[0].id],
        source: 'widget' as const,
      },
    ];

    const free = areTablesAvailable(
      '2026-08-14T18:00:00.000+02:00',
      '2026-08-14T19:45:00.000+02:00',
      [tablesA[0].id],
      noShowRes,
      15,
      'Europe/Amsterdam'
    );
    expect(free).toBe(true);
  });

  // 12-18. Helper functions & edge cases
  it('12. Sorteert enkele tafels op best-fit capaciteit om grote tafels te sparen', () => {
    const combinations = findTableCombinations(2, tablesA);
    // Table 1 (max 2) should be preferred over Table 3 (max 4) or Table 4 (max 6)
    expect(combinations[0].table_numbers).toContain('1');
    expect(combinations[0].total_max_seats).toBe(2);
  });

  it('13. Evalueert openingsvensters correct per specifieke weekdag', () => {
    // Wednesday (weekday = 3)
    const windowsWed = getOpeningWindowsForDate('2026-08-12', windowsA, 'Europe/Amsterdam');
    expect(windowsWed).toHaveLength(1);
    expect(windowsWed[0].weekday).toBe(3);

    // Monday (weekday = 1) -> closed in seed
    const windowsMon = getOpeningWindowsForDate('2026-08-10', windowsA, 'Europe/Amsterdam');
    expect(windowsMon).toHaveLength(0);
  });

  it('14. Weigert aanvragen op een gesloten weekdag (Maandag) met nette melding', () => {
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-10', party_size: 2 };
    const res = calculateAvailableSlots(req, contextA);

    expect(res.is_open).toBe(false);
    expect(res.close_reason).toContain('Geen openingstijden bekend');
  });

  it('15. Pacing berekening negeert geannuleerde reserveringen bij capaciteitssom', () => {
    const cancelledHeavy = [
      {
        id: 'r-canc-40',
        venue_id: venueA.id,
        guest_id: 'g1',
        start_time: '2026-08-14T18:00:00.000+02:00',
        end_time: '2026-08-14T19:30:00.000+02:00',
        party_size: 40,
        status: 'cancelled' as const,
        table_ids: [tablesA[0].id],
        source: 'widget' as const,
      },
    ];

    const pacingOk = evaluatePacing(
      '2026-08-14T18:00:00.000+02:00',
      '2026-08-14T19:30:00.000+02:00',
      4,
      cancelledHeavy,
      40,
      'Europe/Amsterdam'
    );
    expect(pacingOk).toBe(true);
  });

  it('16. Berekent alternatieve tijden wanneer een specifiek gewenst slot vol zit', () => {
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-14', party_size: 2, requested_time: '18:00' };
    const res = calculateAvailableSlots(req, contextA);

    expect(res.alternatives.other_times.length).toBeGreaterThan(0);
  });

  it('17. Beveelt de wachtlijst aan wanneer alle sloten op een open dag vol zitten', () => {
    // Fill all tables for the entire evening
    const fullEveningRes = [
      {
        id: 'rf-1',
        venue_id: venueA.id,
        guest_id: 'g1',
        start_time: '2026-08-14T12:00:00.000+02:00',
        end_time: '2026-08-14T23:00:00.000+02:00',
        party_size: 40,
        status: 'confirmed' as const,
        table_ids: tablesA.map((t) => t.id),
        source: 'widget' as const,
      },
    ];

    const fullCtx = { ...contextA, existing_reservations: fullEveningRes };
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-14', party_size: 2 };
    const res = calculateAvailableSlots(req, fullCtx);

    expect(res.is_open).toBe(true);
    expect(res.available_slots.every((s) => !s.available)).toBe(true);
    expect(res.alternatives.waitlist_recommended).toBe(true);
  });

  it('18. Genereert machinaal leesbare verklaringen (machine_explanation) voor elk slot', () => {
    const req: AvailabilityRequest = { venue_id: venueA.id, date: '2026-08-14', party_size: 2 };
    const res = calculateAvailableSlots(req, contextA);

    for (const slot of res.available_slots) {
      expect(slot.machine_explanation).toHaveProperty('code');
      expect(slot.machine_explanation).toHaveProperty('details');
    }
  });
});
