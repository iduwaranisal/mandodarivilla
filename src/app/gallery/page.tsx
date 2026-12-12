import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CalendarCheck2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GallerySection from '@/components/GallerySection';
import { getPublicSiteData } from '@/lib/data';
import { SITE_NAME, SITE_URL } from '@/lib/seo';
import type { GalleryCategory } from '@/types/villa';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Photo Gallery — Private Pool, Suites & Garden in Tangalle',
  description:
    'Explore real photos of Mandodari Twin Villa in Goyambokka, Tangalle — private tiered swimming pool, AC king canopy bedrooms, kitchens, bathrooms, and lush coastal garden.',
  alternates: {
    canonical: '/gallery',
  },
  openGraph: {
    type: 'website',
    url: `${SITE_URL}/gallery`,
    siteName: SITE_NAME,
    title: `Photo Gallery | ${SITE_NAME}, Goyambokka, Tangalle`,
    description:
      'Tour our private pool villa in Goyambokka, Tangalle through real photos of the pool, garden patio, king suites, kitchens, and bathrooms.',
    images: [
      {
        url: `${SITE_URL}/images/new-jpg/IMG_4946.jpg`,
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} Private Pool and Garden Gallery`,
      },
    ],
  },
};

const VALID_CATS = new Set<GalleryCategory>(['exterior', 'pool', 'interior', 'bath']);

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const [{ settings, content, gallery }, sp] = await Promise.all([
    getPublicSiteData(),
    searchParams,
  ]);

  const rawCat = typeof sp.cat === 'string' ? sp.cat : '';
  const initialFilter = VALID_CATS.has(rawCat as GalleryCategory)
    ? (rawCat as GalleryCategory)
    : 'all';

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Photo Gallery', item: `${SITE_URL}/gallery` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <Header settings={settings} />

      <section className="border-b border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(217,119,87,0.22),transparent_55%),linear-gradient(180deg,#0b1520_0%,#101e2b_100%)] pt-28 pb-10 sm:pt-36 sm:pb-12">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-8 sm:before:w-10 before:bg-terracotta">
                {content.gallerySection.eyebrow} &bull; {gallery.length} Photos
              </span>
              <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-semibold text-white mt-3 mb-3 leading-tight">
                {content.gallerySection.heading}
              </h1>
              <p className="max-w-2xl text-sm sm:text-base text-sand-light/75">
                {content.gallerySection.subtitle}
              </p>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:border-coastal-gold hover:text-coastal-gold transition-colors"
            >
              <ArrowLeft size={15} />
              Back to Home
            </Link>
          </div>
        </div>
      </section>

      <main className="bg-ocean-deep pb-20">
        <GallerySection
          photos={gallery}
          eyebrow={content.gallerySection.eyebrow}
          heading={content.gallerySection.heading}
          subtitle={content.gallerySection.subtitle}
          mode="full"
          initialFilter={initialFilter}
        />

        {/* Bottom Booking CTA */}
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 mt-6">
          <div className="rounded-3xl border border-terracotta/35 bg-gradient-to-br from-ocean-card to-ocean-slate p-7 sm:p-10 text-center shadow-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold">
              {settings.tagline}
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-white mt-2 mb-3">
              Ready for Your Private Pool Escape?
            </h2>
            <p className="max-w-xl mx-auto text-sm sm:text-base text-sand-light/75 mb-6">
              Check live room and full-villa availability and lock your dates directly with zero overbooking.
            </p>
            <Link
              href="/booking"
              className="btn-shimmer inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-8 py-4 text-sm font-bold text-white shadow-xl shadow-terracotta/30 transition-all hover:-translate-y-0.5"
            >
              <CalendarCheck2 size={17} />
              Check Dates &amp; Reserve &rarr;
            </Link>
          </div>
        </div>
      </main>

      <Footer settings={settings} />
    </>
  );
}
