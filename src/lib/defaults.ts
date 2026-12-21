import type {
  ChannelSyncConfig,
  FaqItemDoc,
  GalleryPhotoDoc,
  SiteContent,
  SiteSettings,
  VillaPackageDoc,
} from '@/types/villa';

export const DEFAULT_CHANNEL_SYNC: ChannelSyncConfig = {
  bookingComIcalUrl:
    'https://ical.booking.com/v1/export?t=2c76729c-5338-4829-92a9-7cb1b4d3e7c7',
  bookingComEnabled: true,
  airbnbIcalUrl:
    'https://www.airbnb.com/calendar/ical/t/82b67b3d8702488fa515fbc43a67008a.ics',
  airbnbEnabled: true,
  autoSyncIntervalMinutes: 180,
  exportToken: 'mtv_ical_9e4c7a2b8f1d6e3a5c0b9d4f',
  status: {
    booking_com: { eventsFound: 0, nightsBlocked: 0, conflicts: [] },
    airbnb: { eventsFound: 0, nightsBlocked: 0, conflicts: [] },
  },
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  name: 'Mandodari Twin Villa',
  brandTitle: 'MANDODARI',
  brandSubtitle: 'Twin Villa • Tangalle',
  logoUrl: '/images/logo.jpg',
  tagline: 'Goyambokka, Tangalle',
  address: 'Kadurupokuna Road, Goyambokka, Tangalle 82200, Sri Lanka',
  shortAddress: 'Goyambokka, Tangalle',
  phone: '+94 71 153 9315',
  displayPhone: '071 153 9315',
  email: 'mandodaritwinvilla@gmail.com',
  whatsappNumber: '+94711539315',
  whatsappUrl: 'https://api.whatsapp.com/send?phone=%2B94711539315',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61594344816504',
  bookingUrl: 'https://www.booking.com/hotel/lk/mandodari-twin-villa.html',
  airbnbUrl: 'https://www.airbnb.com/rooms/1788422185076750263',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Mandodari+Twin+Villa+Kadurupokuna+Road+Goyambokka+Tangalle',
  mapsEmbedQuery:
    'Mandodari+Twin+Villa,+Kadurupokuna+Road,+Goyambokka,+Tangalle+82200,+Sri+Lanka',
  checkInWindow: '2:00 PM to 11:30 PM',
  checkOutWindow: '10:00 AM to 11:00 AM',
  propertySize: '1,620 m²',
  paymentMethodsText: 'Visa, Mastercard & Cash',
  houseRulesText: 'No smoking • No pets • No parties',
  currency: 'LKR',
  seoTitle: 'Mandodari Twin Villa | 2-Suite Bed & Breakfast with Pool in Goyambokka, Tangalle',
  seoDescription:
    'Book Mandodari Twin Villa in Goyambokka, Tangalle — a 2-suite Bed & Breakfast guesthouse just 350m from Goyambokka Beach. Two separately bookable AC king suites with private bathrooms, pool, daily housekeeping, on-site management, and free breakfast.',
  footerCopyright: '© 2026 Mandodari Twin Villa, Goyambokka, Tangalle, Sri Lanka.',
  footerBadges: '',
  minNights: 1,
  maxNights: 30,
  maxAdvanceDays: 365,
  onlineBookingEnabled: true,
  defaultBookingStatus: 'pending',
};

export const DEFAULT_SITE_CONTENT: SiteContent = {
  hero: {
    eyebrow: 'Goyambokka, Tangalle',
    headline: 'Two Boutique King Suites with Pool Near Goyambokka Beach.',
    subtitle:
      'Two separately bookable AC king suites with private bathrooms, kitchens, swimming pool, daily housekeeping, on-site management, and free breakfast — just 350 m from the beach.',
    primaryCtaLabel: 'Check Dates & Reserve →',
    secondaryCtaLabel: 'View Suites & Rates',
    backgroundImage: '/images/booking/b01.jpg',
    stats: [
      { label: 'Location', value: 'Goyambokka, Tangalle' },
      { label: 'Accommodation', value: '2 Separately Bookable Suites' },
      { label: 'Minimum Stay', value: '1 Night • Free Breakfast' },
      { label: 'Suite Rates', value: 'From LKR 15,000 / Night' },
    ],
  },
  chapters: {
    chapter01: {
      number: '01',
      eyebrow: 'The Suites',
      title: 'Two Quiet Wings Around One Garden Patio.',
      description:
        'Built on one easy ground floor level, Mandodari Twin Villa offers two independently bookable AC king suites — each with its own entrance, private bathroom, kitchen, and washing machine opening onto a shaded patio.',
      ctaLabel: 'Book a Suite →',
      ctaHref: '/booking',
      image: '/images/cover.jpg',
      badgeHighlight: '1,620 m²',
      badgeText: 'Garden • 2 King Suites',
    },
    chapter02: {
      number: '02',
      eyebrow: 'Garden Pool',
      title: 'Sunny Afternoons & Calm Evening Swims.',
      description:
        'Walk straight from your patio to a clean, tiered swimming pool surrounded by sun loungers and palms. Open all year and lit softly after sunset for our staying guests.',
      ctaLabel: 'See Pool Photos →',
      ctaHref: '#gallery',
      image: '/images/new-jpg/IMG_4946.jpg',
      badgeHighlight: 'Garden Pool',
      badgeText: 'Open All Year',
    },
    chapter03: {
      number: '03',
      eyebrow: 'Nearby Beaches',
      title: "Minutes from Tangalle's Best Bays.",
      description:
        'Goyambokka Beach is a 350 m walk down Kadurupokuna Road. Red Beach is 600 m away, and Silent Beach is 1 km from the gate, with local cafes along the way.',
      ctaLabel: 'View Map & Distances →',
      ctaHref: '#location',
    },
  },
  amenitiesSection: {
    eyebrow: "What's Included",
    heading: 'Simple Comforts for Your Stay',
    subtitle: 'Everything you need for a relaxed coastal break in Tangalle.',
    items: [
      {
        id: 'am-pool',
        icon: 'waves',
        title: 'Garden Pool',
        desc: 'Tiered outdoor pool with waterfall, night lighting, and sun loungers.',
      },
      {
        id: 'am-beach',
        icon: 'umbrella',
        title: 'Walk to the Beach',
        desc: '350 m to Goyambokka Beach and 600 m to Red Beach.',
      },
      {
        id: 'am-kitchen',
        icon: 'utensils',
        title: '2 Kitchens & Breakfast',
        desc: 'Fridge, stove, kettle, toaster, tableware, and free morning breakfast.',
      },
      {
        id: 'am-suites',
        icon: 'sparkles',
        title: '2 AC King Suites',
        desc: 'Canopy king beds, mosquito nets, fans, iron, and 2 washing machines.',
      },
      {
        id: 'am-wifi',
        icon: 'wifi',
        title: 'Free WiFi & Desk',
        desc: 'Reliable WiFi, dedicated work desk, and bedside power sockets.',
      },
      {
        id: 'am-parking',
        icon: 'car',
        title: 'Parking & On-Site Staff',
        desc: 'Free gated parking, daily housekeeping, and on-site management.',
      },
    ],
  },
  suitesSection: {
    eyebrow: 'Rates & Stays',
    heading: 'Book One Suite or Both Wings',
    subtitle:
      'Two independent AC king suites can be booked separately by different guests on the same dates (from LKR 15,000/night), or together as both wings (LKR 25,000/night). Minimum stay: 1 night.',
    highlights: [
      {
        id: 'hl-1',
        title: 'Garden Pool',
        detail: 'Clean tiered pool with waterfall and night lights, open all year.',
      },
      {
        id: 'hl-2',
        title: 'Walk to the Beach',
        detail: '350 m to Goyambokka Beach, 600 m to Red Beach, 1 km to Silent Beach.',
      },
      {
        id: 'hl-3',
        title: 'Daily Housekeeping',
        detail: 'Daily on-site management, housekeeping included, and private bathrooms.',
      },
      {
        id: 'hl-4',
        title: 'Breakfast & Parking',
        detail: 'Free daily breakfast, free WiFi, and gated parking inside the property.',
      },
    ],
  },
  gallerySection: {
    eyebrow: 'Photo Gallery',
    heading: 'Inside the Villa',
    subtitle: 'Real photos of the pool, rooms, kitchens, and garden. Tap any photo to enlarge.',
  },
  destinationsSection: {
    eyebrow: 'Explore Tangalle',
    heading: 'Famous Spots Around the Villa',
    subtitle:
      "From sea turtle beaches to ancient rock temples, southern Sri Lanka's highlights are all close by.",
    items: [
      {
        id: 'dest-1',
        name: 'Red Beach',
        distance: '600 m walk',
        tag: 'Beach',
        note: 'Dramatic red cliffs and turquoise surf, ideal for sunset walks.',
      },
      {
        id: 'dest-2',
        name: 'Tangalle Lagoon',
        distance: '1.5 km away',
        tag: 'Kayaking',
        note: 'Calm mangrove waters for morning paddling and birdwatching.',
      },
      {
        id: 'dest-3',
        name: 'Rekawa Turtle Watch',
        distance: '12 km • 20 min',
        tag: 'Wildlife',
        note: 'See wild sea turtles nesting under the stars along Rekawa Beach.',
      },
      {
        id: 'dest-4',
        name: 'Hummanaya Blowhole',
        distance: '14 km • 25 min',
        tag: 'Nature',
        note: "Sri Lanka's famous natural ocean blowhole shooting water high into the air.",
      },
      {
        id: 'dest-5',
        name: 'Mulkirigala Rock Temple',
        distance: '20 km • 30 min',
        tag: 'Heritage',
        note: 'Ancient cliffside cave temples with murals and sweeping jungle views.',
      },
      {
        id: 'dest-6',
        name: 'Kalametiya Bird Sanctuary',
        distance: '22 km • 35 min',
        tag: 'Safari',
        note: 'Peaceful boat rides through coastal lagoons rich with tropical birds.',
      },
    ],
  },
  beaches: [
    {
      id: 'beach-1',
      name: 'Goyambokka Beach',
      distance: '350 m walk',
      image: '/images/beaches/Luxury-hotels-on-Goyambokka-Beach.jpg',
      note: 'Calm golden bay with soft sand and beachside cafes.',
    },
    {
      id: 'beach-2',
      name: 'Silent Beach',
      distance: '1 km away',
      image: '/images/beaches/silent-beach-tangalle-sri-lanka.jpg',
      note: 'Wide palm lined cove great for morning walks and quiet swims.',
    },
  ],
  locationSection: {
    eyebrow: 'Location & Nearby Beaches',
    heading: 'Kadurupokuna Road, Goyambokka, Tangalle',
    description:
      'Tucked along Kadurupokuna Road in Tangalle, just a short walk to golden bays and local cafes.',
    landmarks: [
      { id: 'lm-1', name: 'Goyambokka Beach', distance: '350 m', type: 'Beach' },
      { id: 'lm-2', name: 'Siharas Tangalle Cafe', distance: '350 m', type: 'Dining' },
      { id: 'lm-3', name: 'Red Beach', distance: '600 m', type: 'Beach' },
      { id: 'lm-4', name: 'Redbeach Cafe', distance: '750 m', type: 'Dining' },
      { id: 'lm-5', name: 'Chanika Restaurant', distance: '800 m', type: 'Dining' },
      { id: 'lm-6', name: 'Silent Beach & Tangalle', distance: '1.0 km', type: 'Beach' },
      { id: 'lm-7', name: 'Marakkalagoda Beach', distance: '1.1 km', type: 'Beach' },
      { id: 'lm-8', name: 'Beliatta Train Station', distance: '8.0 km', type: 'Transit' },
    ],
  },
  faqSection: {
    eyebrow: 'Common Questions',
    heading: 'Quick Answers',
  },
  bookingPage: {
    eyebrow: 'Live Availability & Instant Booking',
    heading: 'Reserve Your Stay',
    subtitle:
      'Live calendar synced directly with both Suite Wing A and Suite Wing B. Book an individual suite separately or reserve both wings together — minimum stay 1 night.',
    policyNote:
      'Includes free daily breakfast, pool access, daily housekeeping, on-site management, high-speed WiFi, and gated parking. Minimum stay: 1 night.',
  },
};

export const DEFAULT_PACKAGES: Omit<VillaPackageDoc, 'id'>[] = [
  {
    slug: 'entire-twin-villa',
    name: 'Both Twin Suites',
    badge: '2 Suites • Up to 4 Guests',
    capacity: 'Up to 4 Adults',
    maxGuests: 4,
    rate: 25000,
    rateLabel: 'LKR 25,000 / night',
    image: '/images/new-jpg/IMG_4980.jpg',
    shortDesc: '2 King AC Suites • 2 Private Bathrooms • 2 Kitchens • Free Breakfast',
    description:
      'Reserve both ground-floor suites together for families or friends: two AC king bedrooms, two private bathrooms, two kitchens, two washing machines, garden patio, and pool access.',
    tags: ['2 King Suites', 'Pool Access', 'Free Breakfast', '2 Kitchens'],
    inventoryMode: 'entire_villa',
    active: true,
    sortOrder: 1,
  },
  {
    slug: 'couple-retreat',
    name: 'Twin Suite Wing',
    badge: '1 Suite • 1 or 2 Guests',
    capacity: '1 or 2 Guests',
    maxGuests: 2,
    rate: 15000,
    rateLabel: 'LKR 15,000 / night',
    image: '/images/new-jpg/IMG_4958.jpg',
    shortDesc: '1 King Canopy Suite • Private Bath & Kitchen • Pool Access • Free Breakfast',
    description:
      'An independently bookable ground-floor suite just 350 m from Goyambokka Beach. Includes a king canopy bed, AC, private entrance, private bathroom, kitchen, pool access, daily housekeeping, and breakfast.',
    tags: ['King Canopy Bed', 'Private Entrance', 'Pool Access', 'Free Breakfast'],
    inventoryMode: 'single_wing',
    active: true,
    sortOrder: 2,
  },
];

export const DEFAULT_GALLERY: Omit<GalleryPhotoDoc, 'id'>[] = [
  { src: '/images/new-jpg/IMG_4973.jpg', cat: 'exterior', caption: 'Garden walkway leading to the pool', sortOrder: 1, active: true },
  { src: '/images/new-jpg/IMG_4950.jpg', cat: 'exterior', caption: 'Shaded front veranda', sortOrder: 2, active: true },
  { src: '/images/new-jpg/IMG_4945.jpg', cat: 'exterior', caption: 'Patio seating under the red umbrella', sortOrder: 3, active: true },
  { src: '/images/new-jpg/IMG_4941.jpg', cat: 'exterior', caption: 'Outdoor dining table on the lawn', sortOrder: 4, active: true },
  { src: '/images/new-jpg/IMG_4948.jpg', cat: 'exterior', caption: 'Private gate and stone path', sortOrder: 5, active: true },
  { src: '/images/new-jpg/IMG_4951.jpg', cat: 'exterior', caption: 'Lush green lawn and garden loungers', sortOrder: 6, active: true },
  { src: '/images/new-jpg/IMG_4952.jpg', cat: 'exterior', caption: 'View from the veranda across the pool', sortOrder: 7, active: true },
  { src: '/images/new-jpg/IMG_4977.jpg', cat: 'exterior', caption: 'Shaded wooden picnic table in the garden', sortOrder: 8, active: true },
  { src: '/images/booking/b04.jpg', cat: 'exterior', caption: 'Warm evening lights on the stone terrace', sortOrder: 9, active: true },
  { src: '/images/booking/b06.jpg', cat: 'exterior', caption: 'Illuminated villa facade at dusk', sortOrder: 10, active: true },
  { src: '/images/fb/f01.jpg', cat: 'exterior', caption: 'Morning breakfast in the garden', sortOrder: 11, active: true },
  { src: '/images/new-jpg/IMG_4940.jpg', cat: 'pool', caption: 'Pool waterfall and tropical plants', sortOrder: 12, active: true },
  { src: '/images/new-jpg/IMG_4942.jpg', cat: 'pool', caption: 'Curved pool steps and loungers', sortOrder: 13, active: true },
  { src: '/images/new-jpg/IMG_4944.jpg', cat: 'pool', caption: 'Poolside corner with elephant ear palms', sortOrder: 14, active: true },
  { src: '/images/new-jpg/IMG_4975.jpg', cat: 'pool', caption: 'Clear blue pool water and cascade', sortOrder: 15, active: true },
  { src: '/images/new-jpg/IMG_4976.jpg', cat: 'pool', caption: 'White sunbed in the afternoon sun', sortOrder: 16, active: true },
  { src: '/images/new-jpg/IMG_4978.jpg', cat: 'pool', caption: 'Sun loungers on the pool deck', sortOrder: 17, active: true },
  { src: '/images/new-jpg/IMG_4981.jpg', cat: 'pool', caption: 'Private pool facing both villa wings', sortOrder: 18, active: true },
  { src: '/images/new-jpg/IMG_4982.jpg', cat: 'pool', caption: 'Waterfall feature by the patio', sortOrder: 19, active: true },
  { src: '/images/fb/f02.jpg', cat: 'pool', caption: 'Calm morning reflections on the pool', sortOrder: 20, active: true },
  { src: '/images/fb/f03.jpg', cat: 'pool', caption: 'Curved pool edge and garden wall', sortOrder: 21, active: true },
  { src: '/images/new-jpg/IMG_4969.jpg', cat: 'interior', caption: 'King bedroom with mosquito net', sortOrder: 22, active: true },
  { src: '/images/new-jpg/IMG_4960.jpg', cat: 'interior', caption: 'Second king suite with warm lighting', sortOrder: 23, active: true },
  { src: '/images/new-jpg/IMG_4962.jpg', cat: 'interior', caption: 'Fresh linens and woven jute rug', sortOrder: 24, active: true },
  { src: '/images/new-jpg/IMG_4956.jpg', cat: 'interior', caption: 'Kitchen counter, bar stools, and washer', sortOrder: 25, active: true },
  { src: '/images/new-jpg/IMG_4971.jpg', cat: 'interior', caption: 'Dining nook with woven pendant lamps', sortOrder: 26, active: true },
  { src: '/images/new-jpg/IMG_4964.jpg', cat: 'interior', caption: 'Equipped kitchenette and tableware', sortOrder: 27, active: true },
  { src: '/images/new-jpg/IMG_4954.jpg', cat: 'interior', caption: 'Warm wood counter and gas stove', sortOrder: 28, active: true },
  { src: '/images/new-jpg/IMG_4955.jpg', cat: 'interior', caption: 'Clay water filter and floral corner', sortOrder: 29, active: true },
  { src: '/images/new-jpg/IMG_4959.jpg', cat: 'interior', caption: 'Rattan seating corner', sortOrder: 30, active: true },
  { src: '/images/new-jpg/IMG_4970.jpg', cat: 'interior', caption: 'Handcrafted brass bedside lamp', sortOrder: 31, active: true },
  { src: '/images/new-jpg/IMG_4965.jpg', cat: 'bath', caption: 'Teak wood vanity and mirror', sortOrder: 32, active: true },
  { src: '/images/new-jpg/IMG_4968.jpg', cat: 'bath', caption: 'Rain shower with bamboo window blind', sortOrder: 33, active: true },
  { src: '/images/new-jpg/IMG_4979.jpg', cat: 'bath', caption: 'Outdoor poolside shower', sortOrder: 34, active: true },
];

export const DEFAULT_FAQS: Omit<FaqItemDoc, 'id'>[] = [
  {
    q: 'Can the two suites be booked separately by different guests?',
    a: 'Yes. Mandodari Twin Villa has two independently bookable AC king suites (each with its own entrance, private bathroom, kitchen, and washer). Two unrelated parties can stay at the same time from LKR 15,000 per suite, or book both suites together for LKR 25,000 per night.',
    sortOrder: 1,
    active: true,
  },
  {
    q: 'What is the minimum stay, and are housekeeping & breakfast included?',
    a: 'The minimum stay is just 1 night. Free daily breakfast, daily housekeeping, on-site management, high-speed WiFi, pool access, and gated parking are all included.',
    sortOrder: 2,
    active: true,
  },
  {
    q: 'How far are the beaches?',
    a: 'Goyambokka Beach is 350 m away, Red Beach is 600 m away, and Silent Beach is 1 km away.',
    sortOrder: 3,
    active: true,
  },
  {
    q: 'What are check in and check out times?',
    a: 'Check in is from 2:00 PM to 11:30 PM. Check out is from 10:00 AM to 11:00 AM.',
    sortOrder: 4,
    active: true,
  },
  {
    q: 'Are children, pets, or parties allowed?',
    a: 'Children of all ages are welcome. To keep the property peaceful, pets, smoking indoors, and parties are not allowed.',
    sortOrder: 5,
    active: true,
  },
  {
    q: 'How can I book and pay?',
    a: 'Reserve directly on our live Booking page for instant date locking, message us on WhatsApp (+94 71 153 9315), or book on Booking.com. We accept Visa, Mastercard, bank transfer, and cash.',
    sortOrder: 6,
    active: true,
  },
  {
    q: 'Is parking available?',
    a: 'Yes, free gated parking is available inside the property.',
    sortOrder: 7,
    active: true,
  },
];
