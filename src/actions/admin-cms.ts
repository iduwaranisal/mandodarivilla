'use server';

import { ObjectId } from 'mongodb';
import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';
import { requireAdminAction } from '@/lib/auth';
import { deleteCloudinaryImage, uploadImageBuffer } from '@/lib/cloudinary';
import { CACHE_TAG_SITE } from '@/lib/data';
import { getDb } from '@/lib/mongodb';
import type {
  GalleryCategory,
  SiteContent,
  SiteSettings,
} from '@/types/villa';

function revalidateAllSite() {
  revalidateTag(CACHE_TAG_SITE, { expire: 0 });
  revalidatePath('/');
  revalidatePath('/booking');
  revalidatePath('/gallery');
  revalidatePath('/admin');
  revalidatePath('/admin/packages');
  revalidatePath('/admin/gallery');
  revalidatePath('/admin/content');
  revalidatePath('/admin/settings');
}

/* ===========================
   SITE SETTINGS
   =========================== */

export async function updateSiteSettingsAction(
  settings: SiteSettings
): Promise<{ ok: boolean; error?: string }> {
  await requireAdminAction();
  try {
    const db = await getDb();
    await db.collection<{ _id: string }>('site_settings').updateOne(
      { _id: 'main' },
      {
        $set: {
          ...settings,
          minNights: Math.max(1, Number(settings.minNights) || 1),
          maxNights: Math.max(1, Number(settings.maxNights) || 30),
          maxAdvanceDays: Math.max(7, Number(settings.maxAdvanceDays) || 365),
          updatedAt: new Date().toISOString(),
        },
      },
      { upsert: true }
    );
    revalidateAllSite();
    return { ok: true };
  } catch (err) {
    console.error('[updateSiteSettingsAction]', err);
    return { ok: false, error: 'Failed to save site settings.' };
  }
}

/* ===========================
   SITE CONTENT (ALL TEXT & SECTION IMAGES)
   =========================== */

export async function updateSiteContentAction(
  content: SiteContent
): Promise<{ ok: boolean; error?: string }> {
  await requireAdminAction();
  try {
    const db = await getDb();
    await db.collection<{ _id: string }>('site_content').updateOne(
      { _id: 'main' },
      {
        $set: {
          ...content,
          updatedAt: new Date().toISOString(),
        },
      },
      { upsert: true }
    );
    revalidateAllSite();
    return { ok: true };
  } catch (err) {
    console.error('[updateSiteContentAction]', err);
    return { ok: false, error: 'Failed to save website content.' };
  }
}

/* ===========================
   PACKAGES & PRICING
   =========================== */

const packageSchema = z.object({
  id: z.string().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens only.'),
  name: z.string().trim().min(2).max(100),
  badge: z.string().trim().max(80).default(''),
  capacity: z.string().trim().max(80).default(''),
  maxGuests: z.coerce.number().int().min(1).max(20),
  rate: z.number().min(0).nullable(),
  rateLabel: z.string().trim().min(1).max(80),
  image: z.string().trim().min(1),
  imagePublicId: z.string().optional(),
  shortDesc: z.string().trim().max(240).default(''),
  description: z.string().trim().max(1000).default(''),
  tags: z.array(z.string().trim().min(1)).default([]),
  inventoryMode: z.enum(['entire_villa', 'single_wing']).default('entire_villa'),
  active: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(1),
});

export async function savePackageAction(
  input: z.input<typeof packageSchema>
): Promise<{ ok: boolean; error?: string }> {
  await requireAdminAction();
  const parsed = packageSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid package details.' };
  }

  const db = await getDb();
  const now = new Date().toISOString();
  const { id, ...data } = parsed.data;

  try {
    if (id && ObjectId.isValid(id)) {
      await db
        .collection('packages')
        .updateOne({ _id: new ObjectId(id) }, { $set: { ...data, updatedAt: now } });
    } else {
      await db.collection('packages').insertOne({
        ...data,
        createdAt: now,
        updatedAt: now,
      });
    }
    revalidateAllSite();
    return { ok: true };
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code === 11000) {
      return { ok: false, error: 'A package with that URL slug already exists.' };
    }
    console.error('[savePackageAction]', err);
    return { ok: false, error: 'Failed to save package.' };
  }
}

export async function deletePackageAction(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdminAction();
  if (!ObjectId.isValid(id)) return { ok: false, error: 'Invalid package ID.' };

  const db = await getDb();
  const existing = await db.collection('packages').findOne({ _id: new ObjectId(id) });
  if (existing?.imagePublicId) {
    await deleteCloudinaryImage(String(existing.imagePublicId));
  }
  await db.collection('packages').deleteOne({ _id: new ObjectId(id) });
  revalidateAllSite();
  return { ok: true };
}

/* ===========================
   SEASONAL / SPECIAL NIGHTLY RATES
   =========================== */

const seasonalRateSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(2).max(100),
  packageSlug: z.string().trim().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nightlyRate: z.coerce.number().min(0),
  active: z.boolean().default(true),
});

export async function saveSeasonalRateAction(
  input: z.input<typeof seasonalRateSchema>
): Promise<{ ok: boolean; error?: string }> {
  await requireAdminAction();
  const parsed = seasonalRateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid rate details.' };
  }
  if (parsed.data.endDate < parsed.data.startDate) {
    return { ok: false, error: 'End date must be on or after start date.' };
  }

  const db = await getDb();
  const { id, ...data } = parsed.data;
  if (id && ObjectId.isValid(id)) {
    await db
      .collection('seasonal_rates')
      .updateOne({ _id: new ObjectId(id) }, { $set: data });
  } else {
    await db.collection('seasonal_rates').insertOne({
      ...data,
      createdAt: new Date().toISOString(),
    });
  }
  revalidateAllSite();
  return { ok: true };
}

export async function deleteSeasonalRateAction(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdminAction();
  if (!ObjectId.isValid(id)) return { ok: false, error: 'Invalid rate ID.' };
  const db = await getDb();
  await db.collection('seasonal_rates').deleteOne({ _id: new ObjectId(id) });
  revalidateAllSite();
  return { ok: true };
}

/* ===========================
   GALLERY MANAGEMENT (CLOUDINARY + MONGODB)
   =========================== */

export async function uploadGalleryPhotosAction(
  formData: FormData
): Promise<{ ok: boolean; count?: number; error?: string }> {
  await requireAdminAction();
  const files = formData.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
  const cat = (String(formData.get('cat') || 'exterior') as GalleryCategory);
  const baseCaption = String(formData.get('caption') || '').trim();

  if (files.length === 0) {
    return { ok: false, error: 'Please choose at least one image to upload.' };
  }

  try {
    const db = await getDb();
    const last = await db
      .collection('gallery')
      .find({}, { projection: { sortOrder: 1 } })
      .sort({ sortOrder: -1 })
      .limit(1)
      .toArray();
    let nextSort = (Number(last[0]?.sortOrder) || 0) + 1;

    const docs = [];
    for (const file of files) {
      const buf = Buffer.from(await file.arrayBuffer());
      const uploaded = await uploadImageBuffer(buf, `gallery/${cat}`);
      const fallbackCaption = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      docs.push({
        src: uploaded.url,
        publicId: uploaded.publicId,
        cat,
        caption: baseCaption || fallbackCaption || 'Mandodari Twin Villa',
        sortOrder: nextSort++,
        active: true,
        createdAt: new Date().toISOString(),
      });
    }

    if (docs.length > 0) {
      await db.collection('gallery').insertMany(docs);
    }

    revalidateAllSite();
    return { ok: true, count: docs.length };
  } catch (err) {
    console.error('[uploadGalleryPhotosAction]', err);
    return { ok: false, error: 'Image upload failed. Please check file size and try again.' };
  }
}

export async function updateGalleryPhotoAction(input: {
  id: string;
  caption: string;
  cat: GalleryCategory;
  sortOrder: number;
  active: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  await requireAdminAction();
  if (!ObjectId.isValid(input.id)) return { ok: false, error: 'Invalid photo ID.' };
  const db = await getDb();
  await db.collection('gallery').updateOne(
    { _id: new ObjectId(input.id) },
    {
      $set: {
        caption: input.caption.trim(),
        cat: input.cat,
        sortOrder: Number(input.sortOrder) || 0,
        active: Boolean(input.active),
      },
    }
  );
  revalidateAllSite();
  return { ok: true };
}

export async function deleteGalleryPhotoAction(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdminAction();
  if (!ObjectId.isValid(id)) return { ok: false, error: 'Invalid photo ID.' };
  const db = await getDb();
  const doc = await db.collection('gallery').findOne({ _id: new ObjectId(id) });
  if (doc?.publicId) {
    await deleteCloudinaryImage(String(doc.publicId));
  }
  await db.collection('gallery').deleteOne({ _id: new ObjectId(id) });
  revalidateAllSite();
  return { ok: true };
}

/* ===========================
   FAQ MANAGEMENT
   =========================== */

const faqSchema = z.object({
  id: z.string().optional(),
  q: z.string().trim().min(3, 'Question is required.').max(300),
  a: z.string().trim().min(3, 'Answer is required.').max(2000),
  sortOrder: z.coerce.number().int().default(1),
  active: z.boolean().default(true),
});

export async function saveFaqAction(
  input: z.input<typeof faqSchema>
): Promise<{ ok: boolean; error?: string }> {
  await requireAdminAction();
  const parsed = faqSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid FAQ input.' };
  }

  const db = await getDb();
  const { id, ...data } = parsed.data;
  if (id && ObjectId.isValid(id)) {
    await db.collection('faqs').updateOne({ _id: new ObjectId(id) }, { $set: data });
  } else {
    await db.collection('faqs').insertOne({ ...data, createdAt: new Date().toISOString() });
  }
  revalidateAllSite();
  return { ok: true };
}

export async function deleteFaqAction(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdminAction();
  if (!ObjectId.isValid(id)) return { ok: false, error: 'Invalid FAQ ID.' };
  const db = await getDb();
  await db.collection('faqs').deleteOne({ _id: new ObjectId(id) });
  revalidateAllSite();
  return { ok: true };
}
