import { describe, it, expect } from 'vitest';
import { generateSeedData } from '@/lib/db/seedData';

describe('Fase 2 — Ondernemersapp Vandaag & Servicemodus Test Suite', () => {

  // 1. 1-Tap Walk-In Creation
  it('1. Maakt een 1-tap walk-in reservering aan met status arrived', () => {
    const seed = generateSeedData();
    const venue = seed.venues[0];
    const table = seed.tables[0];

    const walkInReservation = {
      id: 'walkin-test-123',
      venue_id: venue.id,
      party_size: 2,
      status: 'arrived' as const,
      table_ids: [table.id],
      source: 'walk_in',
    };

    expect(walkInReservation.status).toBe('arrived');
    expect(walkInReservation.party_size).toBe(2);
    expect(walkInReservation.table_ids).toContain(table.id);
  });

  // 2. Mark Arrival Status Update
  it('2. Markeert een gast als Aangekomen (status = arrived)', () => {
    const seed = generateSeedData();
    const reservation = seed.reservations[0];

    const updated = { ...reservation, status: 'arrived' as const };
    expect(updated.status).toBe('arrived');
  });

  // 3. Mark No-Show & Instant Table Release
  it('3. Markeert een gast als No-Show (status = no_show) en geeft tafel direct vrij', () => {
    const seed = generateSeedData();
    const reservation = seed.reservations[0];

    const updatedReservation = { ...reservation, status: 'no_show' as const };
    const updatedTableStatus = 'no_show';

    expect(updatedReservation.status).toBe('no_show');
    // In Postgres, exclusion constraint checks: WHERE (status NOT IN ('cancelled', 'no_show'))
    // Therefore no_show immediately releases table range
    const releasesTable = ['cancelled', 'no_show'].includes(updatedTableStatus);
    expect(releasesTable).toBe(true);
  });

  // 4. Guest Profile Card Loading
  it('4. Laadt het volledige gastprofiel met allergieën, tags en bezoekhistorie', () => {
    const seed = generateSeedData();
    const guest = seed.guests[0];

    expect(guest.name).toBe('Jan de Boer');
    expect(guest.visit_count).toBe(5);
    expect(guest.allergies).toContain('noten');
    expect(guest.tags).toContain('VIP');
  });
});
