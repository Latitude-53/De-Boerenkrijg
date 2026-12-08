import { GRAPH_CORRIDORS } from '../engine/graph';
import { BotLevel, CircleJumpMode, GameRecord, Side } from '../engine/rules';

export interface WilsonInterval {
  k: number;
  n: number;
  p: number;
  low: number;
  high: number;
}

export interface H0Verdict {
  rejected: boolean;
  h0: number;
  label: string;
}

export interface PairedDeltaResult {
  n: number;
  meanA: number;
  meanB: number;
  delta: number;
  sd: number;
  se: number;
  ciLow: number;
  ciHigh: number;
  significant: boolean;
  verdictLabel: string;
}

export interface DurationBucket {
  id: string;
  label: string;
  boers: number;
  british: number;
  draws: number;
  total: number;
}

export interface CorridorWinStat {
  corridorId: string;
  label: string;
  anchorKind: 'cardinal_outer' | 'cardinal_inner';
  boersWins: number;
  britishWins: number;
  totalWins: number;
}

export interface ConvergencePoint {
  k: number;
  decisiveK: number;
  pHat: number;
  ciLow: number;
  ciHigh: number;
}

export type ExperimentKind = 'exp1_base' | 'exp2_first_turn' | 'exp3_circle_jump' | 'exp4_skill';

export interface ExperimentConfig {
  kind: ExperimentKind;
  title: string;
  subtitle: string;
  n: number;
  baseSeed: number;
  firstPlayer: Side;
  circleJumpMode: CircleJumpMode;
  botBoers: BotLevel;
  botBritish: BotLevel;
  maxMoves: number;
  armALabel?: string;
  armBLabel?: string;
  armAConfig?: {
    firstPlayer: Side;
    circleJumpMode: CircleJumpMode;
    botBoers: BotLevel;
    botBritish: BotLevel;
  };
  armBConfig?: {
    firstPlayer: Side;
    circleJumpMode: CircleJumpMode;
    botBoers: BotLevel;
    botBritish: BotLevel;
  };
}

export interface ArmSummary {
  nTotal: number;
  boersWins: number;
  britishWins: number;
  draws: number;
  noMovesWins: number;
  threefoldDraws: number;
  maxMovesDraws: number;
  nDecisive: number;
  meanMoves: number;
  medianMoves: number;
  boersShareWilson: WilsonInterval;
  drawShareWilson: WilsonInterval;
  h0Verdict: H0Verdict;
  durationBuckets: DurationBucket[];
  corridorStats: CorridorWinStat[];
  cardinalOuterWins: { boers: number; british: number; total: number };
  cardinalInnerWins: { boers: number; british: number; total: number };
  convergence: ConvergencePoint[];
}

export interface ExperimentRunResult {
  id: string;
  runNumber: number;
  timestampIso: string;
  config: ExperimentConfig;
  signature: string;
  summaryA: ArmSummary;
  summaryB?: ArmSummary;
  pairedWinDelta?: PairedDeltaResult;
  pairedDrawDelta?: PairedDeltaResult;
  elapsedMs: number;
  gamesA: GameRecord[];
  gamesB?: GameRecord[];
}

export function wilson(k: number, n: number, z = 1.96): WilsonInterval {
  if (n <= 0) {
    return { k: 0, n: 0, p: 0.5, low: 0, high: 1 };
  }
  const p = k / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const half =
    (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return {
    k,
    n,
    p,
    low: Math.max(0, center - half),
    high: Math.min(1, center + half),
  };
}

export function evaluateH0(interval: WilsonInterval, h0 = 0.5): H0Verdict {
  if (interval.n === 0) {
    return {
      rejected: false,
      h0,
      label: 'Недостаточно результативных партий',
    };
  }
  const rejected = h0 < interval.low || h0 > interval.high;
  return {
    rejected,
    h0,
    label: rejected
      ? 'H₀ отклонена (α = 5%)'
      : 'H₀ не отклонена (α = 5%)',
  };
}

export function scoreOutcomeForBoers(winner: Side | 'draw'): number {
  if (winner === 'boers') return 1;
  if (winner === 'draw') return 0.5;
  return 0;
}

export function scoreDrawIndicator(winner: Side | 'draw'): number {
  return winner === 'draw' ? 1 : 0;
}

export function pairedDelta(
  scoresA: readonly number[],
  scoresB: readonly number[],
  z = 1.96
): PairedDeltaResult {
  const n = Math.min(scoresA.length, scoresB.length);
  if (n === 0) {
    return {
      n: 0,
      meanA: 0,
      meanB: 0,
      delta: 0,
      sd: 0,
      se: 0,
      ciLow: 0,
      ciHigh: 0,
      significant: false,
      verdictLabel: 'Недостаточно данных',
    };
  }

  let sumA = 0;
  let sumB = 0;
  const diffs = new Float64Array(n);
  let sumD = 0;

  for (let i = 0; i < n; i++) {
    sumA += scoresA[i];
    sumB += scoresB[i];
    const d = scoresA[i] - scoresB[i];
    diffs[i] = d;
    sumD += d;
  }

  const meanA = sumA / n;
  const meanB = sumB / n;
  const delta = sumD / n;

  let ss = 0;
  for (let i = 0; i < n; i++) {
    const dev = diffs[i] - delta;
    ss += dev * dev;
  }

  const sd = n > 1 ? Math.sqrt(ss / (n - 1)) : 0;
  const se = sd / Math.sqrt(n);
  const margin = z * se;
  const ciLow = delta - margin;
  const ciHigh = delta + margin;
  const significant = ciLow > 0 || ciHigh < 0;

  return {
    n,
    meanA,
    meanB,
    delta,
    sd,
    se,
    ciLow,
    ciHigh,
    significant,
    verdictLabel: significant
      ? 'H₀ (Δ = 0) отклонена (α = 5%)'
      : 'H₀ (Δ = 0) не отклонена (α = 5%)',
  };
}

export function computeArmSummary(games: readonly GameRecord[]): ArmSummary {
  const nTotal = games.length;
  let boersWins = 0;
  let britishWins = 0;
  let draws = 0;
  let noMovesWins = 0;
  let threefoldDraws = 0;
  let maxMovesDraws = 0;
  let sumMoves = 0;
  const moveCounts: number[] = [];

  const buckets: DurationBucket[] = [
    { id: 'b1', label: '≤15', boers: 0, british: 0, draws: 0, total: 0 },
    { id: 'b2', label: '16–25', boers: 0, british: 0, draws: 0, total: 0 },
    { id: 'b3', label: '26–40', boers: 0, british: 0, draws: 0, total: 0 },
    { id: 'b4', label: '41–65', boers: 0, british: 0, draws: 0, total: 0 },
    { id: 'b5', label: '66–100', boers: 0, british: 0, draws: 0, total: 0 },
    { id: 'b6', label: '101–200', boers: 0, british: 0, draws: 0, total: 0 },
    { id: 'b7', label: 'Пат/Повтор', boers: 0, british: 0, draws: 0, total: 0 },
  ];

  const corridorMap = new Map<string, CorridorWinStat>();
  for (const c of GRAPH_CORRIDORS) {
    corridorMap.set(c.id, {
      corridorId: c.id,
      label: c.label,
      anchorKind: c.anchorKind,
      boersWins: 0,
      britishWins: 0,
      totalWins: 0,
    });
  }

  let cardinalOuterBoers = 0;
  let cardinalOuterBritish = 0;
  let cardinalInnerBoers = 0;
  let cardinalInnerBritish = 0;

  const convergence: ConvergencePoint[] = [];
  const sampleStep = Math.max(1, Math.floor(nTotal / 120));

  for (let i = 0; i < nTotal; i++) {
    const g = games[i];
    sumMoves += g.moves;
    moveCounts.push(g.moves);

    if (g.winner === 'boers') {
      boersWins++;
    } else if (g.winner === 'british') {
      britishWins++;
    } else {
      draws++;
      if (g.winReason === 'threefold_repetition') threefoldDraws++;
      else maxMovesDraws++;
    }

    if (g.winReason === 'no_moves') noMovesWins++;

    // Bucket assignment
    if (g.winner === 'draw') {
      buckets[6].draws++;
      buckets[6].total++;
    } else {
      let bIdx = 5;
      if (g.moves <= 15) bIdx = 0;
      else if (g.moves <= 25) bIdx = 1;
      else if (g.moves <= 40) bIdx = 2;
      else if (g.moves <= 65) bIdx = 3;
      else if (g.moves <= 100) bIdx = 4;
      if (g.winner === 'boers') buckets[bIdx].boers++;
      else buckets[bIdx].british++;
      buckets[bIdx].total++;
    }

    if (g.winningCorridorId) {
      const cStat = corridorMap.get(g.winningCorridorId);
      if (cStat) {
        if (g.winner === 'boers') cStat.boersWins++;
        else if (g.winner === 'british') cStat.britishWins++;
        cStat.totalWins++;
      }
      if (g.winningCorridorAnchor === 'cardinal_outer') {
        if (g.winner === 'boers') cardinalOuterBoers++;
        else if (g.winner === 'british') cardinalOuterBritish++;
      } else if (g.winningCorridorAnchor === 'cardinal_inner') {
        if (g.winner === 'boers') cardinalInnerBoers++;
        else if (g.winner === 'british') cardinalInnerBritish++;
      }
    }

    const k = i + 1;
    const decisiveK = boersWins + britishWins;
    if (k === 1 || k === nTotal || k % sampleStep === 0) {
      const w = wilson(boersWins, decisiveK);
      convergence.push({
        k,
        decisiveK,
        pHat: w.p,
        ciLow: w.low,
        ciHigh: w.high,
      });
    }
  }

  moveCounts.sort((a, b) => a - b);
  const medianMoves =
    nTotal === 0
      ? 0
      : nTotal % 2 === 1
      ? moveCounts[(nTotal - 1) / 2]
      : (moveCounts[nTotal / 2 - 1] + moveCounts[nTotal / 2]) / 2;

  const nDecisive = boersWins + britishWins;
  const boersShareWilson = wilson(boersWins, nDecisive);
  const drawShareWilson = wilson(draws, nTotal);
  const h0Verdict = evaluateH0(boersShareWilson, 0.5);

  return {
    nTotal,
    boersWins,
    britishWins,
    draws,
    noMovesWins,
    threefoldDraws,
    maxMovesDraws,
    nDecisive,
    meanMoves: nTotal > 0 ? sumMoves / nTotal : 0,
    medianMoves,
    boersShareWilson,
    drawShareWilson,
    h0Verdict,
    durationBuckets: buckets,
    corridorStats: Array.from(corridorMap.values()),
    cardinalOuterWins: {
      boers: cardinalOuterBoers,
      british: cardinalOuterBritish,
      total: cardinalOuterBoers + cardinalOuterBritish,
    },
    cardinalInnerWins: {
      boers: cardinalInnerBoers,
      british: cardinalInnerBritish,
      total: cardinalInnerBoers + cardinalInnerBritish,
    },
    convergence,
  };
}

export function buildExperimentSignature(config: ExperimentConfig): string {
  return JSON.stringify({
    kind: config.kind,
    n: config.n,
    baseSeed: config.baseSeed,
    firstPlayer: config.firstPlayer,
    circleJumpMode: config.circleJumpMode,
    botBoers: config.botBoers,
    botBritish: config.botBritish,
    maxMoves: config.maxMoves,
    armAConfig: config.armAConfig ?? null,
    armBConfig: config.armBConfig ?? null,
  });
}
