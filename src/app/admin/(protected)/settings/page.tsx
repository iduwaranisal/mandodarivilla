import { getAdminSettingsPageData } from '@/lib/data';
import { getChannelSyncConfig } from '@/lib/ical-sync';
import SettingsManagerClient from '@/components/admin/SettingsManagerClient';
import ChannelSyncPanel from '@/components/admin/ChannelSyncPanel';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const [data, channelSync] = await Promise.all([
    getAdminSettingsPageData(),
    getChannelSyncConfig(),
  ]);

  return (
    <div className="flex flex-col gap-7">
      <SettingsManagerClient initialSettings={data.settings} />
      <ChannelSyncPanel initialConfig={channelSync} />
    </div>
  );
}
