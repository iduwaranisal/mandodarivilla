'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  deletePackageAction,
  deleteSeasonalRateAction,
  savePackageAction,
  saveSeasonalRateAction,
} from '@/actions/admin-cms';
import ImageUploadField from '@/components/admin/ImageUploadField';
import type {
  InventoryMode,
  SeasonalRateDoc,
  SiteSettings,
  VillaPackageDoc,
} from '@/types/villa';

interface PackagesManagerClientProps {
  packages: VillaPackageDoc[];
  seasonalRates: SeasonalRateDoc[];
  settings: SiteSettings;
}

export default function PackagesManagerClient({
  packages,
  seasonalRates,
  settings,
}: PackagesManagerClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [editingPkg, setEditingPkg] = useState<Partial<VillaPackageDoc> | null>(null);
  const [tagsText, setTagsText] = useState('');

  // Seasonal rate form
  const [rateLabel, setRateLabel] = useState('');
  const [ratePkgSlug, setRatePkgSlug] = useState('all');
  const [rateStart, setRateStart] = useState('');
  const [rateEnd, setRateEnd] = useState('');
  const [rateAmount, setRateAmount] = useState('');

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const openEditor = (pkg?: VillaPackageDoc) => {
    if (pkg) {
      setEditingPkg({ ...pkg });
      setTagsText(pkg.tags.join(', '));
    } else {
      setEditingPkg({
        slug: '',
        name: '',
        badge: '',
        capacity: 'Up to 2 Guests',
        maxGuests: 2,
        rate: 25000,
        rateLabel: `${settings.currency} 25,000 / night`,
        image: '/images/new-jpg/IMG_4980.jpg',
        shortDesc: '',
        description: '',
        tags: [],
        inventoryMode: 'single_wing',
        active: true,
        sortOrder: packages.length + 1,
      });
      setTagsText('Private Pool, Free Breakfast');
    }
  };

  const handleSavePackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    startTransition(async () => {
      const res = await savePackageAction({
        id: editingPkg.id,
        slug: (editingPkg.slug || '').trim().toLowerCase(),
        name: (editingPkg.name || '').trim(),
        badge: editingPkg.badge || '',
        capacity: editingPkg.capacity || '',
        maxGuests: Number(editingPkg.maxGuests) || 2,
        rate:
          editingPkg.rate === null || editingPkg.rate === undefined || Number.isNaN(Number(editingPkg.rate))
            ? null
            : Number(editingPkg.rate),
        rateLabel: editingPkg.rateLabel || '',
        image: editingPkg.image || '/images/new-jpg/IMG_4980.jpg',
        imagePublicId: editingPkg.imagePublicId,
        shortDesc: editingPkg.shortDesc || '',
        description: editingPkg.description || '',
        tags,
        inventoryMode: editingPkg.inventoryMode || 'entire_villa',
        active: editingPkg.active !== false,
        sortOrder: Number(editingPkg.sortOrder) || 1,
      });

      if (!res.ok) {
        notify('err', res.error || 'Could not save package.');
        return;
      }
      setEditingPkg(null);
      notify('ok', 'Package saved and live website updated!');
      router.refresh();
    });
  };

  const handleDeletePackage = (pkg: VillaPackageDoc) => {
    if (!confirm(`Delete package "${pkg.name}"?`)) return;
    startTransition(async () => {
      const res = await deletePackageAction(pkg.id);
      if (!res.ok) {
        notify('err', res.error || 'Failed to delete package.');
        return;
      }
      notify('ok', `Deleted package "${pkg.name}".`);
      router.refresh();
    });
  };

  const handleAddSeasonalRate = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveSeasonalRateAction({
        label: rateLabel,
        packageSlug: ratePkgSlug,
        startDate: rateStart,
        endDate: rateEnd,
        nightlyRate: Number(rateAmount),
        active: true,
      });
      if (!res.ok) {
        notify('err', res.error || 'Failed to save seasonal rate.');
        return;
      }
      setRateLabel('');
      setRateStart('');
      setRateEnd('');
      setRateAmount('');
      notify('ok', 'Seasonal rate added and active on booking calculator!');
      router.refresh();
    });
  };

  const handleDeleteSeasonal = (rate: SeasonalRateDoc) => {
    startTransition(async () => {
      const res = await deleteSeasonalRateAction(rate.id);
      if (!res.ok) {
        notify('err', res.error || 'Failed to delete rate.');
        return;
      }
      notify('ok', `Removed seasonal rate "${rate.label}".`);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-coastal-gold">
            Stay Options &amp; Revenue Control
          </span>
          <h1 className="font-serif text-3xl font-semibold text-white mt-1">
            Packages &amp; Pricing
          </h1>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-5 py-2.5 text-sm font-bold text-white shadow-lg cursor-pointer"
        >
          <Plus size={16} />
          Add New Package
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

      {/* Package Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className="rounded-3xl border border-white/10 bg-ocean-card/85 overflow-hidden flex flex-col"
          >
            <div className="relative h-48 overflow-hidden">
              <img src={pkg.image} alt={pkg.name} className="h-full w-full object-cover" />
              <div className="absolute top-3 left-3 flex gap-2">
                <span className="rounded-full bg-ocean-deep/90 px-3 py-1 text-[11px] font-bold text-coastal-gold border border-white/10">
                  {pkg.badge || pkg.capacity}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                    pkg.active
                      ? 'bg-emerald-500/85 text-white'
                      : 'bg-slate-600/90 text-slate-200'
                  }`}
                >
                  {pkg.active ? 'Active' : 'Hidden'}
                </span>
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <h2 className="font-serif text-2xl font-semibold text-white">{pkg.name}</h2>
                <span className="text-sm font-bold text-coastal-gold">{pkg.rateLabel}</span>
              </div>
              <p className="text-xs text-terracotta font-semibold mb-2">{pkg.shortDesc}</p>
              <p className="text-xs text-sand-light/70 mb-4 flex-1">{pkg.description}</p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-sand-light/65">
                <span>
                  Slug: <code className="text-coastal-gold">{pkg.slug}</code> &bull; Max {pkg.maxGuests} adults &bull;{' '}
                  <strong className="text-sand-light">
                    {pkg.inventoryMode === 'single_wing' ? '1 Room / Wing' : 'Full Villa (Both Rooms)'}
                  </strong>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEditor(pkg)}
                    className="rounded-xl border border-white/20 bg-white/5 px-3.5 py-1.5 font-semibold text-white hover:border-coastal-gold hover:text-coastal-gold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDeletePackage(pkg)}
                    className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Package Editor Form */}
      {editingPkg && (
        <form
          onSubmit={handleSavePackage}
          className="rounded-3xl border border-terracotta/40 bg-ocean-card p-6 sm:p-7 flex flex-col gap-5 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="font-serif text-2xl font-semibold text-white">
              {editingPkg.id ? `Edit ${editingPkg.name}` : 'Create Stay Package'}
            </h3>
            <button
              type="button"
              onClick={() => setEditingPkg(null)}
              className="text-xs font-semibold text-sand-light/70 hover:text-white cursor-pointer"
            >
              Close &times;
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Package Name *
              </label>
              <input
                type="text"
                required
                value={editingPkg.name || ''}
                onChange={(e) => setEditingPkg({ ...editingPkg, name: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                URL Slug * (lowercase-hyphens)
              </label>
              <input
                type="text"
                required
                value={editingPkg.slug || ''}
                onChange={(e) => setEditingPkg({ ...editingPkg, slug: e.target.value })}
                placeholder="entire-twin-villa"
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Top Badge
              </label>
              <input
                type="text"
                value={editingPkg.badge || ''}
                onChange={(e) => setEditingPkg({ ...editingPkg, badge: e.target.value })}
                placeholder="Full Villa • Up to 4 Guests"
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Nightly Rate ({settings.currency}) — blank for quote
              </label>
              <input
                type="number"
                min={0}
                value={editingPkg.rate ?? ''}
                onChange={(e) => {
                  const val = e.target.value === '' ? null : Number(e.target.value);
                  setEditingPkg({
                    ...editingPkg,
                    rate: val,
                    rateLabel:
                      val !== null
                        ? `${settings.currency} ${val.toLocaleString()} / night`
                        : 'Direct Quote',
                  });
                }}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Display Rate Label *
              </label>
              <input
                type="text"
                required
                value={editingPkg.rateLabel || ''}
                onChange={(e) => setEditingPkg({ ...editingPkg, rateLabel: e.target.value })}
                placeholder="LKR 30,000 / night"
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                  Max Adults
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={editingPkg.maxGuests ?? 2}
                  onChange={(e) => setEditingPkg({ ...editingPkg, maxGuests: Number(e.target.value) })}
                  className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                  Order
                </label>
                <input
                  type="number"
                  value={editingPkg.sortOrder ?? 1}
                  onChange={(e) => setEditingPkg({ ...editingPkg, sortOrder: Number(e.target.value) })}
                  className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Inventory Lock Mode *
              </label>
              <select
                value={editingPkg.inventoryMode || 'entire_villa'}
                onChange={(e) =>
                  setEditingPkg({ ...editingPkg, inventoryMode: e.target.value as InventoryMode })
                }
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              >
                <option value="entire_villa">Full Villa — Locks Both Rooms (Room 1 + Room 2)</option>
                <option value="single_wing">Single Room / Wing — Locks 1 Room (2 Separate Bookings Allowed)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Capacity Label
              </label>
              <input
                type="text"
                value={editingPkg.capacity || ''}
                onChange={(e) => setEditingPkg({ ...editingPkg, capacity: e.target.value })}
                placeholder="Up to 4 Adults"
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>
          </div>

          <ImageUploadField
            label="Package Cover Photo"
            value={editingPkg.image || ''}
            folder="packages"
            onChange={(url, publicId) =>
              setEditingPkg({ ...editingPkg, image: url, imagePublicId: publicId })
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Short Highlights Line
              </label>
              <input
                type="text"
                value={editingPkg.shortDesc || ''}
                onChange={(e) => setEditingPkg({ ...editingPkg, shortDesc: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Feature Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
              Full Description
            </label>
            <textarea
              rows={3}
              value={editingPkg.description || ''}
              onChange={(e) => setEditingPkg({ ...editingPkg, description: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
            <label className="inline-flex items-center gap-2 text-sm text-sand-light cursor-pointer">
              <input
                type="checkbox"
                checked={editingPkg.active !== false}
                onChange={(e) => setEditingPkg({ ...editingPkg, active: e.target.checked })}
                className="accent-terracotta h-4 w-4"
              />
              Visible &amp; Bookable on Website
            </label>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
                className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-sand-light cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-2.5 text-sm font-bold text-white shadow-lg cursor-pointer"
              >
                <Save size={15} />
                {isPending ? 'Saving...' : 'Save Package'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Seasonal / Special Nightly Rates */}
      <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={18} className="text-coastal-gold" />
          <h2 className="font-serif text-2xl font-semibold text-white">
            Seasonal &amp; Peak Date Pricing Overrides
          </h2>
        </div>
        <p className="text-xs text-sand-light/65 mb-5">
          Set custom nightly rates for peak holidays (e.g. Christmas, New Year, April Avurudu). The live booking calculator automatically applies these rates per night.
        </p>

        <form onSubmit={handleAddSeasonalRate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 mb-6">
          <input
            type="text"
            required
            placeholder="Season label (e.g. Dec Peak)"
            value={rateLabel}
            onChange={(e) => setRateLabel(e.target.value)}
            className="lg:col-span-2 rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
          />
          <select
            value={ratePkgSlug}
            onChange={(e) => setRatePkgSlug(e.target.value)}
            className="rounded-xl border border-white/15 bg-ocean-deep px-3 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
          >
            <option value="all">All Packages</option>
            {packages.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            required
            value={rateStart}
            onChange={(e) => setRateStart(e.target.value)}
            className="rounded-xl border border-white/15 bg-ocean-deep px-3 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
          />
          <input
            type="date"
            required
            value={rateEnd}
            min={rateStart}
            onChange={(e) => setRateEnd(e.target.value)}
            className="rounded-xl border border-white/15 bg-ocean-deep px-3 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
          />
          <div className="flex gap-2">
            <input
              type="number"
              required
              min={0}
              placeholder={`Rate (${settings.currency})`}
              value={rateAmount}
              onChange={(e) => setRateAmount(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
            />
            <button
              type="submit"
              disabled={isPending}
              className="shrink-0 rounded-xl bg-terracotta px-4 py-2.5 text-sm font-bold text-white hover:bg-terracotta-dark cursor-pointer"
            >
              Add
            </button>
          </div>
        </form>

        {seasonalRates.length === 0 ? (
          <p className="text-xs text-sand-light/55">No seasonal pricing rules set — base package rates apply year-round.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {seasonalRates.map((sr) => (
              <div
                key={sr.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-ocean-deep/75 px-4 py-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-white">{sr.label}</span>
                  <span className="ml-2 text-xs text-sand-light/60">
                    ({sr.packageSlug === 'all' ? 'All packages' : sr.packageSlug})
                  </span>
                  <div className="text-xs text-sand-light/70">
                    {sr.startDate} to {sr.endDate}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-coastal-gold">
                    {settings.currency} {sr.nightlyRate.toLocaleString()} / night
                  </span>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDeleteSeasonal(sr)}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-rose-400/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
