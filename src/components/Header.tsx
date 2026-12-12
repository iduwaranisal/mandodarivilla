'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import type { SiteSettings } from '@/types/villa';

interface HeaderProps {
  settings: SiteSettings;
}

export default function Header({ settings }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const isBooking = pathname === '/booking';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { href: isBooking ? '/#story' : '#story', label: 'The Villa' },
    { href: isBooking ? '/#amenities' : '#amenities', label: 'Amenities' },
    { href: isBooking ? '/#suites' : '#suites', label: 'Rates & Stay' },
    { href: isBooking ? '/#gallery' : '#gallery', label: 'Gallery' },
    { href: isBooking ? '/#location' : '#location', label: 'Location & FAQ' },
  ];

  return (
    <header
      id="top"
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
        scrolled || isBooking || menuOpen
          ? 'bg-ocean-deep/92 backdrop-blur-lg py-3 border-b border-white/10 shadow-xl'
          : 'bg-transparent py-4 sm:py-5'
      }`}
    >
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2 sm:gap-3 shrink-0">
          <img
            src={settings.logoUrl || '/images/logo.jpg'}
            alt={`${settings.name} Logo`}
            className="h-9 w-9 sm:h-11 sm:w-11 shrink-0 rounded-full object-cover border-2 border-terracotta/70 shadow-md"
          />
          <span className="flex flex-col leading-tight">
            <span className="font-serif text-base sm:text-xl font-bold tracking-wide text-sand-light whitespace-nowrap">
              {settings.brandTitle || 'MANDODARI'}
            </span>
            <span className="text-[9.5px] sm:text-[11px] uppercase tracking-[0.08em] sm:tracking-[0.18em] text-coastal-gold whitespace-nowrap">
              {settings.brandSubtitle || 'Twin Villa • Tangalle'}
            </span>
          </span>
        </Link>

        <ul className="hidden lg:flex items-center gap-7 text-sm font-medium text-sand-light/80">
          {navItems.map((item) => (
            <li key={item.label}>
              <Link
                href={item.href}
                className="relative py-1 transition-colors hover:text-white after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-0 after:bg-terracotta after:transition-all hover:after:w-full"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {isBooking ? (
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/5 px-3 py-1.5 sm:px-5 sm:py-2.5 text-[11px] sm:text-sm font-semibold text-white backdrop-blur-md transition-all hover:border-terracotta hover:text-coastal-gold whitespace-nowrap"
            >
              &larr; Home
            </Link>
          ) : (
            <Link
              href="/booking"
              className="btn-shimmer inline-flex items-center justify-center rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-3.5 py-2 sm:px-6 sm:py-2.5 text-[11px] sm:text-sm font-bold text-white shadow-lg shadow-terracotta/25 transition-all hover:-translate-y-0.5 whitespace-nowrap"
            >
              Reserve
            </Link>
          )}

          <button
            type="button"
            aria-label="Toggle Navigation"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/5 text-white transition-colors hover:border-terracotta hover:text-coastal-gold cursor-pointer"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-ocean-deep/98 backdrop-blur-xl px-4 py-4 shadow-2xl">
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-4 py-3 text-base font-medium text-sand-light/85 transition-colors hover:bg-white/5 hover:text-coastal-gold"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
