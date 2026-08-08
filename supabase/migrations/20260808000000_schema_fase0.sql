-- Supabase Migration: Fase 0 Schema with DB-level Exclusion Constraint, Auth JWT RLS & Status Sync Trigger

-- Extension required for exclusion constraints on scalar + range types
CREATE EXTENSION IF NOT EXISTS btree_gist;

--------------------------------------------------------------------------------
-- ARCHITECTURE NOTE: TENANT SECURITY & RLS MODEL
-- The public guest widget API operates via Edge Functions / API routes using the Supabase
-- service_role key, which by design bypasses Row Level Security (RLS).
-- Tenant isolation for public widget requests is strictly enforced at the Edge Function
-- validation layer (Zod schemas & verified client_id/venue_id parameters).
-- RLS serves as the second line of defense for authenticated manager PWA sessions,
-- validating access via standard Supabase Auth JWT claims (auth.jwt() -> 'app_metadata' ->> 'client_id').
--------------------------------------------------------------------------------

-- Supabase Auth Schema stub (for local Postgres execution)
CREATE SCHEMA IF NOT EXISTS auth;

CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION auth.jwt() RETURNS jsonb AS $$
  SELECT NULLIF(current_setting('request.jwt.claims', true), '')::jsonb;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION get_jwt_client_id() RETURNS TEXT AS $$
  SELECT (auth.jwt() -> 'app_metadata' ->> 'client_id');
$$ LANGUAGE sql STABLE;

-- Grant usage on auth functions to authenticated & anon roles
DO $$ 
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
    GRANT USAGE ON SCHEMA auth TO authenticated;
    GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA auth TO authenticated;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
    GRANT USAGE ON SCHEMA auth TO anon;
    GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA auth TO anon;
  END IF;
END $$;

-- 1. Clients
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  brand JSONB DEFAULT '{}'::jsonb,
  locale TEXT DEFAULT 'nl',
  plan TEXT DEFAULT 'standard',
  kitchen_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Venues
CREATE TABLE IF NOT EXISTS venues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Europe/Amsterdam',
  address TEXT,
  house_knowledge JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Areas
CREATE TABLE IF NOT EXISTS areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  online_bookable BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tables
CREATE TABLE IF NOT EXISTS tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  area_id UUID NOT NULL REFERENCES areas(id) ON DELETE CASCADE,
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  min_seats INT NOT NULL DEFAULT 1,
  max_seats INT NOT NULL DEFAULT 4,
  combinable_with UUID[] DEFAULT '{}'::uuid[],
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Opening Windows
CREATE TABLE IF NOT EXISTS opening_windows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  weekday INT NOT NULL CHECK (weekday BETWEEN 0 AND 6), -- 0=Sunday, 6=Saturday
  open_time TIME NOT NULL,
  close_time TIME NOT NULL,
  service_type TEXT DEFAULT 'diner',
  valid_from DATE,
  valid_to DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Closures
CREATE TABLE IF NOT EXISTS closures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  date_from TIMESTAMPTZ NOT NULL,
  date_to TIMESTAMPTZ NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Policies (includes buffer_min)
CREATE TABLE IF NOT EXISTS policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID UNIQUE NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  dining_duration_min INT NOT NULL DEFAULT 90,
  buffer_min INT NOT NULL DEFAULT 15, -- Turnaround buffer between seatings
  max_concurrent_guests INT NOT NULL DEFAULT 40,
  group_threshold INT NOT NULL DEFAULT 8,
  waitlist_enabled BOOLEAN DEFAULT true,
  reconfirm_hours_before INT DEFAULT 24,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Guests
CREATE TABLE IF NOT EXISTS guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  language TEXT DEFAULT 'nl',
  preferences JSONB DEFAULT '{}'::jsonb,
  allergies TEXT[] DEFAULT '{}'::text[],
  tags TEXT[] DEFAULT '{}'::text[],
  no_show_score FLOAT DEFAULT 0.0,
  visit_count INT DEFAULT 0,
  last_visit TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Reservations
CREATE TABLE IF NOT EXISTS reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  party_size INT NOT NULL CHECK (party_size > 0),
  area_pref TEXT,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'arrived', 'no_show', 'cancelled', 'waitlist')),
  table_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  source TEXT DEFAULT 'widget',
  notes_guest TEXT,
  notes_internal TEXT,
  risk_score FLOAT DEFAULT 0.0,
  campaign_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Reservation Tables (Junction table with exclusion constraint for zero double-bookings)
CREATE TABLE IF NOT EXISTS reservation_tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  booking_range TSTZRANGE NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed'
);

-- Database-level Exclusion Constraint using btree_gist
-- Excludes cancelled AND no_show reservations so they do not block tables forever
ALTER TABLE reservation_tables DROP CONSTRAINT IF EXISTS no_overlapping_table_bookings;
ALTER TABLE reservation_tables ADD CONSTRAINT no_overlapping_table_bookings 
  EXCLUDE USING gist (
    table_id WITH =, 
    booking_range WITH &&
  ) WHERE (status NOT IN ('cancelled', 'no_show'));

--------------------------------------------------------------------------------
-- POSTGRES TRIGGER: SYNCHRONIZE RESERVATION_TABLES STATUS
--------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION sync_reservation_table_status()
RETURNS TRIGGER AS $$
BEGIN
  IF (OLD.status IS DISTINCT FROM NEW.status) THEN
    UPDATE reservation_tables
    SET status = NEW.status
    WHERE reservation_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_reservation_table_status ON reservations;
CREATE TRIGGER trg_sync_reservation_table_status
  AFTER UPDATE OF status ON reservations
  FOR EACH ROW
  EXECUTE FUNCTION sync_reservation_table_status();

-- 11. Waitlist Entries
CREATE TABLE IF NOT EXISTS waitlist_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  window_start TIME NOT NULL,
  window_end TIME NOT NULL,
  party_size INT NOT NULL CHECK (party_size > 0),
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'offered', 'accepted', 'expired', 'cancelled')),
  offered_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Messages
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email', 'whatsapp')),
  direction TEXT NOT NULL DEFAULT 'outbound' CHECK (direction IN ('inbound', 'outbound')),
  template TEXT,
  status TEXT NOT NULL DEFAULT 'sent',
  sent_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. AI Actions (Audit Log)
CREATE TABLE IF NOT EXISTS ai_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  actor TEXT NOT NULL DEFAULT 'ai', -- 'ai' or 'owner'
  function_name TEXT NOT NULL,
  params JSONB DEFAULT '{}'::jsonb,
  result JSONB DEFAULT '{}'::jsonb,
  confirmation_class TEXT NOT NULL DEFAULT 'green' CHECK (confirmation_class IN ('green', 'orange', 'red')),
  undone BOOLEAN DEFAULT false,
  explanation TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Proactive Cards
CREATE TABLE IF NOT EXISTS proactive_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  payload JSONB DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'accepted', 'dismissed', 'expired')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

--------------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES USING SUPABASE AUTH JWT CLAIMS
--------------------------------------------------------------------------------

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients FORCE ROW LEVEL SECURITY;

ALTER TABLE venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE venues FORCE ROW LEVEL SECURITY;

ALTER TABLE areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE areas FORCE ROW LEVEL SECURITY;

ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables FORCE ROW LEVEL SECURITY;

ALTER TABLE opening_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE opening_windows FORCE ROW LEVEL SECURITY;

ALTER TABLE closures ENABLE ROW LEVEL SECURITY;
ALTER TABLE closures FORCE ROW LEVEL SECURITY;

ALTER TABLE policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE policies FORCE ROW LEVEL SECURITY;

ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests FORCE ROW LEVEL SECURITY;

ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservations FORCE ROW LEVEL SECURITY;

ALTER TABLE reservation_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservation_tables FORCE ROW LEVEL SECURITY;

ALTER TABLE waitlist_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE waitlist_entries FORCE ROW LEVEL SECURITY;

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages FORCE ROW LEVEL SECURITY;

ALTER TABLE ai_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_actions FORCE ROW LEVEL SECURITY;

ALTER TABLE proactive_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE proactive_cards FORCE ROW LEVEL SECURITY;

-- RLS Policies based on auth.jwt() -> 'app_metadata' ->> 'client_id'
CREATE POLICY clients_auth_policy ON clients
  FOR ALL
  USING (id = get_jwt_client_id())
  WITH CHECK (id = get_jwt_client_id());

CREATE POLICY venues_auth_policy ON venues
  FOR ALL
  USING (client_id = get_jwt_client_id())
  WITH CHECK (client_id = get_jwt_client_id());

CREATE POLICY areas_auth_policy ON areas
  FOR ALL
  USING (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()))
  WITH CHECK (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()));

CREATE POLICY tables_auth_policy ON tables
  FOR ALL
  USING (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()))
  WITH CHECK (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()));

CREATE POLICY opening_windows_auth_policy ON opening_windows
  FOR ALL
  USING (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()))
  WITH CHECK (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()));

CREATE POLICY closures_auth_policy ON closures
  FOR ALL
  USING (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()))
  WITH CHECK (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()));

CREATE POLICY policies_auth_policy ON policies
  FOR ALL
  USING (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()))
  WITH CHECK (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()));

CREATE POLICY guests_auth_policy ON guests
  FOR ALL
  USING (client_id = get_jwt_client_id())
  WITH CHECK (client_id = get_jwt_client_id());

CREATE POLICY reservations_auth_policy ON reservations
  FOR ALL
  USING (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()))
  WITH CHECK (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()));

CREATE POLICY reservation_tables_auth_policy ON reservation_tables
  FOR ALL
  USING (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()))
  WITH CHECK (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()));

CREATE POLICY waitlist_entries_auth_policy ON waitlist_entries
  FOR ALL
  USING (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()))
  WITH CHECK (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()));

CREATE POLICY messages_auth_policy ON messages
  FOR ALL
  USING (reservation_id IN (SELECT id FROM reservations WHERE venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id())))
  WITH CHECK (reservation_id IN (SELECT id FROM reservations WHERE venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id())));

CREATE POLICY ai_actions_auth_policy ON ai_actions
  FOR ALL
  USING (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()))
  WITH CHECK (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()));

CREATE POLICY proactive_cards_auth_policy ON proactive_cards
  FOR ALL
  USING (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()))
  WITH CHECK (venue_id IN (SELECT id FROM venues WHERE client_id = get_jwt_client_id()));

--------------------------------------------------------------------------------
-- TRANSACTIONAL BOOKING RPC FUNCTION WITH ROW LOCKING (FOR UPDATE)
--------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION create_reservation_transactional(
  p_venue_id UUID,
  p_guest_id UUID,
  p_start_time TIMESTAMPTZ,
  p_end_time TIMESTAMPTZ,
  p_party_size INT,
  p_table_ids UUID[],
  p_source TEXT DEFAULT 'widget',
  p_area_pref TEXT DEFAULT NULL,
  p_notes_guest TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_reservation_id UUID;
  v_table_id UUID;
  v_range TSTZRANGE;
BEGIN
  -- Construct inclusive-exclusive range [start, end)
  v_range := tstzrange(p_start_time, p_end_time, '[)');

  -- Acquire row locks on target tables to prevent concurrent racing
  PERFORM id FROM tables 
  WHERE id = ANY(p_table_ids) AND venue_id = p_venue_id 
  FOR UPDATE;

  -- Create the primary reservation record
  INSERT INTO reservations (
    venue_id, guest_id, start_time, end_time, party_size, 
    table_ids, source, area_pref, notes_guest, status
  ) VALUES (
    p_venue_id, p_guest_id, p_start_time, p_end_time, p_party_size, 
    p_table_ids, p_source, p_area_pref, p_notes_guest, 'confirmed'
  ) RETURNING id INTO v_reservation_id;

  -- Insert entries into reservation_tables (triggers Postgres exclusion constraint if double-booked)
  FOREACH v_table_id IN ARRAY p_table_ids LOOP
    INSERT INTO reservation_tables (
      reservation_id, venue_id, table_id, booking_range, status
    ) VALUES (
      v_reservation_id, p_venue_id, v_table_id, v_range, 'confirmed'
    );
  END LOOP;

  RETURN v_reservation_id;
EXCEPTION
  WHEN exclusion_violation THEN
    RAISE EXCEPTION 'DOUBLE_BOOKING_PREVENTED: One or more tables are already booked for this time range.';
END;
$$ LANGUAGE plpgsql;
