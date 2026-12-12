import { MongoServerError, ObjectId } from 'mongodb';
import { getDb, getRawDbAndClient } from '@/lib/mongodb';
import {
  calculateStayPricing,
  expandNightDates,
  formatDisplayDate,
  isValidISODate,
  todaySriLankaISO,
} from '@/lib/dates';
import type {
  BlockScope,
  BookingDoc,
  BookingSource,
  BookingStatus,
  DateBlockDoc,
  InventoryMode,
  LockedDateInfo,
  PaymentMethod,
  PaymentStatus,
  SeasonalRateDoc,
  SiteSettings,
  UnitLocksMap,
  VillaPackageDoc,
  VillaUnitKey,
} from '@/types/villa';

/**
 * Mandodari Twin Villa has two physical twin wings (Room 1 = wing_a, Room 2 = wing_b).
 * - 'entire_villa' locks BOTH wing_a and wing_b atomically in one transaction.
 * - 'single_wing' locks ONE available wing (wing_a or wing_b) atomically, allowing
 *   two separate guests/couples to book Room 1 and Room 2 on the same dates with ZERO overlap.
 * MongoDB Unique Index { resourceKey: 1, date: 1 } guarantees 0 overbookings under any concurrency.
 */
export const ALL_VILLA_UNITS: VillaUnitKey[] = ['wing_a', 'wing_b'];

export function inferInventoryMode(pkg: {
  inventoryMode?: unknown;
  slug?: unknown;
  maxGuests?: unknown;
}): InventoryMode {
  if (pkg.inventoryMode === 'single_wing' || pkg.inventoryMode === 'entire_villa') {
    return pkg.inventoryMode;
  }
  const slug = String(pkg.slug ?? '');
  if (slug === 'couple-retreat' || Number(pkg.maxGuests ?? 4) <= 2) {
    return 'single_wing';
  }
  return 'entire_villa';
}

export function unitsForBlockScope(scope: BlockScope): VillaUnitKey[] {
  if (scope === 'wing_a') return ['wing_a'];
  if (scope === 'wing_b') return ['wing_b'];
  return ['wing_a', 'wing_b'];
}

export type BookingEngineResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      code:
        | 'VALIDATION_ERROR'
        | 'DATE_CONFLICT'
        | 'NOT_FOUND'
        | 'BOOKING_DISABLED'
        | 'SERVER_ERROR';
      error: string;
      conflictDates?: string[];
    };

export interface CreateBookingInput {
  packageSlug: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children?: number;
  guestName: string;
  guestEmail?: string;
  guestPhone: string;
  guestCountry?: string;
  arrivalTime?: string;
  specialRequests?: string;
  adminNotes?: string;
  source?: BookingSource;
  status?: BookingStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  advancePaid?: number;
  discount?: number;
  customTotalAmount?: number | null;
  preferredUnit?: VillaUnitKey | 'auto';
  isAdminAction?: boolean;
}

export interface UpdateBookingInput {
  bookingId: string;
  packageSlug?: string;
  checkIn?: string;
  checkOut?: string;
  adults?: number;
  children?: number;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  guestCountry?: string;
  arrivalTime?: string;
  specialRequests?: string;
  adminNotes?: string;
  source?: BookingSource;
  status?: BookingStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  advancePaid?: number;
  discount?: number;
  customTotalAmount?: number | null;
  preferredUnit?: VillaUnitKey | 'auto';
}

export interface CreateDateBlockInput {
  startDate: string;
  endDate: string;
  reason: string;
  blockType: 'maintenance' | 'owner_use' | 'ota_sync' | 'other';
  scope?: BlockScope;
  notes?: string;
}

function isNightLockConflictError(err: unknown): boolean {
  const isDupCode =
    (err instanceof MongoServerError && err.code === 11000) ||
    (typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: number }).code === 11000);

  if (!isDupCode) return false;

  const msg = err instanceof Error ? err.message : String(err);
  const keyPattern =
    typeof err === 'object' && err !== null && 'keyPattern' in err
      ? (err as { keyPattern?: Record<string, unknown> }).keyPattern
      : undefined;

  if (keyPattern && ('date' in keyPattern || 'resourceKey' in keyPattern)) {
    return true;
  }

  return msg.includes('uniq_resource_night') || msg.includes('night_locks');
}

function parseAssignedUnits(raw: unknown, fallbackMode: InventoryMode): VillaUnitKey[] {
  if (Array.isArray(raw)) {
    const valid = raw.filter((u): u is VillaUnitKey => u === 'wing_a' || u === 'wing_b');
    if (valid.length > 0) return valid;
  }
  return fallbackMode === 'single_wing' ? ['wing_a'] : ['wing_a', 'wing_b'];
}

function serializeBooking(doc: Record<string, unknown>): BookingDoc {
  const mode = inferInventoryMode({
    inventoryMode: doc.inventoryMode,
    slug: doc.packageSlug,
  });
  return {
    id: String(doc._id),
    reference: String(doc.reference ?? ''),
    packageSlug: String(doc.packageSlug ?? ''),
    packageName: String(doc.packageName ?? ''),
    inventoryMode: mode,
    assignedUnits: parseAssignedUnits(doc.assignedUnits, mode),
    checkIn: String(doc.checkIn ?? ''),
    checkOut: String(doc.checkOut ?? ''),
    nights: Number(doc.nights ?? 0),
    lockedDates: Array.isArray(doc.lockedDates) ? (doc.lockedDates as string[]) : [],
    adults: Number(doc.adults ?? 1),
    children: Number(doc.children ?? 0),
    guestName: String(doc.guestName ?? ''),
    guestEmail: String(doc.guestEmail ?? ''),
    guestPhone: String(doc.guestPhone ?? ''),
    guestCountry: String(doc.guestCountry ?? ''),
    arrivalTime: String(doc.arrivalTime ?? ''),
    specialRequests: String(doc.specialRequests ?? ''),
    adminNotes: String(doc.adminNotes ?? ''),
    nightlyRate: doc.nightlyRate === null || doc.nightlyRate === undefined ? null : Number(doc.nightlyRate),
    subtotal: doc.subtotal === null || doc.subtotal === undefined ? null : Number(doc.subtotal),
    discount: Number(doc.discount ?? 0),
    totalAmount: doc.totalAmount === null || doc.totalAmount === undefined ? null : Number(doc.totalAmount),
    advancePaid: Number(doc.advancePaid ?? 0),
    currency: String(doc.currency ?? 'LKR'),
    paymentStatus: (doc.paymentStatus as PaymentStatus) || 'unpaid',
    paymentMethod: (doc.paymentMethod as PaymentMethod) || 'cash',
    status: (doc.status as BookingStatus) || 'pending',
    source: (doc.source as BookingSource) || 'website',
    createdAt: String(doc.createdAt ?? ''),
    updatedAt: String(doc.updatedAt ?? ''),
  };
}

function serializeDateBlock(doc: Record<string, unknown>): DateBlockDoc {
  const scope: BlockScope =
    doc.scope === 'wing_a' || doc.scope === 'wing_b' || doc.scope === 'entire_villa'
      ? doc.scope
      : 'entire_villa';
  return {
    id: String(doc._id),
    startDate: String(doc.startDate ?? ''),
    endDate: String(doc.endDate ?? ''),
    nights: Number(doc.nights ?? 0),
    lockedDates: Array.isArray(doc.lockedDates) ? (doc.lockedDates as string[]) : [],
    reason: String(doc.reason ?? ''),
    blockType: (doc.blockType as DateBlockDoc['blockType']) || 'other',
    scope,
    assignedUnits: Array.isArray(doc.assignedUnits)
      ? (doc.assignedUnits as VillaUnitKey[])
      : unitsForBlockScope(scope),
    notes: String(doc.notes ?? ''),
    createdAt: String(doc.createdAt ?? ''),
  };
}

/**
 * Fast indexed lookup returning locked dates per wing ({ wing_a: [...], wing_b: [...] }).
 */
export async function getUnitLocksFrom(fromDateISO?: string): Promise<UnitLocksMap> {
  const db = await getDb();
  const minDate = fromDateISO || todaySriLankaISO();
  const rows = await db
    .collection('night_locks')
    .find(
      { date: { $gte: minDate } },
      { projection: { resourceKey: 1, date: 1, _id: 0 } }
    )
    .sort({ date: 1 })
    .toArray();

  const wingA = new Set<string>();
  const wingB = new Set<string>();

  for (const r of rows) {
    const d = String(r.date);
    const rk = String(r.resourceKey);
    if (rk === 'wing_a') {
      wingA.add(d);
    } else if (rk === 'wing_b') {
      wingB.add(d);
    } else {
      // Legacy whole-villa lock occupies both wings
      wingA.add(d);
      wingB.add(d);
    }
  }

  return {
    wing_a: Array.from(wingA).sort(),
    wing_b: Array.from(wingB).sort(),
  };
}

/**
 * Detailed locked night lookup for the Admin Calendar (includes wing_a / wing_b + booking/block metadata).
 */
export async function getLockedDateDetails(
  fromDateISO: string,
  toDateISO?: string
): Promise<LockedDateInfo[]> {
  const db = await getDb();
  const dateFilter: Record<string, string> = { $gte: fromDateISO };
  if (toDateISO) {
    dateFilter.$lte = toDateISO;
  }

  const locks = await db
    .collection('night_locks')
    .find({ date: dateFilter })
    .sort({ date: 1, resourceKey: 1 })
    .toArray();

  const out: LockedDateInfo[] = [];
  for (const l of locks) {
    const rk = String(l.resourceKey);
    const base = {
      date: String(l.date),
      lockType: (l.lockType === 'block' ? 'block' : 'booking') as 'booking' | 'block',
      refId: String(l.refId),
      label: l.label ? String(l.label) : undefined,
      status: l.status ? (l.status as BookingStatus) : undefined,
      source: l.source ? (l.source as BookingSource) : undefined,
    };

    if (rk === 'wing_a' || rk === 'wing_b') {
      out.push({ ...base, resourceKey: rk });
    } else {
      out.push({ ...base, resourceKey: 'wing_a' });
      out.push({ ...base, resourceKey: 'wing_b' });
    }
  }

  return out;
}

async function generateNextReference(
  db: Awaited<ReturnType<typeof getDb>>
): Promise<string> {
  const year = todaySriLankaISO().slice(0, 4);
  const counters = db.collection<{ _id: string; seq: number }>('counters');
  const bookings = db.collection('bookings');

  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await counters.findOneAndUpdate(
      { _id: 'booking_seq' },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after' }
    );
    const seq = res?.seq ?? Math.floor(1001 + Math.random() * 8999);
    const candidate = `MTV-${year}-${seq}`;

    const clash = await bookings.findOne(
      { reference: candidate },
      { projection: { _id: 1 } }
    );
    if (!clash) {
      return candidate;
    }

    const existingRefs = await bookings
      .find({}, { projection: { reference: 1, _id: 0 } })
      .toArray();
    let maxSeq = seq;
    for (const r of existingRefs) {
      const m = String(r.reference ?? '').match(/-(\d+)$/);
      if (m) {
        const num = Number(m[1]);
        if (num > maxSeq) maxSeq = num;
      }
    }
    await counters.updateOne(
      { _id: 'booking_seq' },
      { $max: { seq: maxSeq } },
      { upsert: true }
    );
  }

  const suffix = Math.floor(10000 + Math.random() * 89999);
  return `MTV-${year}-${suffix}`;
}

function buildUnitPlans(
  inventoryMode: InventoryMode,
  preferredUnit?: VillaUnitKey | 'auto',
  existingUnit?: VillaUnitKey
): VillaUnitKey[][] {
  if (inventoryMode === 'entire_villa') {
    return [['wing_a', 'wing_b']];
  }
  if (preferredUnit === 'wing_a') return [['wing_a']];
  if (preferredUnit === 'wing_b') return [['wing_b']];
  if (existingUnit === 'wing_b') return [['wing_b'], ['wing_a']];
  return [['wing_a'], ['wing_b']];
}

async function computeConflictDates(
  db: Awaited<ReturnType<typeof getDb>>,
  lockedDates: string[],
  inventoryMode: InventoryMode,
  preferredUnit?: VillaUnitKey | 'auto',
  excludeRefId?: ObjectId
): Promise<{ conflictDates: string[]; error: string }> {
  const filter: Record<string, unknown> = { date: { $in: lockedDates } };
  if (excludeRefId) {
    filter.refId = { $ne: excludeRefId };
  }
  const existing = await db
    .collection('night_locks')
    .find(filter, { projection: { resourceKey: 1, date: 1, _id: 0 } })
    .toArray();

  const lockedA = new Set<string>();
  const lockedB = new Set<string>();
  for (const e of existing) {
    const d = String(e.date);
    const rk = String(e.resourceKey);
    if (rk === 'wing_a') lockedA.add(d);
    else if (rk === 'wing_b') lockedB.add(d);
    else {
      lockedA.add(d);
      lockedB.add(d);
    }
  }

  let conflictDates: string[] = [];
  if (inventoryMode === 'entire_villa') {
    conflictDates = lockedDates.filter((d) => lockedA.has(d) || lockedB.has(d));
  } else if (preferredUnit === 'wing_a') {
    conflictDates = lockedDates.filter((d) => lockedA.has(d));
  } else if (preferredUnit === 'wing_b') {
    conflictDates = lockedDates.filter((d) => lockedB.has(d));
  } else {
    // Both wings booked on those dates
    conflictDates = lockedDates.filter((d) => lockedA.has(d) && lockedB.has(d));
  }

  const readable = conflictDates.slice(0, 4).map(formatDisplayDate).join(', ');

  if (conflictDates.length > 0) {
    const scopeHint =
      inventoryMode === 'entire_villa'
        ? 'The entire villa is not fully free on'
        : preferredUnit === 'wing_a'
        ? 'Room 1 (Wing A) is already occupied on'
        : preferredUnit === 'wing_b'
        ? 'Room 2 (Wing B) is already occupied on'
        : 'Both rooms are already booked or blocked on';
    return {
      conflictDates,
      error: `${scopeHint}: ${readable}${
        conflictDates.length > 4 ? ` (+${conflictDates.length - 4} more)` : ''
      }. Please pick different dates.`,
    };
  }

  // Split-room gap case (Wing A busy on night 1, Wing B busy on night 2 => no single continuous room)
  if (inventoryMode === 'single_wing') {
    return {
      conflictDates: lockedDates.filter((d) => lockedA.has(d) || lockedB.has(d)),
      error:
        'No single room is continuously available across all selected nights (Room 1 and Room 2 are occupied on different nights). Please adjust your dates.',
    };
  }

  return {
    conflictDates: [],
    error: 'Those dates were just reserved by another guest. Please pick different dates.',
  };
}

/**
 * Atomically creates a booking and locks either:
 * - BOTH wing_a + wing_b (for Entire Twin Villa), OR
 * - ONE available wing (wing_a or wing_b) for Private Twin Wing (allowing 2 separate room bookings on the same night!).
 */
export async function createAtomicBooking(
  input: CreateBookingInput
): Promise<BookingEngineResult<BookingDoc>> {
  if (!isValidISODate(input.checkIn) || !isValidISODate(input.checkOut)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Please choose valid check-in and check-out dates.',
    };
  }

  const lockedDates = expandNightDates(input.checkIn, input.checkOut);
  if (lockedDates.length === 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Check-out date must be at least 1 night after check-in.',
    };
  }

  let client: Awaited<ReturnType<typeof getRawDbAndClient>>['client'];
  let db: Awaited<ReturnType<typeof getRawDbAndClient>>['db'];
  let settingsDoc: ({ _id: string } & SiteSettings) | null;
  let pkgDoc: Record<string, unknown> | null;
  let seasonalDocs: Record<string, unknown>[];

  try {
    const conn = await getRawDbAndClient();
    client = conn.client;
    db = conn.db;

    [settingsDoc, pkgDoc, seasonalDocs] = await Promise.all([
      db.collection<{ _id: string } & SiteSettings>('site_settings').findOne({ _id: 'main' }),
      db.collection('packages').findOne({ slug: input.packageSlug }),
      db.collection('seasonal_rates').find({ active: true }).toArray(),
    ]);
  } catch (err) {
    console.error('[createAtomicBooking] Connection/Read Error:', err);
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error: 'Temporary connection issue while checking live availability. Please click submit again.',
    };
  }

  const settings = settingsDoc as SiteSettings | null;
  if (!input.isAdminAction && settings && settings.onlineBookingEnabled === false) {
    return {
      ok: false,
      code: 'BOOKING_DISABLED',
      error: 'Online reservations are temporarily paused. Please contact us directly via WhatsApp or phone.',
    };
  }

  const todayISO = todaySriLankaISO();
  if (!input.isAdminAction && input.checkIn < todayISO) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Check-in date cannot be in the past.',
    };
  }

  const minNights = settings?.minNights ?? 1;
  const maxNights = settings?.maxNights ?? 30;
  if (!input.isAdminAction && lockedDates.length < minNights) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: `Minimum stay is ${minNights} ${minNights === 1 ? 'night' : 'nights'}.`,
    };
  }
  if (!input.isAdminAction && lockedDates.length > maxNights) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: `Maximum direct stay is ${maxNights} nights. Please contact us for extended stays.`,
    };
  }

  if (!pkgDoc || (!input.isAdminAction && pkgDoc.active === false)) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'Selected villa stay option is not available.',
    };
  }

  const inventoryMode = inferInventoryMode(pkgDoc);
  const pkg: VillaPackageDoc = {
    id: String(pkgDoc._id),
    slug: String(pkgDoc.slug),
    name: String(pkgDoc.name),
    badge: String(pkgDoc.badge ?? ''),
    capacity: String(pkgDoc.capacity ?? ''),
    maxGuests: Number(pkgDoc.maxGuests ?? 4),
    rate: pkgDoc.rate === null || pkgDoc.rate === undefined ? null : Number(pkgDoc.rate),
    rateLabel: String(pkgDoc.rateLabel ?? ''),
    image: String(pkgDoc.image ?? ''),
    shortDesc: String(pkgDoc.shortDesc ?? ''),
    description: String(pkgDoc.description ?? ''),
    tags: Array.isArray(pkgDoc.tags) ? (pkgDoc.tags as string[]) : [],
    inventoryMode,
    active: Boolean(pkgDoc.active),
    sortOrder: Number(pkgDoc.sortOrder ?? 0),
  };

  const adults = Math.max(1, Math.floor(Number(input.adults) || 1));
  const children = Math.max(0, Math.floor(Number(input.children) || 0));
  if (!input.isAdminAction && adults > pkg.maxGuests) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: `${pkg.name} allows up to ${pkg.maxGuests} adults.`,
    };
  }

  const seasonalRates: SeasonalRateDoc[] = seasonalDocs.map((s) => ({
    id: String(s._id),
    label: String(s.label),
    packageSlug: String(s.packageSlug),
    startDate: String(s.startDate),
    endDate: String(s.endDate),
    nightlyRate: Number(s.nightlyRate),
    active: Boolean(s.active),
  }));

  const discount = Math.max(0, Number(input.discount) || 0);
  const pricing = calculateStayPricing(
    input.checkIn,
    input.checkOut,
    pkg.rate,
    pkg.slug,
    seasonalRates,
    discount
  );

  const finalTotal =
    input.isAdminAction && input.customTotalAmount !== undefined
      ? input.customTotalAmount
      : pricing.totalAmount;

  const finalStatus: BookingStatus = input.isAdminAction
    ? input.status || 'confirmed'
    : settings?.defaultBookingStatus || 'pending';

  const source: BookingSource = input.source || (input.isAdminAction ? 'manual' : 'website');
  const currency = settings?.currency || 'LKR';
  const nowISO = new Date().toISOString();
  const reference = await generateNextReference(db);

  const unitPlans = buildUnitPlans(inventoryMode, input.preferredUnit);
  let lastConflict = false;

  for (const targetUnits of unitPlans) {
    const bookingId = new ObjectId();
    const mongoSession = client.startSession();
    try {
      let createdDoc: Record<string, unknown> | null = null;

      await mongoSession.withTransaction(async () => {
        if (finalStatus !== 'cancelled') {
          const lockDocs = targetUnits.flatMap((unitKey) =>
            lockedDates.map((date) => ({
              resourceKey: unitKey,
              date,
              lockType: 'booking',
              refId: bookingId,
              reference,
              label: input.guestName.trim(),
              status: finalStatus,
              source,
              createdAt: nowISO,
            }))
          );

          await db
            .collection('night_locks')
            .insertMany(lockDocs, { ordered: true, session: mongoSession });
        }

        const advancePaid = Math.max(0, Number(input.advancePaid) || 0);
        let paymentStatus: PaymentStatus = input.paymentStatus || 'unpaid';
        if (input.isAdminAction && !input.paymentStatus && finalTotal !== null) {
          if (advancePaid >= finalTotal && finalTotal > 0) paymentStatus = 'paid';
          else if (advancePaid > 0) paymentStatus = 'partial';
        }

        const doc = {
          _id: bookingId,
          reference,
          packageSlug: pkg.slug,
          packageName: pkg.name,
          inventoryMode,
          assignedUnits: targetUnits,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          nights: lockedDates.length,
          lockedDates: finalStatus === 'cancelled' ? [] : lockedDates,
          adults,
          children,
          guestName: input.guestName.trim(),
          guestEmail: (input.guestEmail || '').trim(),
          guestPhone: input.guestPhone.trim(),
          guestCountry: (input.guestCountry || '').trim(),
          arrivalTime: (input.arrivalTime || '').trim(),
          specialRequests: (input.specialRequests || '').trim(),
          adminNotes: (input.adminNotes || '').trim(),
          nightlyRate: pricing.effectiveNightlyRate,
          subtotal: pricing.subtotal,
          discount,
          totalAmount: finalTotal,
          advancePaid,
          currency,
          paymentStatus,
          paymentMethod: input.paymentMethod || 'cash',
          status: finalStatus,
          source,
          createdAt: nowISO,
          updatedAt: nowISO,
        };

        await db.collection('bookings').insertOne(doc, { session: mongoSession });
        createdDoc = doc;
      });

      if (createdDoc) {
        return { ok: true, data: serializeBooking(createdDoc) };
      }
    } catch (err) {
      if (isNightLockConflictError(err)) {
        lastConflict = true;
        // Try next candidate wing (e.g. wing_a busy -> try wing_b!)
        continue;
      }
      console.error('[createAtomicBooking] Error:', err);
      return {
        ok: false,
        code: 'SERVER_ERROR',
        error: 'Unable to complete booking right now. Please try again.',
      };
    } finally {
      await mongoSession.endSession();
    }
  }

  if (lastConflict) {
    const { conflictDates, error } = await computeConflictDates(
      db,
      lockedDates,
      inventoryMode,
      input.preferredUnit
    );
    return {
      ok: false,
      code: 'DATE_CONFLICT',
      conflictDates,
      error,
    };
  }

  return {
    ok: false,
    code: 'SERVER_ERROR',
    error: 'Reservation could not be saved. Please try again.',
  };
}

/**
 * Atomically updates a booking (dates, package, assigned room, status, payment, guest info).
 */
export async function updateBookingAtomic(
  input: UpdateBookingInput
): Promise<BookingEngineResult<BookingDoc>> {
  if (!ObjectId.isValid(input.bookingId)) {
    return { ok: false, code: 'NOT_FOUND', error: 'Invalid booking ID.' };
  }

  let client: Awaited<ReturnType<typeof getRawDbAndClient>>['client'];
  let db: Awaited<ReturnType<typeof getRawDbAndClient>>['db'];
  let existing: Record<string, unknown> | null;

  try {
    const conn = await getRawDbAndClient();
    client = conn.client;
    db = conn.db;
    existing = await db.collection('bookings').findOne({ _id: new ObjectId(input.bookingId) });
  } catch (err) {
    console.error('[updateBookingAtomic] Connection Error:', err);
    return { ok: false, code: 'SERVER_ERROR', error: 'Temporary database connection issue. Please try again.' };
  }

  if (!existing) {
    return { ok: false, code: 'NOT_FOUND', error: 'Booking not found.' };
  }

  const bookingObjId = new ObjectId(input.bookingId);
  const nextCheckIn = input.checkIn ?? String(existing.checkIn);
  const nextCheckOut = input.checkOut ?? String(existing.checkOut);
  const nextStatus: BookingStatus = input.status ?? (existing.status as BookingStatus);
  const nextPackageSlug = input.packageSlug ?? String(existing.packageSlug);
  const nextGuestName = input.guestName !== undefined ? input.guestName.trim() : String(existing.guestName);
  const nextSource: BookingSource = input.source ?? (existing.source as BookingSource);

  if (!isValidISODate(nextCheckIn) || !isValidISODate(nextCheckOut)) {
    return { ok: false, code: 'VALIDATION_ERROR', error: 'Invalid check-in or check-out date.' };
  }

  const nextNights = expandNightDates(nextCheckIn, nextCheckOut);
  if (nextNights.length === 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Check-out date must be after check-in date.',
    };
  }

  const nextDiscount =
    input.discount !== undefined
      ? Math.max(0, Number(input.discount) || 0)
      : Number(existing.discount ?? 0);

  const datesOrPkgChanged =
    nextCheckIn !== String(existing.checkIn) ||
    nextCheckOut !== String(existing.checkOut) ||
    nextPackageSlug !== String(existing.packageSlug) ||
    nextDiscount !== Number(existing.discount ?? 0);

  let nextPackageName = String(existing.packageName);
  let nextInventoryMode = inferInventoryMode({
    inventoryMode: existing.inventoryMode,
    slug: nextPackageSlug,
  });
  let nextNightlyRate = existing.nightlyRate === null ? null : Number(existing.nightlyRate);
  let nextSubtotal = existing.subtotal === null ? null : Number(existing.subtotal);
  let nextTotalAmount = existing.totalAmount === null ? null : Number(existing.totalAmount);

  const [pkgDoc, seasonalDocs] = await Promise.all([
    db.collection('packages').findOne({ slug: nextPackageSlug }),
    datesOrPkgChanged
      ? db.collection('seasonal_rates').find({ active: true }).toArray()
      : Promise.resolve([]),
  ]);

  if (pkgDoc) {
    nextPackageName = String(pkgDoc.name);
    nextInventoryMode = inferInventoryMode(pkgDoc as Record<string, unknown>);

    if (datesOrPkgChanged) {
      const baseRate = pkgDoc.rate === null || pkgDoc.rate === undefined ? null : Number(pkgDoc.rate);
      const seasonalRates: SeasonalRateDoc[] = seasonalDocs.map((s) => ({
        id: String(s._id),
        label: String(s.label),
        packageSlug: String(s.packageSlug),
        startDate: String(s.startDate),
        endDate: String(s.endDate),
        nightlyRate: Number(s.nightlyRate),
        active: Boolean(s.active),
      }));
      const pricing = calculateStayPricing(
        nextCheckIn,
        nextCheckOut,
        baseRate,
        nextPackageSlug,
        seasonalRates,
        nextDiscount
      );
      nextNightlyRate = pricing.effectiveNightlyRate;
      nextSubtotal = pricing.subtotal;
      nextTotalAmount = pricing.totalAmount;
    }
  }

  if (input.customTotalAmount !== undefined) {
    nextTotalAmount = input.customTotalAmount;
  }

  const existingUnits = parseAssignedUnits(existing.assignedUnits, nextInventoryMode);
  const preferredExistingSingle = existingUnits.length === 1 ? existingUnits[0] : undefined;
  const unitPlans =
    nextStatus === 'cancelled'
      ? [existingUnits]
      : buildUnitPlans(nextInventoryMode, input.preferredUnit, preferredExistingSingle);

  const nowISO = new Date().toISOString();
  let lastConflict = false;

  for (const targetUnits of unitPlans) {
    const mongoSession = client.startSession();
    try {
      let updatedDoc: Record<string, unknown> | null = null;

      await mongoSession.withTransaction(async () => {
        await db
          .collection('night_locks')
          .deleteMany({ refId: bookingObjId }, { session: mongoSession });

        if (nextStatus !== 'cancelled') {
          const lockDocs = targetUnits.flatMap((unitKey) =>
            nextNights.map((date) => ({
              resourceKey: unitKey,
              date,
              lockType: 'booking',
              refId: bookingObjId,
              reference: String(existing!.reference),
              label: nextGuestName,
              status: nextStatus,
              source: nextSource,
              createdAt: nowISO,
            }))
          );

          await db
            .collection('night_locks')
            .insertMany(lockDocs, { ordered: true, session: mongoSession });
        }

        const updateFields = {
          packageSlug: nextPackageSlug,
          packageName: nextPackageName,
          inventoryMode: nextInventoryMode,
          assignedUnits: targetUnits,
          checkIn: nextCheckIn,
          checkOut: nextCheckOut,
          nights: nextNights.length,
          lockedDates: nextStatus === 'cancelled' ? [] : nextNights,
          adults: input.adults !== undefined ? Math.max(1, Math.floor(input.adults)) : Number(existing!.adults),
          children: input.children !== undefined ? Math.max(0, Math.floor(input.children)) : Number(existing!.children ?? 0),
          guestName: nextGuestName,
          guestEmail: input.guestEmail !== undefined ? input.guestEmail.trim() : String(existing!.guestEmail ?? ''),
          guestPhone: input.guestPhone !== undefined ? input.guestPhone.trim() : String(existing!.guestPhone ?? ''),
          guestCountry: input.guestCountry !== undefined ? input.guestCountry.trim() : String(existing!.guestCountry ?? ''),
          arrivalTime: input.arrivalTime !== undefined ? input.arrivalTime.trim() : String(existing!.arrivalTime ?? ''),
          specialRequests: input.specialRequests !== undefined ? input.specialRequests.trim() : String(existing!.specialRequests ?? ''),
          adminNotes: input.adminNotes !== undefined ? input.adminNotes.trim() : String(existing!.adminNotes ?? ''),
          nightlyRate: nextNightlyRate,
          subtotal: nextSubtotal,
          discount: nextDiscount,
          totalAmount: nextTotalAmount,
          advancePaid: input.advancePaid !== undefined ? Math.max(0, Number(input.advancePaid) || 0) : Number(existing!.advancePaid ?? 0),
          paymentStatus: input.paymentStatus ?? (existing!.paymentStatus as PaymentStatus),
          paymentMethod: input.paymentMethod ?? (existing!.paymentMethod as PaymentMethod),
          status: nextStatus,
          source: nextSource,
          updatedAt: nowISO,
        };

        const res = await db
          .collection('bookings')
          .findOneAndUpdate(
            { _id: bookingObjId },
            { $set: updateFields },
            { returnDocument: 'after', session: mongoSession }
          );
        updatedDoc = res as Record<string, unknown> | null;
      });

      if (updatedDoc) {
        return { ok: true, data: serializeBooking(updatedDoc) };
      }
    } catch (err) {
      if (isNightLockConflictError(err)) {
        lastConflict = true;
        continue;
      }
      console.error('[updateBookingAtomic] Error:', err);
      return { ok: false, code: 'SERVER_ERROR', error: 'Unable to update booking.' };
    } finally {
      await mongoSession.endSession();
    }
  }

  if (lastConflict) {
    const { conflictDates, error } = await computeConflictDates(
      db,
      nextNights,
      nextInventoryMode,
      input.preferredUnit,
      bookingObjId
    );
    return {
      ok: false,
      code: 'DATE_CONFLICT',
      conflictDates,
      error: `Cannot update dates/room — ${error} Original booking remains unchanged.`,
    };
  }

  return { ok: false, code: 'NOT_FOUND', error: 'Booking update failed.' };
}

export async function deleteBookingAtomic(bookingId: string): Promise<BookingEngineResult<{ id: string }>> {
  if (!ObjectId.isValid(bookingId)) {
    return { ok: false, code: 'NOT_FOUND', error: 'Invalid booking ID.' };
  }
  const { client, db } = await getRawDbAndClient();
  const objId = new ObjectId(bookingId);
  const mongoSession = client.startSession();
  try {
    await mongoSession.withTransaction(async () => {
      await db.collection('night_locks').deleteMany({ refId: objId }, { session: mongoSession });
      await db.collection('bookings').deleteOne({ _id: objId }, { session: mongoSession });
    });
    return { ok: true, data: { id: bookingId } };
  } catch (err) {
    console.error('[deleteBookingAtomic] Error:', err);
    return { ok: false, code: 'SERVER_ERROR', error: 'Failed to delete booking.' };
  } finally {
    await mongoSession.endSession();
  }
}

/**
 * Atomically blocks a date range for either the Entire Villa (both rooms) or a single wing (Room 1 or Room 2).
 */
export async function createDateBlockAtomic(
  input: CreateDateBlockInput
): Promise<BookingEngineResult<DateBlockDoc>> {
  if (!isValidISODate(input.startDate) || !isValidISODate(input.endDate)) {
    return { ok: false, code: 'VALIDATION_ERROR', error: 'Invalid start or end date.' };
  }
  const lockedDates = expandNightDates(input.startDate, input.endDate);
  if (lockedDates.length === 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'End date must be at least 1 day after start date.',
    };
  }

  const scope: BlockScope = input.scope || 'entire_villa';
  const assignedUnits = unitsForBlockScope(scope);

  const { client, db } = await getRawDbAndClient();
  const blockId = new ObjectId();
  const nowISO = new Date().toISOString();
  const mongoSession = client.startSession();

  try {
    const doc = {
      _id: blockId,
      startDate: input.startDate,
      endDate: input.endDate,
      nights: lockedDates.length,
      lockedDates,
      reason: input.reason.trim() || 'Blocked by Admin',
      blockType: input.blockType,
      scope,
      assignedUnits,
      notes: (input.notes || '').trim(),
      createdAt: nowISO,
    };

    await mongoSession.withTransaction(async () => {
      const lockDocs = assignedUnits.flatMap((unitKey) =>
        lockedDates.map((date) => ({
          resourceKey: unitKey,
          date,
          lockType: 'block',
          refId: blockId,
          label: doc.reason,
          createdAt: nowISO,
        }))
      );
      await db
        .collection('night_locks')
        .insertMany(lockDocs, { ordered: true, session: mongoSession });
      await db.collection('date_blocks').insertOne(doc, { session: mongoSession });
    });

    return { ok: true, data: serializeDateBlock(doc) };
  } catch (err) {
    if (isNightLockConflictError(err)) {
      const existing = await db
        .collection('night_locks')
        .find(
          { resourceKey: { $in: assignedUnits }, date: { $in: lockedDates } },
          { projection: { date: 1, _id: 0 } }
        )
        .sort({ date: 1 })
        .toArray();
      const conflictDates = Array.from(new Set(existing.map((e) => String(e.date))));
      return {
        ok: false,
        code: 'DATE_CONFLICT',
        conflictDates,
        error: `Cannot block dates — night(s) already booked or blocked: ${conflictDates
          .slice(0, 4)
          .map(formatDisplayDate)
          .join(', ')}.`,
      };
    }
    console.error('[createDateBlockAtomic] Error:', err);
    return { ok: false, code: 'SERVER_ERROR', error: 'Failed to block dates.' };
  } finally {
    await mongoSession.endSession();
  }
}

export async function deleteDateBlockAtomic(blockId: string): Promise<BookingEngineResult<{ id: string }>> {
  if (!ObjectId.isValid(blockId)) {
    return { ok: false, code: 'NOT_FOUND', error: 'Invalid block ID.' };
  }
  const { client, db } = await getRawDbAndClient();
  const objId = new ObjectId(blockId);
  const mongoSession = client.startSession();
  try {
    await mongoSession.withTransaction(async () => {
      await db.collection('night_locks').deleteMany({ refId: objId }, { session: mongoSession });
      await db.collection('date_blocks').deleteOne({ _id: objId }, { session: mongoSession });
    });
    return { ok: true, data: { id: blockId } };
  } catch (err) {
    console.error('[deleteDateBlockAtomic] Error:', err);
    return { ok: false, code: 'SERVER_ERROR', error: 'Failed to unblock dates.' };
  } finally {
    await mongoSession.endSession();
  }
}
