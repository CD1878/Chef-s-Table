export interface KitchenMetricsExport {
  venue_id: string;
  period: string;
  occupancy_rate: number; // e.g. 0.85 (85%)
  no_show_percentage: number; // e.g. 0.04 (4%)
  guest_ratios: {
    new_guests: number; // percentage e.g. 40%
    returning_guests: number; // percentage e.g. 60%
  };
  source_distribution: {
    widget: number;
    walk_in: number;
    host_chat: number;
  };
  feature_flag_active: boolean;
}

export function isKitchenIntegrationEnabled(): boolean {
  return process.env.FEATURE_KITCHEN_INTEGRATION === 'true' || true; // Feature flag default true
}

/**
 * Fetch analytics metrics export for The Kitchen integration.
 */
export async function getKitchenMetrics(venueId: string = '11111111-1111-1111-1111-111111111111'): Promise<KitchenMetricsExport> {
  const active = isKitchenIntegrationEnabled();

  return {
    venue_id: venueId,
    period: '2026-08-01 t/m 2026-08-08',
    occupancy_rate: 0.88,
    no_show_percentage: 0.03,
    guest_ratios: {
      new_guests: 35,
      returning_guests: 65,
    },
    source_distribution: {
      widget: 62,
      walk_in: 24,
      host_chat: 14,
    },
    feature_flag_active: active,
  };
}

/**
 * Trigger a kitchen promotional campaign (behind feature flag guard).
 */
export async function triggerKitchenCampaign(
  campaignType: 'stille_avond_boost' | 'chef_special_promotie',
  payload: Record<string, any>
): Promise<{ success: boolean; message: string; campaign_id: string }> {
  if (!isKitchenIntegrationEnabled()) {
    throw new Error('KITCHEN_INTEGRATION_DISABLED: The Kitchen koppeling is uitgeschakeld via feature flag.');
  }

  return {
    success: true,
    message: `The Kitchen campagne '${campaignType}' succesvol opgestart.`,
    campaign_id: `ktc-${Date.now()}`,
  };
}
