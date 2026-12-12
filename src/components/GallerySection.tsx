'use client';

import { useEffect, useState } from 'react';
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
    { id: 'all', label: `All Photos (${photos.length})` },
    { id: 'exterior', label: 'Villa & Garden' },
    { id: 'pool', label: 'Private Pool' },
    { id: 'interior', label: 'Bedrooms & Kitchen' },
    { id: 'bath', label: 'Bathrooms' },
  ];

  return (
    <section className="bg-ocean-slate py-16 sm:py-24" id="gallery">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center mb-10 sm:mb-12" data-reveal="up">
          <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-8 sm:before:w-10 before:bg-terracotta">
            {eyebrow}
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-white mt-3 mb-3 leading-tight">
            {heading}
          </h2>
          <p className="text-sm sm:text-base text-sand-light/70">{subtitle}</p>
        </div>

        <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5 mb-8 sm:mb-10">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFilter(f.id);
                setLightboxIdx(null);
              }}
              className={`rounded-full px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                filter === f.id
                  ? 'bg-terracotta text-white border-terracotta shadow-md shadow-terracotta/25'
                  : 'bg-white/5 text-sand-light/75 border-white/10 hover:border-coastal-gold/50 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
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
              className="group relative aspect-[4/3] overflow-hidden rounded-xl sm:rounded-2xl border border-white/10 bg-ocean-deep cursor-pointer"
            >
              <img
                src={photo.src}
                alt={photo.caption}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pt-6 pb-2.5 text-[11px] sm:text-xs text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                {photo.caption}
              </div>
            </div>
          ))}
        </div>
      </div>

      {lightboxIdx !== null && activePhotos[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081018]/95 p-4 sm:p-6 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Image Preview"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIdx(null);
          }}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => setLightboxIdx(null)}
            className="fixed top-4 right-4 sm:top-6 sm:right-6 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-2xl text-white transition-colors hover:bg-terracotta cursor-pointer"
          >
            &times;
          </button>

          <button
            type="button"
            aria-label="Previous"
            onClick={() => setLightboxIdx((lightboxIdx - 1 + activePhotos.length) % activePhotos.length)}
            className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-2xl text-white transition-colors hover:bg-terracotta cursor-pointer"
          >
            &lsaquo;
          </button>

          <div className="flex max-h-[88vh] max-w-[92vw] flex-col items-center gap-3 text-center">
            <img
              src={activePhotos[lightboxIdx].src}
              alt={activePhotos[lightboxIdx].caption}
              className="max-h-[76vh] max-w-full rounded-2xl object-contain shadow-2xl"
            />
            <p className="text-xs sm:text-sm text-sand-light/85">{activePhotos[lightboxIdx].caption}</p>
          </div>

          <button
            type="button"
            aria-label="Next"
            onClick={() => setLightboxIdx((lightboxIdx + 1) % activePhotos.length)}
            className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-2xl text-white transition-colors hover:bg-terracotta cursor-pointer"
          >
            &rsaquo;
          </button>
        </div>
      )}
    </section>
  );
}
