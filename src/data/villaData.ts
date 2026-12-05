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

export const VILLA_INFO = {
  name: 'Mandodari Twin Villa',
  tagline: 'Coastal Serenity in Goyambokka, Tangalle',
  address: 'Kadurupokuna Road, Goyambokka, Tangalle 82200, Sri Lanka',
  shortAddress: 'Goyambokka, Tangalle 82200',
  phone: '+94 71 153 9315',
  displayPhone: '071 153 9315',
  email: 'mandodaritwinvilla@gamail.com',
  whatsappUrl: 'https://api.whatsapp.com/send?phone=%2B94711539315',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61594344816504',
  bookingUrl: 'https://www.booking.com/hotel/lk/mandodari-twin-villa.html',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Mandodari+Twin+Villa+Kadurupokuna+Road+Goyambokka+Tangalle',
  mapsEmbedQuery: 'Mandodari+Twin+Villa,+Kadurupokuna+Road,+Goyambokka,+Tangalle+82200,+Sri+Lanka',
  checkInWindow: '2:00 PM – 11:30 PM (14:00 – 23:30)',
  checkOutWindow: '10:00 AM – 11:00 AM (10:00 – 11:00)',
  propertySize: '1,620 m²',
};

export const VILLA_PACKAGES: VillaPackage[] = [
  {
    id: 'entire-twin-villa',
    name: 'Villa with Private Pool',
    badge: 'Entire Ground-Floor Villa • Up to 4 Guests',
    capacity: 'Up to 4 Adults',
    maxGuests: 4,
    rate: 30000,
    rateLabel: 'LKR 30,000 / night',
    image: '/images/booking/b01.jpg',
    shortDesc: '2 King A/C Bedrooms • 2 Bathrooms • 2 Kitchens • Free Breakfast',
    description:
      'Exclusive 1,620 m² ground-floor twin villa featuring two separate air-conditioned king bedrooms, two private bathrooms, a living & dining room, two equipped kitchens, two washing machines, a garden-view terrace, and a private outdoor swimming pool.',
    tags: ['2 King Beds', 'Private Pool', 'Free Breakfast', '2 Kitchens & Washers'],
  },
  {
    id: 'couple-retreat',
    name: 'Private Twin-Wing Retreat',
    badge: 'Couples & Small Families • 1–2 Guests',
    capacity: '1–2 Guests',
    maxGuests: 2,
    rate: null,
    rateLabel: 'Custom Direct Rate',
    image: '/images/booking/b03.jpg',
    shortDesc: '1 King Canopy Suite • Full Pool & Garden Access • Free Breakfast',
    description:
      'Ideal for couples seeking complete privacy just steps from Goyambokka and Red Beach. Enjoy a king four-poster bed with mosquito net, A/C, private entrance, pool terrace, and complimentary breakfast.',
    tags: ['King Canopy Bed', 'Private Entrance', 'Pool Terrace', 'Beach Access'],
  },
];

export const VILLA_HIGHLIGHTS = [
  {
    title: 'Year-Round Private Pool',
    detail: 'Tiered outdoor swimming pool lit up for tranquil evening dips, open all year for all ages.',
  },
  {
    title: 'Steps to Goyambokka & Red Beach',
    detail: 'Only 350m–650m from Goyambokka Beach, 600m from Red Beach, and 1 km from Silent Beach.',
  },
  {
    title: '2 Equipped Kitchens & Laundry',
    detail: 'Refrigerator, toaster, electric kettle, full kitchenware, dining area, and 2 washing machines.',
  },
  {
    title: 'Complimentary Breakfast & Wi-Fi',
    detail: 'Direct bookings include free breakfast, free Wi-Fi, and free on-site private parking.',
  },
];

export const NEARBY_LANDMARKS = [
  { name: 'Goyambokka Beach', distance: '350 m – 650 m', type: 'Beach' },
  { name: 'Siharas Tangalle Cafe', distance: '350 m', type: 'Dining' },
  { name: 'Red Beach', distance: '600 m', type: 'Beach' },
  { name: 'Redbeach Cafe & Restaurant', distance: '750 m', type: 'Dining' },
  { name: 'Chanika Restaurant', distance: '800 m', type: 'Dining' },
  { name: 'Silent Beach & Tangalle Town', distance: '1.0 km', type: 'Town & Beach' },
  { name: 'Marakkalagoda Beach', distance: '1.1 km', type: 'Beach' },
  { name: 'Beliatta Train Station', distance: '8.0 km', type: 'Transit' },
  { name: 'Maha Wewa Lake', distance: '12 km', type: 'Nature' },
  { name: 'Mattala Rajapaksa Int. Airport', distance: '58 km', type: 'Airport' },
];

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  { src: '/images/booking/b01.jpg', cat: 'exterior', caption: 'Symmetrical Twin Villa Exterior, Manicured Lawn & Terracotta Steps' },
  { src: '/images/cover.jpg', cat: 'exterior', caption: 'Mandodari Twin Villa Coastal Facade & Covered Patio' },
  { src: '/images/fb/f02.jpg', cat: 'pool', caption: 'Private Outdoor Swimming Pool & Sun Loungers' },
  { src: '/images/booking/b06.jpg', cat: 'pool', caption: 'Illuminated Villa & Poolside Sanctuary at Dusk' },
  { src: '/images/booking/b03.jpg', cat: 'interior', caption: 'King Canopy Bedroom with Crisp Linens & Mosquito Net' },
  { src: '/images/fb/f03.jpg', cat: 'interior', caption: 'Air-Conditioned Master Suite with Warm Coastal Finishes' },
  { src: '/images/booking/b04.jpg', cat: 'interior', caption: 'Bright Living & Dining Area with Garden Views' },
  { src: '/images/booking/b05.jpg', cat: 'interior', caption: 'Warm Wood Kitchen Counter & Bar Seating' },
  { src: '/images/booking/b07.jpg', cat: 'bath', caption: 'Private Modern Bathroom with Shower & Toiletries' },
  { src: '/images/booking/b08.jpg', cat: 'bath', caption: 'Natural Wood Vanity Sink & Polished Plaster Mirror' },
  { src: '/images/fb/f01.jpg', cat: 'exterior', caption: 'Happy International Guests Enjoying Their Tangalle Holiday' },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    q: 'What is included in the LKR 30,000 nightly rate?',
    a: 'Our direct rate of LKR 30,000 per night for up to 4 guests covers the entire 1,620 m² ground-floor villa: 2 air-conditioned king bedrooms, 2 private bathrooms, 2 fully equipped kitchens, 2 washing machines, free Wi-Fi, private pool access, and complimentary breakfast.',
  },
  {
    q: 'How close is Mandodari Twin Villa to the beaches?',
    a: 'We are located on Kadurupokuna Road in Goyambokka—just 350m–650m from Goyambokka Beach, 600m from Red Beach, and 1 km from both Silent Beach and Tangalle Town.',
  },
  {
    q: 'What are the check-in and check-out times?',
    a: 'Check-in is from 2:00 PM to 11:30 PM (please let us know your arrival time in advance), and check-out is from 10:00 AM to 11:00 AM.',
  },
  {
    q: 'Are children, pets, or parties allowed at the villa?',
    a: 'Children of all ages are warmly welcome (guests 18+ are charged as adults; cribs are subject to availability). To preserve a peaceful coastal atmosphere, pets and parties/events are not permitted, and rooms are non-smoking.',
  },
  {
    q: 'What payment methods are accepted and how do I book?',
    a: 'You can reserve directly via WhatsApp (+94 71 153 9315), Facebook Messenger, or Booking.com. The property accepts Visa, Mastercard, and Cash.',
  },
  {
    q: 'Is parking available on site?',
    a: 'Yes, free private parking is available on site with no prior reservation required.',
  },
];
