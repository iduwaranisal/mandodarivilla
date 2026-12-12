import { getAdminGalleryPageData } from '@/lib/data';
import GalleryManagerClient from '@/components/admin/GalleryManagerClient';

export const dynamic = 'force-dynamic';

export default async function AdminGalleryPage() {
  const data = await getAdminGalleryPageData();
  return <GalleryManagerClient photos={data.gallery} />;
}
