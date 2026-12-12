'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarDays,
  CalendarRange,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Tag,
  X,
} from 'lucide-react';
import { logoutAdminAction } from '@/actions/auth';

interface AdminSidebarProps {
  username: string;
  logoUrl: string;
  villaName: string;
}

const NAV_LINKS = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/admin/bookings', label: 'Bookings', icon: CalendarDays, exact: false },
  { href: '/admin/calendar', label: 'Calendar & Blocks', icon: CalendarRange, exact: false },
  { href: '/admin/packages', label: 'Packages & Pricing', icon: Tag, exact: false },
  { href: '/admin/gallery', label: 'Photo Gallery', icon: ImageIcon, exact: false },
  { href: '/admin/content', label: 'Website Content & FAQ', icon: FileText, exact: false },
  { href: '/admin/settings', label: 'Settings & Contact', icon: Settings, exact: false },
];

export default function AdminSidebar({
  username,
  logoUrl,
  villaName,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <img
          src={logoUrl || '/images/logo.jpg'}
          alt={villaName}
          className="h-10 w-10 rounded-full object-cover border-2 border-terracotta/70 shrink-0"
        />
        <div className="min-w-0">
          <div className="font-serif text-base font-bold text-white truncate">
            {villaName}
          </div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-coastal-gold">
            Admin Console
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-1">
        {NAV_LINKS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-terracotta/20 text-coastal-gold border border-terracotta/35 shadow-sm'
                  : 'text-sand-light/75 hover:bg-white/5 hover:text-white border border-transparent'
              }`}
            >
              <Icon size={17} className="shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4 flex flex-col gap-2">
        <div className="px-2 pb-1 text-xs text-sand-light/55">
          Signed in as <strong className="text-sand-light/90">{username}</strong>
        </div>

        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-sand-light hover:border-coastal-gold hover:text-coastal-gold transition-colors"
        >
          <ExternalLink size={14} />
          View Live Website
        </Link>

        <form action={logoutAdminAction}>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 transition-colors cursor-pointer"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#0b1520]/95 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <img
            src={logoUrl || '/images/logo.jpg'}
            alt={villaName}
            className="h-8 w-8 rounded-full object-cover border border-terracotta/70"
          />
          <span className="font-serif text-sm font-bold text-white">{villaName} Admin</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="grid h-9 w-9 place-items-center rounded-xl border border-white/15 bg-white/5 text-white cursor-pointer"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#0b1520] border-r border-white/10 shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/10 bg-[#0b1520] sticky top-0 h-screen">
        {navContent}
      </aside>
    </>
  );
}
