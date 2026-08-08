import { describe, it, expect } from 'vitest';
import { generateSeedData } from '../seedData';
import { Client, Venue, Table, Reservation } from '../types';

/**
 * In-Memory RLS and DB Exclusion Constraint Simulator
 * Validates multi-tenant isolation and transactional double-booking exclusion constraints.
 */
class DatabaseSimulator {
  private clients: Client[];
  private venues: Venue[];
  private tables: Table[];
  private reservations: Reservation[];
  private reservationTables: Array<{
    id: string;
    reservation_id: string;
    venue_id: string;
    table_id: string;
    start_time: string;
    end_time: string;
    status: string;
  }> = [];

  constructor() {
    const seed = generateSeedData();
    this.clients = seed.clients;
    this.venues = seed.venues;
    this.tables = seed.tables;
    this.reservations = seed.reservations;

    // Seed reservation_tables entries
    for (const r of seed.reservations) {
      for (const tid of r.table_ids) {
        this.reservationTables.push({
          id: `rt-${r.id}-${tid}`,
          reservation_id: r.id,
          venue_id: r.venue_id,
          table_id: tid,
          start_time: r.start_time,
          end_time: r.end_time,
          status: r.status,
        });
      }
    }
  }

  // --- RLS SIMULATION METHOD ---
  public queryAsTenant(
    tenantContext: { client_id: string; venue_id?: string },
    table: 'clients' | 'venues' | 'tables' | 'reservations'
  ): any[] {
    const { client_id, venue_id } = tenantContext;

    switch (table) {
      case 'clients':
        // RLS: USING (id = current_client_id)
        return this.clients.filter((c) => c.id === client_id);

      case 'venues':
        // RLS: USING (client_id = current_client_id OR id = current_venue_id)
        return this.venues.filter((v) => v.client_id === client_id || v.id === venue_id);

      case 'tables':
        // RLS: USING (venue_id = current_venue_id)
        return this.tables.filter((t) => t.venue_id === venue_id);

      case 'reservations':
        // RLS: USING (venue_id = current_venue_id)
        return this.reservations.filter((r) => r.venue_id === venue_id);

      default:
        return [];
    }
  }

  public insertAsTenant(
    tenantContext: { client_id: string; venue_id?: string },
    table: 'reservations',
    record: any
  ): { success: boolean; affectedRows: number; error?: string } {
    // RLS Enforcement: Cannot insert a record for a venue_id that does not belong to tenant
    if (record.venue_id !== tenantContext.venue_id) {
      return { success: false, affectedRows: 0, error: 'RLS_VIOLATION: Cross-tenant write forbidden' };
    }
    return this.createReservationTransactional(record);
  }

  // --- TRANSACTIONAL BOOKING & EXCLUSION CONSTRAINT SIMULATION ---
  public createReservationTransactional(newRes: Omit<Reservation, 'id'>): { success: boolean; affectedRows: number; error?: string } {
    const { venue_id, table_ids, start_time, end_time } = newRes;

    const newStart = new Date(start_time).getTime();
    const newEnd = new Date(end_time).getTime();

    // Check Postgres btree_gist exclusion constraint on reservation_tables
    for (const tableId of table_ids) {
      const existingBookings = this.reservationTables.filter(
        (rt) => rt.table_id === tableId && rt.status !== 'cancelled'
      );

      for (const existing of existingBookings) {
        const existingStart = new Date(existing.start_time).getTime();
        const existingEnd = new Date(existing.end_time).getTime();

        // Check range overlap [start, end)
        if (newStart < existingEnd && newEnd > existingStart) {
          return {
            success: false,
            affectedRows: 0,
            error: `DOUBLE_BOOKING_PREVENTED: Exclusion constraint violation on table ${tableId}`,
          };
        }
      }
    }

    // Success: Insert reservation and lock tables
    const resId = `res-${Date.now()}`;
    const reservationRecord: Reservation = { ...newRes, id: resId };
    this.reservations.push(reservationRecord);

    for (const tableId of table_ids) {
      this.reservationTables.push({
        id: `rt-${resId}-${tableId}`,
        reservation_id: resId,
        venue_id,
        table_id: tableId,
        start_time,
        end_time,
        status: newRes.status,
      });
    }

    return { success: true, affectedRows: 1 };
  }
}

describe('RLS Multi-Tenant Isolatie en DB Double-Booking Exclusie Test', () => {
  const seed = generateSeedData();
  const clientA = seed.clients[0]; // 'flos-deli'
  const venueA = seed.venues[0]; // venueA id
  const clientB = seed.clients[1]; // 'de-pub'
  const venueB = seed.venues[1]; // venueB id

  it('toont aan dat cross-tenant Reads ALTIJD 0 rijen opleveren (RLS Test)', () => {
    const db = new DatabaseSimulator();

    // Context for Tenant A ('flos-deli')
    const contextTenantA = { client_id: clientA.id, venue_id: venueA.id };

    // Tenant A queries clients -> receives only Flo's Deli
    const clientsA = db.queryAsTenant(contextTenantA, 'clients');
    expect(clientsA).toHaveLength(1);
    expect(clientsA[0].id).toBe('flos-deli');

    // Tenant A queries reservations -> receives only venueA reservations
    const reservationsA = db.queryAsTenant(contextTenantA, 'reservations');
    expect(reservationsA.length).toBeGreaterThan(0);
    expect(reservationsA.every((r) => r.venue_id === venueA.id)).toBe(true);

    // Tenant A queries tables for venueB ('de-pub') -> RLS blocks it (0 rows returned)
    const tablesTenantAFromVenueB = db.queryAsTenant(contextTenantA, 'tables').filter((t) => t.venue_id === venueB.id);
    expect(tablesTenantAFromVenueB).toHaveLength(0);
  });

  it('toont aan dat cross-tenant Writes ALTIJD geweigerd worden (RLS Write Test)', () => {
    const db = new DatabaseSimulator();
    const contextTenantA = { client_id: clientA.id, venue_id: venueA.id };

    // Tenant A tries to write a reservation into Tenant B's venue
    const maliciousReservation = {
      venue_id: venueB.id, // Target Tenant B's venue!
      guest_id: 'guest-hacker',
      start_time: '2026-08-20T19:00:00.000+02:00',
      end_time: '2026-08-20T20:30:00.000+02:00',
      party_size: 2,
      status: 'confirmed' as const,
      table_ids: ['tb100000-0000-0000-0000-000000000001'],
      source: 'widget' as const,
    };

    const result = db.insertAsTenant(contextTenantA, 'reservations', maliciousReservation);
    expect(result.success).toBe(false);
    expect(result.affectedRows).toBe(0);
    expect(result.error).toContain('RLS_VIOLATION');
  });

  it('voorkomt dubbele boekingen op databaseniveau via exclusion constraint (Double-Booking Test)', () => {
    const db = new DatabaseSimulator();
    const tableId = seed.tables[0].id; // Table 1 of Flo's Deli

    // First booking for Table 1 on fresh unbooked date 2026-08-20: 18:00 - 19:30
    const res1 = db.createReservationTransactional({
      venue_id: venueA.id,
      guest_id: 'guest-1',
      start_time: '2026-08-20T18:00:00.000+02:00',
      end_time: '2026-08-20T19:30:00.000+02:00',
      party_size: 2,
      status: 'confirmed',
      table_ids: [tableId],
      source: 'widget',
    });
    expect(res1.success).toBe(true);

    // Concurrent/overlapping booking for the SAME Table 1: 18:30 - 20:00
    const res2Overlapping = db.createReservationTransactional({
      venue_id: venueA.id,
      guest_id: 'guest-2',
      start_time: '2026-08-20T18:30:00.000+02:00',
      end_time: '2026-08-20T20:00:00.000+02:00',
      party_size: 2,
      status: 'confirmed',
      table_ids: [tableId],
      source: 'widget',
    });

    // DB exclusion constraint triggers!
    expect(res2Overlapping.success).toBe(false);
    expect(res2Overlapping.affectedRows).toBe(0);
    expect(res2Overlapping.error).toContain('DOUBLE_BOOKING_PREVENTED');
  });
});
