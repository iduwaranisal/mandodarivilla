import { getAdminSettingsPageData } from '@/lib/data';
import SettingsManagerClient from '@/components/admin/SettingsManagerClient';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const data = await getAdminSettingsPageData();
  return <SettingsManagerClient initialSettings={data.settings} />;
}
