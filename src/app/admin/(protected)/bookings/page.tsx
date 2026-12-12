import { getAdminBookingsPageData } from '@/lib/data';
import BookingsManagerClient from '@/components/admin/BookingsManagerClient';

export const dynamic = 'force-dynamic';

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const [data, sp] = await Promise.all([
    getAdminBookingsPageData(),
    searchParams,
  ]);

  return (
    <BookingsManagerClient
      bookings={data.bookings}
      packages={data.packages}
      seasonalRates={data.seasonalRates}
      lockedDates={data.lockedDates}
      settings={data.settings}
      todayISO={data.todayISO}
      openNewByDefault={sp.new === '1'}
    />
  );
}
