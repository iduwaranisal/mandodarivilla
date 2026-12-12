export type VillaUnitKey = 'wing_a' | 'wing_b';

export type InventoryMode = 'entire_villa' | 'single_wing';

export type BlockScope = 'entire_villa' | 'wing_a' | 'wing_b';

export type ExternalChannel = 'booking_com' | 'airbnb';

export interface IcalFeedSyncStatus {
  lastAttemptAt?: string;
  lastSuccessAt?: string;
  eventsFound: number;
  nightsBlocked: number;
  conflicts: string[];
  lastError?: string;
}

export interface ChannelSyncConfig {
  bookingComIcalUrl: string;
  bookingComEnabled: boolean;
  airbnbIcalUrl: string;
  airbnbEnabled: boolean;
  autoSyncIntervalMinutes: number;
  exportToken: string;
  lastSyncAt?: string;
  status: {
    booking_com: IcalFeedSyncStatus;
    airbnb: IcalFeedSyncStatus;
  };
}

export type GalleryCategory = 'exterior' | 'pool' | 'interior' | 'bath';

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'checked_in'
  | 'checked_out'
  | 'cancelled';

export type BookingSource =
  | 'website'
  | 'manual'
  | 'whatsapp'
  | 'booking_com'
  | 'airbnb'
  | 'other';

export type PaymentStatus = 'unpaid' | 'partial' | 'paid';

export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'online' | 'other';

export type AmenityIconKey =
  | 'waves'
  | 'umbrella'
  | 'utensils'
  | 'sparkles'
  | 'wifi'
  | 'car'
  | 'sun'
  | 'shield'
  | 'coffee'
  | 'bed'
  | 'trees'
  | 'map-pin';

export interface SiteSettings {
  name: string;
  brandTitle: string;
  brandSubtitle: string;
  logoUrl: string;
  logoPublicId?: string;
  tagline: string;
  address: string;
  shortAddress: string;
  phone: string;
  displayPhone: string;
  email: string;
  whatsappNumber: string;
  whatsappUrl: string;
  facebookUrl: string;
  bookingUrl: string;
  airbnbUrl: string;
  mapsUrl: string;
  mapsEmbedQuery: string;
  checkInWindow: string;
  checkOutWindow: string;
  propertySize: string;
  paymentMethodsText: string;
  houseRulesText: string;
  currency: string;
  seoTitle: string;
  seoDescription: string;
  footerCopyright: string;
  footerBadges: string;
  minNights: number;
  maxNights: number;
  maxAdvanceDays: number;
  onlineBookingEnabled: boolean;
  defaultBookingStatus: 'pending' | 'confirmed';
}

export interface HeroStat {
  label: string;
  value: string;
}

export interface StoryChapter {
  number: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  imagePublicId?: string;
  badgeHighlight: string;
  badgeText: string;
}

export interface AmenityItem {
  id: string;
  icon: AmenityIconKey;
  title: string;
  desc: string;
}

export interface VillaHighlight {
  id: string;
  title: string;
  detail: string;
}

export interface BeachSpot {
  id: string;
  name: string;
  distance: string;
  image: string;
  imagePublicId?: string;
  note: string;
}

export interface DestinationSpot {
  id: string;
  name: string;
  distance: string;
  tag: string;
  note: string;
}

export interface LandmarkSpot {
  id: string;
  name: string;
  distance: string;
  type: string;
}

export interface SiteContent {
  hero: {
    eyebrow: string;
    headline: string;
    subtitle: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    backgroundImage: string;
    backgroundImagePublicId?: string;
    stats: HeroStat[];
  };
  chapters: {
    chapter01: StoryChapter;
    chapter02: StoryChapter;
    chapter03: {
      number: string;
      eyebrow: string;
      title: string;
      description: string;
      ctaLabel: string;
      ctaHref: string;
    };
  };
  amenitiesSection: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    items: AmenityItem[];
  };
  suitesSection: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    highlights: VillaHighlight[];
  };
  gallerySection: {
    eyebrow: string;
    heading: string;
    subtitle: string;
  };
  destinationsSection: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    items: DestinationSpot[];
  };
  beaches: BeachSpot[];
  locationSection: {
    eyebrow: string;
    heading: string;
    description: string;
    landmarks: LandmarkSpot[];
  };
  faqSection: {
    eyebrow: string;
    heading: string;
  };
  bookingPage: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    policyNote: string;
  };
}

export interface VillaPackageDoc {
  id: string;
  slug: string;
  name: string;
  badge: string;
  capacity: string;
  maxGuests: number;
  rate: number | null;
  rateLabel: string;
  image: string;
  imagePublicId?: string;
  shortDesc: string;
  description: string;
  tags: string[];
  inventoryMode: InventoryMode;
  active: boolean;
  sortOrder: number;
}

export interface SeasonalRateDoc {
  id: string;
  label: string;
  packageSlug: string; // 'all' or specific package slug
  startDate: string; // YYYY-MM-DD (inclusive)
  endDate: string; // YYYY-MM-DD (inclusive night)
  nightlyRate: number;
  active: boolean;
}

export interface GalleryPhotoDoc {
  id: string;
  src: string;
  publicId?: string;
  cat: GalleryCategory;
  caption: string;
  sortOrder: number;
  active: boolean;
}

export interface FaqItemDoc {
  id: string;
  q: string;
  a: string;
  sortOrder: number;
  active: boolean;
}

export interface NightPriceBreakdown {
  date: string;
  rate: number | null;
  label?: string;
}

export interface BookingDoc {
  id: string;
  reference: string;
  packageSlug: string;
  packageName: string;
  inventoryMode: InventoryMode;
  assignedUnits: VillaUnitKey[];
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  nights: number;
  lockedDates: string[]; // YYYY-MM-DD nights occupied
  adults: number;
  children: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestCountry: string;
  arrivalTime: string;
  specialRequests: string;
  adminNotes: string;
  nightlyRate: number | null;
  subtotal: number | null;
  discount: number;
  totalAmount: number | null;
  advancePaid: number;
  currency: string;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  status: BookingStatus;
  source: BookingSource;
  isOtaSynced?: boolean;
  externalUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DateBlockDoc {
  id: string;
  startDate: string; // YYYY-MM-DD (inclusive first blocked night)
  endDate: string; // YYYY-MM-DD (checkout / exclusive end, or inclusive? We store exclusive checkout-style endDate + lockedDates[])
  nights: number;
  lockedDates: string[];
  reason: string;
  blockType: 'maintenance' | 'owner_use' | 'ota_sync' | 'other';
  scope: BlockScope;
  assignedUnits: VillaUnitKey[];
  externalSource?: ExternalChannel;
  externalUid?: string;
  notes: string;
  createdAt: string;
}

export interface LockedDateInfo {
  date: string;
  resourceKey: VillaUnitKey;
  lockType: 'booking' | 'block';
  refId: string;
  label?: string;
  status?: BookingStatus;
  source?: BookingSource;
}

export interface UnitLocksMap {
  wing_a: string[];
  wing_b: string[];
}

export interface PublicSiteData {
  settings: SiteSettings;
  content: SiteContent;
  packages: VillaPackageDoc[];
  seasonalRates: SeasonalRateDoc[];
  gallery: GalleryPhotoDoc[];
  faqs: FaqItemDoc[];
}

export interface DashboardStats {
  totalBookings: number;
  activeBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  upcomingCheckIns: number;
  totalRevenue: number;
  collectedAmount: number;
  pendingBalance: number;
  occupancyNext30Days: number;
  blockedNightsNext30Days: number;
  bookedNightsNext30Days: number;
}
