import { describe, it, expect } from 'vitest';
import { processHostInput, confirmAndExecuteAction, getActionClass, getAuditLogStack } from '../hostEngine';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import fs from 'fs';
import path from 'path';

describe('Fase 3 — De Host Chat & Tool Calling Test Suite', () => {

  // --- 1. MASTERPLAN SECURITY TEST: MANIPULATED LLM PAYLOAD IS REJECTED BY ENGINE ---
  it('toont aan dat een gemanipuleerde LLM-output die een vol slot probeert te boeken door de deterministische engine met DOUBLE_BOOKING_PREVENTED wordt geweigerd', async () => {
    const db = new PGlite({ extensions: { btree_gist } });
    const migrationPath = path.join(process.cwd(), 'supabase/migrations/20260808000000_schema_fase0.sql');
    await db.exec(fs.readFileSync(migrationPath, 'utf-8'));

    const venueId = '11111111-1111-1111-1111-111111111111';
    const guestId = '91111111-1111-1111-1111-111111111111';
    const areaId = 'a1111111-1111-1111-1111-111111111111';
    const tableId = '10000000-0000-0000-0000-000000000001';

    // Insert Client, Venue, Area, Table, Guest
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
    expect(getActionClass('search_guests')).toBe('green');

    expect(getActionClass('assign_table')).toBe('orange');
    expect(getActionClass('move_reservation_time')).toBe('orange');
    expect(getActionClass('cancel_reservation')).toBe('orange');
    expect(getActionClass('block_table')).toBe('orange');
  });

  // --- 3. ALL 7 EXAMPLE SENTENCES FROM MASTERPLAN CHAPTER 5.2 ---
  it('Zin 1: "Zet de vier van Jansen vanavond om 7 uur op tafel 3." -> Oranje actie met bevestigingskaart', async () => {
    const res = await processHostInput('Zet de vier van Jansen vanavond om 7 uur op tafel 3.');
    expect(res.action_class).toBe('orange');
    expect(res.confirmation_card).toBeDefined();
    expect(res.confirmation_card?.summary_human).toContain('Plaats Sanne Jansen (4 pers) op Tafel 3');
  });

  it('Zin 2: "Schuif de tafel van De Boer 45 minuten naar achteren." -> Oranje actie met bevestigingskaart', async () => {
    const res = await processHostInput('Schuif de tafel van De Boer 45 minuten naar achteren.');
    expect(res.action_class).toBe('orange');
    expect(res.confirmation_card?.summary_human).toContain('Verschuif reservering van Jan de Boer van 18:00 naar 18:45 uur');
  });

  it('Zin 3: "Zitten er op zaterdagavond nog gaatjes voor 2 personen?" -> Groene actie (direct resultaat)', async () => {
    const res = await processHostInput('Zitten er op zaterdagavond nog gaatjes voor 2 personen?');
    expect(res.action_class).toBe('green');
    expect(res.reply_text).toContain('beschikbare tafels voor 2 personen');
  });

  it('Zin 4: "Annuleer de reservering van Visser en stuur hem een mail dat het vol zit." -> Oranje actie met mailconcept', async () => {
    const res = await processHostInput('Annuleer de reservering van Visser en stuur hem een mail dat het vol zit.');
    expect(res.action_class).toBe('orange');
    expect(res.confirmation_card?.summary_human).toContain('Annuleer reservering van Klaas Visser');
  });

  it('Zin 5: "Blokkeer tafel 4 voor de rest van de avond wegens een verjaardag." -> Oranje actie tafelblokkade', async () => {
    const res = await processHostInput('Blokkeer tafel 4 voor de rest van de avond wegens een verjaardag.');
    expect(res.action_class).toBe('orange');
    expect(res.confirmation_card?.summary_human).toContain('Blokkeer Tafel 4 van 18:00 tot 23:00 uur');
  });

  it('Zin 6: "Wie zijn onze vaste gasten die er vanavond zijn?" -> Groene actie vaste gasten overzicht', async () => {
    const res = await processHostInput('Wie zijn onze vaste gasten die er vanavond zijn?');
    expect(res.action_class).toBe('green');
    expect(res.reply_text).toContain('Jan de Boer');
    expect(res.reply_text).toContain('Sanne Jansen');
  });

  it('Zin 7: "Maak de laatste actie ongedaan." -> Undo van de laatste actie', async () => {
    const res = await processHostInput('Maak de laatste actie ongedaan.');
    expect(res.action_class).toBe('orange');
    expect(res.confirmation_card?.summary_human).toContain('Draai actie ongedaan');
  });

  // --- 4. UNDO STACK & AUDIT LOG TRANSACTION ---
  it('toont aan dat het bevestigen van een oranje actie een audit log regel toevoegt die met undo weer hersteld kan worden', async () => {
    const initialStackCount = getAuditLogStack().length;

    const inputRes = await processHostInput('Zet de vier van Jansen vanavond om 7 uur op tafel 3.');
    const card = inputRes.confirmation_card!;

    const execRes = await confirmAndExecuteAction(card);
    expect(execRes.success).toBe(true);

    const newStack = getAuditLogStack();
    expect(newStack.length).toBe(initialStackCount + 1);
    expect(newStack[0].description_human).toContain('Plaats Sanne Jansen');
  });

});
