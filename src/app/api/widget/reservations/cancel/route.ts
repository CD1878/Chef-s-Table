import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/client';

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const reservation_id = searchParams.get('id');

    if (!reservation_id) {
      return NextResponse.json({ error: 'Missing reservation_id' }, { status: 400 });
    }

    // Cancel reservation in Supabase Cloud DB (triggers trg_sync_reservation_table_status to update reservation_tables)
    const { data, error } = await supabaseAdmin
      .from('reservations')
      .update({ status: 'cancelled' })
      .eq('id', reservation_id)
      .select('id, status')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      reservation_id: data.id,
      status: 'cancelled',
      message: 'Je reservering is geannuleerd. De tafel is direct weer vrijgegeven voor andere gasten.',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Cancellation error' }, { status: 500 });
  }
}
