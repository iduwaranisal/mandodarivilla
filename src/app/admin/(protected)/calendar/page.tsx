import { getAdminCalendarPageData } from '@/lib/data';
import CalendarManagerClient from '@/components/admin/CalendarManagerClient';

export const dynamic = 'force-dynamic';

export default async function AdminCalendarPage() {
  const data = await getAdminCalendarPageData();

  return (
    <CalendarManagerClient
      lockedDetails={data.lockedDetails}
      bookings={data.bookings}
      dateBlocks={data.dateBlocks}
      channelSync={data.channelSync}
      todayISO={data.todayISO}
    />
  );
}
