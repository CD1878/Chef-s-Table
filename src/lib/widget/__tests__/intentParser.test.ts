import { describe, it, expect } from 'vitest';
import { parseGuestIntent } from '../intentParser';

describe('Fase 1 — Uitgebreide Intent Parser Test Suite (20+ Cases)', () => {

  it('1. "vanavond 20:00" -> target time 20:00, ontbrekend aantal personen gevraagd', () => {
    const res = parseGuestIntent('vanavond 20:00');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('20:00');
    expect(res.party_size).toBeUndefined();
    expect(res.missing_fields).toContain('party_size');
  });

  it('2. "vanavondn 20:00" (typefout in vanavond) -> opgevangen met target time 20:00, party_size ontbreekt', () => {
    const res = parseGuestIntent('vanavondn 20:00');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('20:00');
    expect(res.party_size).toBeUndefined();
    expect(res.missing_fields).toContain('party_size');
  });

  it('3. "morgen 8 uur met 3" -> datum morgen, tijd 20:00, party_size 3', () => {
    const res = parseGuestIntent('morgen 8 uur met 3');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('20:00');
    expect(res.party_size).toBe(3);
    expect(res.missing_fields).toBeUndefined();
  });

  it('4. "zaterdag rond half 8" -> datum zaterdag, tijd 19:30, party_size ontbreekt', () => {
    const res = parseGuestIntent('zaterdag rond half 8');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('19:30');
    expect(res.party_size).toBeUndefined();
    expect(res.missing_fields).toContain('party_size');
  });

  it('5. "2 pers vrijdagavond" -> datum vrijdag, tijd 20:00, party_size 2', () => {
    const res = parseGuestIntent('2 pers vrijdagavond');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('20:00');
    expect(res.party_size).toBe(2);
  });

  it('6. "tonight 8pm for 2" -> taal Engels, tijd 20:00, party_size 2', () => {
    const res = parseGuestIntent('tonight 8pm for 2');
    expect(res.intent_type).toBe('reserve');
    expect(res.language).toBe('en');
    expect(res.time).toBe('20:00');
    expect(res.party_size).toBe(2);
  });

  it('7. "vrijdag met 4" -> datum vrijdag, party_size 4', () => {
    const res = parseGuestIntent('vrijdag met 4');
    expect(res.intent_type).toBe('reserve');
    expect(res.party_size).toBe(4);
  });

  it('8. "tafel voor 4" -> party_size 4, geen tijd gespecificeerd', () => {
    const res = parseGuestIntent('tafel voor 4');
    expect(res.intent_type).toBe('reserve');
    expect(res.party_size).toBe(4);
  });

  it('9. "kan ik parkeren?" -> huisvraag parkeren', () => {
    const res = parseGuestIntent('kan ik parkeren?');
    expect(res.intent_type).toBe('house_question');
    expect(res.question_type).toBe('parking');
  });

  it('10. "hebben jullie vegan opties?" -> huisvraag allergieen', () => {
    const res = parseGuestIntent('hebben jullie vegan opties?');
    expect(res.intent_type).toBe('house_question');
    expect(res.question_type).toBe('allergies');
  });

  it('11. "rond 19:30 met 2" -> tijd 19:30, party_size 2', () => {
    const res = parseGuestIntent('rond 19:30 met 2');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('19:30');
    expect(res.party_size).toBe(2);
  });

  it('12. "morgen lunch" -> datum morgen, tijd 12:30', () => {
    const res = parseGuestIntent('morgen lunch');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('12:30');
  });

  it('13. "zondag om 13 uur met 5" -> datum zondag, tijd 13:00, party_size 5', () => {
    const res = parseGuestIntent('zondag om 13 uur met 5');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('13:00');
    expect(res.party_size).toBe(5);
  });

  it('14. "vanavond om 7 uur" -> tijd 19:00, party_size ontbreekt', () => {
    const res = parseGuestIntent('vanavond om 7 uur');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('19:00');
    expect(res.party_size).toBeUndefined();
    expect(res.missing_fields).toContain('party_size');
  });

  it('15. "table for 4 tomorrow at 7pm" -> Engels, party_size 4, tijd 19:00', () => {
    const res = parseGuestIntent('table for 4 tomorrow at 7pm');
    expect(res.intent_type).toBe('reserve');
    expect(res.language).toBe('en');
    expect(res.party_size).toBe(4);
    expect(res.time).toBe('19:00');
  });

  it('16. "8 uur \'s avonds" -> tijd 20:00, party_size ontbreekt', () => {
    const res = parseGuestIntent("8 uur 's avonds");
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('20:00');
    expect(res.party_size).toBeUndefined();
  });

  it('17. "omstreeks 20:30" -> tijd 20:30, party_size ontbreekt', () => {
    const res = parseGuestIntent('omstreeks 20:30');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('20:30');
    expect(res.party_size).toBeUndefined();
  });

  it('18. "vrijdagavond met 2 personen" -> datum vrijdag, tijd 20:00, party_size 2', () => {
    const res = parseGuestIntent('vrijdagavond met 2 personen');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('20:00');
    expect(res.party_size).toBe(2);
  });

  it('19. "zaterdag 8 augustus 20:00" -> datum zaterdag, tijd 20:00, party_size ontbreekt', () => {
    const res = parseGuestIntent('zaterdag 8 augustus 20:00');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('20:00');
    expect(res.party_size).toBeUndefined();
  });

  it('20. "met z\'n tweeën vanavond 8u" -> party_size 2, tijd 20:00', () => {
    const res = parseGuestIntent("met z'n tweeën vanavond 8u");
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('20:00');
    expect(res.party_size).toBe(2);
  });

  it('21. "met 6 man zaterdag om 18:30" -> party_size 6, tijd 18:30', () => {
    const res = parseGuestIntent('met 6 man zaterdag om 18:30');
    expect(res.intent_type).toBe('reserve');
    expect(res.time).toBe('18:30');
    expect(res.party_size).toBe(6);
  });

});
