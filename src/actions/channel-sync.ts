'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdminAction } from '@/lib/auth';
import {
  runAllIcalSyncs,
  saveChannelSyncConfig,
  type ChannelSyncRunResult,
} from '@/lib/ical-sync';

function revalidateCalendarPages() {
  revalidatePath('/booking');
  revalidatePath('/admin');
  revalidatePath('/admin/calendar');
  revalidatePath('/admin/bookings');
}

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || v.startsWith('https://') || v.startsWith('http://'),
    'iCal feed URL must start with https:// or http://'
  );

const channelSyncSchema = z.object({
  bookingComIcalUrl: optionalUrl,
  bookingComEnabled: z.boolean(),
  airbnbIcalUrl: optionalUrl,
  airbnbEnabled: z.boolean(),
  autoSyncIntervalMinutes: z.coerce.number().int().min(5).max(1440),
});

export async function saveChannelSyncAction(
  input: z.input<typeof channelSyncSchema>
): Promise<
  | { ok: true; syncResult: ChannelSyncRunResult }
  | { ok: false; error: string }
> {
  await requireAdminAction();
  const parsed = channelSyncSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || 'Invalid iCal sync settings.',
    };
  }

  try {
    await saveChannelSyncConfig(parsed.data);
    const syncResult = await runAllIcalSyncs();
    revalidateCalendarPages();
    return { ok: true, syncResult };
  } catch (err) {
    console.error('[saveChannelSyncAction] Error:', err);
    return { ok: false, error: 'Failed to save and sync iCal feeds.' };
  }
}

export async function triggerChannelSyncAction(): Promise<
  | { ok: true; syncResult: ChannelSyncRunResult }
  | { ok: false; error: string }
> {
  await requireAdminAction();
  try {
    const syncResult = await runAllIcalSyncs();
    revalidateCalendarPages();
    return { ok: true, syncResult };
  } catch (err) {
    console.error('[triggerChannelSyncAction] Error:', err);
    return { ok: false, error: 'Failed to sync iCal calendars right now.' };
  }
}
