import Link from 'next/link';
import type { SiteSettings } from '@/types/villa';

interface FooterProps {
  settings: SiteSettings;
}

export default function Footer({ settings }: FooterProps) {
  return (
    <footer id="site-footer" className="border-t border-white/10 bg-[#0b1520] pt-14 pb-8 sm:pt-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] mb-12">
          <div>
            <Link href="/" className="inline-flex items-center gap-3 mb-4">
              <img
                src={settings.logoUrl || '/images/logo.jpg'}
                alt={`${settings.name} Logo`}
                className="h-11 w-11 rounded-full object-cover border-2 border-terracotta/70"
              />
              <span className="flex flex-col leading-tight">
                <span className="font-serif text-xl font-bold tracking-wide text-white">
                  {settings.brandTitle || 'MANDODARI'}
                </span>
                <span className="text-[11px] uppercase tracking-[0.2em] text-coastal-gold">
                  {settings.brandSubtitle || 'Twin Villa'}
                </span>
              </span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-sand-light/70">
              {settings.tagline}. {settings.address}.
            </p>
          </div>

          <div>
            <h4 className="font-serif text-xl font-semibold text-coastal-gold mb-4">Explore</h4>
            <ul className="flex flex-col gap-2.5 text-sm text-sand-light/70">
              <li><Link href="/#story" className="hover:text-terracotta transition-colors">The Villa Story</Link></li>
              <li><Link href="/#suites" className="hover:text-terracotta transition-colors">Rates &amp; Packages</Link></li>
              <li><Link href="/#gallery" className="hover:text-terracotta transition-colors">Photo Gallery</Link></li>
              <li><Link href="/booking" className="hover:text-terracotta transition-colors">Live Booking Calendar</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-xl font-semibold text-coastal-gold mb-4">Guest Info</h4>
            <ul className="flex flex-col gap-2.5 text-sm text-sand-light/70">
              <li><Link href="/#location" className="hover:text-terracotta transition-colors">Beaches &amp; Directions</Link></li>
              <li><Link href="/#faq" className="hover:text-terracotta transition-colors">Common Questions</Link></li>
              <li>Check in: {settings.checkInWindow}</li>
              <li>Check out: {settings.checkOutWindow}</li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-xl font-semibold text-coastal-gold mb-4">Direct Channels</h4>
            <ul className="flex flex-col gap-2.5 text-sm text-sand-light/70">
              <li>
                <a href={`tel:${settings.phone.replace(/\s+/g, '')}`} className="hover:text-terracotta transition-colors">
                  {settings.displayPhone} ({settings.phone})
                </a>
              </li>
              <li>
                <a href={`mailto:${settings.email}`} className="hover:text-terracotta transition-colors break-all">
                  {settings.email}
                </a>
              </li>
              {settings.whatsappUrl && (
                <li>
                  <a href={settings.whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-terracotta transition-colors">
                    WhatsApp Direct
                  </a>
                </li>
              )}
              {settings.facebookUrl && (
                <li>
                  <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-terracotta transition-colors">
                    Facebook Page
                  </a>
                </li>
              )}
              {settings.bookingUrl && (
                <li>
                  <a href={settings.bookingUrl} target="_blank" rel="noopener noreferrer" className="hover:text-terracotta transition-colors">
                    Booking.com Listing
                  </a>
                </li>
              )}
              {settings.airbnbUrl && (
                <li>
                  <a href={settings.airbnbUrl} target="_blank" rel="noopener noreferrer" className="hover:text-terracotta transition-colors">
                    Airbnb Listing
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-white/10 pt-6 text-xs sm:text-sm text-sand-light/60">
          <span>{settings.footerCopyright}</span>
          <span>
            Developed by{' '}
            <a
              href="https://raveliant.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-coastal-gold hover:text-terracotta transition-colors"
            >
              raveliant.com
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
