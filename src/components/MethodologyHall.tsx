import React from 'react';
import { T_METHODOLOGY, useI18n } from '../i18n';

export const MethodologyHall: React.FC = () => {
  const { lang } = useI18n();
  const t = T_METHODOLOGY[lang];

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6" aria-label={t.sectionAria}>
      <header className="border-b border-[#D6CEBE] pb-5 mb-8">
        <p className="text-xs tracking-widest uppercase text-[#57534E] font-mono-tabular">
          {t.eyebrow}
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#1C1917] mt-1">
          {t.heading}
        </h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Table of Contents (4 cols) */}
        <aside className="lg:col-span-4 bg-[#FAF7F0] border border-[#D6CEBE] p-5 lg:sticky lg:top-6">
          <h2 className="font-display text-xl font-bold text-[#1C1917] border-b border-[#E5DEC9] pb-2 mb-3">
            {t.tocTitle}
          </h2>
          <nav aria-label={t.tocAria}>
            <ol className="space-y-2 text-sm">
              {t.sections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className="flex items-baseline gap-2.5 text-[#57534E] hover:text-[#1C1917] transition-colors"
                  >
                    <span className="font-mono-tabular text-xs text-[#991B1B] shrink-0">
                      {sec.num}.
                    </span>
                    <span>{sec.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        {/* 9 Sections (8 cols) */}
        <div className="lg:col-span-8 space-y-8">
          {t.sections.map((sec) => (
            <article
              key={sec.id}
              id={sec.id}
              className="bg-[#FAF7F0] border border-[#D6CEBE] p-6 space-y-3 scroll-mt-6"
            >
              <div className="flex items-baseline gap-3 border-b border-[#E5DEC9] pb-2">
                <span className="font-mono-tabular text-sm font-semibold text-[#991B1B]">
                  {sec.num}
                </span>
                <h2 className="font-display text-2xl font-bold text-[#1C1917]">
                  {sec.title}
                </h2>
              </div>
              <div className="space-y-3 text-[15.5px] leading-relaxed text-[#1C1917] max-w-prose">
                {sec.body}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
