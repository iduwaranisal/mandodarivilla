import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { getChannelSyncConfig } from '@/lib/ical-sync';
import { buildIcalCalendar, type ExportIcalEventInput } from '@/lib/ical';
import { todaySriLankaISO } from '@/lib/dates';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const config = await getChannelSyncConfig();
    const token = request.nextUrl.searchParams.get('token') || '';
    if (!token || token !== config.exportToken) {
      return new NextResponse('Unauthorized: Invalid calendar export token.', {
        status: 401,
      });
    }

    const db = await getDb();
    const todayISO = todaySriLankaISO();

    // Export all active direct bookings + manual admin blocks (exclude imported OTA blocks to avoid echo loops)
    const [bookings, manualBlocks] = await Promise.all([
      db
        .collection('bookings')
        .find({
          status: { $ne: 'cancelled' },
          checkOut: { $gte: todayISO },
        })
        .sort({ checkIn: 1 })
        .toArray(),
      db
        .collection('date_blocks')
        .find({
          externalSource: { $exists: false },
          endDate: { $gte: todayISO },
        })
        .sort({ startDate: 1 })
        .toArray(),
    ]);

    const events: ExportIcalEventInput[] = [];

    for (const b of bookings) {
      const ref = String(b.reference || b._id);
      events.push({
        uid: `booking-${ref}@mandodaritwinvilla.lk`,
        startDate: String(b.checkIn),
        endDate: String(b.checkOut),
        summary: `Mandodari Villa - Reserved (${ref})`,
        description: `Direct reservation ${ref} (${String(b.packageName || 'Villa Stay')})`,
      });
    }

    for (const bl of manualBlocks) {
      events.push({
        uid: `block-${String(bl._id)}@mandodaritwinvilla.lk`,
        startDate: String(bl.startDate),
        endDate: String(bl.endDate),
        summary: `Mandodari Villa - Blocked (${String(bl.reason || 'Unavailable')})`,
        description: String(bl.notes || bl.reason || 'Blocked by Villa Admin'),
      });
    }

    const ics = buildIcalCalendar('Mandodari Twin Villa - Entire Villa', events);

    return new NextResponse(ics, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'inline; filename="mandodari-twin-villa.ics"',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  } catch (err) {
    console.error('[/api/ical/export] Error:', err);
    return new NextResponse('Failed to generate calendar feed.', { status: 500 });
  }
}
