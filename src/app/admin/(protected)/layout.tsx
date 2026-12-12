import { requireAdminOrRedirect } from '@/lib/auth';
import { getAdminSettingsPageData } from '@/lib/data';
import AdminSidebar from '@/components/admin/AdminSidebar';

export const dynamic = 'force-dynamic';

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, { settings }] = await Promise.all([
    requireAdminOrRedirect(),
    getAdminSettingsPageData(),
  ]);

  return (
    <div className="min-h-screen bg-ocean-deep text-sand-light flex flex-col lg:flex-row">
      <AdminSidebar
        username={session.username}
        logoUrl={settings.logoUrl}
        villaName={settings.name}
      />
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
