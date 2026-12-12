'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowUp, CalendarCheck } from 'lucide-react';

export default function ScrollEffects() {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');
  const isBooking = pathname === '/booking';
  const [progress, setProgress] = useState(0);
  const [showFloating, setShowFloating] = useState(false);
  const [footerInView, setFooterInView] = useState(false);

  useEffect(() => {
    if (isAdmin) return;
    let rafId = 0;

    const updateScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setProgress(pct);
      setShowFloating(scrollTop > 420);

      // Run hero parallax only on desktop screens so touch scrolling stays silky 60/120fps
      if (window.innerWidth >= 1024) {
        const heroBg = document.querySelector<HTMLElement>('.hero-bg-img');
        const heroContent = document.querySelector<HTMLElement>('.hero-content-parallax');
        if (heroBg && scrollTop < window.innerHeight * 1.2) {
          heroBg.style.transform = `translate3d(0, ${scrollTop * 0.18}px, 0) scale(1.06)`;
        }
        if (heroContent && scrollTop < window.innerHeight) {
          heroContent.style.transform = `translate3d(0, ${scrollTop * 0.08}px, 0)`;
          heroContent.style.opacity = String(
            Math.max(0, 1 - scrollTop / (window.innerHeight * 0.88))
          );
        }
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateScroll);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    updateScroll();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [pathname, isAdmin]);

  useEffect(() => {
    if (isAdmin) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -10px 0px' }
    );

    const observeAll = () => {
      document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-visible)').forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.98 && rect.bottom > 0) {
          el.classList.add('is-visible');
        } else {
          observer.observe(el);
        }
      });
    };

    observeAll();

    const mutationObserver = new MutationObserver(() => observeAll());
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [pathname, isAdmin]);

  useEffect(() => {
    if (isAdmin) return;
    const footerEl = document.getElementById('site-footer');
    if (!footerEl) return;

    const footerObserver = new IntersectionObserver(
      (entries) => {
        setFooterInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.05 }
    );

    footerObserver.observe(footerEl);
    return () => {
      footerObserver.disconnect();
      setFooterInView(false);
    };
  }, [pathname, isAdmin]);

  if (isAdmin) return null;

  return (
    <>
      <div
        className="scroll-progress-bar"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />

      <div
        className={`fixed right-4 sm:right-6 z-40 flex items-center gap-2.5 transition-all duration-300 ${
          isBooking
            ? 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6'
            : 'bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-6'
        } ${
          showFloating && !footerInView
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-5 pointer-events-none'
        }`}
      >
        {!isBooking && (
          <Link
            href="/booking"
            title="Reserve Your Dates"
            className="btn-shimmer inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-4 py-3 sm:px-5 text-xs sm:text-sm font-bold text-white shadow-2xl transition-transform active:scale-95 hover:-translate-y-0.5"
          >
            <CalendarCheck size={16} />
            <span>Reserve</span>
          </Link>
        )}
        <button
          type="button"
          aria-label="Scroll to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="grid h-11 w-11 place-items-center rounded-full border border-coastal-gold/40 bg-ocean-deep/90 text-coastal-gold shadow-2xl backdrop-blur-md transition-all active:scale-95 hover:-translate-y-0.5 hover:bg-terracotta hover:text-white cursor-pointer"
        >
          <ArrowUp size={18} />
        </button>
      </div>
    </>
  );
}
