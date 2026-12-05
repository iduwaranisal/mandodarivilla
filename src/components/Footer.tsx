import Link from 'next/link';
import { VILLA_INFO } from '@/data/villaData';

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#0b1520] pt-14 pb-8 sm:pt-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] mb-12">
          <div>
            <Link href="/" className="inline-flex items-center gap-3 mb-4">
              <img
                src="/images/logo.jpg"
                alt="Mandodari Twin Villa Logo"
                className="h-11 w-11 rounded-full object-cover border-2 border-terracotta/70"
              />
              <span className="flex flex-col leading-tight">
                <span className="font-serif text-xl font-bold tracking-wide text-white">MANDODARI</span>
                <span className="text-[11px] uppercase tracking-[0.2em] text-coastal-gold">Twin Villa</span>
              </span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-sand-light/70">
              {VILLA_INFO.tagline}. {VILLA_INFO.address}.
            </p>
          </div>

          <div>
            <h4 className="font-serif text-xl font-semibold text-coastal-gold mb-4">Explore</h4>
            <ul className="flex flex-col gap-2.5 text-sm text-sand-light/70">
              <li><Link href="/#story" className="hover:text-terracotta transition-colors">The Villa Story</Link></li>
              <li><Link href="/#suites" className="hover:text-terracotta transition-colors">Rates &amp; Packages</Link></li>
              <li><Link href="/#gallery" className="hover:text-terracotta transition-colors">Photo Gallery</Link></li>
              <li><Link href="/booking" className="hover:text-terracotta transition-colors">Date Planner &amp; Booking</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-xl font-semibold text-coastal-gold mb-4">Guest Info</h4>
            <ul className="flex flex-col gap-2.5 text-sm text-sand-light/70">
              <li><Link href="/#location" className="hover:text-terracotta transition-colors">Beaches &amp; Directions</Link></li>
              <li><Link href="/#faq" className="hover:text-terracotta transition-colors">Frequently Asked Questions</Link></li>
              <li>Check-in: {VILLA_INFO.checkInWindow}</li>
              <li>Check-out: {VILLA_INFO.checkOutWindow}</li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-xl font-semibold text-coastal-gold mb-4">Direct Channels</h4>
            <ul className="flex flex-col gap-2.5 text-sm text-sand-light/70">
              <li><a href={`tel:${VILLA_INFO.phone.replace(/\s+/g, '')}`} className="hover:text-terracotta transition-colors">{VILLA_INFO.displayPhone} ({VILLA_INFO.phone})</a></li>
              <li><a href={`mailto:${VILLA_INFO.email}`} className="hover:text-terracotta transition-colors break-all">{VILLA_INFO.email}</a></li>
              <li><a href={VILLA_INFO.whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-terracotta transition-colors">WhatsApp Direct</a></li>
              <li><a href={VILLA_INFO.facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-terracotta transition-colors">Facebook Page</a></li>
              <li><a href={VILLA_INFO.bookingUrl} target="_blank" rel="noopener noreferrer" className="hover:text-terracotta transition-colors">Booking.com Listing</a></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/10 pt-6 text-xs sm:text-sm text-sand-light/60">
          <span>&copy; 2026 Mandodari Twin Villa, Goyambokka, Tangalle, Sri Lanka.</span>
          <span>Visa &bull; Mastercard &bull; Cash &bull; 350m to Goyambokka Beach</span>
        </div>
      </div>
    </footer>
  );
}
