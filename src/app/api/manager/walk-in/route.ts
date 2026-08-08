import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase/client';
import { generateSeedData } from '@/lib/db/seedData';
import { DateTime } from 'luxon';

const walkInSchema = z.object({
  client_id: z.string().default('flos-deli'),
  party_size: z.number().min(1).max(20),
  guest_name: z.string().optional(),
  area_pref: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = walkInSchema.parse(body);

    const seed = generateSeedData();
    const venue = seed.venues.find((v) => v.client_id === parsed.client_id) || seed.venues[0];
    const policy = seed.policies.find((p) => p.venue_id === venue.id) || seed.policies[0];

    const now = DateTime.now().setZone(venue.timezone);
    const startIso = now.toISO();
    const endIso = now.plus({ minutes: policy.dining_duration_min }).toISO();
    const dateStr = now.toFormat('yyyy-MM-dd');

    const name = parsed.guest_name || `Walk-in (${parsed.party_size}p)`;
    const guestId = crypto.randomUUID();

    // Create guest record in Supabase Cloud DB
    try {
      await supabaseAdmin.from('guests').insert({
        id: guestId,
        client_id: venue.client_id,
        name,
        email: `walkin-${Date.now()}@flosdeli.nl`,
        phone: '0000000000',
        tags: ['Walk-in'],
      });
    } catch (err) {
      console.warn('Walk-in guest insert notice:', err);
    }

    const tableId = seed.tables[0].id;
    const reservationId = crypto.randomUUID();

    // Insert reservation with status 'arrived' immediately
    try {
      await supabaseAdmin.from('reservations').insert({
        id: reservationId,
        venue_id: venue.id,
        guest_id: guestId,
        start_time: startIso,
        end_time: endIso,
        party_size: parsed.party_size,
        status: 'arrived',
        table_ids: [tableId],
        source: 'walk_in',
        notes_internal: '1-tap walk-in aangemaakt in Servicemodus',
      });

      await supabaseAdmin.from('reservation_tables').insert({
        reservation_id: reservationId,
        venue_id: venue.id,
        table_id: tableId,
        booking_range: `[${startIso},${endIso})`,
        status: 'arrived',
      });
    } catch (err) {
      console.warn('Walk-in reservation insert notice:', err);
    }

    return NextResponse.json({
      success: true,
      reservation_id: reservationId,
      status: 'arrived',
      guest_name: name,
      party_size: parsed.party_size,
      table_number: seed.tables[0].number,
      message: `Walk-in voor ${parsed.party_size} personen geplaatst aan ${seed.tables[0].number}!`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Walk-in creation error' }, { status: 400 });
  }
}
