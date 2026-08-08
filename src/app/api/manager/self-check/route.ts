import { NextResponse } from 'next/server';
import { runSelfCheckDiagnostics } from '@/lib/manager/selfCheckEngine';

export async function GET(request: Request) {
  // CRON_SECRET Security check for Vercel Cron execution
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    const url = new URL(request.url);
    const isInternal = url.searchParams.get('internal') === 'true';
    if (!isInternal) {
      return NextResponse.json({ error: 'Unauthorized cron request' }, { status: 401 });
    }
  }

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
