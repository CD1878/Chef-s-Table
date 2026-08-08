import { describe, it, expect } from 'vitest';
import { processHostInput, confirmAndExecuteAction, getActionClass, getAuditLogStack } from '../hostEngine';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import fs from 'fs';
import path from 'path';

describe('Fase 3 — De Host Chat & Tool Calling (7 Masterplan 5.2 Zaakbeheer Sentences)', () => {

  // --- 1. MASTERPLAN SECURITY TEST: MANIPULATED LLM PAYLOAD IS REJECTED BY ENGINE ---
  it('toont aan dat een gemanipuleerde LLM-output die een vol slot probeert te boeken door de deterministische engine met DOUBLE_BOOKING_PREVENTED wordt geweigerd', async () => {
    const db = new PGlite({ extensions: { btree_gist } });
    const migrationPath = path.join(process.cwd(), 'supabase/migrations/20260808000000_schema_fase0.sql');
    await db.exec(fs.readFileSync(migrationPath, 'utf-8'));

    const venueId = '11111111-1111-1111-1111-111111111111';
    const guestId = '91111111-1111-1111-1111-111111111111';
    const areaId = 'a1111111-1111-1111-1111-111111111111';
    const tableId = '10000000-0000-0000-0000-000000000001';

    await db.query(`INSERT INTO clients (id, name, locale, plan) VALUES ('flos-deli', 'Flo''s Deli', 'nl', 'premium')`);
    await db.query(`INSERT INTO venues (id, client_id, name, timezone) VALUES ('${venueId}', 'flos-deli', 'Flo''s Deli', 'Europe/Amsterdam')`);
    await db.query(`INSERT INTO areas (id, venue_id, name, online_bookable) VALUES ('${areaId}', '${venueId}', 'Binnen', true)`);
    await db.query(`INSERT INTO tables (id, area_id, venue_id, number, min_seats, max_seats, combinable_with, active) VALUES ('${tableId}', '${areaId}', '${venueId}', '1', 1, 2, '{}', true)`);
    await db.query(`INSERT INTO guests (id, client_id, name, email, phone) VALUES ('${guestId}', 'flos-deli', 'Jan', 'j@ex.nl', '0612345678')`);

    // Create existing reservation on Table 1 (18:00 - 19:30)
    await db.query(
      'SELECT create_reservation_transactional($1, $2, $3::timestamptz, $4::timestamptz, $5, $6::uuid[], $7, $8, $9)',
      [venueId, guestId, '2026-08-20T18:00:00+02:00', '2026-08-20T19:30:00+02:00', 2, [tableId], 'widget', null, null]
    );

    // Simulated Manipulated LLM Payload attempting to double-book Table 1 (18:30 - 20:00)
    let rejected = false;
    let errorMessage = '';

    try {
      await db.query(
        'SELECT create_reservation_transactional($1, $2, $3::timestamptz, $4::timestamptz, $5, $6::uuid[], $7, $8, $9)',
        [venueId, guestId, '2026-08-20T18:30:00+02:00', '2026-08-20T20:00:00+02:00', 2, [tableId], 'widget', null, null]
      );
    } catch (err: any) {
      rejected = true;
      errorMessage = err.message;
    }

    expect(rejected).toBe(true);
    expect(errorMessage).toContain('DOUBLE_BOOKING_PREVENTED');
  });

  // --- 2. SERVER-ENFORCED ACTION CLASSES (GREEN VS ORANGE) ---
  it('dwingt af dat actieklassen groen (direct) en oranje (bevestigingskaart) op de server zijn vastgelegd', () => {
    expect(getActionClass('search_availability')).toBe('green');
    expect(getActionClass('get_occupancy_prognosis')).toBe('green');

    expect(getActionClass('close_dates')).toBe('orange');
    expect(getActionClass('set_opening_hours')).toBe('orange');
    expect(getActionClass('block_table')).toBe('orange');
    expect(getActionClass('set_pacing')).toBe('orange');
    expect(getActionClass('draft_guest_broadcast')).toBe('orange');
  });

  // --- 3. THE 7 EXACT ZAAKBEHEER SENTENCES FROM MASTERPLAN CHAPTER 5.2 ---
  it('Masterplan 5.2 - Zin 1: "Wij zijn 24 en 25 december dicht" -> close_dates (oranje actie met Kerstsluiting)', async () => {
    const res = await processHostInput('Wij zijn 24 en 25 december dicht');
    expect(res.action_class).toBe('orange');
    expect(res.confirmation_card?.tool_name).toBe('close_dates');
    expect(res.confirmation_card?.summary_human).toContain('Sluit Flo\'s Deli op 24 en 25 december 2026');
  });

  it('Masterplan 5.2 - Zin 2: "Vanaf volgende week ook lunch op maandag" -> set_opening_hours (oranje actie maandaglunch)', async () => {
    const res = await processHostInput('Vanaf volgende week ook lunch op maandag');
    expect(res.action_class).toBe('orange');
    expect(res.confirmation_card?.tool_name).toBe('set_opening_hours');
    expect(res.confirmation_card?.summary_human).toContain('Voeg maandaglunch toe aan openingsuren');
  });

  it('Masterplan 5.2 - Zin 3: "Tafel 7 is deze week kapot" -> block_table (oranje actie defect Tafel 7 t/m zondag)', async () => {
    const res = await processHostInput('Tafel 7 is deze week kapot');
    expect(res.action_class).toBe('orange');
    expect(res.confirmation_card?.tool_name).toBe('block_table');
    expect(res.confirmation_card?.summary_human).toContain('Blokkeer Tafel 7 t/m zondag wegens defect');
  });

  it('Masterplan 5.2 - Zin 4: "Niet meer dan 40 gasten tegelijk op zaterdagavond" -> set_pacing (oranje actie 40 gasten limiet)', async () => {
    const res = await processHostInput('Niet meer dan 40 gasten tegelijk op zaterdagavond');
    expect(res.action_class).toBe('orange');
    expect(res.confirmation_card?.tool_name).toBe('set_pacing');
    expect(res.confirmation_card?.summary_human).toContain('Stel pacing in op maximaal 40 gelijktijdige gasten');
  });

  it('Masterplan 5.2 - Zin 5: "Hoe druk wordt het vrijdag?" -> get_occupancy_prognosis (groene actie prognose)', async () => {
    const res = await processHostInput('Hoe druk wordt het vrijdag?');
    expect(res.action_class).toBe('green');
    expect(res.reply_text).toContain('Prognose Vrijdag 14 augustus 2026');
    expect(res.reply_text).toContain('VOLGEBOEKT');
  });

  it('Masterplan 5.2 - Zin 6: "Stuur de gasten van vanavond een berichtje dat het terras open is" -> draft_guest_broadcast (oranje actie concept)', async () => {
    const res = await processHostInput('Stuur de gasten van vanavond een berichtje dat het terras open is');
    expect(res.action_class).toBe('orange');
    expect(res.confirmation_card?.tool_name).toBe('draft_guest_broadcast');
    expect(res.confirmation_card?.summary_human).toContain('Verstuur SMS/E-mail notificatie "Terras Geopend"');
  });

  it('Masterplan 5.2 - Zin 7: "Maak ongedaan" -> undo_action (oranje actie herstel)', async () => {
    const res = await processHostInput('Maak ongedaan');
    expect(res.action_class).toBe('orange');
    expect(res.confirmation_card?.tool_name).toBe('undo_action');
    expect(res.confirmation_card?.summary_human).toContain('Draai actie ongedaan');
  });

  // --- 4. UNDO STACK & AUDIT LOG TRANSACTION ---
  it('toont aan dat het bevestigen van een oranje actie een audit log regel toevoegt die met undo weer hersteld kan worden', async () => {
    const initialStackCount = getAuditLogStack().length;

    const inputRes = await processHostInput('Wij zijn 24 en 25 december dicht');
    const card = inputRes.confirmation_card!;

    const execRes = await confirmAndExecuteAction(card);
    expect(execRes.success).toBe(true);

    const newStack = getAuditLogStack();
    expect(newStack.length).toBe(initialStackCount + 1);
    expect(newStack[0].description_human).toContain('Sluit Flo\'s Deli op 24 en 25 december');
  });

});
