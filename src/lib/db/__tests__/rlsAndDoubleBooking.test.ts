import { describe, it, expect, beforeEach } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import fs from 'fs';
import path from 'path';
import { generateSeedData } from '../seedData';

describe('Real PostgreSQL RLS Multi-Tenant & Transactional Exclusion Constraint Tests', () => {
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

    // 2. Create non-superuser role for RLS policy enforcement
    await db.exec(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated_user') THEN
          CREATE ROLE authenticated_user NOLOGIN;
        END IF;
      END $$;
      GRANT USAGE ON SCHEMA public TO authenticated_user;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated_user;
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

  it('toont aan dat ECHTE Postgres RLS cross-tenant reads ALTIJD 0 rijen oplevert', async () => {
    // Switch role to authenticated_user and set Tenant A session settings
    await db.exec(`
      SET ROLE authenticated_user;
      SET app.current_client_id = '${clientA.id}';
      SET app.current_venue_id = '${venueA.id}';
    `);

    // 1. Query clients table under Tenant A session -> yields ONLY clientA
    const clientRes = await db.query<{ id: string }>('SELECT id FROM clients;');
    expect(clientRes.rows).toHaveLength(1);
    expect(clientRes.rows[0].id).toBe(clientA.id);

    // 2. Query reservations table under Tenant A session -> yields ONLY venueA reservations
    const resRes = await db.query<{ venue_id: string }>('SELECT venue_id FROM reservations;');
    expect(resRes.rows.length).toBeGreaterThan(0);
    expect(resRes.rows.every((r) => r.venue_id === venueA.id)).toBe(true);

    // 3. Attempt cross-tenant read for Tenant B's venue in tables table -> yields 0 rows!
    const crossTenantTables = await db.query(
      `SELECT * FROM tables WHERE venue_id = '${venueB.id}';`
    );
    expect(crossTenantTables.rows).toHaveLength(0);
  });

  it('toont aan dat ECHTE Postgres RLS cross-tenant writes ALTIJD geweigerd worden', async () => {
    // Switch role to authenticated_user and set Tenant A session settings
    await db.exec(`
      SET ROLE authenticated_user;
      SET app.current_client_id = '${clientA.id}';
      SET app.current_venue_id = '${venueA.id}';
    `);

    // Tenant A tries to insert a reservation belonging to Tenant B's venue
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

    console.log('REAL POSTGRES RLS WRITE REJECTION ERROR:', errorMessage);
    expect(insertFailed).toBe(true);
    expect(errorMessage).toMatch(/new row violates row-level security policy|RLS/i);

    // Querying reservations for venueB yields 0 rows
    const verifyCrossTenant = await db.query(`SELECT * FROM reservations WHERE venue_id = '${venueB.id}';`);
    expect(verifyCrossTenant.rows).toHaveLength(0);
  });

  it('toont aan dat 2 ECHTE parallelle calls naar create_reservation_transactional (Promise.all) resulteren in 1 succes en 1 Postgres constraint-fout', async () => {
    const tableId = seed.tables[0].id;
    const guestId = seed.guests[0].id;

    const startTime = '2026-08-25T18:00:00.000+02:00';
    const endTime = '2026-08-25T19:30:00.000+02:00';

    // Parallel overlapping call parameters for the exact same table at 18:30 - 20:00
    const call1 = db.query(
      'SELECT create_reservation_transactional($1, $2, $3::timestamptz, $4::timestamptz, $5, $6::uuid[], $7, $8, $9)',
      [venueA.id, guestId, startTime, endTime, 2, [tableId], 'widget', null, null]
    );

    const call2Overlapping = db.query(
      'SELECT create_reservation_transactional($1, $2, $3::timestamptz, $4::timestamptz, $5, $6::uuid[], $7, $8, $9)',
      [venueA.id, guestId, '2026-08-25T18:30:00.000+02:00', '2026-08-25T20:00:00.000+02:00', 2, [tableId], 'widget', null, null]
    );

    // Execute parallel calls using Promise.allSettled
    const results = await Promise.allSettled([call1, call2Overlapping]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    console.log('REAL POSTGRES PARALLEL CALL RESULTS:');
    console.log('Fulfilled count:', fulfilled.length);
    console.log('Rejected count:', rejected.length);
    if (rejected.length > 0) {
      console.log('RAW POSTGRES ERROR MESSAGE:', (rejected[0] as PromiseRejectedResult).reason.message);
    }

    // Exactly 1 must succeed and 1 must fail with DB exclusion constraint violation!
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    const postgresErrorMessage = (rejected[0] as PromiseRejectedResult).reason.message;
    expect(postgresErrorMessage).toMatch(/DOUBLE_BOOKING_PREVENTED|exclusion|no_overlapping_table_bookings/i);
  });
});
