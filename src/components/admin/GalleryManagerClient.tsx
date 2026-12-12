'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Save,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  deleteGalleryPhotoAction,
  updateGalleryPhotoAction,
  uploadGalleryPhotosAction,
} from '@/actions/admin-cms';
import type { GalleryCategory, GalleryPhotoDoc } from '@/types/villa';

interface GalleryManagerClientProps {
  photos: GalleryPhotoDoc[];
}

const CATEGORIES: { id: GalleryCategory; label: string }[] = [
  { id: 'exterior', label: 'Villa & Garden' },
  { id: 'pool', label: 'Private Pool' },
  { id: 'interior', label: 'Bedrooms & Kitchen' },
  { id: 'bath', label: 'Bathrooms' },
];

export default function GalleryManagerClient({ photos }: GalleryManagerClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState<'all' | GalleryCategory>('all');
  const [uploadCat, setUploadCat] = useState<GalleryCategory>('pool');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const visiblePhotos = filter === 'all' ? photos : photos.filter((p) => p.cat === filter);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const files = fileInputRef.current?.files;
    if (!files || files.length === 0) {
      notify('err', 'Please choose one or more image files.');
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('cat', uploadCat);
      fd.append('caption', uploadCaption);
      for (const file of Array.from(files)) {
        fd.append('files', file);
      }
      const res = await uploadGalleryPhotosAction(fd);
      if (!res.ok) {
        notify('err', res.error || 'Upload failed.');
      } else {
        setUploadCaption('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        notify('ok', `Uploaded ${res.count} photo(s) to Cloudinary and published to gallery!`);
        router.refresh();
      }
    } catch {
      notify('err', 'Upload failed. Please check file size (max ~10MB total per batch).');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = (photo: GalleryPhotoDoc) => {
    if (!confirm(`Delete photo "${photo.caption}"?`)) return;
    startTransition(async () => {
      const res = await deleteGalleryPhotoAction(photo.id);
      if (!res.ok) {
        notify('err', res.error || 'Could not delete photo.');
      } else {
        notify('ok', 'Photo removed from gallery.');
        router.refresh();
      }
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-coastal-gold">
          Cloudinary Media Library
        </span>
        <h1 className="font-serif text-3xl font-semibold text-white mt-1">
          Photo Gallery ({photos.length} Photos)
        </h1>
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

      {/* Cloudinary Multi-Upload Box */}
      <form
        onSubmit={handleUploadSubmit}
        className="rounded-3xl border border-terracotta/35 bg-ocean-card/85 p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-center gap-2">
          <UploadCloud size={20} className="text-coastal-gold" />
          <h2 className="font-serif text-xl font-semibold text-white">
            Upload New Photos to Cloudinary
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
              Category
            </label>
            <select
              value={uploadCat}
              onChange={(e) => setUploadCat(e.target.value as GalleryCategory)}
              className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
              Caption (optional — uses filename if blank)
            </label>
            <input
              type="text"
              value={uploadCaption}
              onChange={(e) => setUploadCaption(e.target.value)}
              placeholder="e.g. Evening lights around the pool"
              className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
              Select Image File(s) *
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              required
              className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3 py-2 text-xs text-sand-light file:mr-3 file:rounded-lg file:border-0 file:bg-terracotta file:px-3 file:py-1 file:text-xs file:font-bold file:text-white cursor-pointer"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-2.5 text-sm font-bold text-white shadow-lg disabled:opacity-50 cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Uploading to Cloudinary...
              </>
            ) : (
              <>
                <UploadCloud size={15} />
                Upload &amp; Add to Gallery
              </>
            )}
          </button>
        </div>
      </form>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`rounded-full px-4 py-2 text-xs font-semibold border cursor-pointer ${
            filter === 'all'
              ? 'bg-terracotta border-terracotta text-white'
              : 'bg-white/5 border-white/10 text-sand-light/75'
          }`}
        >
          All ({photos.length})
        </button>
        {CATEGORIES.map((c) => {
          const count = photos.filter((p) => p.cat === c.id).length;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setFilter(c.id)}
              className={`rounded-full px-4 py-2 text-xs font-semibold border cursor-pointer ${
                filter === c.id
                  ? 'bg-terracotta border-terracotta text-white'
                  : 'bg-white/5 border-white/10 text-sand-light/75'
              }`}
            >
              {c.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Photo Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visiblePhotos.map((photo) => (
          <GalleryPhotoCard
            key={photo.id}
            photo={photo}
            disabled={isPending}
            onDelete={() => handleDelete(photo)}
            onSaved={(msg) => {
              notify('ok', msg);
              router.refresh();
            }}
            onError={(msg) => notify('err', msg)}
          />
        ))}
      </div>
    </div>
  );
}

function GalleryPhotoCard({
  photo,
  disabled,
  onDelete,
  onSaved,
  onError,
}: {
  photo: GalleryPhotoDoc;
  disabled: boolean;
  onDelete: () => void;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [caption, setCaption] = useState(photo.caption);
  const [cat, setCat] = useState<GalleryCategory>(photo.cat);
  const [sortOrder, setSortOrder] = useState(photo.sortOrder);
  const [active, setActive] = useState(photo.active);
  const [saving, startTransition] = useTransition();

  const dirty =
    caption !== photo.caption ||
    cat !== photo.cat ||
    sortOrder !== photo.sortOrder ||
    active !== photo.active;

  const handleSave = () => {
    startTransition(async () => {
      const res = await updateGalleryPhotoAction({
        id: photo.id,
        caption,
        cat,
        sortOrder,
        active,
      });
      if (!res.ok) onError(res.error || 'Failed to update photo.');
      else onSaved('Photo updated!');
    });
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-ocean-card/85 overflow-hidden flex flex-col">
      <div className="relative aspect-[4/3] bg-ocean-deep">
        <img
          src={photo.src}
          alt={photo.caption}
          loading="lazy"
          className={`h-full w-full object-cover ${active ? '' : 'opacity-40 grayscale'}`}
        />
        {photo.publicId && (
          <span className="absolute top-2 left-2 rounded-full bg-ocean-deep/85 px-2 py-0.5 text-[10px] font-semibold text-sky-300 border border-sky-400/25">
            Cloudinary
          </span>
        )}
      </div>

      <div className="p-3.5 flex flex-col gap-2.5 flex-1">
        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          className="w-full rounded-lg border border-white/15 bg-ocean-deep px-2.5 py-1.5 text-xs text-white focus:border-terracotta focus:outline-none"
        />

        <div className="grid grid-cols-2 gap-2">
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value as GalleryCategory)}
            className="rounded-lg border border-white/15 bg-ocean-deep px-2 py-1.5 text-xs text-white focus:border-terracotta focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            title="Display Order"
            className="rounded-lg border border-white/15 bg-ocean-deep px-2 py-1.5 text-xs text-white focus:border-terracotta focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 mt-auto">
          <label className="inline-flex items-center gap-1.5 text-[11px] text-sand-light/80 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="accent-terracotta"
            />
            Visible
          </label>

          <div className="flex items-center gap-1.5">
            {dirty && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Save size={12} />
                Save
              </button>
            )}
            <button
              type="button"
              disabled={disabled || saving}
              onClick={onDelete}
              title="Delete Photo"
              className="grid h-7 w-7 place-items-center rounded-lg border border-rose-400/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
