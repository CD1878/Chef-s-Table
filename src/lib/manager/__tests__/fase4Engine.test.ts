import { describe, it, expect } from 'vitest';
import { generateProactiveCards } from '../proactiveCards';
import { runSelfCheckDiagnostics } from '../selfCheckEngine';
import { getKitchenMetrics, triggerKitchenCampaign } from '../../kitchen/kitchenApi';

describe('Fase 4 — Proactieve Kaarten, Briefing, Onboarding, Self-Check & Kitchen Test Suite', () => {

  // --- 1. PROACTIEVE KAARTEN ENGINE TESTS ---
  it('1. Genereert Stille Avond kaart bij bezetting < 30% met concept mail', () => {
    const cards = generateProactiveCards({
      occupancy_rate: 0.20,
      quiet_date_human: 'Woensdag 12 augustus',
    });

    expect(cards.length).toBe(1);
    expect(cards[0].type).toBe('stille_avond');
    expect(cards[0].details.Datum).toBe('Woensdag 12 augustus');
    expect(cards[0].action_label).toBe('CONCEPTMAIL VERSTUREN');
  });

  it('2. Dwingt af dat de Proactieve Kaarten stack MAXIMAAL 3 kaarten tegelijk bevat', () => {
    const cards = generateProactiveCards({
      occupancy_rate: 0.15, // Card 1
      high_risk_reservation: { guest_name: 'Sanne Jansen', party_size: 4, start_time: '19:00' }, // Card 2
      cancelled_reservation: { date_human: 'Vanavond', party_size: 2, table_name: 'Terras T1' }, // Card 3
      waitlist_top_guest: { guest_name: 'Klaas Visser', party_size: 2, phone: '0655443322' },
    });

    expect(cards.length).toBeLessThanOrEqual(3);
    expect(cards.map(c => c.type)).toContain('stille_avond');
    expect(cards.map(c => c.type)).toContain('noshow_shield');
    expect(cards.map(c => c.type)).toContain('waitlist_autofill');
  });

  // --- 2. SELF-CHECK DIAGNOSTICS TESTS ---
  it('3. Voert de nachtelijke self-check uit over alle 4 categorieën met mensentaal rapport', async () => {
    const report = await runSelfCheckDiagnostics({ resendApiKeyPresent: true });

    expect(report.overall_status).toBe('100% GEZOND');
    expect(report.health_score).toBe(100);
    expect(report.diagnostics.length).toBe(4);
    expect(report.diagnostics.map(d => d.category)).toContain('Widget Embed');
    expect(report.diagnostics.map(d => d.category)).toContain('E-mail Service');
    expect(report.diagnostics.map(d => d.category)).toContain('Database Integriteit');
    expect(report.diagnostics.map(d => d.category)).toContain('Openingstijden Rules');
  });

  // --- 3. THE KITCHEN INTEGRATION TESTS ---
  it('4. Exporteert analytics statistieken voor The Kitchen (bezetting, no-show %, gastratios, bronverdeling)', async () => {
    const metrics = await getKitchenMetrics('11111111-1111-1111-1111-111111111111');

    expect(metrics.venue_id).toBe('11111111-1111-1111-1111-111111111111');
    expect(metrics.occupancy_rate).toBeGreaterThan(0);
    expect(metrics.no_show_percentage).toBeDefined();
    expect(metrics.guest_ratios.returning_guests).toBe(65);
    expect(metrics.source_distribution.widget).toBe(62);
    expect(metrics.feature_flag_active).toBe(true);
  });

  it('5. Start een Kitchen promotie-campagne afgeschermd achter feature flag', async () => {
    const res = await triggerKitchenCampaign('stille_avond_boost', { date: '2026-08-12' });

    expect(res.success).toBe(true);
    expect(res.message).toContain('The Kitchen campagne');
    expect(res.campaign_id).toBeDefined();
  });

});
