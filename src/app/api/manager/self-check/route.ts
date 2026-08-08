import { NextResponse } from 'next/server';
import { runSelfCheckDiagnostics } from '@/lib/manager/selfCheckEngine';

export async function GET() {
  try {
    const report = await runSelfCheckDiagnostics();
    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Self-check failed' }, { status: 500 });
  }
}
