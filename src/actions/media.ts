'use server';

import { requireAdminAction } from '@/lib/auth';
import { uploadImageBuffer } from '@/lib/cloudinary';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

export async function uploadImageAction(formData: FormData): Promise<
  | { ok: true; url: string; publicId: string }
  | { ok: false; error: string }
> {
  await requireAdminAction();

  const file = formData.get('file');
  const folder = String(formData.get('folder') || 'cms').replace(/[^a-zA-Z0-9_-]/g, '');

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: 'Please select an image file to upload.' };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { ok: false, error: 'Image is too large. Maximum size is 10MB.' };
  }

  if (file.type && !ALLOWED_MIME.has(file.type.toLowerCase())) {
    return { ok: false, error: 'Unsupported image format. Use JPG, PNG, WebP, or AVIF.' };
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const uploaded = await uploadImageBuffer(buffer, folder || 'cms');
    return { ok: true, url: uploaded.url, publicId: uploaded.publicId };
  } catch (err) {
    console.error('[uploadImageAction] Error:', err);
    return { ok: false, error: 'Cloudinary upload failed. Please try again.' };
  }
}
