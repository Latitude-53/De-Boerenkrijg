import React, { useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import { assetUrl, T_SOURCE, useI18n } from '../i18n';

export const SourceHall: React.FC = () => {
  const { lang } = useI18n();
  const t = T_SOURCE[lang];
  const [zoomPlateId, setZoomPlateId] = useState<string | null>(null);
  const zoomPlate = zoomPlateId ? t.plates.find((p) => p.id === zoomPlateId) ?? null : null;

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-10" aria-label={t.sectionAria}>
      {/* Header */}
      <header className="border-b border-[#D6CEBE] pb-5">
        <p className="text-xs tracking-widest uppercase text-[#57534E] font-mono-tabular">
          {t.eyebrow}
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#1C1917] mt-1">
          De Boerenkrijg. Nieuw interessant Kinderspel
        </h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#57534E] mt-3">
          {t.meta.map((item, idx) => (
            <React.Fragment key={item}>
              {idx > 0 && <span aria-hidden="true">·</span>}
              <span>{item}</span>
            </React.Fragment>
          ))}
        </div>
      </header>

      {/* Diplomatic Verklaring + Translation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <article className="bg-[#FAF7F0] border border-[#D6CEBE] p-6">
          <p className="text-xs uppercase tracking-widest text-[#57534E] font-mono-tabular mb-2">
            {t.origLabel}
          </p>
          <h2 className="font-display text-2xl font-bold text-[#1C1917] mb-4">
            {t.origTitle}
          </h2>
          <p className="text-[15.5px] leading-relaxed text-[#1C1917] first-letter:text-4xl first-letter:font-display first-letter:font-bold first-letter:float-left first-letter:mr-2.5 first-letter:leading-none">
            Dit spel wordt gespeeld door 2 personen met twee viertallen verschillend gekleurde
            voorwerpen (muntstukjes b. v.) die geplaatst worden op de punten A, B, C en D, en
            1, 2, 3 en 4. Om beurten verzet elk der spelers een zijner stukken; op de rechte lijnen
            één punt voor of achterwaarts; op de vier cirkels een of twee punten naar rechts of
            links, met dien verstande dat op de cirkels over een vijandelijk stuk mag worden
            heengeslagen, mits het daar achter liggende punt onbezet is. Geen der spelers verliest
            ooit een stuk.. Het overgesprongen stuk blijft dus staan daar de tegenpartij anders
            nooit 4 „Kopjes“ zou kunnen bezetten. Het doel is door allerlei „manoeuvres“ zijn vier
            stukken op een der rechte lijnen te plaatsen. Hebben de Engelschen, die op den buiten
            cirkel worden geplaatst, dit gedaan dan hebben ze over de 4 „Kopjes“ den weg naar
            Transvaal geopend; gelukt het daarentegen den Transvalers op den binnensten cirkel
            geplaatst de 4 Kopjes van een der rechte lijnen te bezetten en zoo verbinding met de
            buitenwereld te verkrijgen dan hebben zij den strijd gewonnen. Het spel is dus gewonnen
            en geëindigd als een der spelers zijn 4 stukken op de vier punten of kopjes van een
            der rechte lijnen heeft geplaatst.
          </p>
        </article>

        <article className="bg-[#FAF7F0] border border-[#D6CEBE] p-6">
          <p className="text-xs uppercase tracking-widest text-[#57534E] font-mono-tabular mb-2">
            {t.transLabel}
          </p>
          <h2 className="font-display text-2xl font-bold text-[#1C1917] mb-4">
            {t.transTitle}
          </h2>
          <div className="space-y-3 text-[15.5px] leading-relaxed text-[#1C1917]">
            {t.transParagraphs}
          </div>
        </article>
      </div>

      {/* Archival Plates Gallery */}
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="font-display text-2xl font-bold text-[#1C1917]">
            {t.galleryHeading}
          </h2>
          <span className="text-xs text-[#57534E]">
            {t.galleryHint}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {t.plates.map((plate) => (
            <figure
              key={plate.id}
              className="bg-[#FAF7F0] border border-[#D6CEBE] p-4 flex flex-col justify-between"
            >
              <div>
                <div className="relative bg-[#EDE6D6] border border-[#D6CEBE] overflow-hidden">
                  <img
                    src={assetUrl(plate.src)}
                    alt={plate.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-64 object-contain block"
                  />
                  <button
                    type="button"
                    onClick={() => setZoomPlateId(plate.id)}
                    aria-label={`${t.zoomBtn}: ${plate.title}`}
                    className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#1C1917]/90 text-[#FAF7F0] text-xs font-medium hover:bg-[#1C1917] cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    {t.zoomBtn}
                  </button>
                </div>
                <figcaption className="mt-3">
                  <h3 className="font-display text-lg font-bold text-[#1C1917]">
                    {plate.title}
                  </h3>
                  <p className="text-sm text-[#57534E] mt-1 leading-relaxed">
                    {plate.caption}
                  </p>
                </figcaption>
              </div>
              <p className="text-xs font-mono-tabular text-[#57534E] mt-3 pt-2 border-t border-[#E5DEC9]">
                {plate.provenance}
              </p>
            </figure>
          ))}
        </div>
      </div>

      {/* Legal & Academic Citation Note (Spellenlab + Rijksmuseum) */}
      <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-6 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#1C1917]">
          {t.legalHeading}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm leading-relaxed text-[#1C1917]">
          <div className="space-y-2">
            <h3 className="font-semibold text-base">
              {t.q1Title}
            </h3>
            <p className="text-[#57534E]">
              {t.q1Body}
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold text-base">
              {t.q2Title}
            </h3>
            <p className="text-[#57534E]">
              {t.q2BodyIntro}
              <a
                href="https://www.spellenlab.be/speldatabase/45072?name=Boer&sort=oudste-eerst&page=2"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-[#1C1917] hover:text-[#991B1B]"
              >
                {t.q2BodyLinkText}
              </a>
              {t.q2BodyOutro}
            </p>
            <p className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 text-[#1C1917]">
              {t.biblio}
            </p>
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {zoomPlate && (
        <div
          className="fixed inset-0 z-50 bg-[#1C1917]/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={zoomPlate.title}
          onClick={() => setZoomPlateId(null)}
        >
          <div
            className="bg-[#FAF7F0] border border-[#D6CEBE] max-w-4xl w-full max-h-[90vh] flex flex-col p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2 mb-3">
              <h3 className="font-display text-xl font-bold text-[#1C1917]">
                {zoomPlate.title}
              </h3>
              <button
                type="button"
                onClick={() => setZoomPlateId(null)}
                aria-label={t.closeAria}
                className="p-1.5 text-[#1C1917] hover:bg-[#EDE6D6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-auto flex-1 bg-[#EDE6D6] p-2">
              <img
                src={assetUrl(zoomPlate.src)}
                alt={zoomPlate.title}
                referrerPolicy="no-referrer"
                className="max-w-full h-auto mx-auto block"
              />
            </div>
            <p className="text-xs text-[#57534E] mt-2">
              {zoomPlate.caption} — <span className="font-mono-tabular">{zoomPlate.provenance}</span>
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
