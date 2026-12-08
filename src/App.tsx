import React, { useState } from 'react';
import { LabHall } from './components/LabHall';
import { MethodologyHall } from './components/MethodologyHall';
import { PlayHall } from './components/PlayHall';
import { SourceHall } from './components/SourceHall';
import { Lang, LangProvider, T_SHELL, useI18n } from './i18n';

type TabId = 'play' | 'source' | 'lab' | 'methodology';

const LANG_OPTIONS: Array<{ id: Lang; label: string }> = [
  { id: 'ru', label: 'RU' },
  { id: 'en', label: 'ENG' },
  { id: 'nl', label: 'NL' },
];

const AppShell: React.FC = () => {
  const { lang, setLang } = useI18n();
  const t = T_SHELL[lang];
  const [activeTab, setActiveTab] = useState<TabId>('play');
  const [playResetSignal, setPlayResetSignal] = useState<number>(0);

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: 'play', label: t.tabs.play },
    { id: 'source', label: t.tabs.source },
    { id: 'lab', label: t.tabs.lab },
    { id: 'methodology', label: t.tabs.methodology },
  ];

  const handlePrimaryReset = () => {
    setActiveTab('play');
    setPlayResetSignal((n) => n + 1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F0E6] text-[#1C1917]">
      {/* Top Bar Contract: 3 zones */}
      <header className="border-b border-[#D6CEBE] bg-[#FAF7F0] no-print">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap md:flex-nowrap items-center justify-between gap-x-4 gap-y-1.5 lg:gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('play');
            }}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 order-1"
          >
            De Boerenkrijg
          </a>

          {/* Zone 2: 4 single-line Navigation Tabs */}
          <nav
            className="w-full md:w-auto flex flex-wrap md:flex-nowrap items-center gap-x-4 gap-y-1 sm:gap-6 order-3 md:order-2 pt-1 md:pt-0 border-t border-[#EDE6D6] md:border-t-0"
            role="tablist"
            aria-label={t.navAria}
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1.5 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#991B1B] text-[#1C1917]'
                      : 'border-transparent text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language Switcher (RU / ENG / NL) + Primary Action */}
          <div className="flex items-center gap-2.5 shrink-0 order-2 md:order-3">
            <div
              className="inline-flex p-0.5 bg-[#EDE6D6] border border-[#D6CEBE]"
              role="group"
              aria-label="Language / Язык / Taal"
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLang(opt.id)}
                  aria-pressed={lang === opt.id}
                  data-testid={`lang-${opt.id}`}
                  className={`px-2 py-1 text-[11px] font-mono-tabular font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    lang === opt.id
                      ? 'bg-[#FAF7F0] text-[#1C1917] border border-[#C5B99E]'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handlePrimaryReset}
              className="px-3 py-1.5 text-xs font-medium bg-[#1C1917] text-[#FAF7F0] hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.newGame}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'play' && <PlayHall resetSignal={playResetSignal} />}
        {activeTab === 'source' && <SourceHall />}
        {activeTab === 'lab' && <LabHall />}
        {activeTab === 'methodology' && <MethodologyHall />}
      </main>

      {/* Quiet Archival Footer */}
      <footer className="border-t border-[#D6CEBE] bg-[#FAF7F0] mt-2 no-print">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E]">
          <span>{t.footerLeft}</span>
          <span>{t.footerRight}</span>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <LangProvider>
      <AppShell />
    </LangProvider>
  );
}
