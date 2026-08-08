import { NextRequest, NextResponse } from 'next/server';
import { getKitchenMetrics, triggerKitchenCampaign } from '@/lib/kitchen/kitchenApi';

export async function GET() {
  try {
    const metrics = await getKitchenMetrics();
    return NextResponse.json({
      success: true,
      metrics,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch Kitchen metrics' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { campaign_type, payload } = body;

    const result = await triggerKitchenCampaign(campaign_type || 'stille_avond_boost', payload || {});
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to trigger Kitchen campaign' }, { status: 500 });
  }
}
