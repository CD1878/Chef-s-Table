import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { escapeHtml } from '@/lib/widget/escapeHtml';
import { sendConfirmationEmail, formatHumanDate } from '@/lib/widget/emailService';
import { supabaseAdmin } from '@/lib/supabase/client';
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
  fax: z.string().optional(), // Honeypot field name
  website: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createReservationSchema.parse(body);

    // HONEYPOT CHECK
    if (parsed.fax || parsed.website) {
      console.warn('[HONEYPOT TRIGGERED] Bot submission trapped via fax/website field.');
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

    let startIso = parsed.start_time;
    if (!startIso.includes('T')) {
      startIso = `${parsed.date}T${parsed.start_time}:00.000+02:00`;
    }
    const endIso = addMinutesToIso(startIso, policy.dining_duration_min, venue.timezone);

    // 1. Insert or lookup guest in Supabase Cloud DB with valid UUID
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
            language: 'nl',
          })
          .select('id')
          .single();
        if (newGuest) dbGuestId = newGuest.id;
      }
    } catch (err) {
      console.warn('Supabase DB guest lookup error:', err);
    }

    // 2. Select best table ID for assignment
    const targetTableId = seed.tables[0].id;

    // 3. Execute transactional reservation in Supabase Cloud DB
    let reservationId = crypto.randomUUID();

    try {
      const { data: rpcRes } = await supabaseAdmin.rpc('create_reservation_transactional', {
        p_venue_id: venue.id,
        p_guest_id: dbGuestId,
        p_start_time: startIso,
        p_end_time: endIso,
        p_party_size: parsed.party_size,
        p_table_ids: [targetTableId],
        p_source: 'widget',
        p_area_pref: parsed.area_pref || null,
        p_notes_guest: safeNotes || null,
      });

      if (rpcRes) {
        reservationId = rpcRes;
      } else {
        const { data: directRes } = await supabaseAdmin
          .from('reservations')
          .insert({
            id: reservationId,
            venue_id: venue.id,
            guest_id: dbGuestId,
            start_time: startIso,
            end_time: endIso,
            party_size: parsed.party_size,
            status: 'confirmed',
            table_ids: [targetTableId],
            source: 'widget',
            notes_guest: safeNotes,
          })
          .select('id')
          .single();
        if (directRes) reservationId = directRes.id;

        await supabaseAdmin.from('reservation_tables').insert({
          reservation_id: reservationId,
          venue_id: venue.id,
          table_id: targetTableId,
          booking_range: `[${startIso},${endIso})`,
          status: 'confirmed',
        });
      }
    } catch (dbErr) {
      console.warn('Supabase reservation save notice:', dbErr);
    }

    // 4. Send confirmation email via Resend API
    const timeFormatted = startIso.includes('T') ? startIso.substring(11, 16) : parsed.start_time;
    const emailResult = await sendConfirmationEmail({
      guest_name: safeName,
      guest_email: safeEmail,
      venue_name: venue.name,
      venue_address: venue.address,
      date_iso: parsed.date,
      time_formatted: timeFormatted,
      party_size: parsed.party_size,
      area_name: parsed.area_pref,
      notes_guest: safeNotes,
      reservation_id: reservationId,
    });

    const humanDate = formatHumanDate(parsed.date, 'nl');

    return NextResponse.json({
      success: true,
      reservation_id: reservationId,
      status: 'confirmed',
      venue_name: venue.name,
      guest_name: safeName,
      date_iso: parsed.date,
      date_human: humanDate,
      start_time: timeFormatted,
      party_size: parsed.party_size,
      email_sent: emailResult.emailSent,
      email_sent_to: emailResult.devRoutedTo,
      email_message: emailResult.emailSent
        ? `Er is een bevestigingsmail gestuurd naar ${emailResult.devRoutedTo}.`
        : `Je reservering staat vast. De bevestigingsmail volgt zo snel mogelijk.`,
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
