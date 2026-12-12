import { getAdminContentPageData } from '@/lib/data';
import ContentManagerClient from '@/components/admin/ContentManagerClient';

export const dynamic = 'force-dynamic';

export default async function AdminContentPage() {
  const data = await getAdminContentPageData();
  return <ContentManagerClient initialContent={data.content} faqs={data.faqs} />;
}
