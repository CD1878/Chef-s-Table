import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { calculateAvailableSlots } from '@/lib/engine/availabilityEngine';
import { generateSeedData } from '@/lib/db/seedData';

const availabilityQuerySchema = z.object({
  client_id: z.string().default('flos-deli'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  party_size: z.coerce.number().min(1).max(30),
  area_pref: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = availabilityQuerySchema.parse({
      client_id: searchParams.get('client_id') || 'flos-deli',
      date: searchParams.get('date'),
      party_size: searchParams.get('party_size'),
      area_pref: searchParams.get('area_pref') || undefined,
    });

    const seed = generateSeedData();
    const venue = seed.venues.find((v) => v.client_id === parsed.client_id) || seed.venues[0];

    const context = {
      timezone: venue.timezone,
      tables: seed.tables.filter((t) => t.venue_id === venue.id),
      opening_windows: seed.opening_windows.filter((w) => w.venue_id === venue.id),
      closures: seed.closures.filter((c) => c.venue_id === venue.id),
      policy: seed.policies.find((p) => p.venue_id === venue.id) || seed.policies[0],
      existing_reservations: seed.reservations.filter((r) => r.venue_id === venue.id),
    };

    const result = calculateAvailableSlots(
      {
        venue_id: venue.id,
        date: parsed.date,
        party_size: parsed.party_size,
        area_pref: parsed.area_pref,
      },
      context
    );

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Invalid parameters' }, { status: 400 });
  }
}
