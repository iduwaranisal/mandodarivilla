import type { PublicSiteData } from '@/types/villa';

export const SITE_URL = 'https://www.mandodaritwinvilla.com';
export const SITE_NAME = 'Mandodari Twin Villa';

export const SEO_KEYWORDS: string[] = [
  'Mandodari Twin Villa',
  'Tangalle bed and breakfast',
  'boutique guesthouse Tangalle',
  'Goyambokka accommodation',
  'villa near Goyambokka Beach',
  'Tangalle beach guesthouse',
  'Tangalle pool suites',
  '2 suite villa Tangalle',
  'family stay Tangalle',
  'couple suite Tangalle',
  'Silent Beach Tangalle accommodation',
  'Red Beach Tangalle stay',
  'Tangalle holiday accommodation',
  'best stays in Tangalle Sri Lanka',
];

export function toAbsoluteUrl(pathOrUrl: string | undefined | null): string {
  if (!pathOrUrl) return `${SITE_URL}/images/booking/b01.jpg`;
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${normalized}`;
}

/**
 * Generates Schema.org @graph for Mandodari Twin Villa:
 * - WebSite (sets official Google Site Name: "Mandodari Twin Villa")
 * - BedAndBreakfast (reflects 2 separately bookable AC king suites with daily breakfast,
 *   housekeeping, on-site management, and minimum stay of 1 night)
 * - FAQPage (enables FAQ rich snippets from live MongoDB FAQs)
 * - BreadcrumbList
 */
export function buildHomeJsonLd(data: PublicSiteData) {
  const { settings, content, packages, faqs, gallery } = data;

  const sameAsLinks = [
    settings.facebookUrl,
    settings.bookingUrl,
    settings.airbnbUrl,
  ].filter((u): u is string => Boolean(u && u.startsWith('http')));

  const photoUrls = Array.from(
    new Set([
      toAbsoluteUrl(content.hero.backgroundImage),
      toAbsoluteUrl(content.chapters.chapter01.image),
      toAbsoluteUrl(content.chapters.chapter02.image),
      ...packages.map((p) => toAbsoluteUrl(p.image)),
      ...gallery.slice(0, 8).map((g) => toAbsoluteUrl(g.src)),
    ])
  );

  const numericRates = packages
    .map((p) => p.rate)
    .filter((r): r is number => typeof r === 'number' && r > 0);
  const minRate = numericRates.length > 0 ? Math.min(...numericRates) : 20000;
  const maxRate = numericRates.length > 0 ? Math.max(...numericRates) : 30000;

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: ['Mandodari Villa', 'Mandodari Twin Villa Tangalle'],
      description: settings.seoDescription,
      inLanguage: 'en',
      publisher: { '@id': `${SITE_URL}/#lodging` },
    },
    {
      '@type': 'BedAndBreakfast',
      '@id': `${SITE_URL}/#lodging`,
      identifier: 'mandodari-twin-villa-tangalle',
      name: SITE_NAME,
      alternateName: 'Mandodari Twin Villa Goyambokka Tangalle',
      url: SITE_URL,
      image: photoUrls,
      logo: toAbsoluteUrl(settings.logoUrl),
      description: settings.seoDescription,
      telephone: settings.phone,
      email: settings.email,
      priceRange: `${settings.currency} ${minRate.toLocaleString()} - ${settings.currency} ${maxRate.toLocaleString()}`,
      checkinTime: '14:00:00+05:30',
      checkoutTime: '11:00:00+05:30',
      numberOfRooms: 2,
      petsAllowed: false,
      knowsLanguage: ['en-US', 'si-LK'],
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Kadurupokuna Road, Goyambokka',
        addressLocality: 'Tangalle',
        addressRegion: 'Southern Province',
        postalCode: '82200',
        addressCountry: 'LK',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 6.0135,
        longitude: 80.7834,
      },
      hasMap: settings.mapsUrl,
      sameAs: sameAsLinks,
      amenityFeature: [
        { '@type': 'LocationFeatureSpecification', name: 'Outdoor Swimming Pool', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Free Breakfast', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Air Conditioning', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Free WiFi', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Private Bathrooms', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Kitchen Facilities', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Daily Housekeeping', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Daily On-Site Management', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Free Parking', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Beach Access', value: true },
      ],
      containsPlace: [
        {
          '@type': 'HotelRoom',
          name: 'Twin Suite Wing A',
          description:
            'Independently bookable ground-floor AC king canopy suite with private bathroom, kitchen, washer, patio, pool access, and free daily breakfast.',
          occupancy: {
            '@type': 'QuantitativeValue',
            value: 2,
            maxValue: 2,
          },
          numberOfBedrooms: 1,
          numberOfBathroomsTotal: 1,
          bed: [{ '@type': 'BedDetails', numberOfBeds: 1, typeOfBed: 'King' }],
        },
        {
          '@type': 'HotelRoom',
          name: 'Twin Suite Wing B',
          description:
            'Independently bookable ground-floor AC king canopy suite with private bathroom, kitchen, washer, patio, pool access, and free daily breakfast.',
          occupancy: {
            '@type': 'QuantitativeValue',
            value: 2,
            maxValue: 2,
          },
          numberOfBedrooms: 1,
          numberOfBathroomsTotal: 1,
          bed: [{ '@type': 'BedDetails', numberOfBeds: 1, typeOfBed: 'King' }],
        },
      ],
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${SITE_URL}/#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: SITE_NAME,
          item: SITE_URL,
        },
      ],
    },
  ];

  if (faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/#faq`,
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function buildBookingJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${SITE_URL}/booking#webpage`,
        url: `${SITE_URL}/booking`,
        name: `Book Direct | ${SITE_NAME}`,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#lodging` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Book Your Stay', item: `${SITE_URL}/booking` },
        ],
      },
    ],
  };
}
