import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Undo2, Play, Pause, Eye, Repeat } from 'lucide-react';
import { chooseBotMove } from '../engine/bots';
import { formatNodeShort } from '../engine/graph';
import { mulberry32 } from '../engine/prng';
import {
  applyMove,
  BotLevel,
  CircleJumpMode,
  createInitialState,
  GameState,
  getLegalMoves,
  Move,
  Side,
} from '../engine/rules';
import { BoardEdition, BoardSVG } from './BoardSVG';
import { assetUrl, T_PLAY, useI18n } from '../i18n';

export type PlayMode = 'human_vs_bot' | 'two_players' | 'bot_vs_bot';
type BotSpeed = 1 | 3 | 10;

interface PlayHallProps {
  resetSignal: number;
}

const SPEED_DELAY_MS: Record<BotSpeed, number> = {
  1: 680,
  3: 260,
  10: 85,
};

export const PlayHall: React.FC<PlayHallProps> = ({ resetSignal }) => {
  const { lang } = useI18n();
  const t = T_PLAY[lang];
  const [playMode, setPlayMode] = useState<PlayMode>('human_vs_bot');
  const [humanSide, setHumanSide] = useState<Side>('boers');
  const [firstPlayer, setFirstPlayer] = useState<Side>('boers');
  const [circleJumpMode, setCircleJumpMode] = useState<CircleJumpMode>('free2');
  const [botBoers, setBotBoers] = useState<BotLevel>('tactical');
  const [botBritish, setBotBritish] = useState<BotLevel>('tactical');
  const [seedInput, setSeedInput] = useState<number>(1900);
  const [showNodeIds, setShowNodeIds] = useState<boolean>(false);
  const [showThreats, setShowThreats] = useState<boolean>(true);
  const [boardEdition, setBoardEdition] = useState<BoardEdition>('historical');
  const [botAutoRunning, setBotAutoRunning] = useState<boolean>(true);
  const [botSpeed, setBotSpeed] = useState<BotSpeed>(1);
  const [showArchivalCompare, setShowArchivalCompare] = useState<boolean>(false);

  const [state, setState] = useState<GameState>(() =>
    createInitialState({ firstPlayer: 'boers', circleJumpMode: 'free2' })
  );
  const [undoStack, setUndoStack] = useState<GameState[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [lastMoveSeq, setLastMoveSeq] = useState<number>(0);
  const [replayPreviewState, setReplayPreviewState] = useState<GameState | null>(null);

  const rngRef = useRef<() => number>(mulberry32(1900));
  const replayTimerRef = useRef<number | null>(null);

  const startNewGame = (
    nextFirst: Side = firstPlayer,
    nextJump: CircleJumpMode = circleJumpMode,
    nextSeed: number = seedInput
  ) => {
    if (replayTimerRef.current) {
      window.clearTimeout(replayTimerRef.current);
      replayTimerRef.current = null;
    }
    rngRef.current = mulberry32(nextSeed >>> 0);
    setState(createInitialState({ firstPlayer: nextFirst, circleJumpMode: nextJump }));
    setUndoStack([]);
    setSelectedNodeId(null);
    setReplayPreviewState(null);
    setLastMoveSeq(0);
  };

  useEffect(() => {
    if (resetSignal > 0) {
      startNewGame();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  useEffect(() => {
    return () => {
      if (replayTimerRef.current) window.clearTimeout(replayTimerRef.current);
    };
  }, []);

  const renderedState = replayPreviewState ?? state;

  const legalMoves = useMemo(() => getLegalMoves(state), [state]);

  const legalMovesForSelected = useMemo(() => {
    if (!selectedNodeId || replayPreviewState) return [];
    return legalMoves.filter((m) => m.from === selectedNodeId);
  }, [legalMoves, selectedNodeId, replayPreviewState]);

  const isCurrentTurnBot = useMemo(() => {
    if (state.winner !== null) return false;
    if (playMode === 'two_players') return false;
    if (playMode === 'bot_vs_bot') return true;
    return state.turn !== humanSide;
  }, [playMode, humanSide, state.turn, state.winner]);

  // Automatic bot turn execution (350ms pause after human move so glide animation completes cleanly)
  useEffect(() => {
    if (!isCurrentTurnBot || state.winner !== null || replayPreviewState) return;
    if (playMode === 'bot_vs_bot' && !botAutoRunning) return;

    const delay =
      playMode === 'bot_vs_bot' ? SPEED_DELAY_MS[botSpeed] : 350;
    const timer = window.setTimeout(() => {
      const level = state.turn === 'boers' ? botBoers : botBritish;
      const move = chooseBotMove(state, level, rngRef.current);
      if (move) {
        setUndoStack((prev) => [...prev, state]);
        setState((prev) => applyMove(prev, move));
        setLastMoveSeq((n) => n + 1);
        setSelectedNodeId(null);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    isCurrentTurnBot,
    state,
    playMode,
    botAutoRunning,
    botSpeed,
    botBoers,
    botBritish,
    replayPreviewState,
  ]);

  const handleNodeClick = (nodeId: string) => {
    if (state.winner !== null || isCurrentTurnBot || replayPreviewState) return;

    const matchingDest = legalMovesForSelected.find((m) => m.to === nodeId);
    if (matchingDest) {
      setUndoStack((prev) => [...prev, state]);
      setState((prev) => applyMove(prev, matchingDest));
      setLastMoveSeq((n) => n + 1);
      setSelectedNodeId(null);
      return;
    }

    const ownPieces = state.turn === 'boers' ? state.boers : state.british;
    if (ownPieces.includes(nodeId)) {
      setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId));
    } else {
      setSelectedNodeId(null);
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || replayPreviewState) return;
    const popCount =
      playMode === 'human_vs_bot' && undoStack.length >= 2 && !isCurrentTurnBot ? 2 : 1;
    const targetIdx = Math.max(0, undoStack.length - popCount);
    const restored = undoStack[targetIdx];
    setUndoStack((prev) => prev.slice(0, targetIdx));
    setState(restored);
    setSelectedNodeId(null);
  };

  const handleReplayLastMove = () => {
    if (undoStack.length === 0 || state.history.length === 0) return;
    if (replayTimerRef.current) window.clearTimeout(replayTimerRef.current);
    const prevSnapshot = undoStack[undoStack.length - 1];
    setReplayPreviewState(prevSnapshot);
    replayTimerRef.current = window.setTimeout(() => {
      setReplayPreviewState(null);
      setLastMoveSeq((n) => n + 1);
      replayTimerRef.current = null;
    }, 65);
  };

  const handleSingleBotStep = () => {
    if (state.winner !== null || replayPreviewState) return;
    const level = state.turn === 'boers' ? botBoers : botBritish;
    const move = chooseBotMove(state, level, rngRef.current);
    if (move) {
      setUndoStack((prev) => [...prev, state]);
      setState((prev) => applyMove(prev, move));
      setLastMoveSeq((n) => n + 1);
      setSelectedNodeId(null);
    }
  };

  const lastMove =
    renderedState.history.length > 0
      ? renderedState.history[renderedState.history.length - 1].move
      : null;

  const winSummaryText = useMemo(() => {
    if (!state.winner) return null;
    if (state.winner === 'draw') {
      return state.winReason === 'threefold_repetition'
        ? t.drawThreefold
        : t.drawMaxMoves(state.maxMoves);
    }
    const sideName = state.winner === 'boers' ? t.winBoers : t.winBritish;
    if (state.winReason === 'no_moves') {
      return t.winNoMoves(sideName);
    }
    return t.winCorridor(sideName, state.winningCorridor?.label ?? '');
  }, [state.winner, state.winReason, state.maxMoves, state.winningCorridor, t]);

  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-6 py-2.5" aria-label={t.sectionAria}>
      {/* Compact Editorial Intro Strip */}
      <div className="border-b border-[#D6CEBE] pb-2 mb-2.5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="font-display text-xl sm:text-2xl leading-tight font-bold text-[#1C1917]">
            {t.heading}
          </h1>
          <span className="text-[11px] tracking-wider uppercase text-[#57534E] font-mono-tabular">
            {t.subtitleMeta}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#57534E]">
          <span className="hidden md:inline">{t.graphSpec}</span>
          <span className="hidden md:inline" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setShowArchivalCompare((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[#1C1917] underline underline-offset-4 hover:text-[#991B1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            {showArchivalCompare ? t.compareHide : t.compareShow}
          </button>
        </div>
      </div>

      {/* Main 2-column Table + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        {/* Left/Center: Board Stage (7 cols) */}
        <div className="lg:col-span-7 bg-[#FAF7F0] border border-[#D6CEBE] p-3 sm:p-3.5">
          {/* Status / Turn Ribbon */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 mb-2 border-b border-[#E5DEC9]">
            <div className="flex items-center gap-3">
              <span
                className={`inline-block w-3 h-3 rounded-full ${
                  state.winner === 'draw'
                    ? 'bg-[#B45309]'
                    : (state.winner ?? state.turn) === 'boers'
                    ? 'bg-[#14532D]'
                    : 'bg-[#991B1B]'
                }`}
                aria-hidden="true"
              />
              <span className="font-semibold text-base text-[#1C1917]" data-testid="turn-status">
                {state.winner
                  ? winSummaryText
                  : state.turn === 'boers'
                  ? t.turnBoers
                  : t.turnBritish}
              </span>
            </div>
            <div className="font-mono-tabular text-xs text-[#57534E]">
              {t.plyLabel}: {state.ply} / {state.maxMoves}
              {!state.winner && ` · ${t.legalMovesLabel}: ${legalMoves.length}`}
            </div>
          </div>

          {/* Board or Side-by-Side Archival Compare */}
          <div
            className={
              showArchivalCompare ? 'grid grid-cols-1 md:grid-cols-2 gap-4 items-center' : ''
            }
          >
            <BoardSVG
              british={renderedState.british}
              boers={renderedState.boers}
              turn={renderedState.turn}
              winner={renderedState.winner}
              winningCorridor={renderedState.winningCorridor}
              selectedNodeId={selectedNodeId}
              legalMovesForSelected={legalMovesForSelected}
              lastMove={lastMove}
              lastMoveSeq={lastMoveSeq}
              showNodeIds={showNodeIds}
              showThreats={showThreats}
              boardEdition={boardEdition}
              interactive={!isCurrentTurnBot && !replayPreviewState}
              compactCompare={showArchivalCompare}
              onNodeClick={handleNodeClick}
            />

            {showArchivalCompare && (
              <figure className="border border-[#D6CEBE] bg-[#F5F0E6] p-2">
                <img
                  src={assetUrl('assets/aistudio/image_dfaa81e0.png')}
                  alt={t.compareAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto block"
                />
                <figcaption className="text-xs text-[#57534E] mt-2 italic">
                  {t.compareCaption}
                </figcaption>
              </figure>
            )}
          </div>

          {/* Board Visual Aids Bar: Threats toggle + Clean / Historical (1900) edition switcher */}
          <div className="mt-1.5 pt-1.5 border-t border-[#E5DEC9] flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-2 text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={showThreats}
                onChange={(e) => setShowThreats(e.target.checked)}
                className="accent-[#991B1B]"
              />
              {t.showThreats}
            </label>

            <div className="flex items-center gap-2">
              <span className="text-[#57534E] whitespace-nowrap">{t.boardVersion}</span>
              <div
                className="inline-flex p-0.5 bg-[#EDE6D6] border border-[#D6CEBE]"
                role="group"
                aria-label={t.editionAria}
              >
                {(
                  [
                    ['clean', t.editionClean],
                    ['historical', t.editionHistorical],
                  ] as const
                ).map(([edKey, edLabel]) => (
                  <button
                    key={edKey}
                    type="button"
                    onClick={() => setBoardEdition(edKey)}
                    aria-pressed={boardEdition === edKey}
                    data-testid={`edition-${edKey}`}
                    className={`px-2 py-0.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      boardEdition === edKey
                        ? 'bg-[#FAF7F0] text-[#1C1917] border border-[#C5B99E]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {edLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Board Legend & Quick Action Bar */}
          <div className="mt-1.5 pt-1.5 border-t border-[#E5DEC9] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E]">
            <div className="flex flex-wrap items-center gap-2.5">
              <span>
                <strong className="text-[#14532D]">T</strong> {t.legendBoers}
              </span>
              <span>
                <strong className="text-[#991B1B]">E</strong> {t.legendBritish}
              </span>
              <span className="hidden sm:inline">{t.legendDash}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleReplayLastMove}
                disabled={state.history.length === 0 || undoStack.length === 0}
                className="inline-flex items-center gap-1 px-2 py-1 border border-[#D6CEBE] bg-[#F5F0E6] text-[#1C1917] text-xs font-medium hover:bg-[#EBE3D2] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Repeat className="w-3 h-3" />
                {t.btnReplay}
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={undoStack.length === 0}
                className="inline-flex items-center gap-1 px-2 py-1 border border-[#D6CEBE] bg-[#F5F0E6] text-[#1C1917] text-xs font-medium hover:bg-[#EBE3D2] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Undo2 className="w-3 h-3" />
                {t.btnUndo}
              </button>
              <button
                type="button"
                onClick={() => startNewGame()}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1C1917] text-[#FAF7F0] text-xs font-medium hover:bg-[#292524] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                {t.btnReset}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Parameters & Move Log (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          {/* Controls Panel */}
          <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-3.5 sm:p-4 space-y-2.5">
            <h2 className="font-display text-lg font-bold text-[#1C1917] border-b border-[#E5DEC9] pb-1.5">
              {t.paramsHeading}
            </h2>

            {/* Play Mode segmented control */}
            <div>
              <span className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">
                {t.modeLabel}
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#EDE6D6] border border-[#D6CEBE]">
                {(
                  [
                    ['human_vs_bot', t.modeHumanVsBot],
                    ['two_players', t.modeTwoPlayers],
                    ['bot_vs_bot', t.modeBotVsBot],
                  ] as const
                ).map(([modeKey, label]) => (
                  <button
                    key={modeKey}
                    type="button"
                    onClick={() => {
                      setPlayMode(modeKey);
                      setSelectedNodeId(null);
                    }}
                    className={`px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      playMode === modeKey
                        ? 'bg-[#FAF7F0] text-[#1C1917] border border-[#C5B99E]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">
                  {t.firstTurn}
                </span>
                <select
                  value={firstPlayer}
                  onChange={(e) => {
                    const next = e.target.value as Side;
                    setFirstPlayer(next);
                    startNewGame(next, circleJumpMode, seedInput);
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
                >
                  <option value="boers">{t.sideBoersFull}</option>
                  <option value="british">{t.sideBritishFull}</option>
                </select>
              </label>

              <label className="block">
                <span className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">
                  {t.circleJump}
                </span>
                <select
                  value={circleJumpMode}
                  onChange={(e) => {
                    const next = e.target.value as CircleJumpMode;
                    setCircleJumpMode(next);
                    startNewGame(firstPlayer, next, seedInput);
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
                >
                  <option value="free2">{t.jumpFree2}</option>
                  <option value="enemyOnly2">{t.jumpEnemyOnly2}</option>
                </select>
              </label>
            </div>

            {playMode === 'human_vs_bot' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">
                    {t.humanSide}
                  </span>
                  <select
                    value={humanSide}
                    onChange={(e) => setHumanSide(e.target.value as Side)}
                    className="w-full px-3 py-2 text-sm bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
                  >
                    <option value="boers">{t.sideBoersShort}</option>
                    <option value="british">{t.sideBritishShort}</option>
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">
                    {t.botLevel}
                  </span>
                  <select
                    value={humanSide === 'boers' ? botBritish : botBoers}
                    onChange={(e) => {
                      const lvl = e.target.value as BotLevel;
                      if (humanSide === 'boers') setBotBritish(lvl);
                      else setBotBoers(lvl);
                    }}
                    className="w-full px-3 py-2 text-sm bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
                  >
                    {(Object.entries(t.botLabels) as Array<[BotLevel, string]>).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {playMode === 'bot_vs_bot' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">
                      {t.botBoers}
                    </span>
                    <select
                      value={botBoers}
                      onChange={(e) => setBotBoers(e.target.value as BotLevel)}
                      className="w-full px-3 py-2 text-sm bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
                    >
                      {(Object.entries(t.botLabels) as Array<[BotLevel, string]>).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">
                      {t.botBritish}
                    </span>
                    <select
                      value={botBritish}
                      onChange={(e) => setBotBritish(e.target.value as BotLevel)}
                      className="w-full px-3 py-2 text-sm bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
                    >
                      {(Object.entries(t.botLabels) as Array<[BotLevel, string]>).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setBotAutoRunning((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#14532D] text-[#FAF7F0] text-xs font-medium hover:bg-[#166534] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {botAutoRunning ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          {t.pause}
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          {t.play}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleSingleBotStep}
                      disabled={state.winner !== null}
                      className="px-3 py-2 border border-[#D6CEBE] bg-[#F5F0E6] text-xs font-medium text-[#1C1917] hover:bg-[#EBE3D2] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t.oneStep}
                    </button>
                  </div>

                  {/* Speed 1x / 3x / 10x */}
                  <div className="flex items-center gap-1 p-0.5 bg-[#EDE6D6] border border-[#D6CEBE]">
                    {([1, 3, 10] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setBotSpeed(sp)}
                        className={`px-2 py-1 text-xs font-mono-tabular transition-colors cursor-pointer ${
                          botSpeed === sp
                            ? 'bg-[#FAF7F0] text-[#1C1917] font-semibold'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        {sp}×
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5DEC9]">
              <label className="inline-flex items-center gap-2 text-xs text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showNodeIds}
                  onChange={(e) => setShowNodeIds(e.target.checked)}
                  className="accent-[#14532D]"
                />
                {t.nodeIdsToggle}
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-[#57534E]">
                <span>{t.prngSeed}</span>
                <input
                  type="number"
                  value={seedInput}
                  onChange={(e) => setSeedInput(Number(e.target.value) || 0)}
                  className="w-20 px-2 py-1 text-xs font-mono-tabular bg-[#F5F0E6] border border-[#D6CEBE] text-[#1C1917]"
                />
              </label>
            </div>
          </div>

          {/* Move Notation Log */}
          <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-3.5 sm:p-4">
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-1.5 mb-2">
              <h2 className="font-display text-lg font-bold text-[#1C1917]">
                {t.logHeading}
              </h2>
              <span className="font-mono-tabular text-xs text-[#57534E]">
                {t.logMovesCount(state.history.length)}
              </span>
            </div>

            {state.history.length === 0 ? (
              <p className="text-xs sm:text-sm text-[#57534E] italic py-3 text-center">
                {t.logEmpty}
              </p>
            ) : (
              <div
                className="max-h-[180px] lg:max-h-[max(76px,calc(100vh-550px))] overflow-y-auto divide-y divide-[#EDE6D6]"
                data-testid="move-log"
              >
                {state.history.map((entry) => (
                  <div
                    key={entry.ply}
                    className="py-1.5 px-2 flex items-center justify-between text-xs font-mono-tabular"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-[#57534E] w-7">{entry.ply}.</span>
                      <span
                        className={`font-semibold ${
                          entry.side === 'boers' ? 'text-[#14532D]' : 'text-[#991B1B]'
                        }`}
                      >
                        {entry.side === 'boers' ? 'T' : 'E'}
                      </span>
                      <span className="text-[#1C1917]">
                        {formatNodeShort(entry.move.from)} → {formatNodeShort(entry.move.to)}
                      </span>
                    </div>
                    <span className="text-[#57534E]">
                      {t.moveKinds[entry.move.kind]}
                      {entry.move.jumpedOver ? t.throughNode(entry.move.jumpedOver) : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
