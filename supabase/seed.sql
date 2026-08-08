-- Supabase Seed Data for Demo Venue "Flo's Deli"
-- Populates clients, venues, areas, tables, opening windows, policies, guests, and sample reservations.

-- 1. Clients
INSERT INTO clients (id, name, brand, locale, plan, kitchen_id)
VALUES (
  'flos-deli',
  'Flo''s Deli',
  '{"primary_color": "#d97706", "logo_url": "/logo-flos.png", "font": "Inter"}'::jsonb,
  'nl',
  'premium',
  'kitch_flos_123'
) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 2. Venues
INSERT INTO venues (id, client_id, name, timezone, address, house_knowledge)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'flos-deli',
  'Flo''s Deli Amsterdam',
  'Europe/Amsterdam',
  'Elandsgracht 42, 1016 TW Amsterdam',
  '{
    "parking": "Betaald parkeren op de gracht of Q-Park Europarking op 5 min lopen.",
    "allergies": "Vegetarisch, vegan en glutenvrij opties beschikbaar op de menukaart.",
    "high_chairs": "2 kinderstoelen beschikbaar op aanvraag.",
    "groups": "Groepen vanaf 8 personen op aanvraag."
  }'::jsonb
) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 3. Areas
INSERT INTO areas (id, venue_id, name, online_bookable)
VALUES 
  ('a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Binnen', true),
  ('a2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Terras', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 4. Tables
INSERT INTO tables (id, area_id, venue_id, number, min_seats, max_seats, combinable_with, active)
VALUES 
  ('10000000-0000-0000-0000-000000000001', 'a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Tafel 1', 1, 2, ARRAY['10000000-0000-0000-0000-000000000002']::uuid[], true),
  ('10000000-0000-0000-0000-000000000002', 'a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Tafel 2', 1, 2, ARRAY['10000000-0000-0000-0000-000000000001']::uuid[], true),
  ('10000000-0000-0000-0000-000000000003', 'a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Tafel 3', 2, 4, ARRAY[]::uuid[], true),
  ('10000000-0000-0000-0000-000000000004', 'a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Tafel 4', 4, 6, ARRAY[]::uuid[], true),
  ('10000000-0000-0000-0000-000000000005', 'a2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Terras 1', 2, 4, ARRAY[]::uuid[], true)
ON CONFLICT (id) DO UPDATE SET number = EXCLUDED.number;

-- 5. Opening Windows (Wed-Sun)
INSERT INTO opening_windows (id, venue_id, weekday, open_time, close_time, service_type)
VALUES
  ('f0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 3, '12:00', '22:00', 'diner'),
  ('f0000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 4, '12:00', '22:00', 'diner'),
  ('f0000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 5, '12:00', '23:00', 'diner'),
  ('f0000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 6, '12:00', '23:00', 'diner'),
  ('f0000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 0, '12:00', '21:00', 'diner')
ON CONFLICT (id) DO UPDATE SET open_time = EXCLUDED.open_time;

-- 6. Policies
INSERT INTO policies (id, venue_id, dining_duration_min, buffer_min, max_concurrent_guests, group_threshold, waitlist_enabled, reconfirm_hours_before)
VALUES (
  'e0000000-0000-0000-0000-000000000001',
  '11111111-1111-1111-1111-111111111111',
  90,
  15,
  40,
  8,
  true,
  24
) ON CONFLICT (venue_id) DO UPDATE SET dining_duration_min = EXCLUDED.dining_duration_min;

-- 7. Guests
INSERT INTO guests (id, client_id, name, email, phone, language, preferences, allergies, tags, no_show_score, visit_count)
VALUES (
  '91111111-1111-1111-1111-111111111111',
  'flos-deli',
  'Jan de Boer',
  'jan@example.nl',
  '0612345678',
  'nl',
  '{"preferred_table": "Raam"}'::jsonb,
  ARRAY['noten'],
  ARRAY['VIP', 'Vaste gast'],
  0.0,
  5
) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 8. Sample Reservation
INSERT INTO reservations (id, venue_id, guest_id, start_time, end_time, party_size, area_pref, status, table_ids, source, notes_guest)
VALUES (
  'd1111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  '91111111-1111-1111-1111-111111111111',
  '2026-08-14T18:00:00.000+02:00',
  '2026-08-14T19:30:00.000+02:00',
  2,
  'Binnen',
  'confirmed',
  ARRAY['10000000-0000-0000-0000-000000000001']::uuid[],
  'widget',
  'Graag bij het raam als het kan'
) ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status;

INSERT INTO reservation_tables (reservation_id, venue_id, table_id, booking_range, status)
VALUES (
  'd1111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  '10000000-0000-0000-0000-000000000001',
  tstzrange('2026-08-14T18:00:00.000+02:00'::timestamptz, '2026-08-14T19:30:00.000+02:00'::timestamptz, '[)'),
  'confirmed'
) ON CONFLICT DO NOTHING;
