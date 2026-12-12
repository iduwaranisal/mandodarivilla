'use client';

import { useEffect, useRef, useState } from 'react';
import type { GalleryCategory, GalleryPhotoDoc } from '@/types/villa';

type FilterCat = 'all' | GalleryCategory;

interface GallerySectionProps {
  photos: GalleryPhotoDoc[];
  eyebrow: string;
  heading: string;
  subtitle: string;
}

export default function GallerySection({
  photos,
  eyebrow,
  heading,
  subtitle,
}: GallerySectionProps) {
  const [filter, setFilter] = useState<FilterCat>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const activePhotos = filter === 'all' ? photos : photos.filter((p) => p.cat === filter);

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

  const filters: { id: FilterCat; label: string }[] = [
    { id: 'all', label: `All (${photos.length})` },
    { id: 'exterior', label: 'Villa & Garden' },
    { id: 'pool', label: 'Private Pool' },
    { id: 'interior', label: 'Bedrooms & Kitchen' },
    { id: 'bath', label: 'Bathrooms' },
  ];

  const goPrev = () =>
    setLightboxIdx((i) => (i === null ? null : (i - 1 + activePhotos.length) % activePhotos.length));
  const goNext = () =>
    setLightboxIdx((i) => (i === null ? null : (i + 1) % activePhotos.length));

  return (
    <section className="bg-ocean-slate py-16 sm:py-24" id="gallery">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center mb-8 sm:mb-12" data-reveal="up">
          <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-8 sm:before:w-10 before:bg-terracotta">
            {eyebrow}
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-white mt-3 mb-3 leading-tight">
            {heading}
          </h2>
          <p className="text-sm sm:text-base text-sand-light/70">{subtitle}</p>
        </div>

        {/* Horizontal swipeable filter bar on mobile, centered wrap on desktop */}
        <div className="-mx-4 px-4 sm:mx-0 sm:px-0 mb-7 sm:mb-10 overflow-x-auto no-scrollbar">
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
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          {activePhotos.map((photo, idx) => (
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
              className="group relative aspect-[4/3] overflow-hidden rounded-xl sm:rounded-2xl border border-white/10 bg-ocean-deep cursor-pointer active:scale-[0.98] transition-transform"
            >
              <img
                src={photo.src}
                alt={photo.caption}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-2.5 sm:px-3 pt-6 pb-2 text-[10.5px] sm:text-xs text-white opacity-95 sm:opacity-0 transition-opacity duration-300 sm:group-hover:opacity-100 line-clamp-1">
                {photo.caption}
              </div>
            </div>
          ))}
        </div>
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
