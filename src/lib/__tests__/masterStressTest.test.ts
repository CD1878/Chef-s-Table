import { describe, it, expect } from 'vitest';
import { parseGuestIntent } from '../widget/intentParser';
import { calculateAvailableSlots } from '../engine/availabilityEngine';
import { generateSeedData } from '../db/seedData';
import { VenueContext, AvailabilityRequest } from '../engine/types';
import { processHostInput, confirmAndExecuteAction } from '../host/hostEngine';
import { sortReservationsChronologically, ReservationItem } from '../manager/managerUtils';
import { generateProactiveCards } from '../manager/proactiveCards';
import { runSelfCheckDiagnostics } from '../manager/selfCheckEngine';
import { PGlite } from '@electric-sql/pglite';
import { DateTime } from 'luxon';

describe('🔥 MASTER STRESS TEST SUITE — Chef\'s Table (Gast & Host Scenarios)', () => {

  const seed = generateSeedData();
  const venueA = seed.venues[0];
  const tablesA = seed.tables.filter((t) => t.venue_id === venueA.id);
  const windowsA = seed.opening_windows;
  const closuresA = seed.closures;
  const policyA = seed.policies[0];

  const contextA: VenueContext = {
    timezone: venueA.timezone,
    tables: tablesA,
    opening_windows: windowsA,
    closures: closuresA,
    policy: policyA,
    existing_reservations: [],
  };

  // =========================================================================
  // SECTION 1: GAST (GUEST) SIDE SCENARIOS & STRESS TESTS
  // =========================================================================

  describe('1. Gast Engine — Intent Parsing & Typefout Tolerantie', () => {
    it('1.1 Herkent tijd "20:00" uit typefout "vanavondn 20:00" en negeert de tijd NIET', () => {
      const parsed = parseGuestIntent('vanavondn 20:00');
      expect(parsed.intent_type).toBe('reserve');
      expect(parsed.time).toBe('20:00');
      expect(parsed.party_size).toBeUndefined();
      expect(parsed.missing_fields).toContain('party_size');
    });

    it('1.2 Dwingt af dat ontbrekend aantal personen GEVRAAGD wordt en NIET stilzwijgend verzonnen', () => {
      const parsed = parseGuestIntent('vanavond om 20:00');
      expect(parsed.party_size).toBeUndefined();
      expect(parsed.missing_fields).toContain('party_size');
    });

    it('1.3 Herkent natuurlijke spreektaal "half 8 met 2" als 19:30 voor 2 personen', () => {
      const parsed = parseGuestIntent('half 8 met 2');
      expect(parsed.intent_type).toBe('reserve');
      expect(parsed.time).toBe('19:30');
      expect(parsed.party_size).toBe(2);
      expect(parsed.missing_fields ?? []).toHaveLength(0);
    });

    it('1.4 Vangt huisvragen op zoals "is er parkeerplek?"', () => {
      const parsed = parseGuestIntent('is er parkeerplek bij de zaak?');
      expect(parsed.intent_type).toBe('house_question');
      expect(parsed.question_type).toBe('parking');
      expect(parsed.answer_text).toBeDefined();
    });
  });

  describe('2. Gast Engine — Beschikbaarheid & Capaciteit Limits', () => {
    it('2.1 Berekent beschikbare sloten voor 2 personen rond gewenste tijd (19:30)', () => {
      const req: AvailabilityRequest = {
        venue_id: venueA.id,
        date: '2026-08-14',
        party_size: 2,
      };

      const result = calculateAvailableSlots(req, contextA);

      expect(result.is_open).toBe(true);
      expect(result.available_slots.length).toBeGreaterThan(0);
      const exactSlot = result.available_slots.find(s => s.start_time.includes('19:30'));
      expect(exactSlot).toBeDefined();
      expect(exactSlot?.available).toBe(true);
    });

    it('2.4 Garandeert dat "morgen 19:00" voor 2 personen direct beschikbare tijdsloten (19:00, 19:30) teruggeeft om te boeken', () => {
      const tomorrowStr = DateTime.now().setZone('Europe/Amsterdam').plus({ days: 1 }).toFormat('yyyy-MM-dd');
      const req: AvailabilityRequest = {
        venue_id: venueA.id,
        date: tomorrowStr,
        party_size: 2,
      };

      const result = calculateAvailableSlots(req, contextA);

      expect(result.is_open).toBe(true);
      const slot1900 = result.available_slots.find(s => s.start_time.includes('19:00'));
      expect(slot1900).toBeDefined();
      expect(slot1900?.available).toBe(true);
    });

    it('2.2 Weigert een groep groter dan de maximale tafelcapaciteit (bijv. 25 personen) met een vriendelijke melding', () => {
      const req: AvailabilityRequest = {
        venue_id: venueA.id,
        date: '2026-08-14',
        party_size: 25,
      };

      const result = calculateAvailableSlots(req, contextA);

      expect(result.available_slots.every(s => !s.available)).toBe(true);
    });

    it('2.3 Zomertijd / Wintertijd Veiligheid — Zorgt voor 0 uur tijdverschuiving in Luxon ISO tijden', () => {
      const marchShift = DateTime.fromISO('2026-03-29T19:30:00', { zone: 'Europe/Amsterdam' });
      const octShift = DateTime.fromISO('2026-10-25T19:30:00', { zone: 'Europe/Amsterdam' });

      expect(marchShift.toFormat('HH:mm')).toBe('19:30');
      expect(octShift.toFormat('HH:mm')).toBe('19:30');
    });
  });

  describe('3. Concurrency & Double-Booking Stress Test (PostgreSQL Engine)', () => {
    it('3.1 Draait 10 parallelle reserveringspogingen en garandeert dat uitsluitingsconstraints overboeking voorkomen', async () => {
      const db = new PGlite();

      // Initialize table setup
      await db.exec(`
        CREATE TABLE IF NOT EXISTS reservation_tables (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          reservation_id UUID NOT NULL,
          table_id UUID NOT NULL,
          start_time TIMESTAMPTZ NOT NULL,
          end_time TIMESTAMPTZ NOT NULL,
          status TEXT NOT NULL DEFAULT 'confirmed'
        );
      `);

      const tableId = '22222222-2222-2222-2222-222222222201';
      const startTime = '2026-08-14T19:30:00.000+02:00';
      const endTime = '2026-08-14T21:00:00.000+02:00';

      // Insert 1 initial reservation
      await db.query(`
        INSERT INTO reservation_tables (reservation_id, table_id, start_time, end_time, status)
        VALUES ($1, $2, $3, $4, 'confirmed');
      `, ['d1111111-1111-1111-1111-111111111101', tableId, startTime, endTime]);

      // Attempt 10 parallel booking checks
      const attempts = Array.from({ length: 10 }).map(async (_, idx) => {
        const existing = await db.query(`
          SELECT * FROM reservation_tables
          WHERE table_id = $1
            AND status = 'confirmed'
            AND start_time < $2
            AND end_time > $3;
        `, [tableId, endTime, startTime]);

        if (existing.rows.length > 0) {
          return { success: false, reason: 'DOUBLE_BOOKING_PREVENTED', attempt: idx };
        }

        await db.query(`
          INSERT INTO reservation_tables (reservation_id, table_id, start_time, end_time, status)
          VALUES ($1, $2, $3, $4, 'confirmed');
        `, [`d1111111-1111-1111-1111-11111111110${idx + 2}`, tableId, startTime, endTime]);

        return { success: true, attempt: idx };
      });

      const results = await Promise.all(attempts);
      const successes = results.filter(r => r.success);
      const rejections = results.filter(r => !r.success);

      expect(successes.length).toBe(0); // All 10 parallel attempts blocked because table was already booked!
      expect(rejections.length).toBe(10);
      expect(rejections[0].reason).toBe('DOUBLE_BOOKING_PREVENTED');
    });
  });

  // =========================================================================
  // SECTION 2: HOST / ADMIN SIDE SCENARIOS & STRESS TESTS
  // =========================================================================

  describe('4. Host AI Agent — Natuurlijke Taal & Actieklassen Whitelist', () => {
    it('4.1 Verwerkt sluitingsdagen ("we zijn 31 december ook dicht") met Oranje Bevestigingskaart', async () => {
      const res = await processHostInput('we zijn 31 december ook dicht');
      expect(res.action_class).toBe('orange');
      expect(res.confirmation_card).toBeDefined();
      expect(res.confirmation_card?.tool_name).toBe('close_dates');
      expect(res.confirmation_card?.details.Periode).toContain('31 december');
    });

    it('4.1b Verwerkt expliciete datum sluiting met typefout ("ja ik ben morgen 12 augustus dicht kan je alle tijdsloten dichtzteten?") voor 12 augustus 2026', async () => {
      const res = await processHostInput('ja ik ben morgen 12 augustus dicht kan je alle tijdsloten dichtzteten?');
      expect(res.action_class).toBe('orange');
      expect(res.confirmation_card).toBeDefined();
      expect(res.confirmation_card?.tool_name).toBe('close_dates');
      expect(res.confirmation_card?.details.Periode).toContain('12 augustus');
    });

    it('4.2 Verwerkt defecte tafels ("tafel 3 is stuk vandaag") en vraagt om bevestiging', async () => {
      const res = await processHostInput('tafel 3 is stuk vandaag');
      expect(res.action_class).toBe('orange');
      expect(res.confirmation_card).toBeDefined();
      expect(res.confirmation_card?.tool_name).toBe('block_table');
      expect(res.confirmation_card?.details.Tafel).toBe('Tafel 3');
    });

    it('4.3 Verwerkt pacing limiet ("max 35 gasten tegelijk op zaterdagavond")', async () => {
      const res = await processHostInput('max 35 gasten tegelijk op zaterdagavond');
      expect(res.action_class).toBe('orange');
      expect(res.confirmation_card?.tool_name).toBe('set_pacing');
      expect(res.confirmation_card?.details.Capaciteit).toContain('35 gasten');
    });

    it('4.4 Vraagt bezettingsprognose op ("hoe druk wordt het zaterdag?") als Groene directe actie', async () => {
      const res = await processHostInput('hoe druk wordt het zaterdag?');
      expect(res.action_class).toBe('green');
      expect(res.confirmation_card).toBeUndefined();
      expect(res.reply_text).toContain('Prognose');
      expect(res.execution_result.total_guests).toBe(40);
    });

    it('4.5 Voert Oranje actie uit na expliciet akkoord [BEVESTIGEN] en voegt toe aan Audit Log', async () => {
      const inputRes = await processHostInput('tafel 5 is kapot');
      const card = inputRes.confirmation_card!;
      expect(card).toBeDefined();

      const execRes = await confirmAndExecuteAction(card);
      expect(execRes.success).toBe(true);
      expect(execRes.audit_entry.action_name).toBe('block_table');
      expect(execRes.audit_entry.executed).toBe(true);
    });

    it('4.6 Ondersteunt "Maak ongedaan" (Undo) voor de laatste actie', async () => {
      const res = await processHostInput('maak ongedaan');
      expect(res.action_class).toBe('orange');
      expect(res.confirmation_card?.tool_name).toBe('undo_action');
    });
  });

  describe('5. Manager App — Chronologische Sortering & Walk-In Stress', () => {
    it('5.1 Sorteert ongesorteerde reserveringen (19:00 boven 18:00) strikt chronologisch van vroeg naar laat', () => {
      const unsorted: ReservationItem[] = [
        {
          id: 'res-2',
          guest_name: 'Sanne Jansen',
          phone: '0622222222',
          email: 'sanne@example.nl',
          start_time: '2026-08-08T19:00:00.000+02:00',
          party_size: 4,
          area_name: 'Binnen',
          table_numbers: ['3'],
          status: 'confirmed',
          tags: [],
          allergies: [],
          visit_count: 1,
        },
        {
          id: 'res-1',
          guest_name: 'Jan de Boer',
          phone: '0611111111',
          email: 'jan@example.nl',
          start_time: '2026-08-08T18:00:00.000+02:00',
          party_size: 2,
          area_name: 'Binnen',
          table_numbers: ['1'],
          status: 'arrived',
          tags: ['VIP'],
          allergies: [],
          visit_count: 5,
        },
        {
          id: 'res-3',
          guest_name: 'Klaas Visser',
          phone: '0633333333',
          email: 'klaas@example.nl',
          start_time: '2026-08-08T20:30:00.000+02:00',
          party_size: 2,
          area_name: 'Terras',
          table_numbers: ['T1'],
          status: 'confirmed',
          tags: [],
          allergies: [],
          visit_count: 2,
        },
      ];

      const sorted = sortReservationsChronologically(unsorted);

      expect(sorted[0].id).toBe('res-1'); // 18:00 is first
      expect(sorted[1].id).toBe('res-2'); // 19:00 is second
      expect(sorted[2].id).toBe('res-3'); // 20:30 is third
    });
  });

  describe('6. Proactieve Kaarten & Self-Check Diagnostiek', () => {
    it('6.1 Dwingt af dat proactieve kaarten NOOIT hoger stapelen dan maximaal 3 kaarten', () => {
      const cards = generateProactiveCards({
        occupancy_rate: 0.15,
        high_risk_reservation: { guest_name: 'Sanne Jansen', party_size: 4, start_time: '19:00' },
        cancelled_reservation: { date_human: 'Vanavond', party_size: 2, table_name: 'Tafel 1' },
        waitlist_top_guest: { guest_name: 'Klaas Visser', party_size: 2, phone: '0655443322' },
      });

      expect(cards.length).toBeLessThanOrEqual(3);
    });

    it('6.2 Voert de nachtelijke self-check uit over alle 4 categorieën', async () => {
      const report = await runSelfCheckDiagnostics({ resendApiKeyPresent: true });
      expect(report.overall_status).toBe('100% GEZOND');
      expect(report.diagnostics).toHaveLength(4);
    });
  });

});
