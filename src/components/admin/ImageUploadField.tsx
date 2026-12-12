'use client';

import { useRef, useState } from 'react';
import { Upload, Loader2, Check } from 'lucide-react';
import { uploadImageAction } from '@/actions/media';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  folder?: string;
  onChange: (url: string, publicId?: string) => void;
  compact?: boolean;
}

export default function ImageUploadField({
  label,
  value,
  folder = 'cms',
  onChange,
  compact = false,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justUploaded, setJustUploaded] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    setJustUploaded(false);

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await uploadImageAction(fd);
      if (!res.ok) {
        setError(res.error);
      } else {
        onChange(res.url, res.publicId);
        setJustUploaded(true);
        setTimeout(() => setJustUploaded(false), 3000);
      }
    } catch {
      setError('Upload failed. Please try again.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-semibold uppercase tracking-wider text-sand-light/75">
        {label}
      </label>

      <div className={`flex ${compact ? 'flex-row items-center' : 'flex-col sm:flex-row sm:items-center'} gap-3`}>
        {value && (
          <img
            src={value}
            alt={label}
            className={`${compact ? 'h-14 w-20' : 'h-20 w-32'} rounded-xl object-cover border border-white/15 bg-ocean-deep shrink-0`}
          />
        )}

        <div className="flex-1 flex flex-col gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta/45 bg-terracotta/15 px-3.5 py-2 text-xs font-semibold text-coastal-gold hover:bg-terracotta hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Uploading to Cloudinary...
                </>
              ) : justUploaded ? (
                <>
                  <Check size={14} />
                  Uploaded!
                </>
              ) : (
                <>
                  <Upload size={14} />
                  Upload Image
                </>
              )}
            </button>
          </div>

          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/images/... or https://res.cloudinary.com/..."
            className="w-full rounded-xl border border-white/15 bg-ocean-deep/80 px-3 py-2 text-xs text-sand-light/90 placeholder:text-sand-light/35 focus:border-terracotta focus:outline-none"
          />

          {error && <p className="text-xs text-rose-300">{error}</p>}
        </div>
      </div>
    </div>
  );
}
