import type { PublicSiteData } from '@/types/villa';

export const SITE_URL = 'https://www.mandodaritwinvilla.com';
export const SITE_NAME = 'Mandodari Twin Villa';

export const SEO_KEYWORDS: string[] = [
  'Mandodari Twin Villa',
  'Tangalle villa',
  'private pool villa Tangalle',
  'villa in Tangalle',
  'Goyambokka villa',
  'villa near Goyambokka Beach',
  'Tangalle beach villa',
  'private pool villa Sri Lanka',
  '2 bedroom villa Tangalle',
  'family villa Tangalle',
  'couple villa Tangalle',
  'Silent Beach Tangalle villa',
  'Red Beach Tangalle villa',
  'Tangalle holiday villa',
  'best villas in Tangalle Sri Lanka',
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
 * Generates a rich Schema.org @graph for Google Search:
 * - WebSite (establishes official Google Site Name: "Mandodari Twin Villa")
 * - LodgingBusiness / VacationRental (Local Tangalle Hospitality SEO + Offers + Geo + Amenities + sameAs)
 * - FAQPage (enables expandable FAQ rich snippets in Google Search)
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
      ...gallery.slice(0, 6).map((g) => toAbsoluteUrl(g.src)),
    ])
  );

  const numericRates = packages
    .map((p) => p.rate)
    .filter((r): r is number => typeof r === 'number' && r > 0);
  const minRate = numericRates.length > 0 ? Math.min(...numericRates) : 20000;
  const maxRate = numericRates.length > 0 ? Math.max(...numericRates) : 30000;

  const offers = packages.map((pkg) => ({
    '@type': 'Offer',
    name: pkg.name,
    description: pkg.shortDesc || pkg.description,
    url: `${SITE_URL}/booking?room=${pkg.slug}`,
    availability: 'https://schema.org/InStock',
    priceCurrency: settings.currency || 'LKR',
    ...(pkg.rate !== null ? { price: String(pkg.rate) } : {}),
  }));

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
      '@type': ['LodgingBusiness', 'VacationRental'],
      '@id': `${SITE_URL}/#lodging`,
      name: SITE_NAME,
      alternateName: 'Mandodari Twin Villa Goyambokka Tangalle',
      url: SITE_URL,
      image: photoUrls,
      logo: toAbsoluteUrl(settings.logoUrl),
      description: settings.seoDescription,
      telephone: settings.phone,
      email: settings.email,
      priceRange: `${settings.currency} ${minRate.toLocaleString()} - ${settings.currency} ${maxRate.toLocaleString()}`,
      checkinTime: '14:00:00',
      checkoutTime: '11:00:00',
      petsAllowed: false,
      numberOfRooms: 2,
      occupancy: {
        '@type': 'QuantitativeValue',
        maxValue: 4,
      },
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
        { '@type': 'LocationFeatureSpecification', name: 'Private Swimming Pool', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Free WiFi', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Air Conditioning', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Free Breakfast', value: true },
        { '@type': 'LocationFeatureSpecification', name: '2 Full Kitchens', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Free Private Parking', value: true },
        { '@type': 'LocationFeatureSpecification', name: '350m Walk to Goyambokka Beach', value: true },
      ],
      makesOffer: offers,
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
