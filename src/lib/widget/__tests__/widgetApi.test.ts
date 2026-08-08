import { describe, it, expect } from 'vitest';
import { escapeHtml } from '../escapeHtml';
import { parseGuestIntent } from '../intentParser';
import { sendConfirmationEmail } from '../emailService';

describe('Fase 1 — Gastwidget & API Security Test Suite', () => {

  // 1. HTML Escaping XSS Prevention
  it('1. Ontsmet schadelijke HTML/XSS input in gastnamen en opmerkingen', () => {
    const maliciousInput = '<script>alert("xss")</script> & "quote" <img src=x onerror=alert(1)>';
    const sanitized = escapeHtml(maliciousInput);

    expect(sanitized).not.toContain('<script>');
    expect(sanitized).not.toContain('</script>');
    expect(sanitized).toContain('&lt;script&gt;');
    expect(sanitized).toContain('&amp;');
    expect(sanitized).toContain('&quot;');
  });

  // 2. Intent Parser — "vrijdag met 4 buiten"
  it('2. Parset "vrijdag met 4 buiten" correct naar party_size 4 en gebied Terras', () => {
    const parsed = parseGuestIntent('vrijdag met 4 buiten');
    expect(parsed.intent_type).toBe('reserve');
    expect(parsed.party_size).toBe(4);
    expect(parsed.area_pref).toBe('Terras');
    expect(parsed.language).toBe('nl');
  });

  // 3. Intent Parser — "morgen rond 7 uur 2 personen"
  it('3. Parset "morgen rond 7 uur 2 personen" correct naar tijd 19:00 en 2 personen', () => {
    const parsed = parseGuestIntent('morgen rond 7 uur 2 personen');
    expect(parsed.intent_type).toBe('reserve');
    expect(parsed.party_size).toBe(2);
    expect(parsed.time).toBe('19:00');
  });

  // 4. Intent Parser — English input "table for 2 tonight"
  it('4. Parset Engelse invoer "table for 2 tonight" automatisch naar taal Engels', () => {
    const parsed = parseGuestIntent('table for 2 tonight');
    expect(parsed.intent_type).toBe('reserve');
    expect(parsed.party_size).toBe(2);
    expect(parsed.language).toBe('en');
  });

  // 5. House Question — "kan ik parkeren?"
  it('5. Beantwoordt huisvraag "kan ik parkeren?" met parkeerinfo en soft nudge', () => {
    const knowledge = { parking: 'Betaald parkeren op de gracht.' };
    const parsed = parseGuestIntent('kan ik parkeren?', knowledge);

    expect(parsed.intent_type).toBe('house_question');
    expect(parsed.question_type).toBe('parking');
    expect(parsed.answer_text).toBe('Betaald parkeren op de gracht.');
    expect(parsed.suggested_chips).toHaveLength(1);
  });

  // 6. Resend QA Safety Router
  it('6. Stourt alle test-bevestigingsmails veilig af naar info@chefdigital.nl (QA Email Safety Router)', async () => {
    const mailResult = await sendConfirmationEmail({
      guest_name: 'Test Gast',
      guest_email: 'echte_gast_prive@gmail.com', // Original guest address
      venue_name: "Flo's Deli",
      date_formatted: '2026-08-14',
      time_formatted: '18:00',
      party_size: 2,
      reservation_id: 'res-test-123',
    });

    expect(mailResult.success).toBe(true);
    expect(mailResult.devRoutedTo).toBe('info@chefdigital.nl');
  });
});
