'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Expand, Images } from 'lucide-react';
import type { GalleryCategory, GalleryPhotoDoc } from '@/types/villa';

type FilterCat = 'all' | GalleryCategory;

interface GallerySectionProps {
  photos: GalleryPhotoDoc[];
  eyebrow: string;
  heading: string;
  subtitle: string;
  mode?: 'preview' | 'full';
  initialFilter?: FilterCat;
}

const CAT_LABELS: Record<GalleryCategory, string> = {
  exterior: 'Villa & Garden',
  pool: 'Private Pool',
  interior: 'Bedrooms & Kitchen',
  bath: 'Bathrooms',
};

/**
 * Picks a balanced 10-photo editorial showcase across pool, exterior, interior, and bath
 * so the homepage Bento Mosaic always displays the best variety of the villa.
 */
function pickCuratedPreviewPhotos(photos: GalleryPhotoDoc[], maxCount = 10): GalleryPhotoDoc[] {
  if (photos.length <= maxCount) return photos;

  const byCat: Record<GalleryCategory, GalleryPhotoDoc[]> = {
    pool: [],
    exterior: [],
    interior: [],
    bath: [],
  };
  for (const p of photos) {
    if (byCat[p.cat]) byCat[p.cat].push(p);
  }

  // Round-robin pick starting with pool & exterior hero shots for balanced visual rhythm
  const order: GalleryCategory[] = ['pool', 'exterior', 'interior', 'pool', 'exterior', 'interior', 'bath', 'pool', 'exterior', 'interior'];
  const cursors: Record<GalleryCategory, number> = { pool: 0, exterior: 0, interior: 0, bath: 0 };
  const picked: GalleryPhotoDoc[] = [];
  const pickedIds = new Set<string>();

  for (const cat of order) {
    if (picked.length >= maxCount) break;
    const list = byCat[cat];
    while (cursors[cat] < list.length) {
      const candidate = list[cursors[cat]++];
      if (!pickedIds.has(candidate.id)) {
        picked.push(candidate);
        pickedIds.add(candidate.id);
        break;
      }
    }
  }

  // Fill any remaining slots if a category had fewer photos
  for (const p of photos) {
    if (picked.length >= maxCount) break;
    if (!pickedIds.has(p.id)) {
      picked.push(p);
      pickedIds.add(p.id);
    }
  }

  return picked;
}

/**
 * 10-card luxury Bento Mosaic span classes (12-col desktop grid, 2-col mobile grid)
 * - Desktop: 12 cols per row with ZERO gaps across all 4 rows
 * - Mobile: Card 0 & Card 9 span full width so there are ZERO awkward half-rows
 */
function getBentoSpanClass(idx: number): string {
  switch (idx) {
    case 0:
      return 'col-span-2 aspect-[16/10] sm:aspect-auto lg:col-span-6 lg:row-span-2';
    case 1:
      return 'col-span-1 aspect-[4/3] sm:aspect-auto lg:col-span-3 lg:row-span-1';
    case 2:
      return 'col-span-1 aspect-[4/3] sm:aspect-auto lg:col-span-3 lg:row-span-1';
    case 3:
      return 'col-span-1 aspect-[4/3] sm:aspect-auto lg:col-span-6 lg:row-span-1';
    case 4:
      return 'col-span-1 aspect-[4/3] sm:aspect-auto lg:col-span-4 lg:row-span-1';
    case 5:
      return 'col-span-1 aspect-[4/3] sm:aspect-auto lg:col-span-4 lg:row-span-1';
    case 6:
      return 'col-span-1 aspect-[4/3] sm:aspect-auto lg:col-span-4 lg:row-span-1';
    case 7:
      return 'col-span-1 aspect-[4/3] sm:aspect-auto lg:col-span-5 lg:row-span-1';
    case 8:
      return 'col-span-1 aspect-[4/3] sm:aspect-auto lg:col-span-4 lg:row-span-1';
    case 9:
      return 'col-span-2 aspect-[16/9] sm:aspect-auto lg:col-span-3 lg:row-span-1';
    default:
      return 'col-span-1 aspect-[4/3] lg:col-span-4';
  }
}

export default function GallerySection({
  photos,
  eyebrow,
  heading,
  subtitle,
  mode = 'preview',
  initialFilter = 'all',
}: GallerySectionProps) {
  const [filter, setFilter] = useState<FilterCat>(initialFilter);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const isPreview = mode === 'preview';

  const activePhotos = useMemo(() => {
    if (isPreview) {
      return pickCuratedPreviewPhotos(photos, 10);
    }
    return filter === 'all' ? photos : photos.filter((p) => p.cat === filter);
  }, [isPreview, photos, filter]);

  const remainingCount = Math.max(0, photos.length - activePhotos.length);

  useEffect(() => {
    if (lightboxIdx === null) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowLeft')
        setLightboxIdx((i) => (i === null ? null : (i - 1 + activePhotos.length) % activePhotos.length));
      if (e.key === 'ArrowRight')
        setLightboxIdx((i) => (i === null ? null : (i + 1) % activePhotos.length));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxIdx, activePhotos.length]);

  const filters: { id: FilterCat; label: string; count: number }[] = [
    { id: 'all', label: 'All Photos', count: photos.length },
    { id: 'exterior', label: 'Villa & Garden', count: photos.filter((p) => p.cat === 'exterior').length },
    { id: 'pool', label: 'Private Pool', count: photos.filter((p) => p.cat === 'pool').length },
    { id: 'interior', label: 'Bedrooms & Kitchen', count: photos.filter((p) => p.cat === 'interior').length },
    { id: 'bath', label: 'Bathrooms', count: photos.filter((p) => p.cat === 'bath').length },
  ];

  const goPrev = () =>
    setLightboxIdx((i) => (i === null ? null : (i - 1 + activePhotos.length) % activePhotos.length));
  const goNext = () =>
    setLightboxIdx((i) => (i === null ? null : (i + 1) % activePhotos.length));

  return (
    <section
      className={isPreview ? 'bg-ocean-slate py-16 sm:py-24' : 'bg-ocean-deep py-10 sm:py-16'}
      id="gallery"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {isPreview && (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12" data-reveal="up">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-8 sm:before:w-10 before:bg-terracotta">
                {eyebrow}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-white mt-3 mb-2.5 leading-tight">
                {heading}
              </h2>
              <p className="text-sm sm:text-base text-sand-light/75">{subtitle}</p>
            </div>

            <Link
              href="/gallery"
              className="hidden md:inline-flex items-center gap-2 rounded-full border border-coastal-gold/40 bg-white/5 px-6 py-3 text-sm font-semibold text-coastal-gold backdrop-blur-md transition-all hover:border-terracotta hover:bg-terracotta hover:text-white shrink-0"
            >
              <Images size={16} />
              View All {photos.length} Photos
              <ArrowRight size={15} />
            </Link>
          </div>
        )}

        {/* Full Gallery Mode: Interactive Category Filter Bar */}
        {!isPreview && (
          <div className="-mx-4 px-4 sm:mx-0 sm:px-0 mb-8 sm:mb-10 overflow-x-auto no-scrollbar">
            <div className="flex sm:flex-wrap sm:justify-center gap-2 sm:gap-2.5 w-max sm:w-auto mx-auto">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setFilter(f.id);
                    setLightboxIdx(null);
                  }}
                  className={`shrink-0 rounded-full px-4 py-2.5 sm:px-5 text-xs sm:text-sm font-semibold border transition-all active:scale-95 cursor-pointer ${
                    filter === f.id
                      ? 'bg-terracotta text-white border-terracotta shadow-md shadow-terracotta/25'
                      : 'bg-white/5 text-sand-light/75 border-white/10 hover:border-coastal-gold/50 hover:text-white'
                  }`}
                >
                  {f.label} ({f.count})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PREVIEW MODE: Modern 10-Photo Luxury Bento Mosaic */}
        {isPreview ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-12 lg:auto-rows-[215px] gap-2.5 sm:gap-4">
              {activePhotos.map((photo, idx) => {
                const isLastWithMore = idx === activePhotos.length - 1 && remainingCount > 0;
                return (
                  <div
                    key={photo.id}
                    role="button"
                    tabIndex={0}
                    aria-label={photo.caption}
                    onClick={() => setLightboxIdx(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setLightboxIdx(idx);
                      }
                    }}
                    className={`group relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 bg-ocean-deep cursor-pointer transition-all duration-500 hover:border-terracotta/55 hover:shadow-2xl hover:shadow-black/40 active:scale-[0.99] ${getBentoSpanClass(
                      idx
                    )}`}
                  >
                    <img
                      src={photo.src}
                      alt={photo.caption}
                      loading={idx < 3 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
                    />

                    {/* Subtle Editorial Vignette */}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08111a]/90 via-[#08111a]/15 to-transparent opacity-85 transition-opacity duration-300 group-hover:opacity-95" />

                    {/* Top-Left Category Tag */}
                    <span className="pointer-events-none absolute top-3 left-3 rounded-full border border-white/15 bg-ocean-deep/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-coastal-gold backdrop-blur-md">
                      {CAT_LABELS[photo.cat]}
                    </span>

                    {/* Top-Right Expand Icon (desktop hover) */}
                    <span className="pointer-events-none hidden sm:grid absolute top-3 right-3 h-8 w-8 place-items-center rounded-full border border-white/20 bg-ocean-deep/65 text-white opacity-0 backdrop-blur-md transition-all duration-300 group-hover:opacity-100">
                      <Expand size={14} />
                    </span>

                    {/* Bottom Caption */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5 sm:p-4 flex items-end justify-between gap-2">
                      <p
                        className={`text-white font-medium leading-snug drop-shadow ${
                          idx === 0 ? 'font-serif text-base sm:text-xl' : 'text-xs sm:text-sm line-clamp-1'
                        }`}
                      >
                        {photo.caption}
                      </p>
                      {isLastWithMore && (
                        <span className="shrink-0 rounded-full bg-terracotta px-2.5 py-1 text-[10px] font-bold text-white shadow">
                          +{remainingCount} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom View More CTA Bar */}
            <div className="mt-9 sm:mt-11 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <Link
                href="/gallery"
                className="btn-shimmer w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-8 py-4 text-sm font-bold text-white shadow-xl shadow-terracotta/30 transition-all hover:-translate-y-0.5 active:scale-95"
              >
                <Images size={17} />
                View All {photos.length} Villa Photos
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/gallery?cat=pool"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-full border border-white/20 bg-white/5 px-6 py-3.5 text-xs sm:text-sm font-semibold text-sand-light transition-colors hover:border-coastal-gold hover:text-coastal-gold"
              >
                Explore Pool &amp; Rooms Gallery
              </Link>
            </div>
          </>
        ) : (
          /* FULL GALLERY PAGE: Modern Editorial Responsive Masonry-Style Grid */
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {activePhotos.map((photo, idx) => {
              const isFeatureTile = idx % 7 === 0 && activePhotos.length >= 6;
              return (
                <div
                  key={photo.id}
                  role="button"
                  tabIndex={0}
                  aria-label={photo.caption}
                  onClick={() => setLightboxIdx(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setLightboxIdx(idx);
                    }
                  }}
                  className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-ocean-card cursor-pointer transition-all duration-400 hover:border-terracotta/50 hover:shadow-2xl active:scale-[0.98] ${
                    isFeatureTile ? 'col-span-2 aspect-[16/10] sm:aspect-[16/9]' : 'aspect-[4/3]'
                  }`}
                >
                  <img
                    src={photo.src}
                    alt={photo.caption}
                    loading={idx < 6 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08111a]/85 via-transparent to-transparent" />
                  <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full border border-white/15 bg-ocean-deep/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-coastal-gold backdrop-blur-md">
                    {CAT_LABELS[photo.cat]}
                  </span>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 px-3 pt-6 pb-2.5 text-[11px] sm:text-xs font-medium text-white line-clamp-1">
                    {photo.caption}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Touch-Swipe Enabled Lightbox */}
      {lightboxIdx !== null && activePhotos[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081018]/96 p-3 sm:p-6 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Image Preview"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const delta = endX - touchStartX.current;
            touchStartX.current = null;
            if (delta > 45) goPrev();
            else if (delta < -45) goNext();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIdx(null);
          }}
        >
          <div className="fixed top-4 left-4 sm:top-6 sm:left-6 rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-semibold text-sand-light/90 backdrop-blur-md">
            {lightboxIdx + 1} / {activePhotos.length}
          </div>

          <button
            type="button"
            aria-label="Close"
            onClick={() => setLightboxIdx(null)}
            className="fixed top-4 right-4 sm:top-6 sm:right-6 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-2xl text-white transition-colors active:scale-95 hover:bg-terracotta cursor-pointer"
          >
            &times;
          </button>

          <button
            type="button"
            aria-label="Previous"
            onClick={goPrev}
            className="fixed left-2.5 sm:left-6 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-2xl text-white transition-colors active:scale-95 hover:bg-terracotta cursor-pointer"
          >
            &lsaquo;
          </button>

          <div className="flex max-h-[86vh] max-w-[92vw] flex-col items-center gap-3 text-center px-2">
            <img
              src={activePhotos[lightboxIdx].src}
              alt={activePhotos[lightboxIdx].caption}
              className="max-h-[72vh] max-w-full rounded-2xl object-contain shadow-2xl select-none"
            />
            <p className="text-xs sm:text-sm text-sand-light/90 max-w-md">
              {activePhotos[lightboxIdx].caption}
            </p>
            <span className="sm:hidden text-[10px] uppercase tracking-widest text-sand-light/45">
              Swipe left or right
            </span>
          </div>

          <button
            type="button"
            aria-label="Next"
            onClick={goNext}
            className="fixed right-2.5 sm:right-6 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-2xl text-white transition-colors active:scale-95 hover:bg-terracotta cursor-pointer"
          >
            &rsaquo;
          </button>
        </div>
      )}
    </section>
  );
}
