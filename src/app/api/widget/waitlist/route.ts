import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { escapeHtml } from '@/lib/widget/escapeHtml';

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

    return NextResponse.json({
      success: true,
      waitlist_id: `wl-${Date.now()}`,
      status: 'waiting',
      message: `Beste ${safeName}, je bent toegevoegd aan de wachtlijst voor ${parsed.date}. 7 van de 10 wachtenden krijgen alsnog een tafel!`,
      email_sent_to: 'info@chefdigital.nl',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Validation error' }, { status: 400 });
  }
}
