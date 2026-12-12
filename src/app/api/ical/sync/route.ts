import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getChannelSyncConfig, runAllIcalSyncs } from '@/lib/ical-sync';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const config = await getChannelSyncConfig();
    const token = request.nextUrl.searchParams.get('token') || '';
    const authHeader = request.headers.get('authorization') || '';
    const cronSecret = process.env.CRON_SECRET || '';

    const authorizedByToken = Boolean(token && token === config.exportToken);
    const authorizedByCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

    if (!authorizedByToken && !authorizedByCron) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    const result = await runAllIcalSyncs();

    revalidatePath('/booking');
    revalidatePath('/admin');
    revalidatePath('/admin/calendar');
    revalidatePath('/admin/bookings');

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error('[/api/ical/sync] Error:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to sync external calendars.' },
      { status: 500 }
    );
  }
}
