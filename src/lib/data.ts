import { unstable_cache } from 'next/cache';
import { getDb } from '@/lib/mongodb';
import { addDaysISO, todaySriLankaISO } from '@/lib/dates';
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_SITE_SETTINGS,
} from '@/lib/defaults';
import {
  getLockedDateDetails,
  getUnitLocksFrom,
  inferInventoryMode,
  unitsForBlockScope,
} from '@/lib/booking-engine';
import { getChannelSyncConfig, syncIcalFeedsIfStale } from '@/lib/ical-sync';
import type {
  BlockScope,
  BookingDoc,
  BookingSource,
  BookingStatus,
  ChannelSyncConfig,
  DashboardStats,
  DateBlockDoc,
  ExternalChannel,
  FaqItemDoc,
  GalleryCategory,
  GalleryPhotoDoc,
  LockedDateInfo,
  PaymentMethod,
  PaymentStatus,
  PublicSiteData,
  SeasonalRateDoc,
  SiteContent,
  SiteSettings,
  UnitLocksMap,
  VillaPackageDoc,
  VillaUnitKey,
} from '@/types/villa';

export const CACHE_TAG_SITE = 'site-data';

function mapPackage(doc: Record<string, unknown>): VillaPackageDoc {
  return {
    id: String(doc._id),
    slug: String(doc.slug ?? ''),
    name: String(doc.name ?? ''),
    badge: String(doc.badge ?? ''),
    capacity: String(doc.capacity ?? ''),
    maxGuests: Number(doc.maxGuests ?? 4),
    rate: doc.rate === null || doc.rate === undefined ? null : Number(doc.rate),
    rateLabel: String(doc.rateLabel ?? ''),
    image: String(doc.image ?? ''),
    imagePublicId: doc.imagePublicId ? String(doc.imagePublicId) : undefined,
    shortDesc: String(doc.shortDesc ?? ''),
    description: String(doc.description ?? ''),
    tags: Array.isArray(doc.tags) ? (doc.tags as string[]) : [],
    inventoryMode: inferInventoryMode(doc),
    active: doc.active !== false,
    sortOrder: Number(doc.sortOrder ?? 0),
  };
}

function mapSeasonalRate(doc: Record<string, unknown>): SeasonalRateDoc {
  return {
    id: String(doc._id),
    label: String(doc.label ?? ''),
    packageSlug: String(doc.packageSlug ?? 'all'),
    startDate: String(doc.startDate ?? ''),
    endDate: String(doc.endDate ?? ''),
    nightlyRate: Number(doc.nightlyRate ?? 0),
    active: doc.active !== false,
  };
}

function mapGalleryPhoto(doc: Record<string, unknown>): GalleryPhotoDoc {
  return {
    id: String(doc._id),
    src: String(doc.src ?? ''),
    publicId: doc.publicId ? String(doc.publicId) : undefined,
    cat: (doc.cat as GalleryCategory) || 'exterior',
    caption: String(doc.caption ?? ''),
    sortOrder: Number(doc.sortOrder ?? 0),
    active: doc.active !== false,
  };
}

function mapFaq(doc: Record<string, unknown>): FaqItemDoc {
  return {
    id: String(doc._id),
    q: String(doc.q ?? ''),
    a: String(doc.a ?? ''),
    sortOrder: Number(doc.sortOrder ?? 0),
    active: doc.active !== false,
  };
}

function mapBooking(doc: Record<string, unknown>): BookingDoc {
  const mode = inferInventoryMode({
    inventoryMode: doc.inventoryMode,
    slug: doc.packageSlug,
  });
  const units: VillaUnitKey[] = Array.isArray(doc.assignedUnits)
    ? (doc.assignedUnits as VillaUnitKey[]).filter((u) => u === 'wing_a' || u === 'wing_b')
    : mode === 'single_wing'
    ? ['wing_a']
    : ['wing_a', 'wing_b'];

  return {
    id: String(doc._id),
    reference: String(doc.reference ?? ''),
    packageSlug: String(doc.packageSlug ?? ''),
    packageName: String(doc.packageName ?? ''),
    inventoryMode: mode,
    assignedUnits: units.length > 0 ? units : ['wing_a', 'wing_b'],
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

function mapDateBlock(doc: Record<string, unknown>): DateBlockDoc {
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
    externalSource:
      doc.externalSource === 'booking_com' || doc.externalSource === 'airbnb'
        ? (doc.externalSource as ExternalChannel)
        : undefined,
    externalUid: doc.externalUid ? String(doc.externalUid) : undefined,
    notes: String(doc.notes ?? ''),
    createdAt: String(doc.createdAt ?? ''),
  };
}

function mergeSettings(raw: Record<string, unknown> | null): SiteSettings {
  if (!raw) return DEFAULT_SITE_SETTINGS;
  const { _id: _ignore, updatedAt: _u, ...rest } = raw;
  void _ignore;
  void _u;
  return { ...DEFAULT_SITE_SETTINGS, ...(rest as Partial<SiteSettings>) };
}

function mergeContent(raw: Record<string, unknown> | null): SiteContent {
  if (!raw) return DEFAULT_SITE_CONTENT;
  const { _id: _ignore, updatedAt: _u, ...rest } = raw;
  void _ignore;
  void _u;
  const partial = rest as Partial<SiteContent>;
  return {
    hero: { ...DEFAULT_SITE_CONTENT.hero, ...(partial.hero || {}) },
    chapters: {
      chapter01: { ...DEFAULT_SITE_CONTENT.chapters.chapter01, ...(partial.chapters?.chapter01 || {}) },
      chapter02: { ...DEFAULT_SITE_CONTENT.chapters.chapter02, ...(partial.chapters?.chapter02 || {}) },
      chapter03: { ...DEFAULT_SITE_CONTENT.chapters.chapter03, ...(partial.chapters?.chapter03 || {}) },
    },
    amenitiesSection: {
      ...DEFAULT_SITE_CONTENT.amenitiesSection,
      ...(partial.amenitiesSection || {}),
    },
    suitesSection: {
      ...DEFAULT_SITE_CONTENT.suitesSection,
      ...(partial.suitesSection || {}),
    },
    gallerySection: {
      ...DEFAULT_SITE_CONTENT.gallerySection,
      ...(partial.gallerySection || {}),
    },
    destinationsSection: {
      ...DEFAULT_SITE_CONTENT.destinationsSection,
      ...(partial.destinationsSection || {}),
    },
    beaches: Array.isArray(partial.beaches) ? partial.beaches : DEFAULT_SITE_CONTENT.beaches,
    locationSection: {
      ...DEFAULT_SITE_CONTENT.locationSection,
      ...(partial.locationSection || {}),
    },
    faqSection: {
      ...DEFAULT_SITE_CONTENT.faqSection,
      ...(partial.faqSection || {}),
    },
    bookingPage: {
      ...DEFAULT_SITE_CONTENT.bookingPage,
      ...(partial.bookingPage || {}),
    },
  };
}

async function fetchPublicSiteDataFresh(): Promise<PublicSiteData> {
  const db = await getDb();
  const [settingsDoc, contentDoc, pkgDocs, seasonalDocs, galleryDocs, faqDocs] =
    await Promise.all([
      db.collection<{ _id: string }>('site_settings').findOne({ _id: 'main' }),
      db.collection<{ _id: string }>('site_content').findOne({ _id: 'main' }),
      db.collection('packages').find({ active: { $ne: false } }).sort({ sortOrder: 1 }).toArray(),
      db.collection('seasonal_rates').find({ active: { $ne: false } }).sort({ startDate: 1 }).toArray(),
      db.collection('gallery').find({ active: { $ne: false } }).sort({ sortOrder: 1 }).toArray(),
      db.collection('faqs').find({ active: { $ne: false } }).sort({ sortOrder: 1 }).toArray(),
    ]);

  return {
    settings: mergeSettings(settingsDoc as Record<string, unknown> | null),
    content: mergeContent(contentDoc as Record<string, unknown> | null),
    packages: pkgDocs.map((d) => mapPackage(d as Record<string, unknown>)),
    seasonalRates: seasonalDocs.map((d) => mapSeasonalRate(d as Record<string, unknown>)),
    gallery: galleryDocs.map((d) => mapGalleryPhoto(d as Record<string, unknown>)),
    faqs: faqDocs.map((d) => mapFaq(d as Record<string, unknown>)),
  };
}

/**
 * Cached public site data (invalidated instantaneously via revalidateTag on every admin mutation).
 */
export const getPublicSiteData = unstable_cache(
  fetchPublicSiteDataFresh,
  ['mtv-public-site-data'],
  {
    tags: [CACHE_TAG_SITE],
    revalidate: 3600,
  }
);

/**
 * Live SSR booking page data: cached static catalog + fresh uncached per-wing night locks.
 */
export async function getBookingPageSSRData(): Promise<{
  site: PublicSiteData;
  unitLocks: UnitLocksMap;
  todayISO: string;
}> {
  const todayISO = todaySriLankaISO();
  // Fire non-blocking background OTA iCal sync if stale (0ms overhead when fresh!)
  void syncIcalFeedsIfStale(false);
  const [site, unitLocks] = await Promise.all([
    getPublicSiteData(),
    getUnitLocksFrom(todayISO),
  ]);
  return { site, unitLocks, todayISO };
}

function otaBlockToBookingDoc(block: DateBlockDoc, currency: string): BookingDoc {
  const isAirbnb = block.externalSource === 'airbnb';
  const notes = block.notes || '';
  const urlMatch = notes.match(/https?:\/\/[^\s]+/);
  const codeMatch = notes.match(/details\/([A-Z0-9]+)/i);
  const phoneMatch = notes.match(/Last 4 Digits\):\s*(\d{4})/i);

  const shortRef = isAirbnb
    ? codeMatch
      ? `ABNB-${codeMatch[1]}`
      : `ABNB-${block.startDate.replace(/-/g, '')}`
    : `BCOM-${block.startDate.replace(/-/g, '')}`;

  const guestTitle = isAirbnb
    ? codeMatch
      ? `Airbnb Guest (${codeMatch[1]})`
      : 'Airbnb Reservation'
    : 'Booking.com Reservation';

  return {
    id: `ota-${block.id}`,
    reference: shortRef,
    packageSlug: 'entire-twin-villa',
    packageName: 'Entire Twin Villa',
    inventoryMode: 'entire_villa',
    assignedUnits: block.assignedUnits,
    checkIn: block.startDate,
    checkOut: block.endDate,
    nights: block.nights,
    lockedDates: block.lockedDates,
    adults: 4,
    children: 0,
    guestName: guestTitle,
    guestEmail: '',
    guestPhone: phoneMatch ? `•••• ${phoneMatch[1]}` : isAirbnb ? 'Via Airbnb' : 'Via Booking.com',
    guestCountry: '',
    arrivalTime: '',
    specialRequests: '',
    adminNotes: block.notes,
    nightlyRate: null,
    subtotal: null,
    discount: 0,
    totalAmount: null,
    advancePaid: 0,
    currency,
    paymentStatus: 'paid',
    paymentMethod: 'online',
    status: 'confirmed',
    source: isAirbnb ? 'airbnb' : 'booking_com',
    isOtaSynced: true,
    externalUrl: urlMatch ? urlMatch[0] : undefined,
    createdAt: block.createdAt,
    updatedAt: block.createdAt,
  };
}

/**
 * Admin Dashboard SSR Data — single parallel Promise.all roundtrip.
 */
export async function getAdminDashboardData(): Promise<{
  stats: DashboardStats;
  recentBookings: BookingDoc[];
  upcomingBookings: BookingDoc[];
  upcomingBlocks: DateBlockDoc[];
  packages: VillaPackageDoc[];
  settings: SiteSettings;
  todayISO: string;
}> {
  const db = await getDb();
  const todayISO = todaySriLankaISO();
  const in30DaysISO = addDaysISO(todayISO, 29);
  void syncIcalFeedsIfStale(false);

  const [allBookingsRaw, locksNext30, blocksRaw, pkgDocs, settingsDoc] = await Promise.all([
    db.collection('bookings').find({}).sort({ createdAt: -1 }).toArray(),
    db
      .collection('night_locks')
      .find({ date: { $gte: todayISO, $lte: in30DaysISO } })
      .toArray(),
    db
      .collection('date_blocks')
      .find({ endDate: { $gte: todayISO } })
      .sort({ startDate: 1 })
      .toArray(),
    db.collection('packages').find({}).sort({ sortOrder: 1 }).toArray(),
    db.collection<{ _id: string }>('site_settings').findOne({ _id: 'main' }),
  ]);

  const settings = mergeSettings(settingsDoc as Record<string, unknown> | null);
  const directBookings = allBookingsRaw.map((b) => mapBooking(b as Record<string, unknown>));
  const allBlocks = blocksRaw.map((d) => mapDateBlock(d as Record<string, unknown>));
  const otaSyncedBookings = allBlocks
    .filter((bl) => bl.externalSource === 'booking_com' || bl.externalSource === 'airbnb')
    .map((bl) => otaBlockToBookingDoc(bl, settings.currency));
  const manualBlocks = allBlocks.filter((bl) => !bl.externalSource);

  const combinedBookings = [...directBookings, ...otaSyncedBookings];
  const activeBookings = combinedBookings.filter((b) => b.status !== 'cancelled');
  const pendingBookings = directBookings.filter((b) => b.status === 'pending');
  const confirmedBookings = combinedBookings.filter(
    (b) => b.status === 'confirmed' || b.status === 'checked_in'
  );
  const upcomingBookings = combinedBookings
    .filter((b) => b.status !== 'cancelled' && b.checkOut >= todayISO)
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  const directActive = directBookings.filter((b) => b.status !== 'cancelled');
  const totalRevenue = directActive.reduce((sum, b) => sum + (b.totalAmount ?? 0), 0);
  const collectedAmount = directActive.reduce((sum, b) => {
    if (b.paymentStatus === 'paid') return sum + (b.totalAmount ?? b.advancePaid);
    return sum + b.advancePaid;
  }, 0);
  const pendingBalance = Math.max(0, totalRevenue - collectedAmount);

  // 2 rooms × 30 days = 60 room-nights capacity over the next 30 days
  const bookedRoomNights = locksNext30.filter(
    (l) => l.lockType === 'booking' || l.externalSource === 'booking_com' || l.externalSource === 'airbnb'
  ).length;
  const blockedRoomNights = locksNext30.filter(
    (l) => l.lockType === 'block' && !l.externalSource
  ).length;
  const bookedNightsNext30Days = Math.ceil(bookedRoomNights / 2);
  const blockedNightsNext30Days = Math.ceil(blockedRoomNights / 2);
  const occupancyNext30Days = Math.min(
    100,
    Math.round(((bookedRoomNights + blockedRoomNights) / 60) * 100)
  );

  return {
    stats: {
      totalBookings: combinedBookings.length,
      activeBookings: activeBookings.length,
      pendingBookings: pendingBookings.length,
      confirmedBookings: confirmedBookings.length,
      upcomingCheckIns: upcomingBookings.filter((b) => b.checkIn >= todayISO).length,
      totalRevenue,
      collectedAmount,
      pendingBalance,
      occupancyNext30Days,
      blockedNightsNext30Days,
      bookedNightsNext30Days,
    },
    recentBookings: combinedBookings
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10),
    upcomingBookings: upcomingBookings.slice(0, 10),
    upcomingBlocks: manualBlocks.slice(0, 10),
    packages: pkgDocs.map((d) => mapPackage(d as Record<string, unknown>)),
    settings,
    todayISO,
  };
}

export async function getAdminBookingsPageData(): Promise<{
  bookings: BookingDoc[];
  packages: VillaPackageDoc[];
  seasonalRates: SeasonalRateDoc[];
  unitLocks: UnitLocksMap;
  settings: SiteSettings;
  todayISO: string;
}> {
  const db = await getDb();
  const todayISO = todaySriLankaISO();
  void syncIcalFeedsIfStale(false);

  const [bookingsRaw, otaBlocksRaw, pkgDocs, seasonalDocs, unitLocks, settingsDoc] =
    await Promise.all([
      db.collection('bookings').find({}).sort({ createdAt: -1 }).toArray(),
      db
        .collection('date_blocks')
        .find({ externalSource: { $in: ['booking_com', 'airbnb'] } })
        .sort({ startDate: 1 })
        .toArray(),
      db.collection('packages').find({}).sort({ sortOrder: 1 }).toArray(),
      db.collection('seasonal_rates').find({}).sort({ startDate: 1 }).toArray(),
      getUnitLocksFrom(addDaysISO(todayISO, -60)),
      db.collection<{ _id: string }>('site_settings').findOne({ _id: 'main' }),
    ]);

  const settings = mergeSettings(settingsDoc as Record<string, unknown> | null);
  const directBookings = bookingsRaw.map((d) => mapBooking(d as Record<string, unknown>));
  const otaBookings = otaBlocksRaw
    .map((d) => mapDateBlock(d as Record<string, unknown>))
    .map((bl) => otaBlockToBookingDoc(bl, settings.currency));

  const allBookings = [...directBookings, ...otaBookings].sort((a, b) =>
    a.checkIn.localeCompare(b.checkIn)
  );

  return {
    bookings: allBookings,
    packages: pkgDocs.map((d) => mapPackage(d as Record<string, unknown>)),
    seasonalRates: seasonalDocs.map((d) => mapSeasonalRate(d as Record<string, unknown>)),
    unitLocks,
    settings,
    todayISO,
  };
}

export async function getAdminCalendarPageData(): Promise<{
  lockedDetails: LockedDateInfo[];
  bookings: BookingDoc[];
  dateBlocks: DateBlockDoc[];
  packages: VillaPackageDoc[];
  seasonalRates: SeasonalRateDoc[];
  settings: SiteSettings;
  channelSync: ChannelSyncConfig;
  todayISO: string;
}> {
  const db = await getDb();
  const todayISO = todaySriLankaISO();
  const fromISO = addDaysISO(todayISO, -45);
  void syncIcalFeedsIfStale(false);

  const [lockedDetails, bookingsRaw, blocksRaw, pkgDocs, seasonalDocs, settingsDoc, channelSync] =
    await Promise.all([
      getLockedDateDetails(fromISO),
      db
        .collection('bookings')
        .find({ status: { $ne: 'cancelled' }, checkOut: { $gte: fromISO } })
        .sort({ checkIn: 1 })
        .toArray(),
      db.collection('date_blocks').find({}).sort({ startDate: 1 }).toArray(),
      db.collection('packages').find({}).sort({ sortOrder: 1 }).toArray(),
      db.collection('seasonal_rates').find({}).sort({ startDate: 1 }).toArray(),
      db.collection<{ _id: string }>('site_settings').findOne({ _id: 'main' }),
      getChannelSyncConfig(),
    ]);

  return {
    lockedDetails,
    bookings: bookingsRaw.map((d) => mapBooking(d as Record<string, unknown>)),
    dateBlocks: blocksRaw.map((d) => mapDateBlock(d as Record<string, unknown>)),
    packages: pkgDocs.map((d) => mapPackage(d as Record<string, unknown>)),
    seasonalRates: seasonalDocs.map((d) => mapSeasonalRate(d as Record<string, unknown>)),
    settings: mergeSettings(settingsDoc as Record<string, unknown> | null),
    channelSync,
    todayISO,
  };
}

export async function getAdminPackagesPageData(): Promise<{
  packages: VillaPackageDoc[];
  seasonalRates: SeasonalRateDoc[];
  settings: SiteSettings;
}> {
  const db = await getDb();
  const [pkgDocs, seasonalDocs, settingsDoc] = await Promise.all([
    db.collection('packages').find({}).sort({ sortOrder: 1 }).toArray(),
    db.collection('seasonal_rates').find({}).sort({ startDate: 1 }).toArray(),
    db.collection<{ _id: string }>('site_settings').findOne({ _id: 'main' }),
  ]);

  return {
    packages: pkgDocs.map((d) => mapPackage(d as Record<string, unknown>)),
    seasonalRates: seasonalDocs.map((d) => mapSeasonalRate(d as Record<string, unknown>)),
    settings: mergeSettings(settingsDoc as Record<string, unknown> | null),
  };
}

export async function getAdminGalleryPageData(): Promise<{
  gallery: GalleryPhotoDoc[];
}> {
  const db = await getDb();
  const docs = await db.collection('gallery').find({}).sort({ sortOrder: 1 }).toArray();
  return {
    gallery: docs.map((d) => mapGalleryPhoto(d as Record<string, unknown>)),
  };
}

export async function getAdminContentPageData(): Promise<{
  content: SiteContent;
  faqs: FaqItemDoc[];
}> {
  const db = await getDb();
  const [contentDoc, faqDocs] = await Promise.all([
    db.collection<{ _id: string }>('site_content').findOne({ _id: 'main' }),
    db.collection('faqs').find({}).sort({ sortOrder: 1 }).toArray(),
  ]);

  return {
    content: mergeContent(contentDoc as Record<string, unknown> | null),
    faqs: faqDocs.map((d) => mapFaq(d as Record<string, unknown>)),
  };
}

export async function getAdminSettingsPageData(): Promise<{
  settings: SiteSettings;
}> {
  const db = await getDb();
  const settingsDoc = await db
    .collection<{ _id: string }>('site_settings')
    .findOne({ _id: 'main' });
  return {
    settings: mergeSettings(settingsDoc as Record<string, unknown> | null),
  };
}
