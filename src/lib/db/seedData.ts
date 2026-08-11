import { Client, Venue, Area, Table, OpeningWindow, Closure, Policy, Guest, Reservation } from './types';

export interface SeedDataset {
  clients: Client[];
  venues: Venue[];
  areas: Area[];
  tables: Table[];
  opening_windows: OpeningWindow[];
  closures: Closure[];
  policies: Policy[];
  guests: Guest[];
  reservations: Reservation[];
}

export function generateSeedData(): SeedDataset {
  // Tenant A: Flo's Deli
  const clientA: Client = {
    id: 'flos-deli',
    name: "Flo's Deli",
    brand: { primary_color: '#d97706', logo_url: '/logo-flos.png' },
    locale: 'nl',
    plan: 'premium',
    kitchen_id: 'kitch_flos_123',
  };

  const venueA: Venue = {
    id: '11111111-1111-1111-1111-111111111111',
    client_id: clientA.id,
    name: "Flo's Deli Amsterdam",
    timezone: 'Europe/Amsterdam',
    address: 'Elandsgracht 42, Amsterdam',
    house_knowledge: {
      parking: 'Betaald parkeren op de gracht of Q-Park Europarking op 5 min lopen.',
      allergies: 'Vegetarisch, vegan en glutenvrij opties beschikbaar op de kaart.',
    },
  };

  const areaA1: Area = {
    id: 'a1111111-1111-1111-1111-111111111111',
    venue_id: venueA.id,
    name: 'Binnen',
    online_bookable: true,
  };

  const areaA2: Area = {
    id: 'a2222222-2222-2222-2222-222222222222',
    venue_id: venueA.id,
    name: 'Terras',
    online_bookable: true,
  };

  // Tables with valid hex UUIDs (0-9, a-f)
  const tableA1_id = '10000000-0000-0000-0000-000000000001';
  const tableA2_id = '10000000-0000-0000-0000-000000000002';
  const tableA3_id = '10000000-0000-0000-0000-000000000003';
  const tableA4_id = '10000000-0000-0000-0000-000000000004';
  const tableA5_id = '10000000-0000-0000-0000-000000000005';

  const tablesA: Table[] = [
    { id: tableA1_id, area_id: areaA1.id, venue_id: venueA.id, number: '1', min_seats: 1, max_seats: 2, combinable_with: [tableA2_id], active: true },
    { id: tableA2_id, area_id: areaA1.id, venue_id: venueA.id, number: '2', min_seats: 1, max_seats: 2, combinable_with: [tableA1_id], active: true },
    { id: tableA3_id, area_id: areaA1.id, venue_id: venueA.id, number: '3', min_seats: 2, max_seats: 4, combinable_with: [tableA4_id], active: true },
    { id: tableA4_id, area_id: areaA1.id, venue_id: venueA.id, number: '4', min_seats: 4, max_seats: 6, combinable_with: [tableA3_id], active: true },
    { id: tableA5_id, area_id: areaA2.id, venue_id: venueA.id, number: 'T1', min_seats: 2, max_seats: 4, combinable_with: [], active: true },
  ];

  const windowsA: OpeningWindow[] = [
    { id: 'f0000000-0000-0000-0000-000000000001', venue_id: venueA.id, weekday: 1, open_time: '12:00', close_time: '23:00', service_type: 'diner' },
    { id: 'f0000000-0000-0000-0000-000000000002', venue_id: venueA.id, weekday: 2, open_time: '12:00', close_time: '23:00', service_type: 'diner' },
    { id: 'f0000000-0000-0000-0000-000000000003', venue_id: venueA.id, weekday: 3, open_time: '12:00', close_time: '23:00', service_type: 'diner' },
    { id: 'f0000000-0000-0000-0000-000000000004', venue_id: venueA.id, weekday: 4, open_time: '12:00', close_time: '23:00', service_type: 'diner' },
    { id: 'f0000000-0000-0000-0000-000000000005', venue_id: venueA.id, weekday: 5, open_time: '12:00', close_time: '23:00', service_type: 'diner' },
    { id: 'f0000000-0000-0000-0000-000000000006', venue_id: venueA.id, weekday: 6, open_time: '12:00', close_time: '23:00', service_type: 'diner' },
    { id: 'f0000000-0000-0000-0000-000000000007', venue_id: venueA.id, weekday: 0, open_time: '12:00', close_time: '23:00', service_type: 'diner' },
  ];

  const closuresA: Closure[] = [
    {
      id: 'c0000000-0000-0000-0000-000000000001',
      venue_id: venueA.id,
      date_from: '2026-12-24T00:00:00.000Z',
      date_to: '2026-12-25T23:59:59.000Z',
      reason: 'Kerstsluiting',
    },
  ];

  const policyA: Policy = {
    id: 'e0000000-0000-0000-0000-000000000001',
    venue_id: venueA.id,
    dining_duration_min: 90,
    buffer_min: 15,
    max_concurrent_guests: 40,
    group_threshold: 8,
    waitlist_enabled: true,
    reconfirm_hours_before: 24,
  };

  const guestA1: Guest = {
    id: '91111111-1111-1111-1111-111111111111',
    client_id: clientA.id,
    name: 'Jan de Boer',
    email: 'jan@example.nl',
    phone: '0612345678',
    language: 'nl',
    allergies: ['noten'],
    tags: ['VIP', 'Vaste gast'],
    no_show_score: 0.0,
    visit_count: 5,
  };

  // FULLY BOOKED EVENING: Friday 14 August 2026 (All tables 1-5 booked 12:00 - 23:00 for Waitlist testing)
  const fullReservationsA: Reservation[] = [
    { id: 'd1111111-1111-1111-1111-111111111101', venue_id: venueA.id, guest_id: guestA1.id, start_time: '2026-08-14T12:00:00.000+02:00', end_time: '2026-08-14T23:00:00.000+02:00', party_size: 2, status: 'confirmed', table_ids: [tableA1_id], source: 'widget' },
    { id: 'd1111111-1111-1111-1111-111111111102', venue_id: venueA.id, guest_id: guestA1.id, start_time: '2026-08-14T12:00:00.000+02:00', end_time: '2026-08-14T23:00:00.000+02:00', party_size: 2, status: 'confirmed', table_ids: [tableA2_id], source: 'widget' },
    { id: 'd1111111-1111-1111-1111-111111111103', venue_id: venueA.id, guest_id: guestA1.id, start_time: '2026-08-14T12:00:00.000+02:00', end_time: '2026-08-14T23:00:00.000+02:00', party_size: 4, status: 'confirmed', table_ids: [tableA3_id], source: 'widget' },
    { id: 'd1111111-1111-1111-1111-111111111104', venue_id: venueA.id, guest_id: guestA1.id, start_time: '2026-08-14T12:00:00.000+02:00', end_time: '2026-08-14T23:00:00.000+02:00', party_size: 6, status: 'confirmed', table_ids: [tableA4_id], source: 'widget' },
    { id: 'd1111111-1111-1111-1111-111111111105', venue_id: venueA.id, guest_id: guestA1.id, start_time: '2026-08-14T12:00:00.000+02:00', end_time: '2026-08-14T23:00:00.000+02:00', party_size: 4, status: 'confirmed', table_ids: [tableA5_id], source: 'widget' },
  ];

  // Tenant B: De Pub
  const clientB: Client = {
    id: 'de-pub',
    name: 'De Pub Utrecht',
    brand: { primary_color: '#1e3a8a', logo_url: '/logo-pub.png' },
    locale: 'nl',
    plan: 'standard',
    kitchen_id: 'kitch_pub_999',
  };

  const venueB: Venue = {
    id: '22222222-2222-2222-2222-222222222222',
    client_id: clientB.id,
    name: 'De Pub Utrecht Centrum',
    timezone: 'Europe/Amsterdam',
    address: 'Neude 12, Utrecht',
  };

  const areaB: Area = {
    id: 'a3333333-3333-3333-3333-333333333333',
    venue_id: venueB.id,
    name: 'Hoofdzaal',
    online_bookable: true,
  };

  const tableB1_id = 'b0000000-0000-0000-0000-000000000001';

  const tablesB: Table[] = [
    { id: tableB1_id, area_id: areaB.id, venue_id: venueB.id, number: 'P1', min_seats: 2, max_seats: 4, combinable_with: [], active: true },
  ];

  const policyB: Policy = {
    id: 'e0000000-0000-0000-0000-000000000002',
    venue_id: venueB.id,
    dining_duration_min: 120,
    buffer_min: 15,
    max_concurrent_guests: 60,
    group_threshold: 10,
    waitlist_enabled: true,
    reconfirm_hours_before: 24,
  };

  const guestB: Guest = {
    id: '92222222-2222-2222-2222-222222222222',
    client_id: clientB.id,
    name: 'Sanne Jansen',
    email: 'sanne@example.nl',
    phone: '0687654321',
    language: 'nl',
    allergies: [],
    tags: [],
    no_show_score: 0.0,
    visit_count: 1,
  };

  const reservationB: Reservation = {
    id: 'd2222222-2222-2222-2222-222222222222',
    venue_id: venueB.id,
    guest_id: guestB.id,
    start_time: '2026-08-14T20:00:00.000+02:00',
    end_time: '2026-08-14T22:00:00.000+02:00',
    party_size: 4,
    status: 'confirmed',
    table_ids: [tableB1_id],
    source: 'widget',
  };

  return {
    clients: [clientA, clientB],
    venues: [venueA, venueB],
    areas: [areaA1, areaA2, areaB],
    tables: [...tablesA, ...tablesB],
    opening_windows: windowsA,
    closures: closuresA,
    policies: [policyA, policyB],
    guests: [guestA1, guestB],
    reservations: [...fullReservationsA, reservationB],
  };
}
