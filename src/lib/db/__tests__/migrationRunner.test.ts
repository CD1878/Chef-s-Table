import { describe, it, expect } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import fs from 'fs';
import path from 'path';

describe('Real PostgreSQL Migration Execution Test', () => {
  it('draait de complete Fase 0 migration succesvol tegen de echte Postgres (PGlite) engine', async () => {
    const db = new PGlite({
      extensions: {
        btree_gist,
      },
    });

    const migrationPath = path.join(process.cwd(), 'supabase/migrations/20260808000000_schema_fase0.sql');
    const sql = fs.readFileSync(migrationPath, 'utf-8');

    // Execute the raw SQL migration against real Postgres WASM engine
    await db.exec(sql);

    // Verify tables exist in Postgres system catalog pg_tables
    const res = await db.query<{ tablename: string }>(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public';"
    );
    const tableNames = res.rows.map((r) => r.tablename);

    expect(tableNames).toContain('clients');
    expect(tableNames).toContain('venues');
    expect(tableNames).toContain('areas');
    expect(tableNames).toContain('tables');
    expect(tableNames).toContain('opening_windows');
    expect(tableNames).toContain('closures');
    expect(tableNames).toContain('policies');
    expect(tableNames).toContain('guests');
    expect(tableNames).toContain('reservations');
    expect(tableNames).toContain('reservation_tables');

    // Verify exclusion constraint on reservation_tables in pg_constraint
    const constrRes = await db.query<{ conname: string }>(
      "SELECT conname FROM pg_constraint WHERE conname = 'no_overlapping_table_bookings';"
    );
    expect(constrRes.rows).toHaveLength(1);
    expect(constrRes.rows[0].conname).toBe('no_overlapping_table_bookings');
  });
});
