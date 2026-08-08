import { describe, it, expect, beforeEach } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import fs from 'fs';
import path from 'path';
import { generateSeedData } from '../seedData';

describe('Real PostgreSQL Auth RLS, Status Sync Trigger & Exclusion Constraint Tests', () => {
  let db: PGlite;
  const seed = generateSeedData();
  const clientA = seed.clients[0]; // 'flos-deli'
  const venueA = seed.venues[0]; // '11111111-1111-1111-1111-111111111111'
  const clientB = seed.clients[1]; // 'de-pub'
  const venueB = seed.venues[1]; // '22222222-2222-2222-2222-222222222222'

  beforeEach(async () => {
    db = new PGlite({
      extensions: { btree_gist },
    });

    // 1. Run migration against real Postgres
    const migrationPath = path.join(process.cwd(), 'supabase/migrations/20260808000000_schema_fase0.sql');
    const sql = fs.readFileSync(migrationPath, 'utf-8');
    await db.exec(sql);

    // 2. Create authenticated role for Supabase Auth JWT simulation and grant schema auth permissions
    await db.exec(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
          CREATE ROLE authenticated NOLOGIN;
        END IF;
      END $$;
      GRANT USAGE ON SCHEMA public TO authenticated;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
      GRANT USAGE ON SCHEMA auth TO authenticated;
      GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA auth TO authenticated;
    `);

    // 3. Insert seed data into real Postgres as superuser
    for (const c of seed.clients) {
      await db.query(
        'INSERT INTO clients (id, name, brand, locale, plan, kitchen_id) VALUES ($1, $2, $3, $4, $5, $6)',
        [c.id, c.name, JSON.stringify(c.brand), c.locale, c.plan, c.kitchen_id]
      );
    }
    for (const v of seed.venues) {
      await db.query(
        'INSERT INTO venues (id, client_id, name, timezone, address, house_knowledge) VALUES ($1, $2, $3, $4, $5, $6)',
        [v.id, v.client_id, v.name, v.timezone, v.address, JSON.stringify(v.house_knowledge || {})]
      );
    }
    for (const a of seed.areas) {
      await db.query(
        'INSERT INTO areas (id, venue_id, name, online_bookable) VALUES ($1, $2, $3, $4)',
        [a.id, a.venue_id, a.name, a.online_bookable]
      );
    }
    for (const t of seed.tables) {
      await db.query(
        'INSERT INTO tables (id, area_id, venue_id, number, min_seats, max_seats, combinable_with, active) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [t.id, t.area_id, t.venue_id, t.number, t.min_seats, t.max_seats, t.combinable_with, t.active]
      );
    }
    for (const p of seed.policies) {
      await db.query(
        'INSERT INTO policies (id, venue_id, dining_duration_min, buffer_min, max_concurrent_guests, group_threshold, waitlist_enabled, reconfirm_hours_before) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [p.id, p.venue_id, p.dining_duration_min, p.buffer_min, p.max_concurrent_guests, p.group_threshold, p.waitlist_enabled, p.reconfirm_hours_before]
      );
    }
    for (const g of seed.guests) {
      await db.query(
        'INSERT INTO guests (id, client_id, name, email, phone, language, preferences, allergies, tags, no_show_score, visit_count) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
        [g.id, g.client_id, g.name, g.email, g.phone, g.language, JSON.stringify(g.preferences || {}), g.allergies, g.tags, g.no_show_score, g.visit_count]
      );
    }
    for (const r of seed.reservations) {
      await db.query(
        'INSERT INTO reservations (id, venue_id, guest_id, start_time, end_time, party_size, area_pref, status, table_ids, source, notes_guest) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
        [r.id, r.venue_id, r.guest_id, r.start_time, r.end_time, r.party_size, r.area_pref, r.status, r.table_ids, r.source, r.notes_guest]
      );
      for (const tid of r.table_ids) {
        await db.query(
          "INSERT INTO reservation_tables (reservation_id, venue_id, table_id, booking_range, status) VALUES ($1, $2, $3, tstzrange($4::timestamptz, $5::timestamptz, '[)'), $6)",
          [r.id, r.venue_id, tid, r.start_time, r.end_time, r.status]
        );
      }
    }
  });

  // --- SUPABASE AUTH JWT RLS TESTS ---
  it('toont aan dat ECHTE Postgres Supabase Auth JWT RLS cross-tenant reads ALTIJD 0 rijen oplevert', async () => {
    // Simulate Supabase authenticated user session with JWT app_metadata claim containing client_id = 'flos-deli'
    const jwtClaims = JSON.stringify({
      sub: '91111111-1111-1111-1111-111111111111',
      role: 'authenticated',
      app_metadata: { client_id: clientA.id },
    });

    await db.exec(`
      SET ROLE authenticated;
      SET request.jwt.claims = '${jwtClaims}';
    `);

    // 1. Query clients table -> yields ONLY clientA ('flos-deli')
    const clientRes = await db.query<{ id: string }>('SELECT id FROM clients;');
    expect(clientRes.rows).toHaveLength(1);
    expect(clientRes.rows[0].id).toBe(clientA.id);

    // 2. Query reservations table -> yields ONLY venueA reservations
    const resRes = await db.query<{ venue_id: string }>('SELECT venue_id FROM reservations;');
    expect(resRes.rows.length).toBeGreaterThan(0);
    expect(resRes.rows.every((r) => r.venue_id === venueA.id)).toBe(true);

    // 3. Attempt cross-tenant read for Tenant B's venue in tables table -> yields 0 rows!
    const crossTenantTables = await db.query(
      `SELECT * FROM tables WHERE venue_id = '${venueB.id}';`
    );
    expect(crossTenantTables.rows).toHaveLength(0);
  });

  it('toont aan dat ECHTE Postgres Supabase Auth JWT RLS cross-tenant writes ALTIJD geweigerd worden', async () => {
    const jwtClaims = JSON.stringify({
      sub: '91111111-1111-1111-1111-111111111111',
      role: 'authenticated',
      app_metadata: { client_id: clientA.id },
    });

    await db.exec(`
      SET ROLE authenticated;
      SET request.jwt.claims = '${jwtClaims}';
    `);

    let insertFailed = false;
    let errorMessage = '';
    try {
      await db.query(`
        INSERT INTO reservations (
          id, venue_id, guest_id, start_time, end_time, party_size, status, table_ids, source
        ) VALUES (
          gen_random_uuid(), '${venueB.id}', '${seed.guests[0].id}', '2026-08-20 18:00:00+02', '2026-08-20 19:30:00+02', 2, 'confirmed', ARRAY['${seed.tables[0].id}'::uuid], 'widget'
        );
      `);
    } catch (err: any) {
      insertFailed = true;
      errorMessage = err.message;
    }

    console.log('REAL POSTGRES SUPABASE AUTH RLS REJECTION ERROR:', errorMessage);
    expect(insertFailed).toBe(true);
    expect(errorMessage).toMatch(/new row violates row-level security policy|RLS/i);
  });

  // --- DIRECT EXCLUSION CONSTRAINT TEST (BYPASSING RPC) ---
  it('toont aan dat een DIRECTE insert in reservation_tables (die de RPC omzeilt) de NATIVE Postgres exclusion constraint fout veroorzaakt', async () => {
    const tableId = seed.tables[0].id; // Table 1 of Flo's Deli
    const resId1 = 'd1111111-1111-1111-1111-111111111111';
    const resId2 = 'd2222222-2222-2222-2222-222222222222';

    // Direct INSERT #1 into reservation_tables for Table 1 (18:00 - 19:30 on 2026-08-28)
    await db.query(`
      INSERT INTO reservation_tables (reservation_id, venue_id, table_id, booking_range, status)
      VALUES (
        '${resId1}', '${venueA.id}', '${tableId}', 
        tstzrange('2026-08-28 18:00:00+02'::timestamptz, '2026-08-28 19:30:00+02'::timestamptz, '[)'), 
        'confirmed'
      );
    `);

    // Direct INSERT #2 into reservation_tables for the SAME Table 1 overlapping (18:30 - 20:00)
    let directInsertFailed = false;
    let nativePostgresError = '';

    try {
      await db.query(`
        INSERT INTO reservation_tables (reservation_id, venue_id, table_id, booking_range, status)
        VALUES (
          '${resId2}', '${venueA.id}', '${tableId}', 
          tstzrange('2026-08-28 18:30:00+02'::timestamptz, '2026-08-28 20:00:00+02'::timestamptz, '[)'), 
          'confirmed'
        );
      `);
    } catch (err: any) {
      directInsertFailed = true;
      nativePostgresError = err.message;
    }

    console.log('NATIVE POSTGRES DIRECT EXCLUSION CONSTRAINT ERROR:', nativePostgresError);
    expect(directInsertFailed).toBe(true);
    expect(nativePostgresError).toContain('conflicting key value violates exclusion constraint "no_overlapping_table_bookings"');
  });

  // --- RPC TRANSACTIONAL DOUBLE-BOOKING TEST ---
  it('toont aan dat 2 ECHTE parallelle RPC-calls naar create_reservation_transactional (Promise.all) resulteren in 1 succes en 1 RPC constraint-fout', async () => {
    const tableId = seed.tables[0].id;
    const guestId = seed.guests[0].id;

    const startTime = '2026-08-25T18:00:00.000+02:00';
    const endTime = '2026-08-25T19:30:00.000+02:00';

    const call1 = db.query(
      'SELECT create_reservation_transactional($1, $2, $3::timestamptz, $4::timestamptz, $5, $6::uuid[], $7, $8, $9)',
      [venueA.id, guestId, startTime, endTime, 2, [tableId], 'widget', null, null]
    );

    const call2Overlapping = db.query(
      'SELECT create_reservation_transactional($1, $2, $3::timestamptz, $4::timestamptz, $5, $6::uuid[], $7, $8, $9)',
      [venueA.id, guestId, '2026-08-25T18:30:00.000+02:00', '2026-08-25T20:00:00.000+02:00', 2, [tableId], 'widget', null, null]
    );

    const results = await Promise.allSettled([call1, call2Overlapping]);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    const postgresErrorMessage = (rejected[0] as PromiseRejectedResult).reason.message;
    expect(postgresErrorMessage).toContain('DOUBLE_BOOKING_PREVENTED');
  });

  // --- STATUS SYNC TRIGGER & CANCELLATION RELEASE TEST ---
  it('toont aan dat de Postgres trigger reservation_tables.status synchroniseert en de tafel direct vrijgeeft bij annulering', async () => {
    const tableId = seed.tables[0].id; // Table 1
    const guestId = seed.guests[0].id;

    const startTime = '2026-08-29T18:00:00.000+02:00';
    const endTime = '2026-08-29T19:30:00.000+02:00';

    // 1. Create a reservation on Table 1 via RPC
    const resIdRes = await db.query<{ create_reservation_transactional: string }>(
      'SELECT create_reservation_transactional($1, $2, $3::timestamptz, $4::timestamptz, $5, $6::uuid[], $7, $8, $9)',
      [venueA.id, guestId, startTime, endTime, 2, [tableId], 'widget', null, null]
    );
    const reservationId = resIdRes.rows[0].create_reservation_transactional;

    // Verify initial status in reservation_tables is 'confirmed'
    const rtBefore = await db.query<{ status: string }>(
      `SELECT status FROM reservation_tables WHERE reservation_id = '${reservationId}';`
    );
    expect(rtBefore.rows[0].status).toBe('confirmed');

    // 2. Cancel the reservation in reservations table
    await db.query(`
      UPDATE reservations SET status = 'cancelled' WHERE id = '${reservationId}';
    `);

    // Verify the Postgres trigger automatically updated reservation_tables.status to 'cancelled'
    const rtAfter = await db.query<{ status: string }>(
      `SELECT status FROM reservation_tables WHERE reservation_id = '${reservationId}';`
    );
    expect(rtAfter.rows[0].status).toBe('cancelled');

    // 3. Now insert a NEW reservation for the EXACT SAME table and time range!
    // Since status is 'cancelled', the WHERE (status NOT IN ('cancelled', 'no_show')) exclusion constraint ignores it,
    // allowing the table to be booked immediately!
    const newResCall = await db.query(
      'SELECT create_reservation_transactional($1, $2, $3::timestamptz, $4::timestamptz, $5, $6::uuid[], $7, $8, $9)',
      [venueA.id, guestId, startTime, endTime, 2, [tableId], 'widget', null, null]
    );

    expect(newResCall.rows).toHaveLength(1);
    console.log('SUCCESSFULLY RE-BOOKED CANCELLED TABLE WITHOUT CONFLICT!');
  });
});
