import { NextRequest, NextResponse } from 'next/server';
import { processHostInput, confirmAndExecuteAction, ConfirmationCardData } from '@/lib/host/hostEngine';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, user_input, confirmation_card } = body;

    if (action === 'confirm_card' && confirmation_card) {
      const result = await confirmAndExecuteAction(confirmation_card as ConfirmationCardData);
      return NextResponse.json({
        success: true,
        reply_text: `Actie succesvol uitgevoerd: ${result.audit_entry.description_human}`,
        audit_entry: result.audit_entry,
      });
    }

    if (!user_input) {
      return NextResponse.json({ error: 'Missing user_input' }, { status: 400 });
    }

    const result = await processHostInput(user_input);
    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
