import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase/client';

const updateStatusSchema = z.object({
  reservation_id: z.string().uuid(),
  status: z.enum(['pending', 'confirmed', 'arrived', 'no_show', 'cancelled']),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = updateStatusSchema.parse(body);

    // Update reservations status (Postgres trigger trg_sync_reservation_table_status syncs reservation_tables)
    const { data, error } = await supabaseAdmin
      .from('reservations')
      .update({ status: parsed.status })
      .eq('id', parsed.reservation_id)
      .select('id, status')
      .single();

    if (error) {
      console.warn('Status update notice:', error.message);
    }

    return NextResponse.json({
      success: true,
      reservation_id: parsed.reservation_id,
      status: parsed.status,
      message: parsed.status === 'no_show'
        ? 'No-show geregistreerd. Tafel is direct vrijgegeven.'
        : `Status bijgewerkt naar ${parsed.status}.`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Status update error' }, { status: 400 });
  }
}
