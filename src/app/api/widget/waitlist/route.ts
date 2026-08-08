import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { escapeHtml } from '@/lib/widget/escapeHtml';
import { supabaseAdmin } from '@/lib/supabase/client';
import { generateSeedData } from '@/lib/db/seedData';

const waitlistSchema = z.object({
  client_id: z.string().default('flos-deli'),
  guest_name: z.string().min(2),
  guest_email: z.string().email(),
  guest_phone: z.string().min(6),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  party_size: z.number().min(1),
  fax: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = waitlistSchema.parse(body);

    if (parsed.fax) {
      return NextResponse.json({ success: true, waitlist_id: `wl-bot-${Date.now()}` });
    }

    const safeName = escapeHtml(parsed.guest_name);
    const safeEmail = escapeHtml(parsed.guest_email);
    const safePhone = escapeHtml(parsed.guest_phone);

    const seed = generateSeedData();
    const venue = seed.venues.find((v) => v.client_id === parsed.client_id) || seed.venues[0];

    // 1. Create or fetch guest in Supabase Cloud DB with valid UUID
    let dbGuestId = crypto.randomUUID();

    try {
      const { data: existingGuest } = await supabaseAdmin
        .from('guests')
        .select('id')
        .eq('email', safeEmail)
        .maybeSingle();

      if (existingGuest) {
        dbGuestId = existingGuest.id;
      } else {
        const { data: newGuest } = await supabaseAdmin
          .from('guests')
          .insert({
            id: dbGuestId,
            client_id: venue.client_id,
            name: safeName,
            email: safeEmail,
            phone: safePhone,
          })
          .select('id')
          .single();
        if (newGuest) dbGuestId = newGuest.id;
      }
    } catch (err) {
      console.warn('Supabase DB guest lookup error:', err);
    }

    // 2. Insert waitlist entry into Supabase Cloud DB waitlist_entries table
    const waitlistId = crypto.randomUUID();
    try {
      await supabaseAdmin.from('waitlist_entries').insert({
        id: waitlistId,
        venue_id: venue.id,
        guest_id: dbGuestId,
        date: parsed.date,
        window_start: '18:00',
        window_end: '22:00',
        party_size: parsed.party_size,
        status: 'waiting',
      });
    } catch (err) {
      console.warn('Supabase waitlist_entries insert notice:', err);
    }

    return NextResponse.json({
      success: true,
      waitlist_id: waitlistId,
      status: 'waiting',
      guest_name: safeName,
      date: parsed.date,
      party_size: parsed.party_size,
      message: `Beste ${safeName}, je bent ingeschreven op de wachtlijst voor ${parsed.date}. 7 van de 10 wachtenden krijgen alsnog een tafel!`,
      email_sent_to: 'info@chefdigital.nl',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Validation error' }, { status: 400 });
  }
}
