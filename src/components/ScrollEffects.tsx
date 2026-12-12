'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowUp, CalendarCheck } from 'lucide-react';

export default function ScrollEffects() {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');
  const [progress, setProgress] = useState(0);
  const [showFloating, setShowFloating] = useState(false);

  useEffect(() => {
    if (isAdmin) return;
    let rafId = 0;

    const updateScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setProgress(pct);
      setShowFloating(scrollTop > 420);

      const heroBg = document.querySelector<HTMLElement>('.hero-bg-img');
      const heroContent = document.querySelector<HTMLElement>('.hero-content-parallax');
      if (heroBg && scrollTop < window.innerHeight * 1.2) {
        heroBg.style.transform = `translate3d(0, ${scrollTop * 0.2}px, 0) scale(1.06)`;
      }
      if (heroContent && scrollTop < window.innerHeight) {
        heroContent.style.transform = `translate3d(0, ${scrollTop * 0.08}px, 0)`;
        heroContent.style.opacity = String(Math.max(0, 1 - scrollTop / (window.innerHeight * 0.88)));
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
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );

    const observeAll = () => {
      document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-visible)').forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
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

  if (isAdmin) return null;

  return (
    <>
      <div
        className="scroll-progress-bar"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />

      <div
        className={`fixed right-4 bottom-4 sm:right-6 sm:bottom-6 z-40 flex items-center gap-2.5 transition-all duration-300 ${
          showFloating
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-5 pointer-events-none'
        }`}
      >
        {pathname !== '/booking' && (
          <Link
            href="/booking"
            title="Reserve Your Dates"
            className="btn-shimmer inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-2xl transition-transform hover:-translate-y-0.5"
          >
            <CalendarCheck size={16} />
            <span>Reserve</span>
          </Link>
        )}
        <button
          type="button"
          aria-label="Scroll to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="grid h-10 w-10 sm:h-11 sm:w-11 place-items-center rounded-full border border-coastal-gold/40 bg-ocean-deep/90 text-coastal-gold shadow-2xl backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-terracotta hover:text-white cursor-pointer"
        >
          <ArrowUp size={18} />
        </button>
      </div>
    </>
  );
}
