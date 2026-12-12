'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Save,
} from 'lucide-react';
import { updateSiteSettingsAction } from '@/actions/admin-cms';
import { changeAdminPasswordAction } from '@/actions/auth';
import ImageUploadField from '@/components/admin/ImageUploadField';
import type { SiteSettings } from '@/types/villa';

interface SettingsManagerClientProps {
  initialSettings: SiteSettings;
}

export default function SettingsManagerClient({
  initialSettings,
}: SettingsManagerClientProps) {
  const router = useRouter();
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Password Change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateSiteSettingsAction(settings);
      if (!res.ok) {
        notify('err', res.error || 'Could not save settings.');
      } else {
        notify('ok', 'All settings, contact details, and booking rules published live!');
        router.refresh();
      }
    });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      notify('err', 'New passwords do not match.');
      return;
    }
    startTransition(async () => {
      const res = await changeAdminPasswordAction({
        currentPassword,
        newPassword,
      });
      if (!res.ok) {
        notify('err', res.error || 'Failed to update password.');
      } else {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        notify('ok', 'Admin password updated securely!');
      }
    });
  };

  const inputCls =
    'w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none';
  const labelCls = 'block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1';

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-coastal-gold">
            Brand, Contact &amp; Booking Engine Rules
          </span>
          <h1 className="font-serif text-3xl font-semibold text-white mt-1">
            Settings &amp; Contact Details
          </h1>
        </div>
        <button
          type="submit"
          form="settings-form"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-2.5 text-sm font-bold text-white shadow-lg cursor-pointer disabled:opacity-50"
        >
          <Save size={15} />
          {isPending ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
            toast.type === 'ok'
              ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100'
              : 'border-rose-400/40 bg-rose-500/15 text-rose-100'
          }`}
        >
          {toast.type === 'ok' ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
          <span>{toast.text}</span>
        </div>
      )}

      <form id="settings-form" onSubmit={handleSaveSettings} className="flex flex-col gap-6">
        {/* Brand & Logo */}
        <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
          <h2 className="font-serif text-2xl font-semibold text-white">Brand Identity &amp; Logo</h2>

          <ImageUploadField
            label="Villa Logo"
            value={settings.logoUrl}
            folder="brand"
            onChange={(url, publicId) =>
              setSettings({ ...settings, logoUrl: url, logoPublicId: publicId })
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Villa Full Name</label>
              <input
                type="text"
                value={settings.name}
                onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Header Brand Title</label>
              <input
                type="text"
                value={settings.brandTitle}
                onChange={(e) => setSettings({ ...settings, brandTitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Header Subtitle</label>
              <input
                type="text"
                value={settings.brandSubtitle}
                onChange={(e) => setSettings({ ...settings, brandSubtitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Location Tagline</label>
              <input
                type="text"
                value={settings.tagline}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Property Size</label>
              <input
                type="text"
                value={settings.propertySize}
                onChange={(e) => setSettings({ ...settings, propertySize: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Currency Code</label>
              <input
                type="text"
                value={settings.currency}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value.toUpperCase() })}
                className={inputCls}
              />
            </div>
          </div>
        </section>

        {/* Contact & Channels */}
        <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
          <h2 className="font-serif text-2xl font-semibold text-white">Contact Details &amp; Social Links</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Phone (International)</label>
              <input
                type="text"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Display Phone</label>
              <input
                type="text"
                value={settings.displayPhone}
                onChange={(e) => setSettings({ ...settings, displayPhone: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Email Address</label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>WhatsApp URL</label>
              <input
                type="url"
                value={settings.whatsappUrl}
                onChange={(e) => setSettings({ ...settings, whatsappUrl: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Facebook URL</label>
              <input
                type="url"
                value={settings.facebookUrl}
                onChange={(e) => setSettings({ ...settings, facebookUrl: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Booking.com Listing URL</label>
              <input
                type="url"
                value={settings.bookingUrl}
                onChange={(e) => setSettings({ ...settings, bookingUrl: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Airbnb Listing URL</label>
              <input
                type="url"
                value={settings.airbnbUrl || ''}
                onChange={(e) => setSettings({ ...settings, airbnbUrl: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Full Street Address</label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Short Address</label>
              <input
                type="text"
                value={settings.shortAddress}
                onChange={(e) => setSettings({ ...settings, shortAddress: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Google Maps URL</label>
              <input
                type="url"
                value={settings.mapsUrl}
                onChange={(e) => setSettings({ ...settings, mapsUrl: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Maps Embed Query</label>
              <input
                type="text"
                value={settings.mapsEmbedQuery}
                onChange={(e) => setSettings({ ...settings, mapsEmbedQuery: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        </section>

        {/* Booking Engine & House Policies */}
        <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
          <h2 className="font-serif text-2xl font-semibold text-white">Booking Rules &amp; Policies</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className={labelCls}>Check-in Window</label>
              <input
                type="text"
                value={settings.checkInWindow}
                onChange={(e) => setSettings({ ...settings, checkInWindow: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Check-out Window</label>
              <input
                type="text"
                value={settings.checkOutWindow}
                onChange={(e) => setSettings({ ...settings, checkOutWindow: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Payment Methods Label</label>
              <input
                type="text"
                value={settings.paymentMethodsText}
                onChange={(e) => setSettings({ ...settings, paymentMethodsText: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>House Rules Summary</label>
              <input
                type="text"
                value={settings.houseRulesText}
                onChange={(e) => setSettings({ ...settings, houseRulesText: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Min Nights</label>
              <input
                type="number"
                min={1}
                value={settings.minNights}
                onChange={(e) => setSettings({ ...settings, minNights: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Max Nights</label>
              <input
                type="number"
                min={1}
                value={settings.maxNights}
                onChange={(e) => setSettings({ ...settings, maxNights: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Default Online Booking Status</label>
              <select
                value={settings.defaultBookingStatus}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    defaultBookingStatus: e.target.value as 'pending' | 'confirmed',
                  })
                }
                className={inputCls}
              >
                <option value="pending">Pending Review (Locks Dates Immediately)</option>
                <option value="confirmed">Auto-Confirmed (Locks Dates Immediately)</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.onlineBookingEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, onlineBookingEnabled: e.target.checked })
                  }
                  className="accent-terracotta h-4 w-4"
                />
                Online Instant Booking Enabled
              </label>
            </div>
          </div>
        </section>

        {/* SEO & Footer */}
        <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
          <h2 className="font-serif text-2xl font-semibold text-white">SEO &amp; Footer</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>SEO Browser Title</label>
              <input
                type="text"
                value={settings.seoTitle}
                onChange={(e) => setSettings({ ...settings, seoTitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Footer Copyright Line</label>
              <input
                type="text"
                value={settings.footerCopyright}
                onChange={(e) => setSettings({ ...settings, footerCopyright: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>SEO Meta Description</label>
              <textarea
                rows={2}
                value={settings.seoDescription}
                onChange={(e) => setSettings({ ...settings, seoDescription: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Footer Right Badges Text</label>
              <input
                type="text"
                value={settings.footerBadges}
                onChange={(e) => setSettings({ ...settings, footerBadges: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        </section>
      </form>

      {/* Admin Password Security */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4"
      >
        <div className="flex items-center gap-2">
          <KeyRound size={18} className="text-coastal-gold" />
          <h2 className="font-serif text-2xl font-semibold text-white">Admin Account Security</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Confirm New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-full border border-coastal-gold/40 bg-terracotta/15 px-6 py-2.5 text-sm font-bold text-coastal-gold hover:bg-terracotta hover:text-white transition-colors cursor-pointer"
          >
            Update Admin Password
          </button>
        </div>
      </form>
    </div>
  );
}
