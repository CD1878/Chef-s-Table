import { describe, it, expect } from 'vitest';
import { calculateAvailableSlots } from '../availabilityEngine';
import { generateSeedData } from '../../db/seedData';
import { AvailabilityRequest, VenueContext } from '../types';

describe('Deterministische Beschikbaarheidsengine (availabilityEngine)', () => {
  const seed = generateSeedData();
  const venueA = seed.venues[0];
  const tablesA = seed.tables.filter((t) => t.venue_id === venueA.id);
  const windowsA = seed.opening_windows;
  const closuresA = seed.closures;
  const policyA = seed.policies[0]; // dining_duration_min: 90, buffer_min: 15

  const contextA: VenueContext = {
    timezone: venueA.timezone,
    tables: tablesA,
    opening_windows: windowsA,
    closures: closuresA,
    policy: policyA,
    existing_reservations: [],
  };

  it('berekent beschikbare tijdsloten voor een normale open vrijdag', () => {
    const req: AvailabilityRequest = {
      venue_id: venueA.id,
      date: '2026-08-14', // Friday
      party_size: 2,
    };

    const result = calculateAvailableSlots(req, contextA);

    expect(result.is_open).toBe(true);
    expect(result.available_slots.length).toBeGreaterThan(0);
    
    // First available slot at 12:00
    const slot1200 = result.available_slots.find((s) => s.start_time.includes('12:00'));
    expect(slot1200).toBeDefined();
    expect(slot1200?.available).toBe(true);
    expect(slot1200?.machine_explanation.code).toBe('AVAILABLE');
  });

  it('geeft een sluiting op wanneer de datum binnen een closure valt (Kerst)', () => {
    const req: AvailabilityRequest = {
      venue_id: venueA.id,
      date: '2026-12-24', // Christmas closure
      party_size: 2,
    };

    const result = calculateAvailableSlots(req, contextA);

    expect(result.is_open).toBe(false);
    expect(result.close_reason).toBe('Kerstsluiting');
    expect(result.available_slots).toHaveLength(0);
  });

  it('verwerkt de buffer_min (15 min) en weigert overlap tijdens het opruimen/turnaround', () => {
    // Existing reservation for table 1 from 18:00 to 19:30 (with 15 min buffer, table held until 19:45)
    const existingRes = [
      {
        id: 'res-buffer-test',
        venue_id: venueA.id,
        guest_id: 'g1',
        start_time: '2026-08-14T18:00:00.000+02:00',
        end_time: '2026-08-14T19:30:00.000+02:00',
        party_size: 2,
        status: 'confirmed' as const,
        table_ids: [tablesA[0].id], // Table 1 only
        source: 'widget' as const,
      },
    ];

    // Only test with Table 1 to strictly test buffer enforcement
    const singleTableContext: VenueContext = {
      ...contextA,
      tables: [tablesA[0]], 
      existing_reservations: existingRes,
    };

    const req: AvailabilityRequest = {
      venue_id: venueA.id,
      date: '2026-08-14',
      party_size: 2,
    };

    const result = calculateAvailableSlots(req, singleTableContext);

    // Slot 19:00 -> 20:30 overlaps the 18:00-19:30 seating -> should be unavailable
    const slot1900 = result.available_slots.find((s) => s.start_time.includes('19:00'));
    expect(slot1900?.available).toBe(false);
    expect(slot1900?.machine_explanation.code).toBe('BUFFER_OVERLAP');

    // Slot 19:30 -> starts exactly when previous seating ends, BUT buffer holds table until 19:45 -> should be unavailable!
    const slot1930 = result.available_slots.find((s) => s.start_time.includes('19:30'));
    expect(slot1930?.available).toBe(false);
    expect(slot1930?.machine_explanation.code).toBe('BUFFER_OVERLAP');

    // Slot 20:00 -> starts after 19:45 buffer end -> SHOULD BE AVAILABLE!
    const slot2000 = result.available_slots.find((s) => s.start_time.includes('20:00'));
    expect(slot2000?.available).toBe(true);
  });

  it('geeft een pacing-overschrijding wanneer de max_concurrent_guests limiet bereikt is', () => {
    // Policy max_concurrent_guests: 40
    // Populate 40 guests at 19:00
    const heavyReservations = [
      {
        id: 'heavy-res-1',
        venue_id: venueA.id,
        guest_id: 'g1',
        start_time: '2026-08-14T19:00:00.000+02:00',
        end_time: '2026-08-14T20:30:00.000+02:00',
        party_size: 40, // Max capacity reached
        status: 'confirmed' as const,
        table_ids: [tablesA[3].id],
        source: 'widget' as const,
      },
    ];

    const pacingContext: VenueContext = {
      ...contextA,
      existing_reservations: heavyReservations,
    };

    const req: AvailabilityRequest = {
      venue_id: venueA.id,
      date: '2026-08-14',
      party_size: 2,
    };

    const result = calculateAvailableSlots(req, pacingContext);
    const slot1900 = result.available_slots.find((s) => s.start_time.includes('19:00'));
    
    expect(slot1900?.available).toBe(false);
    expect(slot1900?.machine_explanation.code).toBe('PACING_LIMIT_EXCEEDED');
  });

  it('combineert 2 tafels wanneer een enkele tafel onvoldoende capaciteit heeft', () => {
    // Request party of 4 guests on tables 1+2 (which are 1-2 seats each, combinable for 4)
    const req: AvailabilityRequest = {
      venue_id: venueA.id,
      date: '2026-08-14',
      party_size: 4,
    };

    const result = calculateAvailableSlots(req, contextA);
    const slot1800 = result.available_slots.find((s) => s.start_time.includes('18:00'));

    expect(slot1800?.available).toBe(true);
    expect(slot1800?.table_combination.total_max_seats).toBeGreaterThanOrEqual(4);
  });
});
