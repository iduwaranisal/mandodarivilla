import { getAdminPackagesPageData } from '@/lib/data';
import PackagesManagerClient from '@/components/admin/PackagesManagerClient';

export const dynamic = 'force-dynamic';

export default async function AdminPackagesPage() {
  const data = await getAdminPackagesPageData();

  return (
    <PackagesManagerClient
      packages={data.packages}
      seasonalRates={data.seasonalRates}
      settings={data.settings}
    />
  );
}
