import crypto from 'crypto';
import dns from 'dns';
import type { LookupAddress, LookupAllOptions, LookupOneOptions } from 'dns';
import { Db, MongoClient } from 'mongodb';
import {
  DEFAULT_CHANNEL_SYNC,
  DEFAULT_FAQS,
  DEFAULT_GALLERY,
  DEFAULT_PACKAGES,
  DEFAULT_SITE_CONTENT,
  DEFAULT_SITE_SETTINGS,
} from '@/lib/defaults';

// Use reliable public DNS for SRV/TXT & IPv4-first resolution to prevent flaky ISP/hotspot ENOTFOUND glitches
try {
  dns.setDefaultResultOrder('ipv4first');
  dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
} catch {
  // Ignore if runtime restricts setServers
}

const publicDnsResolver = new dns.promises.Resolver();
try {
  publicDnsResolver.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
} catch {
  // Fallback to default resolver
}

interface DnsCacheEntry {
  address: string;
  expiresAt: number;
}

const DNS_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const globalForMongo = globalThis as unknown as {
  _mtvMongoClientPromise?: Promise<MongoClient>;
  _mtvDbInitPromise?: Promise<void>;
  _mtvDnsCache?: Map<string, DnsCacheEntry>;
};

const dnsCache = (globalForMongo._mtvDnsCache ??= new Map<string, DnsCacheEntry>());

async function resolveIPv4Reliably(hostname: string): Promise<string> {
  const cached = dnsCache.get(hostname);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.address;
  }

  // Already an IPv4 literal
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    return hostname;
  }

  try {
    const addresses = await publicDnsResolver.resolve4(hostname);
    if (addresses.length > 0) {
      dnsCache.set(hostname, {
        address: addresses[0],
        expiresAt: Date.now() + DNS_CACHE_TTL_MS,
      });
      return addresses[0];
    }
  } catch {
    // Fall through to OS lookup
  }

  try {
    const res = await dns.promises.lookup(hostname, { family: 4 });
    dnsCache.set(hostname, {
      address: res.address,
      expiresAt: Date.now() + DNS_CACHE_TTL_MS,
    });
    return res.address;
  } catch (err) {
    // If transient DNS outage occurs, serve last known good IP instead of crashing
    if (cached) {
      return cached.address;
    }
    throw err;
  }
}

function resilientLookup(
  hostname: string,
  options: LookupOneOptions | LookupAllOptions | number | undefined,
  callback:
    | ((err: NodeJS.ErrnoException | null, address: string, family: number) => void)
    | ((err: NodeJS.ErrnoException | null, addresses: LookupAddress[]) => void)
): void {
  const wantAll = typeof options === 'object' && options !== null && Boolean((options as LookupAllOptions).all);

  resolveIPv4Reliably(hostname)
    .then((address) => {
      if (wantAll) {
        (callback as (err: NodeJS.ErrnoException | null, addresses: LookupAddress[]) => void)(null, [
          { address, family: 4 },
        ]);
      } else {
        (callback as (err: NodeJS.ErrnoException | null, address: string, family: number) => void)(
          null,
          address,
          4
        );
      }
    })
    .catch((err) => {
      (callback as (err: NodeJS.ErrnoException | null, address: string, family: number) => void)(
        err as NodeJS.ErrnoException,
        '',
        4
      );
    });
}

function getMongoUri(): string {
  const uri = process.env.MONGO_URL;
  if (!uri) {
    throw new Error('MONGO_URL environment variable is not defined in .env');
  }
  return uri;
}

function getDbName(): string {
  return process.env.MONGO_DB_NAME || 'mandodari_twin_villa';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export async function getMongoClient(): Promise<MongoClient> {
  if (!globalForMongo._mtvMongoClientPromise) {
    const client = new MongoClient(getMongoUri(), {
      maxPoolSize: 15,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      socketTimeoutMS: 30000,
      retryReads: true,
      retryWrites: true,
      family: 4,
      autoSelectFamily: false,
      lookup: resilientLookup as NonNullable<ConstructorParameters<typeof MongoClient>[1]>['lookup'],
    });
    globalForMongo._mtvMongoClientPromise = client.connect().catch((err) => {
      globalForMongo._mtvMongoClientPromise = undefined;
      throw err;
    });
  }
  return globalForMongo._mtvMongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  const db = client.db(getDbName());
  await ensureDbInitialized(db);
  return db;
}

export async function getRawDbAndClient(): Promise<{ client: MongoClient; db: Db }> {
  const client = await getMongoClient();
  const db = client.db(getDbName());
  await ensureDbInitialized(db);
  return { client, db };
}

async function ensureDbInitialized(db: Db): Promise<void> {
  if (!globalForMongo._mtvDbInitPromise) {
    globalForMongo._mtvDbInitPromise = initializeDatabase(db).catch((err) => {
      globalForMongo._mtvDbInitPromise = undefined;
      throw err;
    });
  }
  return globalForMongo._mtvDbInitPromise;
}

async function initializeDatabase(db: Db): Promise<void> {
  // 1. Ensure critical collections & indexes exist (especially unique night lock index)
  await Promise.all([
    db.collection('night_locks').createIndexes([
      {
        key: { resourceKey: 1, date: 1 },
        name: 'uniq_resource_night',
        unique: true,
      },
      { key: { refId: 1 }, name: 'idx_ref_id' },
      { key: { date: 1 }, name: 'idx_date' },
    ]),
    db.collection('bookings').createIndexes([
      { key: { reference: 1 }, name: 'uniq_booking_ref', unique: true },
      { key: { checkIn: 1, checkOut: 1 }, name: 'idx_checkin_checkout' },
      { key: { status: 1, checkIn: 1 }, name: 'idx_status_checkin' },
      { key: { createdAt: -1 }, name: 'idx_created_desc' },
    ]),
    db.collection('date_blocks').createIndexes([
      { key: { startDate: 1, endDate: 1 }, name: 'idx_block_dates' },
      { key: { externalSource: 1, externalUid: 1 }, name: 'idx_block_external' },
    ]),
    db.collection('packages').createIndexes([
      { key: { slug: 1 }, name: 'uniq_package_slug', unique: true },
      { key: { sortOrder: 1 }, name: 'idx_package_sort' },
    ]),
    db.collection('seasonal_rates').createIndexes([
      { key: { startDate: 1, endDate: 1 }, name: 'idx_seasonal_dates' },
    ]),
    db.collection('gallery').createIndexes([
      { key: { sortOrder: 1 }, name: 'idx_gallery_sort' },
    ]),
    db.collection('faqs').createIndexes([
      { key: { sortOrder: 1 }, name: 'idx_faq_sort' },
    ]),
    db.collection('admins').createIndexes([
      { key: { username: 1 }, name: 'uniq_admin_username', unique: true },
    ]),
  ]);

  // 2. Seed initial data idempotently if missing
  const settingsCol = db.collection<{ _id: string; [key: string]: unknown }>('site_settings');
  const contentCol = db.collection<{ _id: string; [key: string]: unknown }>('site_content');
  const channelCol = db.collection<{ _id: string; [key: string]: unknown }>('channel_sync');
  const countersCol = db.collection<{ _id: string; seq: number }>('counters');

  await Promise.all([
    settingsCol.updateOne(
      { _id: 'main' },
      { $setOnInsert: { ...DEFAULT_SITE_SETTINGS, updatedAt: new Date().toISOString() } },
      { upsert: true }
    ),
    contentCol.updateOne(
      { _id: 'main' },
      { $setOnInsert: { ...DEFAULT_SITE_CONTENT, updatedAt: new Date().toISOString() } },
      { upsert: true }
    ),
    channelCol.updateOne(
      { _id: 'main' },
      { $setOnInsert: { ...DEFAULT_CHANNEL_SYNC, updatedAt: new Date().toISOString() } },
      { upsert: true }
    ),
    countersCol.updateOne(
      { _id: 'booking_seq' },
      { $setOnInsert: { seq: 1000 } },
      { upsert: true }
    ),
  ]);

  // Seed default packages if collection is empty
  const pkgCount = await db.collection('packages').estimatedDocumentCount();
  if (pkgCount === 0) {
    await db.collection('packages').insertMany(
      DEFAULT_PACKAGES.map((p) => ({
        ...p,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }))
    );
  }

  // Seed default gallery if collection is empty
  const galleryCount = await db.collection('gallery').estimatedDocumentCount();
  if (galleryCount === 0) {
    await db.collection('gallery').insertMany(
      DEFAULT_GALLERY.map((g) => ({
        ...g,
        createdAt: new Date().toISOString(),
      }))
    );
  }

  // Seed default FAQs if collection is empty
  const faqCount = await db.collection('faqs').estimatedDocumentCount();
  if (faqCount === 0) {
    await db.collection('faqs').insertMany(
      DEFAULT_FAQS.map((f) => ({
        ...f,
        createdAt: new Date().toISOString(),
      }))
    );
  }

  // Seed default admin account if missing
  const adminUsername = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'adminmandodari';
  const existingAdmin = await db.collection('admins').findOne({ username: adminUsername });
  if (!existingAdmin) {
    await db.collection('admins').insertOne({
      username: adminUsername,
      displayName: 'Villa Administrator',
      role: 'superadmin',
      passwordHash: hashPassword(adminPassword),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  // 3. Idempotent migration to 2-wing inventory model (wing_a + wing_b)
  await Promise.all([
    db.collection('packages').updateMany(
      { inventoryMode: { $exists: false }, slug: 'couple-retreat' },
      { $set: { inventoryMode: 'single_wing' } }
    ),
    db.collection('packages').updateMany(
      { inventoryMode: { $exists: false }, slug: { $ne: 'couple-retreat' } },
      { $set: { inventoryMode: 'entire_villa' } }
    ),
  ]);

  // Migrate any legacy resourceKey='villa' night locks to wing_a / wing_b
  const legacyLocks = await db.collection('night_locks').find({ resourceKey: 'villa' }).toArray();
  if (legacyLocks.length > 0) {
    const bookingDocs = await db
      .collection('bookings')
      .find({}, { projection: { _id: 1, packageSlug: 1, inventoryMode: 1 } })
      .toArray();
    const bookingModeById = new Map<string, 'entire_villa' | 'single_wing'>();
    for (const b of bookingDocs) {
      const mode =
        b.inventoryMode === 'single_wing' || b.packageSlug === 'couple-retreat'
          ? 'single_wing'
          : 'entire_villa';
      bookingModeById.set(String(b._id), mode);
    }

    for (const lock of legacyLocks) {
      const mode =
        lock.lockType === 'booking'
          ? bookingModeById.get(String(lock.refId)) ?? 'entire_villa'
          : 'entire_villa';
      const targetUnits = mode === 'single_wing' ? ['wing_a'] : ['wing_a', 'wing_b'];
      const { _id: legacyId, ...rest } = lock;
      await db.collection('night_locks').deleteOne({ _id: legacyId });
      for (const unit of targetUnits) {
        await db.collection('night_locks').updateOne(
          { resourceKey: unit, date: rest.date },
          { $setOnInsert: { ...rest, resourceKey: unit } },
          { upsert: true }
        );
      }
      if (lock.lockType === 'booking') {
        await db.collection('bookings').updateOne(
          { _id: lock.refId },
          { $set: { inventoryMode: mode, assignedUnits: targetUnits } }
        );
      }
    }
  }
}
