import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { escapeHtml } from '@/lib/widget/escapeHtml';
import { sendConfirmationEmail } from '@/lib/widget/emailService';
import { generateSeedData } from '@/lib/db/seedData';
import { addMinutesToIso } from '@/lib/engine/timezoneUtils';

const createReservationSchema = z.object({
  client_id: z.string().default('flos-deli'),
  guest_name: z.string().min(2),
  guest_email: z.string().email(),
  guest_phone: z.string().min(6),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start_time: z.string(), // ISO timestamptz or HH:mm
  party_size: z.number().min(1).max(30),
  area_pref: z.string().optional(),
  notes_guest: z.string().optional(),
  fax: z.string().optional(), // Honeypot field name (payload key 'website')
  website: z.string().optional(), // Alternative honeypot payload key
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createReservationSchema.parse(body);

    // HONEYPOT CHECK: If fax or website field is populated, bot detected!
    if (parsed.fax || parsed.website) {
      console.warn('[HONEYPOT TRIGGERED] Bot submission trapped via fax/website field.');
      // Return fake success to confuse bot without creating database record
      return NextResponse.json({
        success: true,
        reservation_id: `bot-trapped-${Date.now()}`,
        status: 'confirmed',
        message: 'Reservering verwerkt.',
      });
    }

    const seed = generateSeedData();
    const venue = seed.venues.find((v) => v.client_id === parsed.client_id) || seed.venues[0];
    const policy = seed.policies.find((p) => p.venue_id === venue.id) || seed.policies[0];

    const safeName = escapeHtml(parsed.guest_name);
    const safeEmail = escapeHtml(parsed.guest_email);
    const safePhone = escapeHtml(parsed.guest_phone);
    const safeNotes = escapeHtml(parsed.notes_guest);

    // Format start and end timestamps
    let startIso = parsed.start_time;
    if (!startIso.includes('T')) {
      startIso = `${parsed.date}T${parsed.start_time}:00.000+02:00`;
    }
    const endIso = addMinutesToIso(startIso, policy.dining_duration_min, venue.timezone);

    const reservationId = `res-${Date.now()}`;

    // Send confirmation email safely (QA routing to info@chefdigital.nl)
    const emailResult = await sendConfirmationEmail({
      guest_name: safeName,
      guest_email: safeEmail,
      venue_name: venue.name,
      venue_address: venue.address,
      date_formatted: parsed.date,
      time_formatted: startIso.includes('T') ? startIso.substring(11, 16) : parsed.start_time,
      party_size: parsed.party_size,
      area_name: parsed.area_pref,
      notes_guest: safeNotes,
      reservation_id: reservationId,
    });

    return NextResponse.json({
      success: true,
      reservation_id: reservationId,
      status: 'confirmed',
      venue_name: venue.name,
      date: parsed.date,
      start_time: startIso,
      end_time: endIso,
      party_size: parsed.party_size,
      email_sent_to: emailResult.devRoutedTo,
      ga4_event: {
        event_name: 'reservation_completed',
        params: {
          group_size: parsed.party_size,
          time_slot: parsed.start_time,
          venue_id: venue.id,
        },
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Validation error' }, { status: 400 });
  }
}
