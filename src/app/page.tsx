import type { CSSProperties } from 'react';
import Link from 'next/link';
import {
  Bed,
  Car,
  Clock,
  Coffee,
  Compass,
  CreditCard,
  MapPin,
  ShieldCheck,
  Sparkles,
  Sun,
  Trees,
  Umbrella,
  UtensilsCrossed,
  Waves,
  Wifi,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GallerySection from '@/components/GallerySection';
import FaqSection from '@/components/FaqSection';
import { getPublicSiteData } from '@/lib/data';
import { buildHomeJsonLd } from '@/lib/seo';
import type { AmenityIconKey } from '@/types/villa';

export const dynamic = 'force-dynamic';

function getAmenityIcon(key: AmenityIconKey) {
  switch (key) {
    case 'waves':
      return Waves;
    case 'umbrella':
      return Umbrella;
    case 'utensils':
      return UtensilsCrossed;
    case 'sparkles':
      return Sparkles;
    case 'wifi':
      return Wifi;
    case 'car':
      return Car;
    case 'sun':
      return Sun;
    case 'shield':
      return ShieldCheck;
    case 'coffee':
      return Coffee;
    case 'bed':
      return Bed;
    case 'trees':
      return Trees;
    case 'map-pin':
      return MapPin;
    default:
      return Sparkles;
  }
}

export default async function HomePage() {
  const siteData = await getPublicSiteData();
  const { settings, content, packages, gallery, faqs } = siteData;
  const { hero, chapters, amenitiesSection, suitesSection, gallerySection, destinationsSection, beaches, locationSection, faqSection } = content;
  const jsonLd = buildHomeJsonLd(siteData);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header settings={settings} />
      <main>

      {/* Hero Section */}
      <section className="relative flex min-h-[100svh] items-center overflow-hidden pt-28 pb-16 sm:pt-36 sm:pb-24" id="start">
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            src={hero.backgroundImage || '/images/booking/b01.jpg'}
            alt={`${settings.name} Exterior, Garden and Private Pool`}
            className="hero-bg-img h-full w-full object-cover object-center scale-105 saturate-110 contrast-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(16,30,43,0.72) 0%, rgba(16,30,43,0.44) 45%, rgba(16,30,43,0.94) 88%, #101e2b 100%), radial-gradient(circle at 25% 40%, rgba(217,119,87,0.22), transparent 60%)',
            }}
          />
        </div>

        {/* Left Social Rail (Desktop Only) */}
        <div className="hidden xl:flex absolute left-7 top-1/2 -translate-y-1/2 z-10 flex-col items-center gap-4" aria-label="Direct Channels">
          <span className="[writing-mode:vertical-rl] text-[11px] uppercase tracking-[0.22em] text-sand-light/70">
            Connect
          </span>
          <a href={settings.whatsappUrl} target="_blank" rel="noopener noreferrer" title="WhatsApp" className="grid h-8 w-8 place-items-center rounded-full border border-white/20 text-[11px] font-bold text-white transition-colors hover:border-terracotta hover:text-coastal-gold">
            WA
          </a>
          <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" title="Facebook" className="grid h-8 w-8 place-items-center rounded-full border border-white/20 text-[11px] font-bold text-white transition-colors hover:border-terracotta hover:text-coastal-gold">
            FB
          </a>
          <a href={`tel:${settings.phone.replace(/\s+/g, '')}`} title="Call" className="grid h-8 w-8 place-items-center rounded-full border border-white/20 text-[11px] font-bold text-white transition-colors hover:border-terracotta hover:text-coastal-gold">
            TEL
          </a>
        </div>

        {/* Right Chapter Rail (Desktop Only) */}
        <nav className="hidden xl:flex absolute right-8 top-1/2 -translate-y-1/2 z-10 flex-col items-end gap-3.5 border-r-2 border-white/20 pr-4" aria-label="Chapter Navigation">
          <a href="#start" className="text-xs font-semibold text-sand-light/75 hover:text-coastal-gold transition-colors">Start</a>
          <a href="#chapter-01" className="text-xs font-semibold text-sand-light/75 hover:text-coastal-gold transition-colors">01</a>
          <a href="#chapter-02" className="text-xs font-semibold text-sand-light/75 hover:text-coastal-gold transition-colors">02</a>
          <a href="#chapter-03" className="text-xs font-semibold text-sand-light/75 hover:text-coastal-gold transition-colors">03</a>
          <a href="#suites" className="text-xs font-semibold text-sand-light/75 hover:text-coastal-gold transition-colors">Rates</a>
        </nav>

        <div className="hero-content-parallax relative z-10 mx-auto w-full max-w-[1240px] px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="hero-stagger-1 inline-flex items-center gap-3 text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-7 sm:before:w-10 before:bg-terracotta">
              {hero.eyebrow || settings.tagline}
            </span>
            <h1 className="hero-stagger-2 font-serif text-4xl sm:text-5xl md:text-6xl lg:text-[4.5rem] font-semibold leading-[1.08] tracking-tight text-white mt-4 mb-5 drop-shadow-lg">
              {hero.headline}
            </h1>
            <p className="hero-stagger-3 max-w-xl text-sm sm:text-base md:text-lg leading-relaxed text-sand-light/85 mb-8">
              {hero.subtitle}
            </p>
            <div className="hero-stagger-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
              <Link
                href="/booking"
                className="btn-shimmer inline-flex items-center justify-center rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-terracotta/30 transition-all hover:-translate-y-0.5"
              >
                {hero.primaryCtaLabel}
              </Link>
              <a
                href="#suites"
                className="inline-flex items-center justify-center rounded-full border border-white/30 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:border-coastal-gold hover:text-coastal-gold"
              >
                {hero.secondaryCtaLabel}
              </a>
            </div>

            {hero.stats.length > 0 && (
              <div className="hero-stagger-5 mt-10 sm:mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 border-t border-white/15 pt-6">
                {hero.stats.map((stat, idx) => (
                  <div key={`${stat.label}-${idx}`}>
                    <span className="block text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-coastal-gold">
                      {stat.label}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-white">
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Editorial Story Chapters (01, 02, 03) */}
      <section className="bg-gradient-to-b from-ocean-deep to-ocean-slate py-16 sm:py-24 overflow-hidden" id="story">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 flex flex-col gap-20 sm:gap-28">
          {/* Chapter 01 */}
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center" id="chapter-01">
            <div className="lg:col-span-6 relative pt-6 sm:pt-8 lg:pl-8" data-reveal="left">
              <span className="pointer-events-none select-none absolute -top-3 left-0 font-sans text-6xl sm:text-8xl font-extrabold leading-none text-white/[0.06]">
                {chapters.chapter01.number}
              </span>
              <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-8 before:bg-terracotta">
                {chapters.chapter01.eyebrow}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-white mt-3 mb-4 leading-[1.1]">
                {chapters.chapter01.title}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-sand-light/75 mb-6">
                {chapters.chapter01.description}
              </p>
              <Link href={chapters.chapter01.ctaHref || '/booking'} className="inline-flex items-center gap-2 text-sm font-semibold text-coastal-gold hover:text-terracotta hover:gap-3.5 transition-all">
                {chapters.chapter01.ctaLabel}
              </Link>
            </div>
            <div className="lg:col-span-6 relative" data-reveal="right">
              <div className="overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 shadow-2xl aspect-[4/3.6] sm:aspect-[4/4.1]">
                <img
                  src={chapters.chapter01.image || '/images/cover.jpg'}
                  alt={chapters.chapter01.title}
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="animate-float-slow mt-3 sm:mt-0 sm:absolute sm:-bottom-4 sm:left-6 rounded-xl sm:rounded-2xl border border-terracotta/40 bg-ocean-deep/92 px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm text-sand-light backdrop-blur-md shadow-xl">
                <strong className="text-coastal-gold">{chapters.chapter01.badgeHighlight}</strong>{' '}
                {chapters.chapter01.badgeText}
              </div>
            </div>
          </article>

          {/* Chapter 02 */}
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center" id="chapter-02">
            <div className="lg:col-span-6 lg:order-2 relative pt-6 sm:pt-8 lg:pl-8" data-reveal="right">
              <span className="pointer-events-none select-none absolute -top-3 left-0 font-sans text-6xl sm:text-8xl font-extrabold leading-none text-white/[0.06]">
                {chapters.chapter02.number}
              </span>
              <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-8 before:bg-terracotta">
                {chapters.chapter02.eyebrow}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-white mt-3 mb-4 leading-[1.1]">
                {chapters.chapter02.title}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-sand-light/75 mb-6">
                {chapters.chapter02.description}
              </p>
              <a href={chapters.chapter02.ctaHref || '#gallery'} className="inline-flex items-center gap-2 text-sm font-semibold text-coastal-gold hover:text-terracotta hover:gap-3.5 transition-all">
                {chapters.chapter02.ctaLabel}
              </a>
            </div>
            <div className="lg:col-span-6 lg:order-1 relative" data-reveal="left">
              <div className="overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 shadow-2xl aspect-[4/3.6] sm:aspect-[4/4.1]">
                <img
                  src={chapters.chapter02.image || '/images/new-jpg/IMG_4946.jpg'}
                  alt={chapters.chapter02.title}
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="animate-float-slow mt-3 sm:mt-0 sm:absolute sm:-bottom-4 sm:left-6 rounded-xl sm:rounded-2xl border border-terracotta/40 bg-ocean-deep/92 px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm text-sand-light backdrop-blur-md shadow-xl">
                <strong className="text-coastal-gold">{chapters.chapter02.badgeHighlight}</strong>{' '}
                {chapters.chapter02.badgeText}
              </div>
            </div>
          </article>

          {/* Chapter 03 */}
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center" id="chapter-03">
            <div className="lg:col-span-5 relative pt-6 sm:pt-8 lg:pl-8" data-reveal="left">
              <span className="pointer-events-none select-none absolute -top-3 left-0 font-sans text-6xl sm:text-8xl font-extrabold leading-none text-white/[0.06]">
                {chapters.chapter03.number}
              </span>
              <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-8 before:bg-terracotta">
                {chapters.chapter03.eyebrow}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-white mt-3 mb-4 leading-[1.1]">
                {chapters.chapter03.title}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-sand-light/75 mb-6">
                {chapters.chapter03.description}
              </p>
              <a href={chapters.chapter03.ctaHref || '#location'} className="inline-flex items-center gap-2 text-sm font-semibold text-coastal-gold hover:text-terracotta hover:gap-3.5 transition-all">
                {chapters.chapter03.ctaLabel}
              </a>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5" data-reveal="right">
              {beaches.map((beach) => (
                <div
                  key={beach.id}
                  className="group overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 bg-ocean-card/70 shadow-2xl"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <img
                      src={beach.image}
                      alt={beach.name}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-ocean-deep/85 px-3 py-1 text-[11px] font-bold text-coastal-gold border border-white/10 backdrop-blur-md">
                      {beach.distance}
                    </span>
                  </div>
                  <div className="p-4 sm:p-5">
                    <h3 className="font-serif text-xl font-semibold text-white mb-1">{beach.name}</h3>
                    <p className="text-xs sm:text-sm text-sand-light/75 leading-relaxed">{beach.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>

      {/* Light Sand Section: Amenities & Highlights */}
      <section className="bg-sand-light py-16 sm:py-24 text-espresso" id="amenities">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center mb-12 sm:mb-14" data-reveal="up">
            <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-terracotta before:h-0.5 before:w-8 sm:before:w-10 before:bg-terracotta">
              {amenitiesSection.eyebrow}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-espresso mt-3 mb-3 leading-tight">
              {amenitiesSection.heading}
            </h2>
            <p className="text-sm sm:text-base text-[#525c64]">{amenitiesSection.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {amenitiesSection.items.map((item, idx) => {
              const Icon = getAmenityIcon(item.icon);
              return (
                <div
                  key={item.id}
                  data-reveal="up"
                  style={{ '--reveal-delay': `${idx * 70}ms` } as CSSProperties}
                  className="group rounded-3xl border border-espresso/10 bg-white p-6 sm:p-7 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-terracotta/40 hover:shadow-xl"
                >
                  <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-terracotta/12 text-terracotta transition-colors group-hover:bg-terracotta group-hover:text-white">
                    <Icon size={22} />
                  </div>
                  <h3 className="font-serif text-xl sm:text-2xl font-semibold text-espresso mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#525c64]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Suites & Official Rates */}
      <section className="bg-ocean-deep py-16 sm:py-24" id="suites">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center mb-12 sm:mb-14" data-reveal="up">
            <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-8 sm:before:w-10 before:bg-terracotta">
              {suitesSection.eyebrow}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-white mt-3 mb-3 leading-tight">
              {suitesSection.heading}
            </h2>
            <p className="text-sm sm:text-base text-sand-light/70">{suitesSection.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 max-w-5xl mx-auto">
            {packages.map((pkg, idx) => (
              <div
                key={pkg.id}
                data-reveal="up"
                style={{ '--reveal-delay': `${idx * 100}ms` } as CSSProperties}
                className="group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-ocean-card transition-all duration-300 hover:-translate-y-1.5 hover:border-terracotta/50 hover:shadow-2xl"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img
                    src={pkg.image}
                    alt={pkg.name}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  {pkg.badge && (
                    <span className="absolute top-4 left-4 rounded-full bg-ocean-deep/85 px-3.5 py-1.5 text-[11px] font-semibold text-coastal-gold backdrop-blur-md border border-white/10">
                      {pkg.badge}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6 sm:p-8">
                  <div className="flex items-baseline justify-between gap-3 mb-2">
                    <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                      {pkg.name}
                    </h3>
                    <span className="shrink-0 rounded-full bg-terracotta/15 px-3 py-1 text-xs sm:text-sm font-bold text-coastal-gold border border-terracotta/30">
                      {pkg.rateLabel}
                    </span>
                  </div>

                  <p className="text-xs font-semibold uppercase tracking-wider text-terracotta mb-3">
                    {pkg.shortDesc}
                  </p>
                  <p className="text-sm leading-relaxed text-sand-light/75 mb-5 flex-1">
                    {pkg.description}
                  </p>

                  <div className="flex flex-wrap gap-2 mb-6">
                    {pkg.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white/5 px-3 py-1 text-xs text-sand-light/80 border border-white/10"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <Link
                    href={`/booking?room=${pkg.slug}`}
                    className="btn-shimmer inline-flex items-center justify-center rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-3 text-sm font-bold text-white shadow-lg shadow-terracotta/20 transition-all hover:-translate-y-0.5"
                  >
                    Select Dates for {pkg.name} &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Villa Highlights Strip */}
          {suitesSection.highlights.length > 0 && (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
              {suitesSection.highlights.map((hl) => (
                <div key={hl.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <h4 className="font-serif text-lg font-semibold text-coastal-gold mb-1.5">{hl.title}</h4>
                  <p className="text-xs leading-relaxed text-sand-light/70">{hl.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Gallery */}
      <GallerySection
        photos={gallery}
        eyebrow={gallerySection.eyebrow}
        heading={gallerySection.heading}
        subtitle={gallerySection.subtitle}
      />

      {/* Famous Tangalle Destinations */}
      <section className="bg-ocean-deep py-16 sm:py-24 border-t border-white/10" id="destinations">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center mb-12 sm:mb-14" data-reveal="up">
            <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-8 sm:before:w-10 before:bg-terracotta">
              {destinationsSection.eyebrow}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-white mt-3 mb-3 leading-tight">
              {destinationsSection.heading}
            </h2>
            <p className="text-sm sm:text-base text-sand-light/70">{destinationsSection.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {destinationsSection.items.map((spot, idx) => (
              <div
                key={spot.id}
                data-reveal="up"
                style={{ '--reveal-delay': `${idx * 65}ms` } as CSSProperties}
                className="group rounded-3xl border border-white/10 bg-ocean-card/80 p-6 sm:p-7 transition-all duration-300 hover:-translate-y-1.5 hover:border-terracotta/45 hover:shadow-2xl"
              >
                <div className="flex items-center justify-between gap-3 mb-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-terracotta/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-coastal-gold border border-terracotta/25">
                    <Compass size={13} />
                    {spot.tag}
                  </span>
                  <span className="text-xs font-semibold text-sand-light/70">{spot.distance}</span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white mb-2 group-hover:text-coastal-gold transition-colors">
                  {spot.name}
                </h3>
                <p className="text-sm leading-relaxed text-sand-light/75">{spot.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Location, Landmarks, Policies & FAQ */}
      <section className="bg-sand-warm py-16 sm:py-24 text-espresso" id="location">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start mb-16 sm:mb-20">
            <div className="lg:col-span-6" data-reveal="left">
              <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-terracotta before:h-0.5 before:w-8 sm:before:w-10 before:bg-terracotta">
                {locationSection.eyebrow}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso mt-3 mb-4 leading-tight">
                {locationSection.heading}
              </h2>
              <p className="text-sm sm:text-base text-[#525c64] mb-6 leading-relaxed">
                {locationSection.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6">
                {locationSection.landmarks.map((lm) => (
                  <div key={lm.id} className="flex items-center justify-between rounded-xl border border-espresso/10 bg-white px-4 py-2.5 text-xs sm:text-sm">
                    <span className="font-medium text-espresso truncate pr-2">{lm.name}</span>
                    <span className="shrink-0 font-bold text-terracotta">{lm.distance}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={settings.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-terracotta"
                >
                  <MapPin size={16} />
                  Open in Google Maps
                </a>
                <a
                  href={settings.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-espresso/20 bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-espresso transition-colors hover:border-terracotta hover:text-terracotta"
                >
                  Ask for Directions
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-5" data-reveal="right">
              <div className="overflow-hidden rounded-3xl border border-espresso/15 bg-white shadow-lg h-[300px] sm:h-[340px]">
                <iframe
                  title={`${settings.name} Map`}
                  src={`https://maps.google.com/maps?q=${settings.mapsEmbedQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-espresso/10 bg-white p-5">
                  <div className="flex items-center gap-2 text-terracotta font-semibold text-xs uppercase tracking-wider mb-2">
                    <Clock size={15} />
                    Check In &amp; Out
                  </div>
                  <p className="text-xs sm:text-sm text-espresso font-medium">Check in: {settings.checkInWindow}</p>
                  <p className="text-xs sm:text-sm text-[#525c64] mt-1">Check out: {settings.checkOutWindow}</p>
                </div>

                <div className="rounded-2xl border border-espresso/10 bg-white p-5">
                  <div className="flex items-center gap-2 text-lagoon font-semibold text-xs uppercase tracking-wider mb-2">
                    <CreditCard size={15} />
                    House Rules &amp; Payment
                  </div>
                  <p className="text-xs sm:text-sm text-espresso font-medium">{settings.paymentMethodsText}</p>
                  <p className="text-xs sm:text-sm text-[#525c64] mt-1">{settings.houseRulesText}</p>
                </div>
              </div>
            </div>
          </div>

          <FaqSection
            faqs={faqs}
            eyebrow={faqSection.eyebrow}
            heading={faqSection.heading}
          />
        </div>
      </section>
      </main>

      <Footer settings={settings} />
    </>
  );
}
