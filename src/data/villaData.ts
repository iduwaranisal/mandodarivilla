export interface VillaPackage {
  id: string;
  name: string;
  badge: string;
  capacity: string;
  maxGuests: number;
  rate: number | null;
  rateLabel: string;
  image: string;
  shortDesc: string;
  description: string;
  tags: string[];
}

export interface GalleryPhoto {
  src: string;
  cat: 'exterior' | 'pool' | 'interior' | 'bath';
  caption: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface BeachSpot {
  name: string;
  distance: string;
  image: string;
  note: string;
}

export interface DestinationSpot {
  name: string;
  distance: string;
  tag: string;
  note: string;
}

export const VILLA_INFO = {
  name: 'Mandodari Twin Villa',
  tagline: 'Goyambokka, Tangalle',
  address: 'Kadurupokuna Road, Goyambokka, Tangalle 82200, Sri Lanka',
  shortAddress: 'Goyambokka, Tangalle',
  phone: '+94 71 153 9315',
  displayPhone: '071 153 9315',
  email: 'mandodaritwinvilla@gmail.com',
  whatsappUrl: 'https://api.whatsapp.com/send?phone=%2B94711539315',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61594344816504',
  bookingUrl: 'https://www.booking.com/hotel/lk/mandodari-twin-villa.html',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Mandodari+Twin+Villa+Kadurupokuna+Road+Goyambokka+Tangalle',
  mapsEmbedQuery: 'Mandodari+Twin+Villa,+Kadurupokuna+Road,+Goyambokka,+Tangalle+82200,+Sri+Lanka',
  checkInWindow: '2:00 PM to 11:30 PM',
  checkOutWindow: '10:00 AM to 11:00 AM',
  propertySize: '1,620 m²',
};

export const VILLA_PACKAGES: VillaPackage[] = [
  {
    id: 'entire-twin-villa',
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
  },
  {
    id: 'couple-retreat',
    name: 'Private Twin Wing',
    badge: 'Couples • 1 or 2 Guests',
    capacity: '1 or 2 Guests',
    maxGuests: 2,
    rate: null,
    rateLabel: 'Direct Couple Rate',
    image: '/images/new-jpg/IMG_4958.jpg',
    shortDesc: '1 King Canopy Suite • Pool & Garden Access • Free Breakfast',
    description:
      'A quiet private wing for couples, just a short walk from Goyambokka Beach. Includes a king canopy bed, AC, private entrance, pool access, and breakfast.',
    tags: ['King Canopy Bed', 'Private Entrance', 'Pool Access', 'Free Breakfast'],
  },
];

export const VILLA_HIGHLIGHTS = [
  {
    title: 'Private Pool',
    detail: 'Clean tiered pool with waterfall and night lights, open all year.',
  },
  {
    title: 'Walk to the Beach',
    detail: '350 m to Goyambokka Beach, 600 m to Red Beach, 1 km to Silent Beach.',
  },
  {
    title: '2 Kitchens & Washers',
    detail: 'Fridge, stove, kettle, toaster, tableware, and two washing machines.',
  },
  {
    title: 'Breakfast & Parking',
    detail: 'Free breakfast, free WiFi, and private parking inside the gate.',
  },
];

export const NEARBY_BEACHES: BeachSpot[] = [
  {
    name: 'Goyambokka Beach',
    distance: '350 m walk',
    image: '/images/beaches/Luxury-hotels-on-Goyambokka-Beach.jpg',
    note: 'Calm golden bay with soft sand and beachside cafes.',
  },
  {
    name: 'Silent Beach',
    distance: '1 km away',
    image: '/images/beaches/silent-beach-tangalle-sri-lanka.jpg',
    note: 'Wide palm lined cove great for morning walks and quiet swims.',
  },
];

export const FAMOUS_DESTINATIONS: DestinationSpot[] = [
  {
    name: 'Red Beach',
    distance: '600 m walk',
    tag: 'Beach',
    note: 'Dramatic red cliffs and turquoise surf, ideal for sunset walks.',
  },
  {
    name: 'Tangalle Lagoon',
    distance: '1.5 km away',
    tag: 'Kayaking',
    note: 'Calm mangrove waters for morning paddling and birdwatching.',
  },
  {
    name: 'Rekawa Turtle Watch',
    distance: '12 km • 20 min',
    tag: 'Wildlife',
    note: 'See wild sea turtles nesting under the stars along Rekawa Beach.',
  },
  {
    name: 'Hummanaya Blowhole',
    distance: '14 km • 25 min',
    tag: 'Nature',
    note: 'Sri Lanka’s famous natural ocean blowhole shooting water high into the air.',
  },
  {
    name: 'Mulkirigala Rock Temple',
    distance: '20 km • 30 min',
    tag: 'Heritage',
    note: 'Ancient cliffside cave temples with murals and sweeping jungle views.',
  },
  {
    name: 'Kalametiya Bird Sanctuary',
    distance: '22 km • 35 min',
    tag: 'Safari',
    note: 'Peaceful boat rides through coastal lagoons rich with tropical birds.',
  },
];

export const NEARBY_LANDMARKS = [
  { name: 'Goyambokka Beach', distance: '350 m', type: 'Beach' },
  { name: 'Siharas Tangalle Cafe', distance: '350 m', type: 'Dining' },
  { name: 'Red Beach', distance: '600 m', type: 'Beach' },
  { name: 'Redbeach Cafe', distance: '750 m', type: 'Dining' },
  { name: 'Chanika Restaurant', distance: '800 m', type: 'Dining' },
  { name: 'Silent Beach & Tangalle', distance: '1.0 km', type: 'Beach' },
  { name: 'Marakkalagoda Beach', distance: '1.1 km', type: 'Beach' },
  { name: 'Beliatta Train Station', distance: '8.0 km', type: 'Transit' },
];

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  { src: '/images/new-jpg/IMG_4973.jpg', cat: 'exterior', caption: 'Garden walkway leading to the pool' },
  { src: '/images/new-jpg/IMG_4950.jpg', cat: 'exterior', caption: 'Shaded front veranda' },
  { src: '/images/new-jpg/IMG_4945.jpg', cat: 'exterior', caption: 'Patio seating under the red umbrella' },
  { src: '/images/new-jpg/IMG_4941.jpg', cat: 'exterior', caption: 'Outdoor dining table on the lawn' },
  { src: '/images/new-jpg/IMG_4948.jpg', cat: 'exterior', caption: 'Private gate and stone path' },
  { src: '/images/new-jpg/IMG_4951.jpg', cat: 'exterior', caption: 'Lush green lawn and garden loungers' },
  { src: '/images/new-jpg/IMG_4952.jpg', cat: 'exterior', caption: 'View from the veranda across the pool' },
  { src: '/images/new-jpg/IMG_4977.jpg', cat: 'exterior', caption: 'Shaded wooden picnic table in the garden' },
  { src: '/images/booking/b04.jpg', cat: 'exterior', caption: 'Warm evening lights on the stone terrace' },
  { src: '/images/booking/b06.jpg', cat: 'exterior', caption: 'Illuminated villa facade at dusk' },
  { src: '/images/fb/f01.jpg', cat: 'exterior', caption: 'Morning breakfast in the garden' },
  { src: '/images/new-jpg/IMG_4940.jpg', cat: 'pool', caption: 'Pool waterfall and tropical plants' },
  { src: '/images/new-jpg/IMG_4942.jpg', cat: 'pool', caption: 'Curved pool steps and loungers' },
  { src: '/images/new-jpg/IMG_4944.jpg', cat: 'pool', caption: 'Poolside corner with elephant ear palms' },
  { src: '/images/new-jpg/IMG_4975.jpg', cat: 'pool', caption: 'Clear blue pool water and cascade' },
  { src: '/images/new-jpg/IMG_4976.jpg', cat: 'pool', caption: 'White sunbed in the afternoon sun' },
  { src: '/images/new-jpg/IMG_4978.jpg', cat: 'pool', caption: 'Sun loungers on the pool deck' },
  { src: '/images/new-jpg/IMG_4981.jpg', cat: 'pool', caption: 'Private pool facing both villa wings' },
  { src: '/images/new-jpg/IMG_4982.jpg', cat: 'pool', caption: 'Waterfall feature by the patio' },
  { src: '/images/fb/f02.jpg', cat: 'pool', caption: 'Calm morning reflections on the pool' },
  { src: '/images/fb/f03.jpg', cat: 'pool', caption: 'Curved pool edge and garden wall' },
  { src: '/images/new-jpg/IMG_4969.jpg', cat: 'interior', caption: 'King bedroom with mosquito net' },
  { src: '/images/new-jpg/IMG_4960.jpg', cat: 'interior', caption: 'Second king suite with warm lighting' },
  { src: '/images/new-jpg/IMG_4962.jpg', cat: 'interior', caption: 'Fresh linens and woven jute rug' },
  { src: '/images/new-jpg/IMG_4956.jpg', cat: 'interior', caption: 'Kitchen counter, bar stools, and washer' },
  { src: '/images/new-jpg/IMG_4971.jpg', cat: 'interior', caption: 'Dining nook with woven pendant lamps' },
  { src: '/images/new-jpg/IMG_4964.jpg', cat: 'interior', caption: 'Equipped kitchenette and tableware' },
  { src: '/images/new-jpg/IMG_4954.jpg', cat: 'interior', caption: 'Warm wood counter and gas stove' },
  { src: '/images/new-jpg/IMG_4955.jpg', cat: 'interior', caption: 'Clay water filter and floral corner' },
  { src: '/images/new-jpg/IMG_4959.jpg', cat: 'interior', caption: 'Rattan seating corner' },
  { src: '/images/new-jpg/IMG_4970.jpg', cat: 'interior', caption: 'Handcrafted brass bedside lamp' },
  { src: '/images/new-jpg/IMG_4965.jpg', cat: 'bath', caption: 'Teak wood vanity and mirror' },
  { src: '/images/new-jpg/IMG_4968.jpg', cat: 'bath', caption: 'Rain shower with bamboo window blind' },
  { src: '/images/new-jpg/IMG_4979.jpg', cat: 'bath', caption: 'Outdoor poolside shower' },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    q: 'What is included in LKR 25,000 per night?',
    a: 'Both AC king suites for up to 4 guests: 2 private bathrooms, 2 kitchens, 2 washing machines, free WiFi, pool access, daily housekeeping, parking, and free breakfast.',
  },
  {
    q: 'How far are the beaches?',
    a: 'Goyambokka Beach is 350 m away, Red Beach is 600 m away, and Silent Beach is 1 km away.',
  },
  {
    q: 'What are check in and check out times?',
    a: 'Check in is from 2:00 PM to 11:30 PM. Check out is from 10:00 AM to 11:00 AM.',
  },
  {
    q: 'Are children, pets, or parties allowed?',
    a: 'Children of all ages are welcome. To keep the villa peaceful, pets, smoking indoors, and parties are not allowed.',
  },
  {
    q: 'How can I book and pay?',
    a: 'Message us on WhatsApp (+94 71 153 9315) or book on Booking.com. We accept Visa, Mastercard, and cash.',
  },
  {
    q: 'Is parking available?',
    a: 'Yes, free private parking is available inside the property.',
  },
];
