import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Play,
  Printer,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { BotLevel, CircleJumpMode, Side } from '../engine/rules';
import {
  ExperimentConfig,
  ExperimentKind,
  ExperimentRunResult,
} from '../stats/statistics';
import type { WorkerInMessage, WorkerOutMessage } from '../worker/labWorker';
import { T_LAB, useI18n } from '../i18n';
import {
  ConvergenceChart,
  CorridorStatsChart,
  GaltonBoardChart,
} from './LabCharts';

const STORAGE_KEY = 'de_boerenkrijg_lab_registry_v1';

const BOT_SHORT: Record<BotLevel, string> = {
  random: 'Random',
  greedy: 'Greedy',
  tactical: 'Tactical',
};

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function pct(v: number): string {
  return `${(v * 100).toFixed(1)}%`;
}

function signedPct(v: number, unit: string): string {
  const sign = v > 0 ? '+' : '';
  return `${sign}${(v * 100).toFixed(2)} ${unit}`;
}

export const LabHall: React.FC = () => {
  const { lang } = useI18n();
  const t = T_LAB[lang];
  // Base frame parameters (Experiment I sets the frame)
  const [firstPlayer, setFirstPlayer] = useState<Side>('boers');
  const [circleJumpMode, setCircleJumpMode] = useState<CircleJumpMode>('free2');
  const [botBoers, setBotBoers] = useState<BotLevel>('tactical');
  const [botBritish, setBotBritish] = useState<BotLevel>('tactical');
  const [nGames, setNGames] = useState<number>(100);
  const [baseSeed, setBaseSeed] = useState<number>(1900);
  const [maxMoves, setMaxMoves] = useState<number>(200);
  const [inheritBaseFrame, setInheritBaseFrame] = useState<boolean>(true);
  const [exp4Mode, setExp4Mode] = useState<'tactical_mirror' | 'tactical_vs_random'>(
    'tactical_vs_random'
  );

  // Registry persisted in localStorage
  const [registry, setRegistry] = useState<ExperimentRunResult[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  // Worker state
  const workerRef = useRef<Worker | null>(null);
  const activeRunIdRef = useRef<string | null>(null);
  const [runningState, setRunningState] = useState<{
    runId: string;
    kind: ExperimentKind;
    completed: number;
    total: number;
    phase: string;
  } | null>(null);
  const [workerError, setWorkerError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(registry));
    } catch {
      // Ignore quota exceeded if huge batches were imported
    }
  }, [registry]);

  useEffect(() => {
    const worker = new Worker(new URL('../worker/labWorker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (e: MessageEvent<WorkerOutMessage>) => {
      const msg = e.data;
      if (msg.type === 'progress') {
        setRunningState((prev) =>
          prev && prev.runId === msg.runId
            ? {
                ...prev,
                completed: msg.completed,
                total: msg.total,
                phase: msg.phase,
              }
            : prev
        );
      } else if (msg.type === 'result') {
        setRunningState(null);
        activeRunIdRef.current = null;
        setRegistry((prev) => {
          const nextNum =
            prev.length > 0 ? Math.max(...prev.map((r) => r.runNumber)) + 1 : 1;
          const finalized: ExperimentRunResult = {
            ...msg.result,
            runNumber: nextNum,
          };
          return [finalized, ...prev];
        });
        setSelectedRunId(msg.result.id);
      } else if (msg.type === 'cancelled') {
        setRunningState(null);
        activeRunIdRef.current = null;
      } else if (msg.type === 'error') {
        setRunningState(null);
        activeRunIdRef.current = null;
        setWorkerError(msg.error);
      }
    };
    workerRef.current = worker;

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const activeRun = useMemo(() => {
    if (registry.length === 0) return null;
    if (selectedRunId) {
      const found = registry.find((r) => r.id === selectedRunId);
      if (found) return found;
    }
    return registry[0];
  }, [registry, selectedRunId]);

  const buildConfigForKind = (kind: ExperimentKind): ExperimentConfig => {
    const clampedN = Math.max(10, Math.min(5000, Math.round(nGames) || 100));
    const seed = Math.round(baseSeed) >>> 0;
    const movesCap = Math.max(40, Math.min(500, Math.round(maxMoves) || 200));

    // When inheritBaseFrame is false, Experiments II-IV use canonical defaults (Boers first, free2, Tactical vs Tactical, 100 games, seed 1900)
    const frameFirst: Side = inheritBaseFrame ? firstPlayer : 'boers';
    const frameJump: CircleJumpMode = inheritBaseFrame ? circleJumpMode : 'free2';
    const frameBoers: BotLevel = inheritBaseFrame ? botBoers : 'tactical';
    const frameBritish: BotLevel = inheritBaseFrame ? botBritish : 'tactical';
    const frameN = inheritBaseFrame ? clampedN : 100;
    const frameSeed = inheritBaseFrame ? seed : 1900;

    if (kind === 'exp1_base') {
      return {
        kind,
        title: 'Опыт I · База — Асимметрия графа',
        subtitle: `${BOT_SHORT[botBoers]} vs ${BOT_SHORT[botBritish]} · первый ход: ${
          firstPlayer === 'boers' ? 'Буры' : 'Англичане'
        } · ${circleJumpMode}`,
        n: clampedN,
        baseSeed: seed,
        firstPlayer,
        circleJumpMode,
        botBoers,
        botBritish,
        maxMoves: movesCap,
      };
    }

    if (kind === 'exp2_first_turn') {
      return {
        kind,
        title: 'Опыт II · Парный опыт — Первый ход',
        subtitle: `Плечо A (Буры 1-е) vs Плечо B (Англичане 1-е) · общие сиды`,
        n: frameN,
        baseSeed: frameSeed,
        firstPlayer: 'boers',
        circleJumpMode: frameJump,
        botBoers: frameBoers,
        botBritish: frameBritish,
        maxMoves: movesCap,
        armALabel: 'Буры ходят 1-ми',
        armBLabel: 'Англичане ходят 1-ми',
        armAConfig: {
          firstPlayer: 'boers',
          circleJumpMode: frameJump,
          botBoers: frameBoers,
          botBritish: frameBritish,
        },
        armBConfig: {
          firstPlayer: 'british',
          circleJumpMode: frameJump,
          botBoers: frameBoers,
          botBritish: frameBritish,
        },
      };
    }

    if (kind === 'exp3_circle_jump') {
      return {
        kind,
        title: 'Опыт III · Парный опыт — Прыжки по кругу',
        subtitle: `Плечо A (free2) vs Плечо B (enemyOnly2) · общие сиды`,
        n: frameN,
        baseSeed: frameSeed,
        firstPlayer: frameFirst,
        circleJumpMode: 'free2',
        botBoers: frameBoers,
        botBritish: frameBritish,
        maxMoves: movesCap,
        armALabel: 'free2 (свободный прыжок)',
        armBLabel: 'enemyOnly2 (через врага)',
        armAConfig: {
          firstPlayer: frameFirst,
          circleJumpMode: 'free2',
          botBoers: frameBoers,
          botBritish: frameBritish,
        },
        armBConfig: {
          firstPlayer: frameFirst,
          circleJumpMode: 'enemyOnly2',
          botBoers: frameBoers,
          botBritish: frameBritish,
        },
      };
    }

    // Exp IV: Skill vs Chaos / Mirror
    const bBoers: BotLevel = 'tactical';
    const bBrit: BotLevel = exp4Mode === 'tactical_mirror' ? 'tactical' : 'random';
    return {
      kind,
      title:
        exp4Mode === 'tactical_mirror'
          ? 'Опыт IV · Зеркало равных (Tactical vs Tactical)'
          : 'Опыт IV · Мастерство vs Хаос (Tactical vs Random)',
      subtitle: `${BOT_SHORT[bBoers]} (Буры) vs ${BOT_SHORT[bBrit]} (Англичане) · ${frameJump}`,
      n: frameN,
      baseSeed: frameSeed,
      firstPlayer: frameFirst,
      circleJumpMode: frameJump,
      botBoers: bBoers,
      botBritish: bBrit,
      maxMoves: movesCap,
    };
  };

  const launchExperiment = (kind: ExperimentKind) => {
    if (!workerRef.current || runningState) return;
    setWorkerError(null);
    setImportNotice(null);

    const config = buildConfigForKind(kind);
    const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    activeRunIdRef.current = runId;
    const isPaired = Boolean(config.armAConfig && config.armBConfig);
    setRunningState({
      runId,
      kind,
      completed: 0,
      total: isPaired ? config.n * 2 : config.n,
      phase: t.localizedExpTitle(kind, config.botBritish),
    });

    const msg: WorkerInMessage = {
      type: 'run',
      runId,
      runNumber: registry.length + 1,
      config,
    };
    workerRef.current.postMessage(msg);
  };

  const cancelExperiment = () => {
    if (!workerRef.current || !runningState) return;
    workerRef.current.postMessage({
      type: 'cancel',
      runId: runningState.runId,
    } satisfies WorkerInMessage);
  };

  const exportRegistryJson = () => {
    const payload = {
      schema: 'de-boerenkrijg-1900-lab-v1',
      exportedAt: new Date().toISOString(),
      source: {
        title: 'De Boerenkrijg. Nieuw interessant Kinderspel (1900)',
        author: 'M. Visser',
        publisher: 'J. J. Grewer, Amsterdam',
        archive: 'Rijksmuseum RP-P-OB-201.503 / Spellenlab #45072',
      },
      series: registry,
    };
    downloadTextFile(
      `de-boerenkrijg-svodny-list-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const incoming: ExperimentRunResult[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.series)
        ? parsed.series
        : [];
      if (incoming.length === 0) {
        setImportNotice(t.importEmpty);
        return;
      }

      setRegistry((prev) => {
        const existingSigs = new Set(prev.map((r) => r.signature));
        const uniqueNew: ExperimentRunResult[] = [];
        let skipped = 0;

        for (const item of incoming) {
          if (!item || !item.config || !item.summaryA || !item.signature) continue;
          if (existingSigs.has(item.signature)) {
            skipped++;
            continue;
          }
          existingSigs.add(item.signature);
          uniqueNew.push(item);
        }

        const merged = [...uniqueNew, ...prev];
        // Renumber chronologically (oldest = 1, newest = merged.length)
        const total = merged.length;
        const renumbered = merged.map((r, idx) => ({
          ...r,
          runNumber: total - idx,
        }));
        setImportNotice(t.importSummary(uniqueNew.length, skipped));
        return renumbered;
      });
    } catch {
      setImportNotice(t.importError);
    }
  };

  const exportRegistryCsv = () => {
    const header = [
      'run_number',
      'timestamp',
      'kind',
      'title',
      'n',
      'base_seed',
      'first_player',
      'circle_jump_mode',
      'bot_boers',
      'bot_british',
      'boers_wins',
      'british_wins',
      'draws',
      'p_hat_boers',
      'wilson_low',
      'wilson_high',
      'h0_rejected',
      'draw_rate',
      'mean_moves',
      'paired_delta',
      'paired_ci_low',
      'paired_ci_high',
      'paired_significant',
    ].join(',');

    const rows = registry.map((r) => {
      const s = r.summaryA;
      const pd = r.pairedWinDelta;
      return [
        r.runNumber,
        r.timestampIso,
        r.config.kind,
        `"${r.config.title.replace(/"/g, '""')}"`,
        r.config.n,
        r.config.baseSeed,
        r.config.firstPlayer,
        r.config.circleJumpMode,
        r.config.botBoers,
        r.config.botBritish,
        s.boersWins,
        s.britishWins,
        s.draws,
        s.boersShareWilson.p.toFixed(6),
        s.boersShareWilson.low.toFixed(6),
        s.boersShareWilson.high.toFixed(6),
        s.h0Verdict.rejected,
        s.drawShareWilson.p.toFixed(6),
        s.meanMoves.toFixed(2),
        pd ? pd.delta.toFixed(6) : '',
        pd ? pd.ciLow.toFixed(6) : '',
        pd ? pd.ciHigh.toFixed(6) : '',
        pd ? pd.significant : '',
      ].join(',');
    });

    downloadTextFile(
      `de-boerenkrijg-experiments-${new Date().toISOString().slice(0, 10)}.csv`,
      [header, ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
  };

  const exportGamesCsv = () => {
    if (!activeRun) return;
    const header = [
      'run_number',
      'arm',
      'game_index',
      'seed',
      'winner',
      'win_reason',
      'winning_corridor',
      'corridor_anchor',
      'moves',
      'first_player',
      'circle_jump_mode',
      'bot_boers',
      'bot_british',
    ].join(',');

    const toRow = (arm: string, g: ExperimentRunResult['gamesA'][number]) =>
      [
        activeRun.runNumber,
        arm,
        g.index,
        g.seed,
        g.winner,
        g.winReason,
        g.winningCorridorId ?? '',
        g.winningCorridorAnchor ?? '',
        g.moves,
        g.firstPlayer,
        g.circleJumpMode,
        g.botBoers,
        g.botBritish,
      ].join(',');

    const lines = [
      ...activeRun.gamesA.map((g) => toRow('A', g)),
      ...(activeRun.gamesB ? activeRun.gamesB.map((g) => toRow('B', g)) : []),
    ];

    downloadTextFile(
      `de-boerenkrijg-games-run-${activeRun.runNumber}.csv`,
      [header, ...lines].join('\n'),
      'text/csv;charset=utf-8'
    );
  };

  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 space-y-8" aria-label={t.sectionAria}>
      {/* Header */}
      <header className="border-b border-[#D6CEBE] pb-4 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="text-xs tracking-widest uppercase text-[#57534E] font-mono-tabular">
            {t.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1C1917] mt-1">
            {t.heading}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D6CEBE] bg-[#FAF7F0] text-xs font-medium text-[#1C1917] hover:bg-[#EDE6D6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {t.printBtn}
          </button>
        </div>
      </header>

      {/* Base Experiment Frame Configuration */}
      <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-5 space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DEC9] pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1C1917]">
              {t.frameTitle}
            </h2>
            <p className="text-xs text-[#57534E]">{t.frameSubtitle}</p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1917] cursor-pointer">
            <input
              type="checkbox"
              checked={inheritBaseFrame}
              onChange={(e) => setInheritBaseFrame(e.target.checked)}
              className="accent-[#14532D]"
            />
            {t.inheritFrame}
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <label className="block">
            <span className="block text-xs text-[#57534E] mb-1">{t.firstPlayer}</span>
            <select
              value={firstPlayer}
              onChange={(e) => setFirstPlayer(e.target.value as Side)}
              className="w-full px-2.5 py-2 text-xs bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
            >
              <option value="boers">{t.boersShort}</option>
              <option value="british">{t.britishShort}</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-xs text-[#57534E] mb-1">{t.circleRule}</span>
            <select
              value={circleJumpMode}
              onChange={(e) => setCircleJumpMode(e.target.value as CircleJumpMode)}
              className="w-full px-2.5 py-2 text-xs bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
            >
              <option value="free2">free2</option>
              <option value="enemyOnly2">enemyOnly2</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-xs text-[#57534E] mb-1">{t.botBoers}</span>
            <select
              value={botBoers}
              onChange={(e) => setBotBoers(e.target.value as BotLevel)}
              className="w-full px-2.5 py-2 text-xs bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
            >
              <option value="tactical">Tactical</option>
              <option value="greedy">Greedy</option>
              <option value="random">Random</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-xs text-[#57534E] mb-1">{t.botBritish}</span>
            <select
              value={botBritish}
              onChange={(e) => setBotBritish(e.target.value as BotLevel)}
              className="w-full px-2.5 py-2 text-xs bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
            >
              <option value="tactical">Tactical</option>
              <option value="greedy">Greedy</option>
              <option value="random">Random</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-xs text-[#57534E] mb-1">{t.gamesN}</span>
            <input
              type="number"
              min={10}
              max={5000}
              step={10}
              value={nGames}
              onChange={(e) => setNGames(Number(e.target.value))}
              className="w-full px-2.5 py-2 text-xs font-mono-tabular bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
            />
          </label>

          <label className="block">
            <span className="block text-xs text-[#57534E] mb-1">{t.baseSeed}</span>
            <input
              type="number"
              value={baseSeed}
              onChange={(e) => setBaseSeed(Number(e.target.value))}
              className="w-full px-2.5 py-2 text-xs font-mono-tabular bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#57534E]">
          <div className="flex flex-wrap items-center gap-2">
            <span>{t.batchVolume}</span>
            {([100, 500, 1000, 2000] as const).map((presetN) => (
              <button
                key={presetN}
                type="button"
                onClick={() => setNGames(presetN)}
                className={`px-2.5 py-1 border font-mono-tabular transition-colors cursor-pointer ${
                  nGames === presetN
                    ? 'bg-[#1C1917] text-[#FAF7F0] border-[#1C1917]'
                    : 'bg-[#F5F0E6] text-[#1C1917] border-[#D6CEBE] hover:bg-[#EDE6D6]'
                }`}
              >
                {presetN === 1000 ? '1 000' : presetN === 2000 ? '2 000' : presetN}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2">
              <span>{t.maxMovesSafety}</span>
              <input
                type="number"
                min={40}
                max={500}
                value={maxMoves}
                onChange={(e) => setMaxMoves(Number(e.target.value))}
                className="w-20 px-2 py-1 font-mono-tabular bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
              />
            </label>

            <label className="inline-flex items-center gap-2">
              <span>{t.exp4ModeLabel}</span>
              <select
                value={exp4Mode}
                onChange={(e) =>
                  setExp4Mode(e.target.value as 'tactical_mirror' | 'tactical_vs_random')
                }
                className="px-2 py-1 bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
              >
                <option value="tactical_vs_random">{t.exp4SkillChaos}</option>
                <option value="tactical_mirror">{t.exp4Mirror}</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* 4 Experiment Launch Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        {(
          ['exp1_base', 'exp2_first_turn', 'exp3_circle_jump', 'exp4_skill'] as const
        ).map((kind) => {
          const card = t.runCards[kind];
          return (
            <div
              key={kind}
              className="bg-[#FAF7F0] border border-[#D6CEBE] p-4 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="font-mono-tabular text-xs text-[#57534E]">{card.num}</p>
                <h3 className="font-display text-lg font-bold text-[#1C1917] mt-0.5">
                  {card.title}
                </h3>
                <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">{card.desc}</p>
              </div>
              <button
                type="button"
                disabled={Boolean(runningState)}
                onClick={() => launchExperiment(kind)}
                data-testid={`run-${kind}`}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#14532D] text-[#FAF7F0] text-xs font-medium hover:bg-[#166534] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                {t.launchBtn(card.num)}
              </button>
            </div>
          );
        })}
      </div>

      {/* Live Worker Progress Bar */}
      {runningState && (
        <div className="bg-[#FAF7F0] border border-[#14532D] p-4 space-y-2" role="status">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#1C1917]">{runningState.phase}</span>
            <div className="flex items-center gap-3">
              <span className="font-mono-tabular text-[#57534E]">
                {t.progressCount(runningState.completed, runningState.total)}
              </span>
              <button
                type="button"
                onClick={cancelExperiment}
                className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#991B1B] text-[#991B1B] text-xs font-medium hover:bg-[#991B1B]/10 cursor-pointer"
              >
                <Square className="w-3 h-3" />
                {t.stopBtn}
              </button>
            </div>
          </div>
          <div className="w-full h-2 bg-[#EDE6D6] overflow-hidden">
            <div
              className="h-full bg-[#14532D] transition-all duration-150"
              style={{
                width: `${
                  runningState.total > 0
                    ? Math.round((runningState.completed / runningState.total) * 100)
                    : 0
                }%`,
              }}
            />
          </div>
        </div>
      )}

      {workerError && (
        <div className="bg-[#FEF2F2] border border-[#991B1B] p-4 text-sm text-[#991B1B]">
          {t.workerErr(workerError)}
        </div>
      )}

      {/* Active Result Dashboard */}
      {activeRun ? (
        <div className="space-y-6 print-clean-card" data-testid="active-experiment-report">
          <div className="border-b border-[#D6CEBE] pb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-mono-tabular text-xs text-[#57534E]">
                {t.runMeta(activeRun.runNumber, activeRun.config.baseSeed, activeRun.config.n, activeRun.elapsedMs)}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#1C1917] mt-0.5">
                {t.localizedExpTitle(activeRun.config.kind, activeRun.config.botBritish)}
              </h2>
              <p className="text-xs text-[#57534E]">
                {t.localizedExpSub(
                  activeRun.config.kind,
                  activeRun.config.botBoers,
                  activeRun.config.botBritish,
                  activeRun.config.firstPlayer,
                  activeRun.config.circleJumpMode
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={exportGamesCsv}
              className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D6CEBE] bg-[#FAF7F0] text-xs font-medium text-[#1C1917] hover:bg-[#EDE6D6] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {t.exportGamesCsv}
            </button>
          </div>

          {/* 4-column KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-4 print-clean-card">
              <p className="text-xs uppercase tracking-wider text-[#57534E]">
                {t.kpiBoersWin}
              </p>
              <p className="font-mono-tabular text-2xl font-bold text-[#14532D] mt-1">
                {pct(activeRun.summaryA.boersShareWilson.p)}
              </p>
              <p className="font-mono-tabular text-xs text-[#57534E] mt-1">
                {t.wilsonLabel}: [{pct(activeRun.summaryA.boersShareWilson.low)};{' '}
                {pct(activeRun.summaryA.boersShareWilson.high)}]
              </p>
              <p className="font-mono-tabular text-xs text-[#57534E] mt-0.5">
                {activeRun.summaryA.boersWins} T / {activeRun.summaryA.britishWins} E (n_dec=
                {activeRun.summaryA.nDecisive})
              </p>
            </div>

            <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-4 print-clean-card">
              <p className="text-xs uppercase tracking-wider text-[#57534E]">
                {t.kpiH0}
              </p>
              <p
                className={`text-base font-bold mt-1.5 ${
                  activeRun.summaryA.h0Verdict.rejected
                    ? 'text-[#991B1B]'
                    : 'text-[#14532D]'
                }`}
              >
                {activeRun.summaryA.h0Verdict.rejected ? t.h0RejectedLabel : t.h0NotRejectedLabel}
              </p>
              <p className="font-mono-tabular text-xs text-[#57534E] mt-1.5">
                {t.h0Criterion}
              </p>
            </div>

            <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-4 print-clean-card">
              <p className="text-xs uppercase tracking-wider text-[#57534E]">
                {t.kpiDraws}
              </p>
              <p className="font-mono-tabular text-2xl font-bold text-[#B45309] mt-1">
                {pct(activeRun.summaryA.drawShareWilson.p)}
              </p>
              <p className="font-mono-tabular text-xs text-[#57534E] mt-1">
                CI₉₅: [{pct(activeRun.summaryA.drawShareWilson.low)};{' '}
                {pct(activeRun.summaryA.drawShareWilson.high)}]
              </p>
              <p className="font-mono-tabular text-xs text-[#57534E] mt-0.5">
                {t.drawsBreakdown(activeRun.summaryA.threefoldDraws, activeRun.summaryA.maxMovesDraws)}
              </p>
            </div>

            <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-4 print-clean-card">
              <p className="text-xs uppercase tracking-wider text-[#57534E]">
                {t.kpiDuration}
              </p>
              <p className="font-mono-tabular text-2xl font-bold text-[#1C1917] mt-1">
                {activeRun.summaryA.meanMoves.toFixed(1)}{' '}
                <span className="text-xs font-normal text-[#57534E]">{t.pliesUnit}</span>
              </p>
              <p className="font-mono-tabular text-xs text-[#57534E] mt-1">
                {t.medianAndNoMoves(activeRun.summaryA.medianMoves, activeRun.summaryA.noMovesWins)}
              </p>
            </div>
          </div>

          {/* Paired Comparison Panel (if Exp II or III) */}
          {activeRun.summaryB && activeRun.pairedWinDelta && activeRun.pairedDrawDelta && (
            <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-5 space-y-3 print-clean-card">
              <h3 className="font-display text-xl font-bold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                {t.pairedHeading}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-[#57534E]">
                    {t.pairedWinDelta}
                  </p>
                  <p className="font-mono-tabular text-xl font-bold text-[#1C1917]">
                    {signedPct(activeRun.pairedWinDelta.delta, t.ppUnit)}{' '}
                    <span className="text-xs font-normal text-[#57534E]">
                      (CI₉₅: [{signedPct(activeRun.pairedWinDelta.ciLow, t.ppUnit)};{' '}
                      {signedPct(activeRun.pairedWinDelta.ciHigh, t.ppUnit)}])
                    </span>
                  </p>
                  <p className="font-mono-tabular text-xs text-[#57534E]">
                    {t.pairedArmsLine(
                      t.localizedArmA(activeRun.config.kind),
                      (activeRun.pairedWinDelta.meanA * 100).toFixed(1),
                      t.localizedArmB(activeRun.config.kind),
                      (activeRun.pairedWinDelta.meanB * 100).toFixed(1)
                    )}
                  </p>
                  <p
                    className={`text-xs font-semibold ${
                      activeRun.pairedWinDelta.significant ? 'text-[#991B1B]' : 'text-[#14532D]'
                    }`}
                  >
                    {activeRun.pairedWinDelta.significant ? t.pairedSigTrue : t.pairedSigFalse}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-[#57534E]">
                    {t.pairedDrawDelta}
                  </p>
                  <p className="font-mono-tabular text-xl font-bold text-[#1C1917]">
                    {signedPct(activeRun.pairedDrawDelta.delta, t.ppUnit)}{' '}
                    <span className="text-xs font-normal text-[#57534E]">
                      (CI₉₅: [{signedPct(activeRun.pairedDrawDelta.ciLow, t.ppUnit)};{' '}
                      {signedPct(activeRun.pairedDrawDelta.ciHigh, t.ppUnit)}])
                    </span>
                  </p>
                  <p className="font-mono-tabular text-xs text-[#57534E]">
                    {t.pairedDrawLine(
                      pct(activeRun.summaryA.drawShareWilson.p),
                      pct(activeRun.summaryB.drawShareWilson.p)
                    )}
                  </p>
                  <p
                    className={`text-xs font-semibold ${
                      activeRun.pairedDrawDelta.significant ? 'text-[#991B1B]' : 'text-[#14532D]'
                    }`}
                  >
                    {activeRun.pairedDrawDelta.significant ? t.pairedSigTrue : t.pairedSigFalse}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SVG Instruments */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ConvergenceChart
              points={activeRun.summaryA.convergence}
              title={
                activeRun.summaryB
                  ? t.armAConvTitle(t.localizedArmA(activeRun.config.kind))
                  : t.convDefaultTitle
              }
            />
            <GaltonBoardChart summary={activeRun.summaryA} />
          </div>

          <CorridorStatsChart summary={activeRun.summaryA} />
        </div>
      ) : (
        <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-8 text-center space-y-2">
          <h2 className="font-display text-2xl font-bold text-[#1C1917]">
            {t.emptyTitle}
          </h2>
          <p className="text-sm text-[#57534E] max-w-xl mx-auto">
            {t.emptyDesc}
          </p>
        </div>
      )}

      {/* Registry */}
      <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-5 space-y-4 print-clean-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DEC9] pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#1C1917]">
              {t.registryTitle}
            </h2>
            <p className="text-xs text-[#57534E]">
              {t.registryCount(registry.length)}
              {importNotice ? ` · ${importNotice}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={exportRegistryJson}
              disabled={registry.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1C1917] text-[#FAF7F0] text-xs font-medium hover:bg-[#292524] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {t.exportJsonBtn}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D6CEBE] bg-[#F5F0E6] text-xs font-medium text-[#1C1917] hover:bg-[#EDE6D6] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {t.importJsonBtn}
            </button>

            <button
              type="button"
              onClick={exportRegistryCsv}
              disabled={registry.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D6CEBE] bg-[#F5F0E6] text-xs font-medium text-[#1C1917] hover:bg-[#EDE6D6] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {t.exportCsvBtn}
            </button>

            <button
              type="button"
              onClick={() => {
                setRegistry([]);
                setSelectedRunId(null);
              }}
              disabled={registry.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D6CEBE] text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.clearBtn}
            </button>
          </div>
        </div>

        {registry.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#D6CEBE] text-[#57534E] font-mono-tabular">
                  <th className="py-2 pr-3">{t.colNum}</th>
                  <th className="py-2 pr-3">{t.colExp}</th>
                  <th className="py-2 pr-3">{t.colCfg}</th>
                  <th className="py-2 pr-3">{t.colNSeed}</th>
                  <th className="py-2 pr-3">{t.colWilson}</th>
                  <th className="py-2 pr-3">{t.colDraws}</th>
                  <th className="py-2 pr-3">{t.colVerdict}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE6D6] font-mono-tabular">
                {registry.map((run) => {
                  const isSelected = activeRun?.id === run.id;
                  const s = run.summaryA;
                  return (
                    <tr
                      key={run.id}
                      onClick={() => setSelectedRunId(run.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#EDE6D6]/70' : 'hover:bg-[#F5F0E6]'
                      }`}
                    >
                      <td className="py-2 pr-3 font-semibold text-[#1C1917]">
                        #{run.runNumber}
                      </td>
                      <td className="py-2 pr-3 font-prose font-semibold text-[#1C1917]">
                        {t.localizedExpTitle(run.config.kind, run.config.botBritish)}
                      </td>
                      <td className="py-2 pr-3 text-[#57534E]">
                        {BOT_SHORT[run.config.botBoers]} vs {BOT_SHORT[run.config.botBritish]} ·{' '}
                        {run.config.firstPlayer === 'boers' ? 'T 1st' : 'E 1st'} ·{' '}
                        {run.config.circleJumpMode}
                      </td>
                      <td className="py-2 pr-3 text-[#1C1917]">
                        {run.config.n} / {run.config.baseSeed}
                      </td>
                      <td className="py-2 pr-3 text-[#14532D]">
                        {pct(s.boersShareWilson.p)} [{pct(s.boersShareWilson.low)};{' '}
                        {pct(s.boersShareWilson.high)}]
                      </td>
                      <td className="py-2 pr-3 text-[#B45309]">
                        {pct(s.drawShareWilson.p)}
                      </td>
                      <td className="py-2 pr-3 text-[#1C1917]">
                        {run.pairedWinDelta
                          ? `Δ=${signedPct(run.pairedWinDelta.delta, t.ppUnit)} (${
                              run.pairedWinDelta.significant ? t.sigShort : t.nsShort
                            })`
                          : s.h0Verdict.rejected
                          ? t.h0RejectedLabel
                          : t.h0NotRejectedLabel}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
