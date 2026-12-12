'use client';

import { useState } from 'react';
import type { FaqItemDoc } from '@/types/villa';

interface FaqSectionProps {
  faqs: FaqItemDoc[];
  eyebrow: string;
  heading: string;
}

export default function FaqSection({ faqs, eyebrow, heading }: FaqSectionProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  if (faqs.length === 0) return null;

  return (
    <div className="mx-auto max-w-3xl" id="faq" data-reveal="up">
      <div className="text-center mb-8 sm:mb-10">
        <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-terracotta before:h-0.5 before:w-8 sm:before:w-10 before:bg-terracotta">
          {eyebrow}
        </span>
        <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-espresso mt-3 leading-tight">
          {heading}
        </h2>
      </div>

      <div className="flex flex-col gap-3 sm:gap-3.5">
        {faqs.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={item.id}
              className={`faq-item rounded-2xl border border-espresso/12 bg-white transition-shadow ${
                isOpen ? 'open shadow-lg shadow-espresso/5' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 sm:px-6 sm:py-5 text-left text-sm sm:text-base font-semibold text-espresso cursor-pointer"
              >
                <span>{item.q}</span>
                <span
                  className={`text-xl text-terracotta transition-transform duration-300 shrink-0 ${
                    isOpen ? 'rotate-45' : ''
                  }`}
                >
                  +
                </span>
              </button>
              <div className="faq-a-wrap">
                <div className="faq-a-inner">
                  <div className="px-5 pb-4 sm:px-6 sm:pb-5 text-sm leading-relaxed text-[#4f5961]">
                    {item.a}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
