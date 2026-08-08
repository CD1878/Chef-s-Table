import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { parseGuestIntent } from '@/lib/widget/intentParser';
import { generateSeedData } from '@/lib/db/seedData';

const parseIntentSchema = z.object({
  client_id: z.string().default('flos-deli'),
  user_input: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = parseIntentSchema.parse(body);

    const seed = generateSeedData();
    const venue = seed.venues.find((v) => v.client_id === parsed.client_id) || seed.venues[0];

    const result = parseGuestIntent(parsed.user_input, venue.house_knowledge || {}, venue.timezone);

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Invalid input' }, { status: 400 });
  }
}
