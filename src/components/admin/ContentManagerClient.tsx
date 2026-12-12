'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  deleteFaqAction,
  saveFaqAction,
  updateSiteContentAction,
} from '@/actions/admin-cms';
import ImageUploadField from '@/components/admin/ImageUploadField';
import type {
  AmenityIconKey,
  FaqItemDoc,
  SiteContent,
} from '@/types/villa';

interface ContentManagerClientProps {
  initialContent: SiteContent;
  faqs: FaqItemDoc[];
}

type TabKey = 'hero' | 'amenities' | 'explore' | 'booking' | 'faqs';

const ICON_OPTIONS: AmenityIconKey[] = [
  'waves',
  'umbrella',
  'utensils',
  'sparkles',
  'wifi',
  'car',
  'sun',
  'shield',
  'coffee',
  'bed',
  'trees',
  'map-pin',
];

export default function ContentManagerClient({
  initialContent,
  faqs,
}: ContentManagerClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>('hero');
  const [content, setContent] = useState<SiteContent>(initialContent);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // New FAQ form
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const handleSaveContent = () => {
    startTransition(async () => {
      const res = await updateSiteContentAction(content);
      if (!res.ok) {
        notify('err', res.error || 'Failed to save website content.');
      } else {
        notify('ok', 'All website content & images saved and published live!');
        router.refresh();
      }
    });
  };

  const handleAddFaq = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveFaqAction({
        q: newFaqQ,
        a: newFaqA,
        sortOrder: faqs.length + 1,
        active: true,
      });
      if (!res.ok) {
        notify('err', res.error || 'Failed to add FAQ.');
      } else {
        setNewFaqQ('');
        setNewFaqA('');
        notify('ok', 'FAQ added to live website!');
        router.refresh();
      }
    });
  };

  const inputCls =
    'w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none';
  const labelCls = 'block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-coastal-gold">
            Full Website CMS
          </span>
          <h1 className="font-serif text-3xl font-semibold text-white mt-1">
            Website Content, Sections &amp; FAQs
          </h1>
        </div>
        {tab !== 'faqs' && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleSaveContent}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-2.5 text-sm font-bold text-white shadow-lg cursor-pointer disabled:opacity-50"
          >
            <Save size={15} />
            {isPending ? 'Publishing...' : 'Save & Publish Changes'}
          </button>
        )}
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

      {/* Tabs — swipeable horizontally on mobile */}
      <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
        <div className="flex sm:flex-wrap gap-2 w-max sm:w-auto">
          {(
            [
              { id: 'hero', label: 'Hero & Story Chapters' },
              { id: 'amenities', label: 'Amenities & Highlights' },
              { id: 'explore', label: 'Beaches, Spots & Landmarks' },
              { id: 'booking', label: 'Gallery & Booking Copy' },
              { id: 'faqs', label: `FAQs (${faqs.length})` },
            ] as { id: TabKey; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-terracotta border-terracotta text-white'
                  : 'bg-white/5 border-white/10 text-sand-light/75 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: HERO & STORY CHAPTERS */}
      {tab === 'hero' && (
        <div className="flex flex-col gap-6">
          <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
            <h2 className="font-serif text-2xl font-semibold text-white">Hero Banner</h2>

            <ImageUploadField
              label="Hero Background Photo"
              value={content.hero.backgroundImage}
              folder="hero"
              onChange={(url, publicId) =>
                setContent({
                  ...content,
                  hero: {
                    ...content.hero,
                    backgroundImage: url,
                    backgroundImagePublicId: publicId,
                  },
                })
              }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Eyebrow Text</label>
                <input
                  type="text"
                  value={content.hero.eyebrow}
                  onChange={(e) =>
                    setContent({ ...content, hero: { ...content.hero, eyebrow: e.target.value } })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Main Headline (H1)</label>
                <input
                  type="text"
                  value={content.hero.headline}
                  onChange={(e) =>
                    setContent({ ...content, hero: { ...content.hero, headline: e.target.value } })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Hero Subtitle</label>
              <textarea
                rows={2}
                value={content.hero.subtitle}
                onChange={(e) =>
                  setContent({ ...content, hero: { ...content.hero, subtitle: e.target.value } })
                }
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Primary Button Label</label>
                <input
                  type="text"
                  value={content.hero.primaryCtaLabel}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      hero: { ...content.hero, primaryCtaLabel: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Secondary Button Label</label>
                <input
                  type="text"
                  value={content.hero.secondaryCtaLabel}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      hero: { ...content.hero, secondaryCtaLabel: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <span className={labelCls}>Hero Quick Stats (4 Columns)</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {content.hero.stats.map((st, idx) => (
                  <div key={idx} className="rounded-xl border border-white/10 bg-ocean-deep/70 p-3 flex flex-col gap-2">
                    <input
                      type="text"
                      value={st.label}
                      onChange={(e) => {
                        const stats = [...content.hero.stats];
                        stats[idx] = { ...stats[idx], label: e.target.value };
                        setContent({ ...content, hero: { ...content.hero, stats } });
                      }}
                      placeholder="Label"
                      className="rounded-lg border border-white/10 bg-ocean-card px-2.5 py-1.5 text-xs text-coastal-gold"
                    />
                    <input
                      type="text"
                      value={st.value}
                      onChange={(e) => {
                        const stats = [...content.hero.stats];
                        stats[idx] = { ...stats[idx], value: e.target.value };
                        setContent({ ...content, hero: { ...content.hero, stats } });
                      }}
                      placeholder="Value"
                      className="rounded-lg border border-white/10 bg-ocean-card px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Story Chapters 01 & 02 */}
          {(['chapter01', 'chapter02'] as const).map((key) => {
            const ch = content.chapters[key];
            return (
              <section key={key} className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
                <h2 className="font-serif text-xl font-semibold text-white">
                  Story Chapter {ch.number} — {ch.eyebrow}
                </h2>
                <ImageUploadField
                  label={`Chapter ${ch.number} Photo`}
                  value={ch.image}
                  folder="chapters"
                  onChange={(url, publicId) =>
                    setContent({
                      ...content,
                      chapters: {
                        ...content.chapters,
                        [key]: { ...ch, image: url, imagePublicId: publicId },
                      },
                    })
                  }
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Eyebrow</label>
                    <input
                      type="text"
                      value={ch.eyebrow}
                      onChange={(e) =>
                        setContent({
                          ...content,
                          chapters: { ...content.chapters, [key]: { ...ch, eyebrow: e.target.value } },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Heading</label>
                    <input
                      type="text"
                      value={ch.title}
                      onChange={(e) =>
                        setContent({
                          ...content,
                          chapters: { ...content.chapters, [key]: { ...ch, title: e.target.value } },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Description</label>
                  <textarea
                    rows={3}
                    value={ch.description}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        chapters: { ...content.chapters, [key]: { ...ch, description: e.target.value } },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>CTA Label</label>
                    <input
                      type="text"
                      value={ch.ctaLabel}
                      onChange={(e) =>
                        setContent({
                          ...content,
                          chapters: { ...content.chapters, [key]: { ...ch, ctaLabel: e.target.value } },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Floating Badge Highlight</label>
                    <input
                      type="text"
                      value={ch.badgeHighlight}
                      onChange={(e) =>
                        setContent({
                          ...content,
                          chapters: { ...content.chapters, [key]: { ...ch, badgeHighlight: e.target.value } },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Floating Badge Subtext</label>
                    <input
                      type="text"
                      value={ch.badgeText}
                      onChange={(e) =>
                        setContent({
                          ...content,
                          chapters: { ...content.chapters, [key]: { ...ch, badgeText: e.target.value } },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
              </section>
            );
          })}

          {/* Story Chapter 03 */}
          <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
            <h2 className="font-serif text-xl font-semibold text-white">Story Chapter 03 — Nearby Beaches Intro</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Eyebrow</label>
                <input
                  type="text"
                  value={content.chapters.chapter03.eyebrow}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      chapters: {
                        ...content.chapters,
                        chapter03: { ...content.chapters.chapter03, eyebrow: e.target.value },
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Heading</label>
                <input
                  type="text"
                  value={content.chapters.chapter03.title}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      chapters: {
                        ...content.chapters,
                        chapter03: { ...content.chapters.chapter03, title: e.target.value },
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Description</label>
              <textarea
                rows={2}
                value={content.chapters.chapter03.description}
                onChange={(e) =>
                  setContent({
                    ...content,
                    chapters: {
                      ...content.chapters,
                      chapter03: { ...content.chapters.chapter03, description: e.target.value },
                    },
                  })
                }
                className={inputCls}
              />
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: AMENITIES & HIGHLIGHTS */}
      {tab === 'amenities' && (
        <div className="flex flex-col gap-6">
          <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-white">Amenities Section</h2>
              <button
                type="button"
                onClick={() =>
                  setContent({
                    ...content,
                    amenitiesSection: {
                      ...content.amenitiesSection,
                      items: [
                        ...content.amenitiesSection.items,
                        { id: `am-${Date.now()}`, icon: 'sparkles', title: 'New Amenity', desc: '' },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 rounded-full bg-terracotta/20 border border-terracotta/40 px-3.5 py-1.5 text-xs font-bold text-coastal-gold cursor-pointer"
              >
                <Plus size={14} /> Add Amenity
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Eyebrow</label>
                <input
                  type="text"
                  value={content.amenitiesSection.eyebrow}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      amenitiesSection: { ...content.amenitiesSection, eyebrow: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Heading</label>
                <input
                  type="text"
                  value={content.amenitiesSection.heading}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      amenitiesSection: { ...content.amenitiesSection, heading: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Subtitle</label>
                <input
                  type="text"
                  value={content.amenitiesSection.subtitle}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      amenitiesSection: { ...content.amenitiesSection, subtitle: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {content.amenitiesSection.items.map((item, idx) => (
                <div key={item.id} className="rounded-2xl border border-white/10 bg-ocean-deep/75 p-4 flex flex-col gap-2.5">
                  <div className="flex gap-2">
                    <select
                      value={item.icon}
                      onChange={(e) => {
                        const items = [...content.amenitiesSection.items];
                        items[idx] = { ...items[idx], icon: e.target.value as AmenityIconKey };
                        setContent({ ...content, amenitiesSection: { ...content.amenitiesSection, items } });
                      }}
                      className="rounded-lg border border-white/15 bg-ocean-card px-2.5 py-1.5 text-xs text-coastal-gold"
                    >
                      {ICON_OPTIONS.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => {
                        const items = [...content.amenitiesSection.items];
                        items[idx] = { ...items[idx], title: e.target.value };
                        setContent({ ...content, amenitiesSection: { ...content.amenitiesSection, items } });
                      }}
                      className="flex-1 rounded-lg border border-white/15 bg-ocean-card px-3 py-1.5 text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const items = content.amenitiesSection.items.filter((_, i) => i !== idx);
                        setContent({ ...content, amenitiesSection: { ...content.amenitiesSection, items } });
                      }}
                      className="grid h-8 w-8 place-items-center rounded-lg bg-rose-500/15 text-rose-300 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={item.desc}
                    onChange={(e) => {
                      const items = [...content.amenitiesSection.items];
                      items[idx] = { ...items[idx], desc: e.target.value };
                      setContent({ ...content, amenitiesSection: { ...content.amenitiesSection, items } });
                    }}
                    className="rounded-lg border border-white/15 bg-ocean-card px-3 py-2 text-xs text-sand-light"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Suites Section Copy & Highlights */}
          <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
            <h2 className="font-serif text-2xl font-semibold text-white">Rates &amp; Highlights Strip</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Rates Section Heading</label>
                <input
                  type="text"
                  value={content.suitesSection.heading}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      suitesSection: { ...content.suitesSection, heading: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Rates Section Subtitle</label>
                <input
                  type="text"
                  value={content.suitesSection.subtitle}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      suitesSection: { ...content.suitesSection, subtitle: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {content.suitesSection.highlights.map((hl, idx) => (
                <div key={hl.id} className="rounded-2xl border border-white/10 bg-ocean-deep/75 p-3.5 flex flex-col gap-2">
                  <input
                    type="text"
                    value={hl.title}
                    onChange={(e) => {
                      const highlights = [...content.suitesSection.highlights];
                      highlights[idx] = { ...highlights[idx], title: e.target.value };
                      setContent({ ...content, suitesSection: { ...content.suitesSection, highlights } });
                    }}
                    className="rounded-lg border border-white/15 bg-ocean-card px-2.5 py-1.5 text-xs font-semibold text-coastal-gold"
                  />
                  <textarea
                    rows={2}
                    value={hl.detail}
                    onChange={(e) => {
                      const highlights = [...content.suitesSection.highlights];
                      highlights[idx] = { ...highlights[idx], detail: e.target.value };
                      setContent({ ...content, suitesSection: { ...content.suitesSection, highlights } });
                    }}
                    className="rounded-lg border border-white/15 bg-ocean-card px-2.5 py-1.5 text-xs text-sand-light"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: BEACHES, DESTINATIONS & LANDMARKS */}
      {tab === 'explore' && (
        <div className="flex flex-col gap-6">
          {/* Beaches */}
          <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-white">Nearby Beach Cards</h2>
              <button
                type="button"
                onClick={() =>
                  setContent({
                    ...content,
                    beaches: [
                      ...content.beaches,
                      { id: `beach-${Date.now()}`, name: 'New Beach', distance: '500 m', image: '/images/beaches/Luxury-hotels-on-Goyambokka-Beach.jpg', note: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-full bg-terracotta/20 border border-terracotta/40 px-3.5 py-1.5 text-xs font-bold text-coastal-gold cursor-pointer"
              >
                <Plus size={14} /> Add Beach
              </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {content.beaches.map((beach, idx) => (
                <div key={beach.id} className="rounded-2xl border border-white/10 bg-ocean-deep/75 p-4 flex flex-col gap-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={beach.name}
                      onChange={(e) => {
                        const beaches = [...content.beaches];
                        beaches[idx] = { ...beaches[idx], name: e.target.value };
                        setContent({ ...content, beaches });
                      }}
                      placeholder="Beach Name"
                      className="flex-1 rounded-lg border border-white/15 bg-ocean-card px-3 py-1.5 text-sm text-white"
                    />
                    <input
                      type="text"
                      value={beach.distance}
                      onChange={(e) => {
                        const beaches = [...content.beaches];
                        beaches[idx] = { ...beaches[idx], distance: e.target.value };
                        setContent({ ...content, beaches });
                      }}
                      placeholder="350 m walk"
                      className="w-32 rounded-lg border border-white/15 bg-ocean-card px-3 py-1.5 text-xs text-coastal-gold"
                    />
                    <button
                      type="button"
                      onClick={() => setContent({ ...content, beaches: content.beaches.filter((_, i) => i !== idx) })}
                      className="grid h-8 w-8 place-items-center rounded-lg bg-rose-500/15 text-rose-300 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <ImageUploadField
                    label="Beach Photo"
                    value={beach.image}
                    folder="beaches"
                    compact
                    onChange={(url, publicId) => {
                      const beaches = [...content.beaches];
                      beaches[idx] = { ...beaches[idx], image: url, imagePublicId: publicId };
                      setContent({ ...content, beaches });
                    }}
                  />
                  <input
                    type="text"
                    value={beach.note}
                    onChange={(e) => {
                      const beaches = [...content.beaches];
                      beaches[idx] = { ...beaches[idx], note: e.target.value };
                      setContent({ ...content, beaches });
                    }}
                    placeholder="Short description"
                    className="rounded-lg border border-white/15 bg-ocean-card px-3 py-1.5 text-xs text-sand-light"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Famous Destinations */}
          <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-white">Famous Tangalle Spots</h2>
              <button
                type="button"
                onClick={() =>
                  setContent({
                    ...content,
                    destinationsSection: {
                      ...content.destinationsSection,
                      items: [
                        ...content.destinationsSection.items,
                        { id: `dest-${Date.now()}`, name: 'New Spot', distance: '5 km', tag: 'Nature', note: '' },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 rounded-full bg-terracotta/20 border border-terracotta/40 px-3.5 py-1.5 text-xs font-bold text-coastal-gold cursor-pointer"
              >
                <Plus size={14} /> Add Destination
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {content.destinationsSection.items.map((spot, idx) => (
                <div key={spot.id} className="rounded-2xl border border-white/10 bg-ocean-deep/75 p-4 flex flex-col gap-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={spot.name}
                      onChange={(e) => {
                        const items = [...content.destinationsSection.items];
                        items[idx] = { ...items[idx], name: e.target.value };
                        setContent({ ...content, destinationsSection: { ...content.destinationsSection, items } });
                      }}
                      className="flex-1 rounded-lg border border-white/15 bg-ocean-card px-2.5 py-1.5 text-xs font-semibold text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const items = content.destinationsSection.items.filter((_, i) => i !== idx);
                        setContent({ ...content, destinationsSection: { ...content.destinationsSection, items } });
                      }}
                      className="grid h-7 w-7 place-items-center rounded-lg bg-rose-500/15 text-rose-300 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={spot.tag}
                      onChange={(e) => {
                        const items = [...content.destinationsSection.items];
                        items[idx] = { ...items[idx], tag: e.target.value };
                        setContent({ ...content, destinationsSection: { ...content.destinationsSection, items } });
                      }}
                      placeholder="Tag"
                      className="rounded-lg border border-white/15 bg-ocean-card px-2.5 py-1 text-xs text-coastal-gold"
                    />
                    <input
                      type="text"
                      value={spot.distance}
                      onChange={(e) => {
                        const items = [...content.destinationsSection.items];
                        items[idx] = { ...items[idx], distance: e.target.value };
                        setContent({ ...content, destinationsSection: { ...content.destinationsSection, items } });
                      }}
                      placeholder="Distance"
                      className="rounded-lg border border-white/15 bg-ocean-card px-2.5 py-1 text-xs text-sand-light"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={spot.note}
                    onChange={(e) => {
                      const items = [...content.destinationsSection.items];
                      items[idx] = { ...items[idx], note: e.target.value };
                      setContent({ ...content, destinationsSection: { ...content.destinationsSection, items } });
                    }}
                    className="rounded-lg border border-white/15 bg-ocean-card px-2.5 py-1.5 text-xs text-sand-light"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Landmarks */}
          <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-white">Location &amp; Nearby Landmarks</h2>
              <button
                type="button"
                onClick={() =>
                  setContent({
                    ...content,
                    locationSection: {
                      ...content.locationSection,
                      landmarks: [
                        ...content.locationSection.landmarks,
                        { id: `lm-${Date.now()}`, name: 'New Landmark', distance: '500 m', type: 'Dining' },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 rounded-full bg-terracotta/20 border border-terracotta/40 px-3.5 py-1.5 text-xs font-bold text-coastal-gold cursor-pointer"
              >
                <Plus size={14} /> Add Landmark
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Location Heading</label>
                <input
                  type="text"
                  value={content.locationSection.heading}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      locationSection: { ...content.locationSection, heading: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Location Description</label>
                <input
                  type="text"
                  value={content.locationSection.description}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      locationSection: { ...content.locationSection, description: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {content.locationSection.landmarks.map((lm, idx) => (
                <div key={lm.id} className="flex items-center gap-2 rounded-xl border border-white/10 bg-ocean-deep/75 p-2.5">
                  <input
                    type="text"
                    value={lm.name}
                    onChange={(e) => {
                      const landmarks = [...content.locationSection.landmarks];
                      landmarks[idx] = { ...landmarks[idx], name: e.target.value };
                      setContent({ ...content, locationSection: { ...content.locationSection, landmarks } });
                    }}
                    className="flex-1 rounded-lg border border-white/10 bg-ocean-card px-2.5 py-1.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={lm.distance}
                    onChange={(e) => {
                      const landmarks = [...content.locationSection.landmarks];
                      landmarks[idx] = { ...landmarks[idx], distance: e.target.value };
                      setContent({ ...content, locationSection: { ...content.locationSection, landmarks } });
                    }}
                    className="w-24 rounded-lg border border-white/10 bg-ocean-card px-2.5 py-1.5 text-xs text-coastal-gold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const landmarks = content.locationSection.landmarks.filter((_, i) => i !== idx);
                      setContent({ ...content, locationSection: { ...content.locationSection, landmarks } });
                    }}
                    className="grid h-7 w-7 place-items-center rounded-lg bg-rose-500/15 text-rose-300 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: GALLERY & BOOKING PAGE COPY */}
      {tab === 'booking' && (
        <div className="flex flex-col gap-6">
          <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
            <h2 className="font-serif text-2xl font-semibold text-white">Booking Page Copy</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Eyebrow</label>
                <input
                  type="text"
                  value={content.bookingPage.eyebrow}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      bookingPage: { ...content.bookingPage, eyebrow: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Page Heading</label>
                <input
                  type="text"
                  value={content.bookingPage.heading}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      bookingPage: { ...content.bookingPage, heading: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Page Subtitle</label>
              <textarea
                rows={2}
                value={content.bookingPage.subtitle}
                onChange={(e) =>
                  setContent({
                    ...content,
                    bookingPage: { ...content.bookingPage, subtitle: e.target.value },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Summary Card Inclusions / Policy Note</label>
              <textarea
                rows={2}
                value={content.bookingPage.policyNote}
                onChange={(e) =>
                  setContent({
                    ...content,
                    bookingPage: { ...content.bookingPage, policyNote: e.target.value },
                  })
                }
                className={inputCls}
              />
            </div>
          </section>

          <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
            <h2 className="font-serif text-2xl font-semibold text-white">Gallery &amp; FAQ Headings</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Gallery Heading</label>
                <input
                  type="text"
                  value={content.gallerySection.heading}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      gallerySection: { ...content.gallerySection, heading: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Gallery Subtitle</label>
                <input
                  type="text"
                  value={content.gallerySection.subtitle}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      gallerySection: { ...content.gallerySection, subtitle: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>FAQ Heading</label>
                <input
                  type="text"
                  value={content.faqSection.heading}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      faqSection: { ...content.faqSection, heading: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: FAQs */}
      {tab === 'faqs' && (
        <div className="flex flex-col gap-6">
          <form
            onSubmit={handleAddFaq}
            className="rounded-3xl border border-terracotta/35 bg-ocean-card/85 p-6 flex flex-col gap-4"
          >
            <h2 className="font-serif text-xl font-semibold text-white">Add New FAQ</h2>
            <div>
              <label className={labelCls}>Question *</label>
              <input
                type="text"
                required
                value={newFaqQ}
                onChange={(e) => setNewFaqQ(e.target.value)}
                placeholder="e.g. Can you arrange airport transfers from Colombo?"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Answer *</label>
              <textarea
                rows={2}
                required
                value={newFaqA}
                onChange={(e) => setNewFaqA(e.target.value)}
                placeholder="Yes, we can arrange private AC airport transfers on request..."
                className={inputCls}
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
              >
                <Plus size={15} /> Add FAQ
              </button>
            </div>
          </form>

          <div className="flex flex-col gap-3">
            {faqs.map((faq) => (
              <FaqEditorRow
                key={faq.id}
                faq={faq}
                onUpdated={(msg) => {
                  notify('ok', msg);
                  router.refresh();
                }}
                onError={(msg) => notify('err', msg)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function FaqEditorRow({
  faq,
  onUpdated,
  onError,
}: {
  faq: FaqItemDoc;
  onUpdated: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [q, setQ] = useState(faq.q);
  const [a, setA] = useState(faq.a);
  const [sortOrder, setSortOrder] = useState(faq.sortOrder);
  const [active, setActive] = useState(faq.active);
  const [saving, startTransition] = useTransition();

  const dirty = q !== faq.q || a !== faq.a || sortOrder !== faq.sortOrder || active !== faq.active;

  const handleSave = () => {
    startTransition(async () => {
      const res = await saveFaqAction({ id: faq.id, q, a, sortOrder, active });
      if (!res.ok) onError(res.error || 'Failed to update FAQ.');
      else onUpdated('FAQ saved!');
    });
  };

  const handleDelete = () => {
    if (!confirm(`Delete FAQ "${faq.q}"?`)) return;
    startTransition(async () => {
      const res = await deleteFaqAction(faq.id);
      if (!res.ok) onError(res.error || 'Failed to delete FAQ.');
      else onUpdated('FAQ deleted.');
    });
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-ocean-card/85 p-4 flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="flex-1 min-w-[220px] rounded-xl border border-white/15 bg-ocean-deep px-3 py-2 text-sm font-semibold text-white"
        />
        <input
          type="number"
          value={sortOrder}
          onChange={(e) => setSortOrder(Number(e.target.value))}
          title="Order"
          className="w-20 rounded-xl border border-white/15 bg-ocean-deep px-3 py-2 text-sm text-coastal-gold"
        />
      </div>
      <textarea
        rows={2}
        value={a}
        onChange={(e) => setA(e.target.value)}
        className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3 py-2 text-xs text-sand-light"
      />
      <div className="flex items-center justify-between">
        <label className="inline-flex items-center gap-2 text-xs text-sand-light/80 cursor-pointer">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="accent-terracotta"
          />
          Visible on Website
        </label>
        <div className="flex gap-2">
          {dirty && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              <Save size={13} /> Save
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleDelete}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 cursor-pointer"
          >
            <Trash2 size={13} /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}
