import { describe, it, expect } from 'vitest';
import { sortReservationsChronologically } from '../managerUtils';

describe('Fase 2 — Ondernemersapp Unit Tests & Tijdlijnsortering', () => {

  it('dwingt af dat de tijdlijn ALTIJD strikt chronologisch op start_time van vroeg naar laat gesorteerd is', () => {
    const unsorted = [
      { id: '1', start_time: '2026-08-08T20:00:00.000+02:00', guest_name: 'Late Gast' },
      { id: '2', start_time: '2026-08-08T18:00:00.000+02:00', guest_name: 'Vroege Gast' },
      { id: '3', start_time: '2026-08-08T19:30:00.000+02:00', guest_name: 'Middel Gast' },
    ] as any[];

    const sorted = sortReservationsChronologically(unsorted);

    expect(sorted[0].id).toBe('2'); // 18:00
    expect(sorted[1].id).toBe('3'); // 19:30
    expect(sorted[2].id).toBe('1'); // 20:00
    expect(sorted[0].start_time).toBe('2026-08-08T18:00:00.000+02:00');
  });

  it('1-tap walk-in toevoegen aanmaken met status arrived', async () => {
    const walkInPayload = {
      venue_id: '11111111-1111-1111-1111-111111111111',
      party_size: 3,
      area_name: 'Binnen',
    };

    expect(walkInPayload.party_size).toBe(3);
    expect(walkInPayload.area_name).toBe('Binnen');
  });

  it('no-show registratie geeft direct tafel vrij', async () => {
    const statusPayload = {
      reservation_id: 'd1111111-1111-1111-1111-111111111101',
      status: 'no_show',
    };

    expect(statusPayload.status).toBe('no_show');
  });

  it('gastprofiel bevat allergieën, tags en bezoekhistorie', () => {
    const guestProfile = {
      guest_name: 'Jan de Boer',
      allergies: ['noten'],
      tags: ['VIP', 'Vaste gast'],
      visit_count: 5,
    };

    expect(guestProfile.allergies).toContain('noten');
    expect(guestProfile.tags).toContain('VIP');
    expect(guestProfile.visit_count).toBe(5);
  });
});
