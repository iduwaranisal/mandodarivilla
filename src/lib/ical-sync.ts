import { AnyBulkWriteOperation, Document, ObjectId } from 'mongodb';
import { getDb } from '@/lib/mongodb';
import { DEFAULT_CHANNEL_SYNC } from '@/lib/defaults';
import { expandNightDates, todaySriLankaISO } from '@/lib/dates';
import { parseIcalEvents } from '@/lib/ical';
import type {
  ChannelSyncConfig,
  ExternalChannel,
  IcalFeedSyncStatus,
  VillaUnitKey,
} from '@/types/villa';

const ENTIRE_VILLA_UNITS: VillaUnitKey[] = ['wing_a', 'wing_b'];

const globalForSync = globalThis as unknown as {
  _mtvIcalSyncInFlight?: Promise<ChannelSyncRunResult> | null;
  _mtvLastAutoCheckMs?: number;
};

export interface ChannelSyncRunResult {
  ok: boolean;
  syncedAt: string;
  booking_com: IcalFeedSyncStatus;
  airbnb: IcalFeedSyncStatus;
}

function mergeChannelConfig(raw: Record<string, unknown> | null): ChannelSyncConfig {
  if (!raw) return DEFAULT_CHANNEL_SYNC;
  const { _id: _ignore, updatedAt: _u, ...rest } = raw;
  void _ignore;
  void _u;
  const partial = rest as Partial<ChannelSyncConfig>;
  return {
    ...DEFAULT_CHANNEL_SYNC,
    ...partial,
    status: {
      booking_com: {
        ...DEFAULT_CHANNEL_SYNC.status.booking_com,
        ...(partial.status?.booking_com || {}),
      },
      airbnb: {
        ...DEFAULT_CHANNEL_SYNC.status.airbnb,
        ...(partial.status?.airbnb || {}),
      },
    },
  };
}

export async function getChannelSyncConfig(): Promise<ChannelSyncConfig> {
  const db = await getDb();
  const doc = await db.collection<{ _id: string }>('channel_sync').findOne({ _id: 'main' });
  if (!doc) {
    await db.collection<{ _id: string }>('channel_sync').updateOne(
      { _id: 'main' },
      { $setOnInsert: { ...DEFAULT_CHANNEL_SYNC, updatedAt: new Date().toISOString() } },
      { upsert: true }
    );
    return DEFAULT_CHANNEL_SYNC;
  }
  return mergeChannelConfig(doc as Record<string, unknown>);
}

export async function saveChannelSyncConfig(patch: {
  bookingComIcalUrl: string;
  bookingComEnabled: boolean;
  airbnbIcalUrl: string;
  airbnbEnabled: boolean;
  autoSyncIntervalMinutes: number;
}): Promise<ChannelSyncConfig> {
  const db = await getDb();
  const current = await getChannelSyncConfig();
  const next: ChannelSyncConfig = {
    ...current,
    bookingComIcalUrl: patch.bookingComIcalUrl.trim(),
    bookingComEnabled: Boolean(patch.bookingComEnabled),
    airbnbIcalUrl: patch.airbnbIcalUrl.trim(),
    airbnbEnabled: Boolean(patch.airbnbEnabled),
    autoSyncIntervalMinutes: Math.max(5, Math.min(1440, Math.floor(patch.autoSyncIntervalMinutes) || 180)),
  };

  await db.collection<{ _id: string }>('channel_sync').updateOne(
    { _id: 'main' },
    {
      $set: {
        bookingComIcalUrl: next.bookingComIcalUrl,
        bookingComEnabled: next.bookingComEnabled,
        airbnbIcalUrl: next.airbnbIcalUrl,
        airbnbEnabled: next.airbnbEnabled,
        autoSyncIntervalMinutes: next.autoSyncIntervalMinutes,
        exportToken: next.exportToken,
        updatedAt: new Date().toISOString(),
      },
    },
    { upsert: true }
  );

  return next;
}

function channelDisplayLabel(channel: ExternalChannel): string {
  return channel === 'booking_com' ? 'Booking.com' : 'Airbnb';
}

function formatEventReason(channel: ExternalChannel, summary: string): string {
  const prefix = channelDisplayLabel(channel);
  const clean = summary.trim();
  if (!clean || clean.toLowerCase().includes('not available') || clean.toLowerCase() === 'reserved') {
    return `${prefix} Reservation`;
  }
  return `${prefix}: ${clean.slice(0, 80)}`;
}

async function syncSingleChannel(
  channel: ExternalChannel,
  url: string,
  enabled: boolean
): Promise<IcalFeedSyncStatus> {
  const db = await getDb();
  const nowISO = new Date().toISOString();
  const todayISO = todaySriLankaISO();

  // If disabled or empty URL, cleanly remove any stale blocks from this channel
  if (!enabled || !url.trim()) {
    const oldBlocks = await db
      .collection('date_blocks')
      .find({ externalSource: channel }, { projection: { _id: 1 } })
      .toArray();
    if (oldBlocks.length > 0) {
      const oldIds = oldBlocks.map((b) => b._id);
      await Promise.all([
        db.collection('night_locks').deleteMany({ refId: { $in: oldIds } }),
        db.collection('date_blocks').deleteMany({ _id: { $in: oldIds } }),
      ]);
    }
    return {
      lastAttemptAt: nowISO,
      lastSuccessAt: nowISO,
      eventsFound: 0,
      nightsBlocked: 0,
      conflicts: [],
    };
  }

  let icsText: string;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(url.trim(), {
        method: 'GET',
        headers: {
          'User-Agent': 'MandodariTwinVilla-ChannelSync/1.0',
          Accept: 'text/calendar, text/plain, */*',
        },
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      icsText = await res.text();
    } finally {
      clearTimeout(timer);
    }

    if (!icsText.includes('BEGIN:VCALENDAR')) {
      throw new Error('URL did not return a valid iCalendar (.ics) feed.');
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error fetching iCal feed';
    console.error(`[iCal Sync:${channel}] Fetch failed:`, message);
    return {
      lastAttemptAt: nowISO,
      eventsFound: 0,
      nightsBlocked: 0,
      conflicts: [],
      lastError: message,
    };
  }

  // Parse all upcoming events (endDate > todayISO so ongoing & future stays are blocked)
  const parsed = parseIcalEvents(icsText).filter((ev) => ev.endDate > todayISO);

  // Deduplicate by UID
  const uniqueByUid = new Map<string, (typeof parsed)[number]>();
  for (const ev of parsed) {
    uniqueByUid.set(ev.uid, ev);
  }
  const activeEvents = Array.from(uniqueByUid.values());
  const activeUidSet = new Set(activeEvents.map((e) => e.uid));

  // 1. Remove blocks from this channel that were cancelled or expired
  const existingBlocks = await db
    .collection('date_blocks')
    .find({ externalSource: channel })
    .toArray();

  const blocksToRemove = existingBlocks.filter(
    (b) => !activeUidSet.has(String(b.externalUid ?? ''))
  );
  if (blocksToRemove.length > 0) {
    const removeIds = blocksToRemove.map((b) => b._id);
    await Promise.all([
      db.collection('night_locks').deleteMany({ refId: { $in: removeIds } }),
      db.collection('date_blocks').deleteMany({ _id: { $in: removeIds } }),
    ]);
  }

  const existingByUid = new Map<string, Record<string, unknown>>();
  for (const b of existingBlocks) {
    const u = String(b.externalUid ?? '');
    if (activeUidSet.has(u)) {
      existingByUid.set(u, b as Record<string, unknown>);
    }
  }

  const blockedNightSet = new Set<string>();
  const blockUpserts: AnyBulkWriteOperation<Document>[] = [];
  const staleLockRefIds: ObjectId[] = [];
  const lockUpserts: AnyBulkWriteOperation<Document>[] = [];

  // 2. Prepare bulk upserts for all active OTA events & BOTH wing_a + wing_b locks (Entire Villa)
  for (const ev of activeEvents) {
    const nights = expandNightDates(ev.startDate, ev.endDate).filter((d) => d >= todayISO);
    if (nights.length === 0) continue;

    const existingBlock = existingByUid.get(ev.uid);
    const blockId = existingBlock ? (existingBlock._id as ObjectId) : new ObjectId();
    const reason = formatEventReason(channel, ev.summary);

    if (existingBlock) {
      const oldDates = Array.isArray(existingBlock.lockedDates)
        ? (existingBlock.lockedDates as string[]).join(',')
        : '';
      if (oldDates !== nights.join(',')) {
        staleLockRefIds.push(blockId);
      }
    }

    blockUpserts.push({
      updateOne: {
        filter: { _id: blockId },
        update: {
          $set: {
            startDate: ev.startDate,
            endDate: ev.endDate,
            nights: nights.length,
            lockedDates: nights,
            reason,
            blockType: 'ota_sync',
            scope: 'entire_villa',
            assignedUnits: ENTIRE_VILLA_UNITS,
            externalSource: channel,
            externalUid: ev.uid,
            notes: ev.description || `Auto-synced from ${channelDisplayLabel(channel)} iCal`,
            updatedAt: nowISO,
          },
          $setOnInsert: {
            createdAt: nowISO,
          },
        },
        upsert: true,
      },
    });

    for (const date of nights) {
      blockedNightSet.add(date);
      for (const unit of ENTIRE_VILLA_UNITS) {
        lockUpserts.push({
          updateOne: {
            filter: { resourceKey: unit, date },
            update: {
              $setOnInsert: {
                resourceKey: unit,
                date,
                lockType: 'block',
                refId: blockId,
                label: reason,
                externalSource: channel,
                createdAt: nowISO,
              },
            },
            upsert: true,
          },
        });
      }
    }
  }

  if (staleLockRefIds.length > 0) {
    await db.collection('night_locks').deleteMany({ refId: { $in: staleLockRefIds } });
  }
  if (blockUpserts.length > 0) {
    await db.collection('date_blocks').bulkWrite(blockUpserts, { ordered: false });
  }
  if (lockUpserts.length > 0) {
    try {
      await db.collection('night_locks').bulkWrite(lockUpserts, { ordered: false });
    } catch {
      // Duplicate key races on existing locks are expected & ignored (existing locks preserved!)
    }
  }

  // Single indexed query to detect any overlap with direct website bookings
  const conflicts: string[] = [];
  const allBlockedNights = Array.from(blockedNightSet);
  if (allBlockedNights.length > 0) {
    const overlappingDirectBookings = await db
      .collection('night_locks')
      .find(
        {
          date: { $in: allBlockedNights },
          lockType: 'booking',
        },
        { projection: { date: 1, resourceKey: 1, label: 1 } }
      )
      .sort({ date: 1, resourceKey: 1 })
      .toArray();

    for (const row of overlappingDirectBookings) {
      const unitLabel = row.resourceKey === 'wing_a' ? 'Room 1' : 'Room 2';
      const note = `${String(row.date)} (${unitLabel} booked by ${String(row.label || 'Guest')})`;
      if (!conflicts.includes(note)) conflicts.push(note);
    }
  }

  return {
    lastAttemptAt: nowISO,
    lastSuccessAt: nowISO,
    eventsFound: activeEvents.length,
    nightsBlocked: blockedNightSet.size,
    conflicts,
  };
}

/**
 * Syncs both Booking.com and Airbnb iCal feeds immediately (deduplicated in-flight).
 */
export async function runAllIcalSyncs(): Promise<ChannelSyncRunResult> {
  if (globalForSync._mtvIcalSyncInFlight) {
    return globalForSync._mtvIcalSyncInFlight;
  }

  const run = (async (): Promise<ChannelSyncRunResult> => {
    const config = await getChannelSyncConfig();
    const [bookingStatus, airbnbStatus] = await Promise.all([
      syncSingleChannel('booking_com', config.bookingComIcalUrl, config.bookingComEnabled),
      syncSingleChannel('airbnb', config.airbnbIcalUrl, config.airbnbEnabled),
    ]);

    const syncedAt = new Date().toISOString();
    const db = await getDb();
    await db.collection<{ _id: string }>('channel_sync').updateOne(
      { _id: 'main' },
      {
        $set: {
          lastSyncAt: syncedAt,
          'status.booking_com': bookingStatus,
          'status.airbnb': airbnbStatus,
          updatedAt: syncedAt,
        },
      },
      { upsert: true }
    );

    globalForSync._mtvLastAutoCheckMs = Date.now();

    return {
      ok: !bookingStatus.lastError && !airbnbStatus.lastError,
      syncedAt,
      booking_com: bookingStatus,
      airbnb: airbnbStatus,
    };
  })().finally(() => {
    globalForSync._mtvIcalSyncInFlight = null;
  });

  globalForSync._mtvIcalSyncInFlight = run;
  return run;
}

/**
 * Automatic zero-config background sync triggered on booking/admin page loads
 * ONLY when stale beyond autoSyncIntervalMinutes (default 180m / 3h).
 * Fast-paths in 0ms when checked recently so SSR & Fluid CPU stay minimal.
 */
export async function syncIcalFeedsIfStale(blocking = false): Promise<void> {
  const nowMs = Date.now();
  // Fast in-memory check (avoid extra DB read within 30 minutes)
  if (globalForSync._mtvLastAutoCheckMs && nowMs - globalForSync._mtvLastAutoCheckMs < 30 * 60 * 1000) {
    return;
  }

  try {
    const config = await getChannelSyncConfig();
    if (!config.bookingComEnabled && !config.airbnbEnabled) {
      globalForSync._mtvLastAutoCheckMs = nowMs;
      return;
    }

    const intervalMs = Math.max(5, config.autoSyncIntervalMinutes || 180) * 60 * 1000;
    const lastMs = config.lastSyncAt ? Date.parse(config.lastSyncAt) : 0;
    if (!lastMs || nowMs - lastMs >= intervalMs) {
      const promise = runAllIcalSyncs().catch((err) => {
        console.error('[syncIcalFeedsIfStale] Sync error:', err);
      });
      if (blocking) {
        await promise;
      }
    } else {
      globalForSync._mtvLastAutoCheckMs = nowMs;
    }
  } catch (err) {
    console.error('[syncIcalFeedsIfStale] Check error:', err);
  }
}
