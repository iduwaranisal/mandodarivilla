import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import AdminLoginForm from '@/components/admin/AdminLoginForm';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getAdminSession();
  if (session) {
    redirect('/admin');
  }

  const sp = await searchParams;
  const nextPath = typeof sp.next === 'string' && sp.next.startsWith('/admin') ? sp.next : '/admin';

  return <AdminLoginForm nextPath={nextPath} />;
}
