import React, { createContext, useContext, useEffect, useState } from 'react';
import { BotLevel, Move } from './engine/rules';
import { ExperimentKind } from './stats/statistics';

export type Lang = 'ru' | 'en' | 'nl';

const LANG_STORAGE_KEY = 'de_boerenkrijg_lang_v1';

export function assetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

export interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'ru',
  setLang: () => {},
});

export const LangProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ru' || saved === 'en' || saved === 'nl') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'ru';
  });

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    const titles: Record<Lang, string> = {
      ru: 'De Boerenkrijg (1900) — Цифровая реконструкция и лаборатория',
      en: 'De Boerenkrijg (1900) — Digital Reconstruction & Laboratory',
      nl: 'De Boerenkrijg (1900) — Digitale Reconstructie & Laboratorium',
    };
    document.title = titles[lang];
  }, [lang]);

  return <I18nContext.Provider value={{ lang, setLang }}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export const T_SHELL: Record<
  Lang,
  {
    tabs: { play: string; source: string; lab: string; methodology: string };
    newGame: string;
    navAria: string;
    footerLeft: string;
    footerRight: string;
  }
> = {
  ru: {
    tabs: {
      play: '01 Игра',
      source: '02 Правила и Источник',
      lab: '03 Лаборатория',
      methodology: '04 Методика',
    },
    newGame: 'Новая партия',
    navAria: 'Залы реконструкции',
    footerLeft: 'Цифровая реконструкция · De Boerenkrijg (M. Visser / J. J. Grewer, Амстердам, 1900)',
    footerRight: 'Источники: Rijksmuseum RP-P-OB-201.503 · Spellenlab #45072 · Schager Courant (15.03.1900)',
  },
  en: {
    tabs: {
      play: '01 Play',
      source: '02 Rules & Source',
      lab: '03 Laboratory',
      methodology: '04 Methodology',
    },
    newGame: 'New Game',
    navAria: 'Reconstruction halls',
    footerLeft: 'Digital Reconstruction · De Boerenkrijg (M. Visser / J. J. Grewer, Amsterdam, 1900)',
    footerRight: 'Sources: Rijksmuseum RP-P-OB-201.503 · Spellenlab #45072 · Schager Courant (15.03.1900)',
  },
  nl: {
    tabs: {
      play: '01 Spel',
      source: '02 Spelregels & Bron',
      lab: '03 Laboratorium',
      methodology: '04 Methodologie',
    },
    newGame: 'Nieuw Spel',
    navAria: 'Zalen van de reconstructie',
    footerLeft: 'Digitale Reconstructie · De Boerenkrijg (M. Visser / J. J. Grewer, Amsterdam, 1900)',
    footerRight: 'Bronnen: Rijksmuseum RP-P-OB-201.503 · Spellenlab #45072 · Schager Courant (15.03.1900)',
  },
};

export const T_PLAY: Record<
  Lang,
  {
    sectionAria: string;
    heading: string;
    subtitleMeta: string;
    graphSpec: string;
    compareShow: string;
    compareHide: string;
    compareCaption: string;
    compareAlt: string;
    turnBoers: string;
    turnBritish: string;
    winBoers: string;
    winBritish: string;
    winNoMoves: (sideName: string) => string;
    winCorridor: (sideName: string, label: string) => string;
    drawThreefold: string;
    drawMaxMoves: (max: number) => string;
    plyLabel: string;
    legalMovesLabel: string;
    showThreats: string;
    boardVersion: string;
    editionClean: string;
    editionHistorical: string;
    editionAria: string;
    legendBoers: string;
    legendBritish: string;
    legendDash: string;
    btnReplay: string;
    btnUndo: string;
    btnReset: string;
    paramsHeading: string;
    modeLabel: string;
    modeHumanVsBot: string;
    modeTwoPlayers: string;
    modeBotVsBot: string;
    firstTurn: string;
    sideBoersFull: string;
    sideBritishFull: string;
    circleJump: string;
    jumpFree2: string;
    jumpEnemyOnly2: string;
    humanSide: string;
    sideBoersShort: string;
    sideBritishShort: string;
    botLevel: string;
    botBoers: string;
    botBritish: string;
    botLabels: Record<BotLevel, string>;
    pause: string;
    play: string;
    oneStep: string;
    nodeIdsToggle: string;
    prngSeed: string;
    logHeading: string;
    logMovesCount: (n: number) => string;
    logEmpty: string;
    throughNode: (id: string) => string;
    moveKinds: Record<Move['kind'], string>;
    boardAria: string;
    hintDefault: string;
    hintSelected: (label: string) => string;
    hintStraight: string;
    hintCircle1: (c: string) => string;
    hintCircle2Jump: (c: string) => string;
    hintCircle2Free: (c: string) => string;
    hintWins: (c: string) => string;
    hintBuilds3: (c: string) => string;
    hintBlocks: string;
    threatsCounter: (n: number) => string;
    circleShort: [string, string, string, string];
    nodeAria: (id: string, label: string | undefined, occ: 'boers' | 'british' | 'empty', legal: boolean) => string;
  }
> = {
  ru: {
    sectionAria: 'Игровой стол',
    heading: 'Математическая доска',
    subtitleMeta: '01 · M. Visser / J. J. Grewer (1900)',
    graphSpec: '48 вершин · 16 коридоров',
    compareShow: 'Сравнить со сканом 1900',
    compareHide: 'Скрыть скан рядом',
    compareCaption: 'Оригинальная литография 1900 г. (J. J. Grewer, Амстердам · Rijksmuseum / Spellenlab #45072).',
    compareAlt: 'Оригинальное игровое поле De Boerenkrijg 1900 года (Rijksmuseum)',
    turnBoers: 'Ход: Трансваальцы (1, 2, 3, 4 · T)',
    turnBritish: 'Ход: Англичане (A, B, C, D · E)',
    winBoers: 'Победа Трансваальцев (Буры)',
    winBritish: 'Победа Англичан (Engelschen)',
    winNoMoves: (s) => `${s} · у соперника нет легальных ходов`,
    winCorridor: (s, l) => `${s} · коридор ${l}`,
    drawThreefold: 'Позиционный пат (ничья): 3-кратное повторение позиции',
    drawMaxMoves: (m) => `Позиционный пат (ничья): лимит ${m} ходов`,
    plyLabel: 'Полуход',
    legalMovesLabel: 'Легальных ходов',
    showThreats: 'Подсвечивать угрозы (3 из 4 на Копье)',
    boardVersion: 'Версия доски:',
    editionClean: 'Чистая',
    editionHistorical: 'История (1900)',
    editionAria: 'Версия оформления доски',
    legendBoers: '— Буры (1–4)',
    legendBritish: '— Англичане (A–D)',
    legendDash: 'Пунктир — 2 шага по кругу',
    btnReplay: 'Повтор',
    btnUndo: 'Отменить',
    btnReset: 'Сбросить',
    paramsHeading: 'Параметры партии',
    modeLabel: 'Режим игры',
    modeHumanVsBot: 'Человек vs Бот',
    modeTwoPlayers: '2 игрока',
    modeBotVsBot: 'Бот vs Бот',
    firstTurn: 'Первый ход',
    sideBoersFull: 'Трансваальцы (Буры)',
    sideBritishFull: 'Англичане',
    circleJump: 'Прыжки по кругу',
    jumpFree2: 'free2 (1–2 шага свободно)',
    jumpEnemyOnly2: 'enemyOnly2 (2 лишь через врага)',
    humanSide: 'Сторона игрока',
    sideBoersShort: 'Трансваальцы (T)',
    sideBritishShort: 'Англичане (E)',
    botLevel: 'Уровень бота',
    botBoers: 'Бот Трансваальцев',
    botBritish: 'Бот Англичан',
    botLabels: {
      random: 'Случайный (Random)',
      greedy: 'Жадный (Greedy)',
      tactical: 'Тактический (Minimax)',
    },
    pause: 'Пауза',
    play: 'Пуск',
    oneStep: '1 шаг',
    nodeIdsToggle: 'Индексы вершин (R0..G7)',
    prngSeed: 'Сид PRNG:',
    logHeading: 'Протокол партии',
    logMovesCount: (n) => `${n} ходов`,
    logEmpty: 'Выберите свою фишку на доске, чтобы увидеть допустимые ходы и начать запись протокола.',
    throughNode: (id) => ` (через ${id})`,
    moveKinds: {
      straight: 'Прямая · 1 шаг',
      circle1: 'Круг · 1 шаг',
      circle2: 'Круг · 2 шага',
    },
    boardAria: 'Игровое поле De Boerenkrijg (1900) — октаграмма и 4 концентрических круга',
    hintDefault: 'Выберите фишку и наведите на доступный узел',
    hintSelected: (label) => `Фишка ${label} — наведите на подсвеченный узел`,
    hintStraight: 'Шаг по прямой линии',
    hintCircle1: (c) => `Шаг по кругу (${c})`,
    hintCircle2Jump: (c) => `Прыжок через врага (круг ${c})`,
    hintCircle2Free: (c) => `Прыжок по кругу · 2 шага (${c})`,
    hintWins: (c) => `Победа на луче ${c}!`,
    hintBuilds3: (c) => `Собирает 3/4 на луче ${c}`,
    hintBlocks: 'Блокирует угрозу 3/4 соперника',
    threatsCounter: (n) => `Угроз 3/4: ${n}`,
    circleShort: ['Красный', 'Синий', 'Оранжевый', 'Зелёный'],
    nodeAria: (id, label, occ, legal) => {
      const occText = occ === 'boers' ? 'Бур (Transvaler)' : occ === 'british' ? 'Англичанин (Engelsch)' : 'Свободно';
      return `Узел ${id}${label ? ` (${label})` : ''} · ${occText}${legal ? ' · Доступный ход' : ''}`;
    },
  },
  en: {
    sectionAria: 'Game Table',
    heading: 'Mathematical Board',
    subtitleMeta: '01 · M. Visser / J. J. Grewer (1900)',
    graphSpec: '48 vertices · 16 corridors',
    compareShow: 'Compare 1900 Scan',
    compareHide: 'Hide Scan',
    compareCaption: 'Original 1900 lithograph (J. J. Grewer, Amsterdam · Rijksmuseum / Spellenlab #45072).',
    compareAlt: 'Original 1900 De Boerenkrijg game board (Rijksmuseum)',
    turnBoers: 'Turn: Transvalers / Boers (1, 2, 3, 4 · T)',
    turnBritish: 'Turn: British / Engelschen (A, B, C, D · E)',
    winBoers: 'Transvalers (Boers) Win',
    winBritish: 'British (Engelschen) Win',
    winNoMoves: (s) => `${s} · opponent has no legal moves`,
    winCorridor: (s, l) => `${s} · corridor ${l}`,
    drawThreefold: 'Positional Draw: threefold repetition',
    drawMaxMoves: (m) => `Positional Draw: ${m}-ply limit reached`,
    plyLabel: 'Ply',
    legalMovesLabel: 'Legal moves',
    showThreats: 'Highlight threats (3 of 4 on a Kopje)',
    boardVersion: 'Board style:',
    editionClean: 'Clean',
    editionHistorical: 'History (1900)',
    editionAria: 'Board visual style',
    legendBoers: '— Boers (1–4)',
    legendBritish: '— British (A–D)',
    legendDash: 'Dashed — 2-step circle move',
    btnReplay: 'Replay',
    btnUndo: 'Undo',
    btnReset: 'Reset',
    paramsHeading: 'Match Settings',
    modeLabel: 'Game Mode',
    modeHumanVsBot: 'Human vs Bot',
    modeTwoPlayers: '2 Players',
    modeBotVsBot: 'Bot vs Bot',
    firstTurn: 'First Move',
    sideBoersFull: 'Transvalers (Boers)',
    sideBritishFull: 'British',
    circleJump: 'Circle Jumps',
    jumpFree2: 'free2 (1–2 steps freely)',
    jumpEnemyOnly2: 'enemyOnly2 (2 only over enemy)',
    humanSide: 'Player Side',
    sideBoersShort: 'Transvalers (T)',
    sideBritishShort: 'British (E)',
    botLevel: 'Bot Level',
    botBoers: 'Boers Bot',
    botBritish: 'British Bot',
    botLabels: {
      random: 'Random',
      greedy: 'Greedy',
      tactical: 'Tactical (Minimax)',
    },
    pause: 'Pause',
    play: 'Play',
    oneStep: '1 step',
    nodeIdsToggle: 'Vertex IDs (R0..G7)',
    prngSeed: 'PRNG Seed:',
    logHeading: 'Move Log',
    logMovesCount: (n) => `${n} moves`,
    logEmpty: 'Select one of your pieces on the board to preview legal moves and start the notation log.',
    throughNode: (id) => ` (via ${id})`,
    moveKinds: {
      straight: 'Line · 1 step',
      circle1: 'Circle · 1 step',
      circle2: 'Circle · 2 steps',
    },
    boardAria: 'De Boerenkrijg (1900) Game Board — Octagram and 4 Concentric Circles',
    hintDefault: 'Select a piece and hover a highlighted vertex',
    hintSelected: (label) => `Piece ${label} — hover a highlighted vertex`,
    hintStraight: 'Straight line step',
    hintCircle1: (c) => `Circle step (${c})`,
    hintCircle2Jump: (c) => `Leap over enemy (${c} circle)`,
    hintCircle2Free: (c) => `2-step circle move (${c})`,
    hintWins: (c) => `Wins on ray ${c}!`,
    hintBuilds3: (c) => `Forms 3/4 on ray ${c}`,
    hintBlocks: 'Blocks opponent 3/4 threat',
    threatsCounter: (n) => `3/4 Threats: ${n}`,
    circleShort: ['Red', 'Blue', 'Orange', 'Green'],
    nodeAria: (id, label, occ, legal) => {
      const occText = occ === 'boers' ? 'Boer (Transvaler)' : occ === 'british' ? 'British (Engelsch)' : 'Empty';
      return `Node ${id}${label ? ` (${label})` : ''} · ${occText}${legal ? ' · Legal move' : ''}`;
    },
  },
  nl: {
    sectionAria: 'Speeltafel',
    heading: 'Wiskundig Speelbord',
    subtitleMeta: '01 · M. Visser / J. J. Grewer (1900)',
    graphSpec: '48 knooppunten · 16 koersen',
    compareShow: 'Vergelijk scan 1900',
    compareHide: 'Verberg scan',
    compareCaption: 'Originele lithografie uit 1900 (J. J. Grewer, Amsterdam · Rijksmuseum / Spellenlab #45072).',
    compareAlt: 'Origineel speelbord De Boerenkrijg uit 1900 (Rijksmuseum)',
    turnBoers: 'Aan zet: Transvalers / Boeren (1, 2, 3, 4 · T)',
    turnBritish: 'Aan zet: Engelschen (A, B, C, D · E)',
    winBoers: 'Overwinning Transvalers (Boeren)',
    winBritish: 'Overwinning Engelschen',
    winNoMoves: (s) => `${s} · tegenstander heeft geen geldige zetten`,
    winCorridor: (s, l) => `${s} · rechte lijn ${l}`,
    drawThreefold: 'Remise: driemaal dezelfde stelling',
    drawMaxMoves: (m) => `Remise: limiet van ${m} zetten bereikt`,
    plyLabel: 'Zet',
    legalMovesLabel: 'Geldige zetten',
    showThreats: 'Dreigingen markeren (3 van 4 op Kopje)',
    boardVersion: 'Bordstijl:',
    editionClean: 'Strak',
    editionHistorical: 'Historie (1900)',
    editionAria: 'Weergavestijl van het bord',
    legendBoers: '— Boeren (1–4)',
    legendBritish: '— Engelschen (A–D)',
    legendDash: 'Stippellijn — 2 punten op cirkel',
    btnReplay: 'Herhaal',
    btnUndo: 'Ongedaan',
    btnReset: 'Herstart',
    paramsHeading: 'Partij-instellingen',
    modeLabel: 'Spelmodus',
    modeHumanVsBot: 'Mens vs Bot',
    modeTwoPlayers: '2 Spelers',
    modeBotVsBot: 'Bot vs Bot',
    firstTurn: 'Eerste zet',
    sideBoersFull: 'Transvalers (Boeren)',
    sideBritishFull: 'Engelschen',
    circleJump: 'Cirkelsprongen',
    jumpFree2: 'free2 (1–2 punten vrij)',
    jumpEnemyOnly2: 'enemyOnly2 (2 alleen over vijand)',
    humanSide: 'Zijde speler',
    sideBoersShort: 'Transvalers (T)',
    sideBritishShort: 'Engelschen (E)',
    botLevel: 'Botniveau',
    botBoers: 'Bot Transvalers',
    botBritish: 'Bot Engelschen',
    botLabels: {
      random: 'Willekeurig (Random)',
      greedy: 'Gretig (Greedy)',
      tactical: 'Tactisch (Minimax)',
    },
    pause: 'Pauze',
    play: 'Start',
    oneStep: '1 zet',
    nodeIdsToggle: 'Knooppunt-IDs (R0..G7)',
    prngSeed: 'PRNG-seed:',
    logHeading: 'Partijnotatie',
    logMovesCount: (n) => `${n} zetten`,
    logEmpty: 'Kies een eigen stuk op het bord om mogelijke zetten te zien en het protocol te starten.',
    throughNode: (id) => ` (over ${id})`,
    moveKinds: {
      straight: 'Rechte lijn · 1 punt',
      circle1: 'Cirkel · 1 punt',
      circle2: 'Cirkel · 2 punten',
    },
    boardAria: 'Speelbord De Boerenkrijg (1900) — Octagram en 4 concentrische cirkels',
    hintDefault: 'Kies een stuk en beweeg over een gemarkeerd punt',
    hintSelected: (label) => `Stuk ${label} — beweeg over een gemarkeerd punt`,
    hintStraight: 'Stap langs rechte lijn',
    hintCircle1: (c) => `Stap over cirkel (${c})`,
    hintCircle2Jump: (c) => `Sprong over vijand (cirkel ${c})`,
    hintCircle2Free: (c) => `Cirkelsprong · 2 punten (${c})`,
    hintWins: (c) => `Winst op lijn ${c}!`,
    hintBuilds3: (c) => `Vormt 3/4 op lijn ${c}`,
    hintBlocks: 'Blokkeert 3/4-dreiging van tegenstander',
    threatsCounter: (n) => `3/4 Dreigingen: ${n}`,
    circleShort: ['Rood', 'Blauw', 'Oranje', 'Groen'],
    nodeAria: (id, label, occ, legal) => {
      const occText = occ === 'boers' ? 'Boer (Transvaler)' : occ === 'british' ? 'Engelsch' : 'Vrij';
      return `Punt ${id}${label ? ` (${label})` : ''} · ${occText}${legal ? ' · Geldige zet' : ''}`;
    },
  },
};

export const T_SOURCE: Record<
  Lang,
  {
    sectionAria: string;
    eyebrow: string;
    meta: string[];
    origLabel: string;
    origTitle: string;
    transLabel: string;
    transTitle: string;
    transParagraphs: React.ReactNode;
    galleryHeading: string;
    galleryHint: string;
    zoomBtn: string;
    closeAria: string;
    plates: Array<{
      id: string;
      src: string;
      title: string;
      caption: string;
      provenance: string;
    }>;
    legalHeading: string;
    q1Title: string;
    q1Body: React.ReactNode;
    q2Title: string;
    q2BodyIntro: string;
    q2BodyLinkText: string;
    q2BodyOutro: string;
    biblio: string;
  }
> = {
  ru: {
    sectionAria: 'Правила и исторический источник',
    eyebrow: '02 · Источниковедческий паспорт и текст правил «Verklaring»',
    meta: ['Автор: M. Visser (Схаген)', 'Издатель: J. J. Grewer, Амстердам', 'Литография: Breitkopf & Härtel, Лейпциг', 'Март 1900 г., 10 центов'],
    origLabel: 'Оригинал (Нидерландский, 1900)',
    origTitle: 'Verklaring',
    transLabel: 'Научный перевод на русский язык',
    transTitle: 'Разъяснение правил',
    transParagraphs: (
      <>
        <p>
          В эту игру играют 2 человека двумя четвёрками разноцветных предметов (например, монеток),
          которые размещаются на пунктах <strong>A, B, C и D</strong> (внешний круг) и{' '}
          <strong>1, 2, 3 и 4</strong> (внутренний круг).
        </p>
        <p>
          По очереди каждый из игроков передвигает одну из своих фишек: по прямым линиям — на один пункт
          вперёд или назад; по четырём кругам — на один или два пункта вправо или влево, с тем условием,
          что на кругах разрешается перепрыгнуть через вражескую фишку, если лежащий за ней пункт свободен.
        </p>
        <p>
          Ни один из игроков никогда не теряет фишку: перепрыгнутая фишка остаётся стоять на месте,
          так как иначе противник никогда не смог бы занять 4 «Копья» (возвышенности / вершины <em>Kopjes</em>).
        </p>
        <p>
          Цель — путём всевозможных «манёвров» расположить свои четыре фишки на одном из радиальных лучей
          прямых линий. Если это удаётся Англичанам, стоящим на внешнем круге, они открывают себе через
          4 «Копья» дорогу в Трансвааль; если же это удаётся Трансваальцам, стоящим на внутреннем круге,
          они прорывают блокаду и получают сообщение с внешним миром. Игра завершается победой игрока,
          первым выстроившего свои 4 фишки на четырёх пунктах одного радиального коридора.
        </p>
      </>
    ),
    galleryHeading: 'Архивные таблицы и источники (1900)',
    galleryHint: 'Нажмите на таблицу для детального просмотра в высоком разрешении',
    zoomBtn: 'Увеличить',
    closeAria: 'Закрыть просмотр',
    plates: [
      {
        id: 'board',
        src: 'assets/aistudio/image_dfaa81e0.png',
        title: 'Литография игрового поля «De Boerenkrijg» (1900)',
        caption: 'Полный лист издания J. J. Grewer: портрет Пауля Крюгера в центре, четырёхцветные концентрические кольца и 8 хорд октаграммы.',
        provenance: 'Rijksmuseum (RP-P-OB-201.503) · Общественное достояние (CC0 1.0)',
      },
      {
        id: 'verklaring',
        src: 'assets/aistudio/image_18bd0ad0.png',
        title: 'Крупный план правил «Verklaring»',
        caption: 'Оригинальная формулировка правил движения по прямым линиям (1 шаг) и по четырём кругам (1 или 2 шага с перепрыгиванием без снятия фишки).',
        provenance: 'Музейный экземпляр Spellenlab #45072 (фотофиксация)',
      },
      {
        id: 'colophon',
        src: 'assets/aistudio/image_8753bb14.png',
        title: 'Выходные данные издателя и литографии',
        caption: '«Gedeponeerd. Uitgave van J. J. GREWER, Govert Flinckstraat Nr. 255, AMSTERDAM. Lith. Anst. Breitkopf & Härtel, Leipzig.»',
        provenance: 'Фрагмент нижнего поля листа (1900)',
      },
      {
        id: 'newspaper',
        src: 'assets/aistudio/image_bce9b281.png',
        title: 'Газетная заметка в «Schager Courant», 15 марта 1900 г.',
        caption: 'Документальное подтверждение авторства жителя Схагена М. Виссера (M. Visser) и цены издания — 10 центов.',
        provenance: 'Региональный архив (Schager Courant, 15 maart 1900)',
      },
    ],
    legalHeading: 'Статус архивных изображений, поле 1:1 и библиографическое цитирование',
    q1Title: '1. Можно ли загружать сканы и делать поле 1:1?',
    q1Body: (
      <>
        <strong>Да для оригинала 1900 года (Rijksmuseum):</strong> настольная игра <em>De Boerenkrijg</em>{' '}
        издана в 1900 году (&gt;125 лет назад), а точная плоская репродукция листа <strong>RP-P-OB-201.503</strong>{' '}
        в собрании Rijksmuseum опубликована под лицензией <strong>CC0 1.0 (Общественное достояние)</strong>.
        Встроенные локальные сканы в этом проекте безопасны и не зависят от внешних серверов. При этом само
        игровое поле в Зале 01 реконструировано векторно 1:1 в точных аналитических координатах октаграммы{' '}
        {'{8/3}'} и четырёх концентрических окружностей, чтобы исключить бумажные искажения литографии 1900 г.
      </>
    ),
    q2Title: '2. Цитирование базы Spellenlab (#45072) и архива',
    q2BodyIntro: 'Карточка объекта на портале ',
    q2BodyLinkText: 'Spellenlab (запись #45072)',
    q2BodyOutro:
      ' содержит современные каталожные описания и фотографии музейного экземпляра, на которые распространяются академические правила цитирования проекта Spellenlab (Erasmushogeschool Brussel / Vlaamse Spellenlab). Поэтому в коде запрещён внешний hotlink на серверы Spellenlab, а для научных ссылок используется полная библиографическая атрибуция:',
    biblio:
      'Visser, M. (1900). De Boerenkrijg. Nieuw interessant Kinderspel. Amsterdam: J. J. Grewer; Lith. Anst. Breitkopf & Härtel, Leipzig. Экземпляр: Rijksmuseum (RP-P-OB-201.503) & Spellenlab Speldatabase #45072. Источник авторства: Schager Courant, 15 maart 1900.',
  },
  en: {
    sectionAria: 'Rules and Historical Source',
    eyebrow: '02 · Archival Provenance & Diplomatic Transcription of "Verklaring"',
    meta: ['Author: M. Visser (Schagen)', 'Publisher: J. J. Grewer, Amsterdam', 'Lithography: Breitkopf & Härtel, Leipzig', 'March 1900, 10 cents'],
    origLabel: 'Original (Dutch, 1900)',
    origTitle: 'Verklaring',
    transLabel: 'Scientific English Translation',
    transTitle: 'Explanation of the Rules',
    transParagraphs: (
      <>
        <p>
          This game is played by 2 persons with two quartets of differently colored counters (e.g., coins),
          placed on points <strong>A, B, C, and D</strong> (outer ring) and <strong>1, 2, 3, and 4</strong>{' '}
          (inner ring).
        </p>
        <p>
          In turn, each player moves one of their pieces: along the straight lines, one point forward or
          backward; along the four circles, one or two points to the right or left, with the understanding
          that on the circles one may leap over an enemy piece provided the point behind it is unoccupied.
        </p>
        <p>
          Neither player ever loses a piece: the jumped-over piece remains standing in place, as otherwise
          the opposing side could never occupy 4 <em>“Kopjes”</em> (hilltop ridges).
        </p>
        <p>
          The goal is, through all manner of “manoeuvres”, to place one’s four pieces on one of the straight
          radial lines. Once the English—placed on the outer circle—accomplish this, they have opened the
          road to Transvaal across the 4 <em>“Kopjes”</em>; conversely, if the Transvalers—placed on the
          innermost circle—succeed in occupying the 4 Kopjes of one of the straight lines and thereby gain
          communication with the outside world, they win the struggle. The game is thus won and ended as
          soon as either player places all 4 pieces on the four points of one straight line.
        </p>
      </>
    ),
    galleryHeading: 'Archival Plates & Primary Sources (1900)',
    galleryHint: 'Click any archival plate for high-resolution inspection',
    zoomBtn: 'Inspect',
    closeAria: 'Close lightbox',
    plates: [
      {
        id: 'board',
        src: 'assets/aistudio/image_dfaa81e0.png',
        title: 'Game Board Lithograph «De Boerenkrijg» (1900)',
        caption: 'Full J. J. Grewer edition sheet featuring President Paul Kruger at the center, four-colored concentric circles, and 8 octagram chords.',
        provenance: 'Rijksmuseum (RP-P-OB-201.503) · Public Domain (CC0 1.0)',
      },
      {
        id: 'verklaring',
        src: 'assets/aistudio/image_18bd0ad0.png',
        title: 'Close-up of Printed Rules «Verklaring»',
        caption: 'Original 1900 wording governing 1-step straight moves and 1- or 2-step circular moves with non-capturing leaps over enemy pieces.',
        provenance: 'Museum specimen Spellenlab #45072 (archival photograph)',
      },
      {
        id: 'colophon',
        src: 'assets/aistudio/image_8753bb14.png',
        title: 'Publisher & Lithographer Colophon',
        caption: '«Gedeponeerd. Uitgave van J. J. GREWER, Govert Flinckstraat Nr. 255, AMSTERDAM. Lith. Anst. Breitkopf & Härtel, Leipzig.»',
        provenance: 'Lower border detail (1900)',
      },
      {
        id: 'newspaper',
        src: 'assets/aistudio/image_bce9b281.png',
        title: 'Press Notice in «Schager Courant», 15 March 1900',
        caption: 'Contemporary newspaper confirmation attributing the game invention to M. Visser of Schagen at the retail price of 10 cents.',
        provenance: 'Regional Archive (Schager Courant, 15 maart 1900)',
      },
    ],
    legalHeading: 'Archival Image Rights, 1:1 Board Reconstruction & Citation',
    q1Title: '1. Embedding 1900 scans and building a 1:1 mathematical board',
    q1Body: (
      <>
        <strong>Yes for the 1900 original (Rijksmuseum):</strong> published in 1900 (&gt;125 years ago),
        the faithful flat reproduction <strong>RP-P-OB-201.503</strong> in the Rijksmuseum collection is
        dedicated to the <strong>CC0 1.0 Public Domain</strong>. Bundled local scans require no third-party
        hotlinking. Meanwhile, the interactive board in Hall 01 is reconstructed 1:1 in exact analytical{' '}
        {'{8/3}'} octagram coordinates to eliminate paper warping from the 1900 print.
      </>
    ),
    q2Title: '2. Citing Spellenlab (#45072) & Primary Bibliography',
    q2BodyIntro: 'The catalog entry on ',
    q2BodyLinkText: 'Spellenlab (Record #45072)',
    q2BodyOutro:
      ' provides modern curatorial metadata and specimen photography governed by Vlaamse Spellenlab / Erasmushogeschool Brussel academic citation standards. Accordingly, external hotlinking is avoided and full scholarly attribution is maintained:',
    biblio:
      'Visser, M. (1900). De Boerenkrijg. Nieuw interessant Kinderspel. Amsterdam: J. J. Grewer; Lith. Anst. Breitkopf & Härtel, Leipzig. Specimens: Rijksmuseum (RP-P-OB-201.503) & Spellenlab Speldatabase #45072. Authorship source: Schager Courant, 15 maart 1900.',
  },
  nl: {
    sectionAria: 'Spelregels en Historische Bron',
    eyebrow: '02 · Bronnenpaspoort en diplomatieke transcriptie van de «Verklaring»',
    meta: ['Auteur: M. Visser (Schagen)', 'Uitgever: J. J. Grewer, Amsterdam', 'Steendruk: Breitkopf & Härtel, Leipzig', 'Maart 1900, 10 cent'],
    origLabel: 'Origineel (Nederlands, 1900)',
    origTitle: 'Verklaring',
    transLabel: 'Moderne toelichting & spelanalyse',
    transTitle: 'Toelichting bij de spelregels',
    transParagraphs: (
      <>
        <p>
          Het spel wordt gespeeld door twee personen met elk vier stukken (bijv. muntstukjes): de{' '}
          <strong>Engelschen</strong> beginnen op de buitenste rode cirkel (<strong>A, B, C, D</strong>)
          en de <strong>Transvalers</strong> op de binnenste groene cirkel (<strong>1, 2, 3, 4</strong>).
        </p>
        <p>
          Om beurten verplaatst elke speler één stuk: langs een rechte lijn steeds één punt voor- of
          achteruit; langs de vier cirkels één of twee punten naar rechts of links. Over een vijandelijk
          stuk op een cirkel mag worden heengesprongen, mits het punt daarachter vrij is.
        </p>
        <p>
          Geen enkel stuk wordt ooit geslagen of van het bord genomen; het overgesprongen stuk blijft staan,
          omdat de tegenpartij anders nooit 4 <em>„Kopjes“</em> op een rechte lijn zou kunnen bezetten.
        </p>
        <p>
          Doel van het spel is om als eerste alle 4 eigen stukken op een van de 16 rechte lijnen (koersen)
          te plaatsen. De oorspronkelijke tekst laat in het midden wie de eerste zet doet en of twee stappen
          op een cirkel altijd vrij zijn (<code>free2</code>) of enkel over een vijand mogen (<code>enemyOnly2</code>) —
          beide historische kwesties worden in het Laboratorium kwantitatief onderzocht.
        </p>
      </>
    ),
    galleryHeading: 'Archiefplaten en Primaire Bronnen (1900)',
    galleryHint: 'Klik op een afbeelding om deze op hoge resolutie te bekijken',
    zoomBtn: 'Vergroten',
    closeAria: 'Sluiten',
    plates: [
      {
        id: 'board',
        src: 'assets/aistudio/image_dfaa81e0.png',
        title: 'Lithografie van het speelbord «De Boerenkrijg» (1900)',
        caption: 'Volledige uitgave van J. J. Grewer: portret van president Paul Kruger in het midden, vierkleurige cirkels en 8 octagramlijnen.',
        provenance: 'Rijksmuseum (RP-P-OB-201.503) · Publiek Domein (CC0 1.0)',
      },
      {
        id: 'verklaring',
        src: 'assets/aistudio/image_18bd0ad0.png',
        title: 'Detailopname van de spelregels «Verklaring»',
        caption: 'Originele formulering van het zetten langs rechte lijnen (1 stap) en over cirkels (1 of 2 stappen met overspringen zonder slaan).',
        provenance: 'Museumexemplaar Spellenlab #45072 (archiefopname)',
      },
      {
        id: 'colophon',
        src: 'assets/aistudio/image_8753bb14.png',
        title: 'Colofon van uitgever en steendrukkerij',
        caption: '«Gedeponeerd. Uitgave van J. J. GREWER, Govert Flinckstraat Nr. 255, AMSTERDAM. Lith. Anst. Breitkopf & Härtel, Leipzig.»',
        provenance: 'Onderrand van het spelbord (1900)',
      },
      {
        id: 'newspaper',
        src: 'assets/aistudio/image_bce9b281.png',
        title: 'Krantenbericht in «Schager Courant», 15 maart 1900',
        caption: 'Eigentijdse bevestiging dat M. Visser uit Schagen het spel ontwierp en de verkoopprijs 10 cent bedroeg.',
        provenance: 'Regionaal Archief (Schager Courant, 15 maart 1900)',
      },
    ],
    legalHeading: 'Rechtenstatus, 1:1 reconstructie en academische bronvermelding',
    q1Title: '1. Gebruik van archiefscans en 1:1 wiskundig bord',
    q1Body: (
      <>
        <strong>Ja voor het origineel uit 1900 (Rijksmuseum):</strong> het spel dateert uit 1900 (&gt;125 jaar oud)
        en de reproductie <strong>RP-P-OB-201.503</strong> van het Rijksmuseum valt onder{' '}
        <strong>CC0 1.0 (Publiek Domein)</strong>. In Zaal 01 is het speelbord bovendien 1:1 analytisch
        gereconstrueerd als een exact {'{8/3}'}-octagram met vier concentrische cirkels, vrij van papiervervorming.
      </>
    ),
    q2Title: '2. Citatie van Spellenlab (#45072) & Bibliografie',
    q2BodyIntro: 'De objectfiche op ',
    q2BodyLinkText: 'Spellenlab (record #45072)',
    q2BodyOutro:
      ' bevat moderne catalogusgegevens en museumfotografie volgens de academische richtlijnen van het Vlaamse Spellenlab (Erasmushogeschool Brussel). Daarom wordt niet rechtstreeks naar externe beelden gelinkt, maar correct bibliografisch geciteerd:',
    biblio:
      'Visser, M. (1900). De Boerenkrijg. Nieuw interessant Kinderspel. Amsterdam: J. J. Grewer; Lith. Anst. Breitkopf & Härtel, Leipzig. Exemplaren: Rijksmuseum (RP-P-OB-201.503) & Spellenlab Speldatabase #45072. Auteursbron: Schager Courant, 15 maart 1900.',
  },
};

export const T_LAB: Record<
  Lang,
  {
    sectionAria: string;
    eyebrow: string;
    heading: string;
    printBtn: string;
    frameTitle: string;
    frameSubtitle: string;
    inheritFrame: string;
    firstPlayer: string;
    boersShort: string;
    britishShort: string;
    circleRule: string;
    botBoers: string;
    botBritish: string;
    gamesN: string;
    baseSeed: string;
    batchVolume: string;
    maxMovesSafety: string;
    exp4ModeLabel: string;
    exp4SkillChaos: string;
    exp4Mirror: string;
    runCards: Record<ExperimentKind, { num: string; title: string; desc: string }>;
    launchBtn: (num: string) => string;
    progressCount: (c: number, t: number) => string;
    stopBtn: string;
    workerErr: (e: string) => string;
    runMeta: (num: number, seed: number, n: number, ms: number) => string;
    exportGamesCsv: string;
    kpiBoersWin: string;
    wilsonLabel: string;
    kpiH0: string;
    h0Criterion: string;
    h0RejectedLabel: string;
    h0NotRejectedLabel: string;
    kpiDraws: string;
    drawsBreakdown: (tf: number, mm: number) => string;
    kpiDuration: string;
    pliesUnit: string;
    medianAndNoMoves: (med: number, nm: number) => string;
    pairedHeading: string;
    pairedWinDelta: string;
    pairedDrawDelta: string;
    pairedArmsLine: (lA: string, sA: string, lB: string, sB: string) => string;
    pairedDrawLine: (pA: string, pB: string) => string;
    pairedSigTrue: string;
    pairedSigFalse: string;
    ppUnit: string;
    emptyTitle: string;
    emptyDesc: string;
    registryTitle: string;
    registryCount: (n: number) => string;
    exportJsonBtn: string;
    importJsonBtn: string;
    exportCsvBtn: string;
    clearBtn: string;
    importEmpty: string;
    importError: string;
    importSummary: (added: number, skipped: number) => string;
    colNum: string;
    colExp: string;
    colCfg: string;
    colNSeed: string;
    colWilson: string;
    colDraws: string;
    colVerdict: string;
    sigShort: string;
    nsShort: string;
    armAConvTitle: (armA: string) => string;
    convDefaultTitle: string;
    noConvData: string;
    convXAxis: string;
    galtonTitle: string;
    galtonBoers: string;
    galtonBritish: string;
    galtonDraw: string;
    bucketDrawLabel: string;
    corridorsTitle: string;
    corridorsSub: (oTot: number, oB: number, oE: number, iTot: number, iB: number, iE: number) => string;
    outerShort: string;
    innerShort: string;
    boersWord: string;
    britishWord: string;
    localizedExpTitle: (kind: ExperimentKind, exp4BotBrit: BotLevel) => string;
    localizedExpSub: (kind: ExperimentKind, botBoers: BotLevel, botBrit: BotLevel, first: 'boers' | 'british', jump: string) => string;
    localizedArmA: (kind: ExperimentKind) => string;
    localizedArmB: (kind: ExperimentKind) => string;
  }
> = {
  ru: {
    sectionAria: 'Научная лаборатория',
    eyebrow: '03 · Вычислительная лаборатория Монте-Карло (Web Worker · Mulberry32)',
    heading: 'Машина статистических опытов',
    printBtn: 'Печатный лист',
    frameTitle: 'Рамка основного опыта (Опыт I и наследование)',
    frameSubtitle: 'Сид партии вычисляется строго как (baseSeed + i · 7919) >>> 0.',
    inheritFrame: 'На базе основного опыта (Опыты II–IV наследуют рамку и сиды)',
    firstPlayer: 'Первый ход',
    boersShort: 'Буры (1–4)',
    britishShort: 'Англичане (A–D)',
    circleRule: 'Правило круга',
    botBoers: 'Бот Буров',
    botBritish: 'Бот Англичан',
    gamesN: 'Партий (n)',
    baseSeed: 'baseSeed',
    batchVolume: 'Объём серии (n):',
    maxMovesSafety: 'Страховка maxMoves:',
    exp4ModeLabel: 'Режим Опыта IV:',
    exp4SkillChaos: 'Tactical vs Random (Мастерство vs Хаос)',
    exp4Mirror: 'Tactical vs Tactical (Зеркало равных)',
    runCards: {
      exp1_base: {
        num: 'Опыт I',
        title: 'База — Асимметрия графа',
        desc: 'Одноплечевой прогон заданной рамки с расчётом 95% ДИ Уилсона и проверкой H₀: p₀ = 0.50.',
      },
      exp2_first_turn: {
        num: 'Опыт II',
        title: 'Парный · Первый ход',
        desc: 'На одних сидах: Плечо A (Буры 1-е) vs Плечо B (Англичане 1-е). Парное Δ ± 1.96·s/√n.',
      },
      exp3_circle_jump: {
        num: 'Опыт III',
        title: 'Парный · Правило круга',
        desc: 'На одних сидах: free2 vs enemyOnly2. Оценка Δ винрейта и Δ доли патовых тупиков.',
      },
      exp4_skill: {
        num: 'Опыт IV',
        title: 'Мастерство vs Хаос / Зеркало',
        desc: 'Проверка чувствительности графа к силе стратегии (Tactical vs Random или Mirror).',
      },
    },
    launchBtn: (num) => `Запустить ${num}`,
    progressCount: (c, t) => `${c} / ${t} партий`,
    stopBtn: 'Остановить',
    workerErr: (e) => `Ошибка вычисления: ${e}`,
    runMeta: (num, seed, n, ms) => `Прогон №${num} · baseSeed=${seed} · n=${n} · время: ${ms} мс`,
    exportGamesCsv: 'Экспорт CSV (партии)',
    kpiBoersWin: 'Доля побед Буров (p̂)',
    wilsonLabel: 'ДИ₉₅ Уилсона',
    kpiH0: 'Вердикт по H₀: p₀ = 0.50',
    h0Criterion: 'Критерий: 0.50 ∉ ДИ₉₅ ⇒ отклонить',
    h0RejectedLabel: 'H₀: p₀=0.50 отклонена (α=5%)',
    h0NotRejectedLabel: 'Нет оснований отвергнуть H₀',
    kpiDraws: 'Патовые тупики (Ничьи)',
    drawsBreakdown: (tf, mm) => `3-повт.: ${tf} · лимит: ${mm}`,
    kpiDuration: 'Длительность партии',
    pliesUnit: 'полуходов',
    medianAndNoMoves: (med, nm) => `Медиана: ${med} · Без ходов: ${nm}`,
    pairedHeading: 'Парное сравнение на общих сидах (Плечо A vs Плечо B)',
    pairedWinDelta: 'Сдвиг результата Буров Δ = mean(score_A − score_B)',
    pairedDrawDelta: 'Сдвиг доли патовых тупиков Δ_draw',
    pairedArmsLine: (lA, sA, lB, sB) => `Плечо A (${lA}): score=${sA}% · Плечо B (${lB}): score=${sB}%`,
    pairedDrawLine: (pA, pB) => `Пат A: ${pA} · Пат B: ${pB}`,
    pairedSigTrue: 'Статистически значимый сдвиг (0 ∉ ДИ₉₅)',
    pairedSigFalse: 'Сдвиг статистически не значим (0 ∈ ДИ₉₅)',
    ppUnit: 'п.п.',
    emptyTitle: 'Реестр опытов пока пуст',
    emptyDesc: 'Запустите любой из четырёх опытов выше или импортируйте сохранённый JSON-лист, чтобы увидеть ленту сходимости, доску Гальтона и статистику 16 Копий.',
    registryTitle: 'Сводный лист (Реестр опытов)',
    registryCount: (n) => `Всего прогонов в реестре: ${n}`,
    exportJsonBtn: 'Сводный лист · JSON',
    importJsonBtn: 'Импорт JSON',
    exportCsvBtn: 'Экспорт CSV',
    clearBtn: 'Очистить',
    importEmpty: 'Файл не содержит записей опытов.',
    importError: 'Ошибка чтения JSON: проверьте структуру файла.',
    importSummary: (a, s) => `Импортировано: ${a} · отсечено дублей: ${s}.`,
    colNum: '№',
    colExp: 'Опыт',
    colCfg: 'Конфигурация',
    colNSeed: 'n / Сид',
    colWilson: 'p̂ (ДИ₉₅)',
    colDraws: 'Паты',
    colVerdict: 'Вердикт H₀ / Парное Δ',
    sigShort: 'значимо',
    nsShort: 'н/з',
    armAConvTitle: (armA) => `Лента сходимости Плеча A (${armA})`,
    convDefaultTitle: 'Лента сходимости p̂(k) с 95% ДИ Уилсона',
    noConvData: 'Нет данных сходимости.',
    convXAxis: 'Число партий (k)',
    galtonTitle: 'Доска длительности и исходов (распределение по числу полуходов)',
    galtonBoers: 'Буры',
    galtonBritish: 'Англичане',
    galtonDraw: 'Пат',
    bucketDrawLabel: 'Пат/Повтор',
    corridorsTitle: 'Статистика 16 Копий (победные радиальные коридоры)',
    corridorsSub: (oTot, oB, oE, iTot, iB, iE) =>
      `От стартовых A,B,C,D: ${oTot} (${oB} T / ${oE} E) · От 1,2,3,4: ${iTot} (${iB} T / ${iE} E)`,
    outerShort: 'Внеш.',
    innerShort: 'Внутр.',
    boersWord: 'Буры',
    britishWord: 'Англичане',
    localizedExpTitle: (kind, exp4Brit) =>
      kind === 'exp1_base'
        ? 'Опыт I · База — Асимметрия графа'
        : kind === 'exp2_first_turn'
        ? 'Опыт II · Парный опыт — Первый ход'
        : kind === 'exp3_circle_jump'
        ? 'Опыт III · Парный опыт — Прыжки по кругу'
        : exp4Brit === 'tactical'
        ? 'Опыт IV · Зеркало равных (Tactical vs Tactical)'
        : 'Опыт IV · Мастерство vs Хаос (Tactical vs Random)',
    localizedExpSub: (kind, bBoers, bBrit, first, jump) => {
      const cap = (s: BotLevel) => s.charAt(0).toUpperCase() + s.slice(1);
      if (kind === 'exp1_base') {
        return `${cap(bBoers)} vs ${cap(bBrit)} · первый ход: ${first === 'boers' ? 'Буры' : 'Англичане'} · ${jump}`;
      }
      if (kind === 'exp2_first_turn') return 'Плечо A (Буры 1-е) vs Плечо B (Англичане 1-е) · общие сиды';
      if (kind === 'exp3_circle_jump') return 'Плечо A (free2) vs Плечо B (enemyOnly2) · общие сиды';
      return `${cap(bBoers)} (Буры) vs ${cap(bBrit)} (Англичане) · ${jump}`;
    },
    localizedArmA: (kind) => (kind === 'exp2_first_turn' ? 'Буры ходят 1-ми' : 'free2 (свободный прыжок)'),
    localizedArmB: (kind) => (kind === 'exp2_first_turn' ? 'Англичане ходят 1-ми' : 'enemyOnly2 (через врага)'),
  },
  en: {
    sectionAria: 'Computational Laboratory',
    eyebrow: '03 · Monte Carlo Computational Lab (Web Worker · Mulberry32)',
    heading: 'Statistical Experiment Engine',
    printBtn: 'Print Sheet',
    frameTitle: 'Baseline Experiment Frame (Exp I & Inheritance)',
    frameSubtitle: 'Game seed is deterministically computed as (baseSeed + i · 7919) >>> 0.',
    inheritFrame: 'Inherit baseline frame & seeds across Experiments II–IV',
    firstPlayer: 'First Move',
    boersShort: 'Boers (1–4)',
    britishShort: 'British (A–D)',
    circleRule: 'Circle Rule',
    botBoers: 'Boers Bot',
    botBritish: 'British Bot',
    gamesN: 'Games (n)',
    baseSeed: 'baseSeed',
    batchVolume: 'Batch size (n):',
    maxMovesSafety: 'Safety maxMoves:',
    exp4ModeLabel: 'Exp IV Mode:',
    exp4SkillChaos: 'Tactical vs Random (Skill vs Chaos)',
    exp4Mirror: 'Tactical vs Tactical (Mirror Match)',
    runCards: {
      exp1_base: {
        num: 'Exp I',
        title: 'Baseline — Graph Asymmetry',
        desc: 'Single-arm sweep of the chosen configuration with 95% Wilson CI and H₀: p₀ = 0.50 test.',
      },
      exp2_first_turn: {
        num: 'Exp II',
        title: 'Paired · First-Turn Advantage',
        desc: 'Common Random Numbers: Arm A (Boers 1st) vs Arm B (British 1st). Paired Δ ± 1.96·s/√n.',
      },
      exp3_circle_jump: {
        num: 'Exp III',
        title: 'Paired · Circle Jump Rule',
        desc: 'Common seeds: free2 vs enemyOnly2. Evaluates win-rate shift Δ and stalemate shift Δ_draw.',
      },
      exp4_skill: {
        num: 'Exp IV',
        title: 'Skill vs Chaos / Mirror',
        desc: 'Measures board sensitivity to strategic lookahead (3-ply Minimax vs Random or Mirror).',
      },
    },
    launchBtn: (num) => `Run ${num}`,
    progressCount: (c, t) => `${c} / ${t} games`,
    stopBtn: 'Stop',
    workerErr: (e) => `Computation error: ${e}`,
    runMeta: (num, seed, n, ms) => `Run #${num} · baseSeed=${seed} · n=${n} · elapsed: ${ms} ms`,
    exportGamesCsv: 'Export CSV (Games)',
    kpiBoersWin: 'Boers Win Share (p̂)',
    wilsonLabel: '95% Wilson CI',
    kpiH0: 'Verdict for H₀: p₀ = 0.50',
    h0Criterion: 'Criterion: 0.50 ∉ CI₉₅ ⇒ reject H₀',
    h0RejectedLabel: 'H₀: p₀=0.50 rejected (α=5%)',
    h0NotRejectedLabel: 'Cannot reject H₀: p₀=0.50',
    kpiDraws: 'Stalemates (Draws)',
    drawsBreakdown: (tf, mm) => `3-fold: ${tf} · limit: ${mm}`,
    kpiDuration: 'Game Duration',
    pliesUnit: 'plies',
    medianAndNoMoves: (med, nm) => `Median: ${med} · Blocked wins: ${nm}`,
    pairedHeading: 'Paired Comparison on Common Seeds (Arm A vs Arm B)',
    pairedWinDelta: 'Boers Score Shift Δ = mean(score_A − score_B)',
    pairedDrawDelta: 'Draw-Rate Shift Δ_draw',
    pairedArmsLine: (lA, sA, lB, sB) => `Arm A (${lA}): score=${sA}% · Arm B (${lB}): score=${sB}%`,
    pairedDrawLine: (pA, pB) => `Draw A: ${pA} · Draw B: ${pB}`,
    pairedSigTrue: 'Statistically significant shift (0 ∉ CI₉₅)',
    pairedSigFalse: 'Not statistically significant (0 ∈ CI₉₅)',
    ppUnit: 'pp',
    emptyTitle: 'Experiment Registry is Empty',
    emptyDesc: 'Launch any of the four protocols above or import a saved JSON sheet to inspect the convergence ribbon, Galton duration chart, and 16-Kopjes distribution.',
    registryTitle: 'Master Registry',
    registryCount: (n) => `Total runs stored: ${n}`,
    exportJsonBtn: 'Master Sheet · JSON',
    importJsonBtn: 'Import JSON',
    exportCsvBtn: 'Export CSV',
    clearBtn: 'Clear',
    importEmpty: 'JSON file contains no experiment runs.',
    importError: 'Error parsing JSON: check file structure.',
    importSummary: (a, s) => `Imported: ${a} · duplicates skipped: ${s}.`,
    colNum: '#',
    colExp: 'Experiment',
    colCfg: 'Configuration',
    colNSeed: 'n / Seed',
    colWilson: 'p̂ (95% CI)',
    colDraws: 'Draws',
    colVerdict: 'H₀ Verdict / Paired Δ',
    sigShort: 'sig.',
    nsShort: 'n.s.',
    armAConvTitle: (armA) => `Arm A Convergence Ribbon (${armA})`,
    convDefaultTitle: 'Convergence Ribbon p̂(k) with 95% Wilson CI',
    noConvData: 'No convergence data.',
    convXAxis: 'Games played (k)',
    galtonTitle: 'Duration & Outcome Chart (by Ply Count)',
    galtonBoers: 'Boers',
    galtonBritish: 'British',
    galtonDraw: 'Draw',
    bucketDrawLabel: 'Draw/Rep.',
    corridorsTitle: '16 Kopjes Statistics (Winning Radial Corridors)',
    corridorsSub: (oTot, oB, oE, iTot, iB, iE) =>
      `From outer A,B,C,D: ${oTot} (${oB} T / ${oE} E) · From 1,2,3,4: ${iTot} (${iB} T / ${iE} E)`,
    outerShort: 'Outer',
    innerShort: 'Inner',
    boersWord: 'Boers',
    britishWord: 'British',
    localizedExpTitle: (kind, exp4Brit) =>
      kind === 'exp1_base'
        ? 'Exp I · Baseline — Graph Asymmetry'
        : kind === 'exp2_first_turn'
        ? 'Exp II · Paired — First-Turn Advantage'
        : kind === 'exp3_circle_jump'
        ? 'Exp III · Paired — Circle Jump Rule'
        : exp4Brit === 'tactical'
        ? 'Exp IV · Equal Mirror (Tactical vs Tactical)'
        : 'Exp IV · Skill vs Chaos (Tactical vs Random)',
    localizedExpSub: (kind, bBoers, bBrit, first, jump) => {
      const cap = (s: BotLevel) => s.charAt(0).toUpperCase() + s.slice(1);
      if (kind === 'exp1_base') {
        return `${cap(bBoers)} vs ${cap(bBrit)} · first: ${first === 'boers' ? 'Boers' : 'British'} · ${jump}`;
      }
      if (kind === 'exp2_first_turn') return 'Arm A (Boers 1st) vs Arm B (British 1st) · paired seeds';
      if (kind === 'exp3_circle_jump') return 'Arm A (free2) vs Arm B (enemyOnly2) · paired seeds';
      return `${cap(bBoers)} (Boers) vs ${cap(bBrit)} (British) · ${jump}`;
    },
    localizedArmA: (kind) => (kind === 'exp2_first_turn' ? 'Boers move 1st' : 'free2 (free 2-step)'),
    localizedArmB: (kind) => (kind === 'exp2_first_turn' ? 'British move 1st' : 'enemyOnly2 (over enemy)'),
  },
  nl: {
    sectionAria: 'Rekenkundig Laboratorium',
    eyebrow: '03 · Monte-Carlo Laboratorium (Web Worker · Mulberry32)',
    heading: 'Statistische Experimentmachine',
    printBtn: 'Afdrukken',
    frameTitle: 'Basiskader (Experiment I & Overerving)',
    frameSubtitle: 'Partij-seed wordt deterministisch berekend als (baseSeed + i · 7919) >>> 0.',
    inheritFrame: 'Experimenten II–IV erven basiskader en seeds',
    firstPlayer: 'Eerste zet',
    boersShort: 'Boeren (1–4)',
    britishShort: 'Engelschen (A–D)',
    circleRule: 'Cirkelregel',
    botBoers: 'Bot Boeren',
    botBritish: 'Bot Engelschen',
    gamesN: 'Partijen (n)',
    baseSeed: 'baseSeed',
    batchVolume: 'Serieomvang (n):',
    maxMovesSafety: 'Limiet maxMoves:',
    exp4ModeLabel: 'Modus Exp IV:',
    exp4SkillChaos: 'Tactical vs Random (Tactiek vs Toeval)',
    exp4Mirror: 'Tactical vs Tactical (Spiegelmatch)',
    runCards: {
      exp1_base: {
        num: 'Exp I',
        title: 'Basis — Graafasymmetrie',
        desc: 'Enkelvoudige simulatie met 95%-Wilson-betrouwbaarheidsinterval en toets H₀: p₀ = 0.50.',
      },
      exp2_first_turn: {
        num: 'Exp II',
        title: 'Gepaard · Eerste zet',
        desc: 'Zelfde seeds: Arm A (Boeren eerst) vs Arm B (Engelschen eerst). Gepaarde Δ ± 1.96·s/√n.',
      },
      exp3_circle_jump: {
        num: 'Exp III',
        title: 'Gepaard · Cirkelsprong',
        desc: 'Zelfde seeds: free2 vs enemyOnly2. Meet verschuiving Δ in winstkans en remises Δ_draw.',
      },
      exp4_skill: {
        num: 'Exp IV',
        title: 'Tactiek vs Toeval / Spiegel',
        desc: 'Test de gevoeligheid van het bord voor vooruitzien (3-laags Minimax vs Random of Spiegel).',
      },
    },
    launchBtn: (num) => `Start ${num}`,
    progressCount: (c, t) => `${c} / ${t} partijen`,
    stopBtn: 'Stoppen',
    workerErr: (e) => `Rekenfout: ${e}`,
    runMeta: (num, seed, n, ms) => `Serie #${num} · baseSeed=${seed} · n=${n} · tijd: ${ms} ms`,
    exportGamesCsv: 'Exporteer CSV (partijen)',
    kpiBoersWin: 'Winstaandeel Boeren (p̂)',
    wilsonLabel: '95% Wilson-BI',
    kpiH0: 'Oordeel H₀: p₀ = 0.50',
    h0Criterion: 'Criterium: 0.50 ∉ BI₉₅ ⇒ verwerp H₀',
    h0RejectedLabel: 'H₀: p₀=0.50 verworpen (α=5%)',
    h0NotRejectedLabel: 'Geen grond om H₀ te verwerpen',
    kpiDraws: 'Remises (Patstellingen)',
    drawsBreakdown: (tf, mm) => `3× herh.: ${tf} · limiet: ${mm}`,
    kpiDuration: 'Partijduur',
    pliesUnit: 'zetten',
    medianAndNoMoves: (med, nm) => `Mediaan: ${med} · Blokkadewinst: ${nm}`,
    pairedHeading: 'Gepaarde vergelijking op identieke seeds (Arm A vs Arm B)',
    pairedWinDelta: 'Verschuiving Boeren-score Δ = mean(score_A − score_B)',
    pairedDrawDelta: 'Verschuiving remises Δ_draw',
    pairedArmsLine: (lA, sA, lB, sB) => `Arm A (${lA}): score=${sA}% · Arm B (${lB}): score=${sB}%`,
    pairedDrawLine: (pA, pB) => `Remise A: ${pA} · Remise B: ${pB}`,
    pairedSigTrue: 'Statistisch significant verschil (0 ∉ BI₉₅)',
    pairedSigFalse: 'Niet statistisch significant (0 ∈ BI₉₅)',
    ppUnit: 'p.p.',
    emptyTitle: 'Het overzicht is nog leeg',
    emptyDesc: 'Start een van de vier experimenten hierboven of importeer een opgeslagen JSON-overzicht.',
    registryTitle: 'Verzamellijst (Register)',
    registryCount: (n) => `Aantal opgeslagen series: ${n}`,
    exportJsonBtn: 'Verzamellijst · JSON',
    importJsonBtn: 'Importeer JSON',
    exportCsvBtn: 'Exporteer CSV',
    clearBtn: 'Wissen',
    importEmpty: 'Het JSON-bestand bevat geen series.',
    importError: 'Fout bij lezen van JSON-bestand.',
    importSummary: (a, s) => `Geïmporteerd: ${a} · duplicaten overgeslagen: ${s}.`,
    colNum: 'Nr.',
    colExp: 'Experiment',
    colCfg: 'Configuratie',
    colNSeed: 'n / Seed',
    colWilson: 'p̂ (95% BI)',
    colDraws: 'Remise',
    colVerdict: 'Oordeel H₀ / Gepaarde Δ',
    sigShort: 'sign.',
    nsShort: 'n.s.',
    armAConvTitle: (armA) => `Convergentielint Arm A (${armA})`,
    convDefaultTitle: 'Convergentielint p̂(k) met 95% Wilson-BI',
    noConvData: 'Geen convergentiegegevens.',
    convXAxis: 'Aantal partijen (k)',
    galtonTitle: 'Duur- en uitslagenbord (verdeling naar aantal halve zetten)',
    galtonBoers: 'Boeren',
    galtonBritish: 'Engelschen',
    galtonDraw: 'Remise',
    bucketDrawLabel: 'Remise/Herh.',
    corridorsTitle: 'Statistiek van de 16 Kopjes (winnende rechte lijnen)',
    corridorsSub: (oTot, oB, oE, iTot, iB, iE) =>
      `Vanaf buiten A,B,C,D: ${oTot} (${oB} T / ${oE} E) · Vanaf 1,2,3,4: ${iTot} (${iB} T / ${iE} E)`,
    outerShort: 'Buit.',
    innerShort: 'Binn.',
    boersWord: 'Boeren',
    britishWord: 'Engelschen',
    localizedExpTitle: (kind, exp4Brit) =>
      kind === 'exp1_base'
        ? 'Exp I · Basis — Graafasymmetrie'
        : kind === 'exp2_first_turn'
        ? 'Exp II · Gepaard — Eerste zet'
        : kind === 'exp3_circle_jump'
        ? 'Exp III · Gepaard — Cirkelsprong'
        : exp4Brit === 'tactical'
        ? 'Exp IV · Spiegelmatch (Tactical vs Tactical)'
        : 'Exp IV · Tactiek vs Toeval (Tactical vs Random)',
    localizedExpSub: (kind, bBoers, bBrit, first, jump) => {
      const cap = (s: BotLevel) => s.charAt(0).toUpperCase() + s.slice(1);
      if (kind === 'exp1_base') {
        return `${cap(bBoers)} vs ${cap(bBrit)} · eerste zet: ${first === 'boers' ? 'Boeren' : 'Engelschen'} · ${jump}`;
      }
      if (kind === 'exp2_first_turn') return 'Arm A (Boeren eerst) vs Arm B (Engelschen eerst) · gedeelde seeds';
      if (kind === 'exp3_circle_jump') return 'Arm A (free2) vs Arm B (enemyOnly2) · gedeelde seeds';
      return `${cap(bBoers)} (Boeren) vs ${cap(bBrit)} (Engelschen) · ${jump}`;
    },
    localizedArmA: (kind) => (kind === 'exp2_first_turn' ? 'Boeren eerst' : 'free2 (vrije sprong)'),
    localizedArmB: (kind) => (kind === 'exp2_first_turn' ? 'Engelschen eerst' : 'enemyOnly2 (over vijand)'),
  },
};

export interface MethodSection {
  id: string;
  num: string;
  title: string;
  body: React.ReactNode;
}

export const T_METHODOLOGY: Record<
  Lang,
  {
    sectionAria: string;
    eyebrow: string;
    heading: string;
    tocTitle: string;
    tocAria: string;
    sections: MethodSection[];
  }
> = {
  ru: {
    sectionAria: 'Методика исследования',
    eyebrow: '04 · Методологический аппарат вычислительной истории',
    heading: 'Методика эксперимента и формулы',
    tocTitle: 'Оглавление (9 разделов)',
    tocAria: 'Оглавление методики',
    sections: [
      {
        id: 'm1',
        num: '01',
        title: 'Машина опыта и детерминизм PRNG',
        body: (
          <>
            <p>
              Игровой движок <strong>De Boerenkrijg</strong> реализован как чистая детерминированная конечная
              машина состояний без привязки к DOM. Все вычисления в Лаборатории исполняются в изолированном
              фоновом потоке (<code>Web Worker</code>), не блокируя интерфейс.
            </p>
            <p>
              Для воспроизводимости каждой партии применяется 32-битный генератор псевдослучайных чисел{' '}
              <strong>Mulberry32</strong>. Сид <code>i</code>-й партии в серии (<code>i = 0, …, n − 1</code>)
              вычисляется строго по формуле:
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              seed_i = (baseSeed + i * 7919) &gt;&gt;&gt; 0
            </pre>
            <p>
              При равной эвристической оценке нескольких ходов бот выбирает один из лучших ходов равномерно
              через <code>mulberry32(seed_i)</code>, поэтому повторный запуск с тем же <code>baseSeed</code>{' '}
              гарантирует побайтово идентичную траекторию всех <code>n</code> партий.
            </p>
          </>
        ),
      },
      {
        id: 'm2',
        num: '02',
        title: 'Доверительный интервал Уилсона (ДИ₉₅)',
        body: (
          <>
            <p>
              Для оценки доли побед Трансваальцев среди результативных партий (<code>n_decisive = W_boers + W_brit</code>)
              и доли патовых тупиков (<code>Draws / n_total</code>) применяется асимметричный доверительный интервал
              Уилсона при квантиле <code>z = 1.96</code> (уровень доверия 95%):
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              CI_Wilson(k, n) = [ p̂ + z²/(2n) ± z · √( p̂(1−p̂)/n + z²/(4n²) ) ] / (1 + z²/n), где p̂ = k/n
            </pre>
            <p>
              В отличие от нормальной аппроксимации Вальда, интервал Уилсона остаётся корректным при малых
              выборках и долях, близких к <code>0</code> или <code>1</code>, никогда не выходя за пределы{' '}
              <code>[0, 1]</code>.
            </p>
          </>
        ),
      },
      {
        id: 'm3',
        num: '03',
        title: 'Проверка нулевой гипотезы H₀',
        body: (
          <>
            <p>
              Нулевая гипотеза структурного равноправия сторон формулируется как <code>H₀: p₀ = 0.50</code> —
              в результативных партиях обе стороны (Буры и Англичане) побеждают с одинаковой вероятностью.
            </p>
            <p>
              Критерий принятия решения при уровне значимости <code>α = 5%</code>: гипотеза <code>H₀</code>{' '}
              отклоняется тогда и только тогда, когда значение <code>0.50</code> не попадает внутрь 95%
              доверительного интервала Уилсона:
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              Отклонить H₀ (α = 5%)  ⇔  0.50 ∉ [CI_low, CI_high]
            </pre>
          </>
        ),
      },
      {
        id: 'm4',
        num: '04',
        title: 'Архитектура серии из 4 опытов',
        body: (
          <>
            <p>Лаборатория организована вокруг четырёх взаимодополняющих протоколов:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Опыт I (База — Асимметрия графа)</strong>: задаёт эталонную конфигурацию серии{' '}
                <code>{'{firstPlayer, circleJumpMode, botBoers, botBritish, n, baseSeed}'}</code>.
              </li>
              <li>
                <strong>Опыт II (Парный — Первый ход)</strong>: сравнивает право первого выступления
                (Буры vs Англичане) на тождественных сидах.
              </li>
              <li>
                <strong>Опыт III (Парный — Прыжки по кругу)</strong>: проверяет влияние исторической
                двусмысленности <em>Verklaring</em> (<code>free2</code> против <code>enemyOnly2</code>).
              </li>
              <li>
                <strong>Опыт IV (Мастерство vs Хаос / Зеркало)</strong>: оценивает, насколько стратегическое
                планирование (3-полуходовый Minimax) превосходит случайную игру или выравнивает доску в зеркальном матче.
              </li>
            </ul>
          </>
        ),
      },
      {
        id: 'm5',
        num: '05',
        title: 'Парные сравнения на общих сидах (Δ ± 1.96·s/√n)',
        body: (
          <>
            <p>
              В Опытах II и III используется метод <em>Common Random Numbers</em>. Для каждого индекса{' '}
              <code>i = 0, …, n − 1</code> с тем же сидом <code>seed_i</code> разыгрываются Плечо A и Плечо B
              (победа Буров = <code>1</code>, ничья = <code>0.5</code>, победа Англичан = <code>0</code>):
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              d_i = score_A(i) − score_B(i),   Δ = (1/n)·Σ d_i,   ДИ₉₅(Δ) = Δ ± 1.96 · s(d) / √n
            </pre>
            <p>
              Стандартное отклонение <code>s(d)</code> вычисляется с поправкой Бесселя (<code>n − 1</code>).
              Сдвиг значим, если <code>0 ∉ ДИ₉₅(Δ)</code>.
            </p>
          </>
        ),
      },
      {
        id: 'm6',
        num: '06',
        title: 'Сводный лист, JSON-схема и воспроизводимость',
        body: (
          <>
            <p>
              Каждый завершённый эксперимент фиксируется в локальном реестре («Сводный лист») с полной сигнатурой
              параметров и сидов, с экспортом в JSON и CSV и автоматической дедупликацией при импорте.
            </p>
          </>
        ),
      },
      {
        id: 'm7',
        num: '07',
        title: 'Доска длительности и исходов (Доска Гальтона)',
        body: (
          <>
            <p>
              Партии группируются в 7 интервалов длительности: <code>≤15</code>, <code>16–25</code>,{' '}
              <code>26–40</code>, <code>41–65</code>, <code>66–100</code>, <code>101–200</code> и{' '}
              <code>Пат/Повтор</code>, отделяя быстрые тактические победы от затяжных циклов.
            </p>
          </>
        ),
      },
      {
        id: 'm8',
        num: '08',
        title: 'Лента сходимости p̂(k)',
        body: (
          <>
            <p>
              Отображает кумулятивную долю побед Буров <code>p̂(k)</code> с вуалью 95% ДИ Уилсона и
              уровнем <code>H₀ = 0.50</code>, позволяя контролировать стабилизацию оценки с ростом <code>k</code>.
            </p>
          </>
        ),
      },
      {
        id: 'm9',
        num: '09',
        title: 'Допущения, ограничения модели и границы применимости',
        body: (
          <>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Отсутствие правила первого хода</strong>: в тексте 1900 г. не сказано, кто ходит первым —
                параметр исследуется отдельно в Опыте II.
              </li>
              <li>
                <strong>Трактовка двойного шага по кругу</strong>: <code>free2</code> против <code>enemyOnly2</code>{' '}
                проверяется в Опыте III.
              </li>
              <li>
                <strong>Ограниченная глубина поиска</strong>: 3-полуходовый альфа-бета Minimax отражает ограниченную
                рациональность, а не полный ретроградный разбор графа.
              </li>
              <li>
                <strong>Ничья по 3-кратному повтору и maxMoves = 200</strong>: предотвращает бесконечные циклы.
              </li>
            </ul>
          </>
        ),
      },
    ],
  },
  en: {
    sectionAria: 'Research Methodology',
    eyebrow: '04 · Computational History Formal Apparatus',
    heading: 'Experimental Methodology & Formulas',
    tocTitle: 'Contents (9 Sections)',
    tocAria: 'Methodology contents',
    sections: [
      {
        id: 'm1',
        num: '01',
        title: 'Experiment Engine & PRNG Determinism',
        body: (
          <>
            <p>
              The <strong>De Boerenkrijg</strong> engine runs as a pure DOM-free deterministic state machine inside an
              isolated background <code>Web Worker</code> thread.
            </p>
            <p>
              Reproducibility relies on the 32-bit <strong>Mulberry32</strong> PRNG. The seed of game{' '}
              <code>i = 0, …, n − 1</code> is strictly defined as:
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              seed_i = (baseSeed + i * 7919) &gt;&gt;&gt; 0
            </pre>
            <p>
              When multiple moves share the highest heuristic score, tie-breaking uses <code>mulberry32(seed_i)</code>,
              guaranteeing bit-exact reproducibility across runs with identical <code>baseSeed</code>.
            </p>
          </>
        ),
      },
      {
        id: 'm2',
        num: '02',
        title: 'Wilson 95% Confidence Interval',
        body: (
          <>
            <p>
              Boers win proportion across decisive games (<code>n_decisive = W_boers + W_brit</code>) and draw rates
              use the asymmetric Wilson interval with <code>z = 1.96</code>:
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              CI_Wilson(k, n) = [ p̂ + z²/(2n) ± z · √( p̂(1−p̂)/n + z²/(4n²) ) ] / (1 + z²/n), p̂ = k/n
            </pre>
            <p>Unlike Wald intervals, Wilson bounds remain strictly inside <code>[0, 1]</code> near 0 or 1.</p>
          </>
        ),
      },
      {
        id: 'm3',
        num: '03',
        title: 'Null Hypothesis Testing (H₀)',
        body: (
          <>
            <p>
              Structural symmetry between both sides is formulated as <code>H₀: p₀ = 0.50</code> over decisive games.
              At <code>α = 5%</code>, <code>H₀</code> is rejected iff <code>0.50</code> lies outside the 95% Wilson CI:
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              Reject H₀ (α = 5%)  ⇔  0.50 ∉ [CI_low, CI_high]
            </pre>
          </>
        ),
      },
      {
        id: 'm4',
        num: '04',
        title: 'Four-Protocol Laboratory Suite',
        body: (
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>Exp I (Baseline)</strong>: single-arm evaluation of graph asymmetry under a chosen configuration.</li>
            <li><strong>Exp II (Paired — First Turn)</strong>: compares Boers-first vs British-first on identical seeds.</li>
            <li><strong>Exp III (Paired — Circle Jumps)</strong>: quantifies the <em>Verklaring</em> ambiguity (<code>free2</code> vs <code>enemyOnly2</code>).</li>
            <li><strong>Exp IV (Skill vs Chaos / Mirror)</strong>: benchmarks 3-ply Minimax against Random play or itself.</li>
          </ul>
        ),
      },
      {
        id: 'm5',
        num: '05',
        title: 'Paired Common-Seed Comparisons (Δ ± 1.96·s/√n)',
        body: (
          <>
            <p>
              Experiments II and III use Common Random Numbers: each seed <code>seed_i</code> runs both Arm A and Arm B
              (Boer win = <code>1</code>, draw = <code>0.5</code>, British win = <code>0</code>):
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              d_i = score_A(i) − score_B(i),   Δ = (1/n)·Σ d_i,   CI₉₅(Δ) = Δ ± 1.96 · s(d) / √n
            </pre>
            <p>Sample standard deviation <code>s(d)</code> uses Bessel’s correction (<code>n − 1</code>).</p>
          </>
        ),
      },
      {
        id: 'm6',
        num: '06',
        title: 'Master Registry, JSON Schema & Deduplication',
        body: (
          <p>
            Every completed run is stored locally with its canonical configuration signature and exports cleanly to JSON
            or CSV (per-run summary and per-game rows), deduplicating identical configurations upon JSON import.
          </p>
        ),
      },
      {
        id: 'm7',
        num: '07',
        title: 'Duration & Outcome Chart (Galton Board)',
        body: (
          <p>
            Games are binned into 7 ply intervals (<code>≤15</code>, <code>16–25</code>, <code>26–40</code>,{' '}
            <code>41–65</code>, <code>66–100</code>, <code>101–200</code>, and <code>Draw/Rep.</code>) to distinguish
            tactical blitzes from prolonged positional loops.
          </p>
        ),
      },
      {
        id: 'm8',
        num: '08',
        title: 'Convergence Ribbon p̂(k)',
        body: (
          <p>
            Tracks the cumulative Boers win fraction <code>p̂(k)</code> together with its shrinking 95% Wilson CI envelope
            against the <code>H₀ = 0.50</code> baseline.
          </p>
        ),
      },
      {
        id: 'm9',
        num: '09',
        title: 'Model Assumptions & Boundaries',
        body: (
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>Unspecified first mover</strong>: tested explicitly in Exp II.</li>
            <li><strong>Circular 2-step ambiguity</strong>: <code>free2</code> vs <code>enemyOnly2</code> tested in Exp III.</li>
            <li><strong>Bounded-rationality search</strong>: 3-ply alpha-beta Minimax approximates human tactical lookahead rather than retrograde perfection.</li>
            <li><strong>Draw criteria</strong>: 3-fold repetition (with side-to-move) and <code>maxMoves = 200</code> safety bound.</li>
          </ul>
        ),
      },
    ],
  },
  nl: {
    sectionAria: 'Onderzoeksmethodologie',
    eyebrow: '04 · Methodologisch apparaat van de computationele geschiedenis',
    heading: 'Experimentele Methodologie & Formules',
    tocTitle: 'Inhoud (9 secties)',
    tocAria: 'Inhoudsopgave methodologie',
    sections: [
      {
        id: 'm1',
        num: '01',
        title: 'Experimentmotor en PRNG-determinisme',
        body: (
          <>
            <p>
              De spelmotor van <strong>De Boerenkrijg</strong> werkt als een pure deterministische toestandsmachine
              zonder DOM-koppeling en draait in een geïsoleerde <code>Web Worker</code>.
            </p>
            <p>
              Elke partij <code>i = 0, …, n − 1</code> gebruikt de 32-bits generator <strong>Mulberry32</strong> met seed:
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              seed_i = (baseSeed + i * 7919) &gt;&gt;&gt; 0
            </pre>
            <p>Identieke <code>baseSeed</code>-waarden garanderen bit-voor-bit reproduceerbare series.</p>
          </>
        ),
      },
      {
        id: 'm2',
        num: '02',
        title: 'Wilson 95%-betrouwbaarheidsinterval',
        body: (
          <>
            <p>
              Voor het winstaandeel van de Transvalers (<code>n_decisive = W_boers + W_brit</code>) en het remisepercentage
              wordt het asymmetrische Wilson-interval gebruikt (<code>z = 1.96</code>):
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              BI_Wilson(k, n) = [ p̂ + z²/(2n) ± z · √( p̂(1−p̂)/n + z²/(4n²) ) ] / (1 + z²/n), met p̂ = k/n
            </pre>
          </>
        ),
      },
      {
        id: 'm3',
        num: '03',
        title: 'Toetsing van nulhypothese H₀',
        body: (
          <>
            <p>
              De nulhypothese van structurele gelijkwaardigheid luidt <code>H₀: p₀ = 0.50</code> en wordt op{' '}
              <code>α = 5%</code> verworpen zodra <code>0.50</code> buiten het Wilson-interval valt.
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              Verwerp H₀ (α = 5%)  ⇔  0.50 ∉ [BI_low, BI_high]
            </pre>
          </>
        ),
      },
      {
        id: 'm4',
        num: '04',
        title: 'Opbouw van de 4 experimenten',
        body: (
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>Exp I (Basis)</strong>: meet de graafasymmetrie van de gekozen configuratie.</li>
            <li><strong>Exp II (Gepaard — Eerste zet)</strong>: vergelijkt Boeren-eerst tegen Engelschen-eerst op dezelfde seeds.</li>
            <li><strong>Exp III (Gepaard — Cirkelsprong)</strong>: onderzoekt de historische ambiguïteit <code>free2</code> vs <code>enemyOnly2</code>.</li>
            <li><strong>Exp IV (Tactiek vs Toeval / Spiegel)</strong>: toetst 3-laags Minimax tegen willekeurig spel of zichzelf.</li>
          </ul>
        ),
      },
      {
        id: 'm5',
        num: '05',
        title: 'Gepaarde vergelijkingen (Δ ± 1.96·s/√n)',
        body: (
          <>
            <p>
              Met <em>Common Random Numbers</em> worden Arm A en Arm B per seed <code>seed_i</code> vergeleken
              (winst Boeren = <code>1</code>, remise = <code>0.5</code>, winst Engelschen = <code>0</code>):
            </p>
            <pre className="font-mono-tabular text-xs bg-[#F5F0E6] border border-[#D6CEBE] p-3 overflow-x-auto">
              d_i = score_A(i) − score_B(i),   Δ = (1/n)·Σ d_i,   BI₉₅(Δ) = Δ ± 1.96 · s(d) / √n
            </pre>
          </>
        ),
      },
      {
        id: 'm6',
        num: '06',
        title: 'Verzamellijst, JSON-schema en reproduceerbaarheid',
        body: (
          <p>
            Elke afgeronde serie wordt met volledige parameter-handtekening opgeslagen en is exporteerbaar naar JSON en CSV.
          </p>
        ),
      },
      {
        id: 'm7',
        num: '07',
        title: 'Duur- en uitslagenbord (Bord van Galton)',
        body: (
          <p>
            Partijen worden ingedeeld in 7 lengteklassen (<code>≤15</code> t/m <code>101–200</code> en{' '}
            <code>Remise/Herh.</code>) om snelle doorbraken van langdurige manoeuvres te onderscheiden.
          </p>
        ),
      },
      {
        id: 'm8',
        num: '08',
        title: 'Convergentielint p̂(k)',
        body: (
          <p>
            Toont het cumulatieve winstaandeel <code>p̂(k)</code> met het bijbehorende 95% Wilson-interval rond{' '}
            <code>H₀ = 0.50</code>.
          </p>
        ),
      },
      {
        id: 'm9',
        num: '09',
        title: 'Aannamen en modelgrenzen',
        body: (
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>Onbepaalde eerste speler</strong> in de bron van 1900 → onderzocht in Exp II.</li>
            <li><strong>Cirkelsprong van 2 punten</strong> (<code>free2</code> vs <code>enemyOnly2</code>) → onderzocht in Exp III.</li>
            <li><strong>Beperkte zoekdiepte</strong>: 3-laags alpha-beta Minimax benadert menselijke tactiek.</li>
            <li><strong>Remise</strong>: driemaal dezelfde stelling of limiet <code>maxMoves = 200</code>.</li>
          </ul>
        ),
      },
    ],
  },
};
