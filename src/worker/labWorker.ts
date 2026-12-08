import { playSingleGame } from '../engine/bots';
import { gameSeed } from '../engine/prng';
import { GameConfig, GameRecord } from '../engine/rules';
import {
  buildExperimentSignature,
  computeArmSummary,
  ExperimentConfig,
  ExperimentRunResult,
  pairedDelta,
  scoreDrawIndicator,
  scoreOutcomeForBoers,
} from '../stats/statistics';

export interface WorkerRunMessage {
  type: 'run';
  runId: string;
  runNumber: number;
  config: ExperimentConfig;
}

export interface WorkerCancelMessage {
  type: 'cancel';
  runId: string;
}

export type WorkerInMessage = WorkerRunMessage | WorkerCancelMessage;

export type WorkerOutMessage =
  | {
      type: 'progress';
      runId: string;
      completed: number;
      total: number;
      phase: string;
    }
  | {
      type: 'result';
      runId: string;
      result: ExperimentRunResult;
    }
  | {
      type: 'cancelled';
      runId: string;
    }
  | {
      type: 'error';
      runId: string;
      error: string;
    };

let cancelledRunId: string | null = null;

function runBatch(
  gameCfg: GameConfig,
  n: number,
  baseSeed: number,
  runId: string,
  phase: string,
  progressOffset: number,
  progressTotal: number
): GameRecord[] | null {
  const games: GameRecord[] = [];
  const step = Math.max(1, Math.min(10, Math.floor(n / 20)));

  for (let i = 0; i < n; i++) {
    if (cancelledRunId === runId) {
      return null;
    }
    const seed = gameSeed(baseSeed, i);
    const rec = playSingleGame(gameCfg, seed, i);
    games.push(rec);

    if ((i + 1) % step === 0 || i === n - 1) {
      const msg: WorkerOutMessage = {
        type: 'progress',
        runId,
        completed: progressOffset + i + 1,
        total: progressTotal,
        phase,
      };
      self.postMessage(msg);
    }
  }
  return games;
}

self.onmessage = (event: MessageEvent<WorkerInMessage>) => {
  const data = event.data;
  if (data.type === 'cancel') {
    cancelledRunId = data.runId;
    return;
  }

  if (data.type === 'run') {
    const { runId, runNumber, config } = data;
    cancelledRunId = null;
    const t0 = performance.now();

    try {
      const isPaired = Boolean(config.armAConfig && config.armBConfig);
      const totalGames = isPaired ? config.n * 2 : config.n;

      if (isPaired && config.armAConfig && config.armBConfig) {
        const cfgA: GameConfig = {
          ...config.armAConfig,
          maxMoves: config.maxMoves,
        };
        const cfgB: GameConfig = {
          ...config.armBConfig,
          maxMoves: config.maxMoves,
        };

        const gamesA = runBatch(
          cfgA,
          config.n,
          config.baseSeed,
          runId,
          `Плечо A: ${config.armALabel ?? 'A'}`,
          0,
          totalGames
        );
        if (!gamesA) {
          self.postMessage({ type: 'cancelled', runId } satisfies WorkerOutMessage);
          return;
        }

        const gamesB = runBatch(
          cfgB,
          config.n,
          config.baseSeed,
          runId,
          `Плечо B: ${config.armBLabel ?? 'B'}`,
          config.n,
          totalGames
        );
        if (!gamesB) {
          self.postMessage({ type: 'cancelled', runId } satisfies WorkerOutMessage);
          return;
        }

        const summaryA = computeArmSummary(gamesA);
        const summaryB = computeArmSummary(gamesB);

        const winScoresA = gamesA.map((g) => scoreOutcomeForBoers(g.winner));
        const winScoresB = gamesB.map((g) => scoreOutcomeForBoers(g.winner));
        const pairedWinDelta = pairedDelta(winScoresA, winScoresB);

        const drawScoresA = gamesA.map((g) => scoreDrawIndicator(g.winner));
        const drawScoresB = gamesB.map((g) => scoreDrawIndicator(g.winner));
        const pairedDrawDelta = pairedDelta(drawScoresA, drawScoresB);

        const elapsedMs = Math.round(performance.now() - t0);
        const result: ExperimentRunResult = {
          id: runId,
          runNumber,
          timestampIso: new Date().toISOString(),
          config,
          signature: buildExperimentSignature(config),
          summaryA,
          summaryB,
          pairedWinDelta,
          pairedDrawDelta,
          elapsedMs,
          gamesA,
          gamesB,
        };

        self.postMessage({ type: 'result', runId, result } satisfies WorkerOutMessage);
      } else {
        const cfg: GameConfig = {
          firstPlayer: config.firstPlayer,
          circleJumpMode: config.circleJumpMode,
          botBoers: config.botBoers,
          botBritish: config.botBritish,
          maxMoves: config.maxMoves,
        };

        const gamesA = runBatch(
          cfg,
          config.n,
          config.baseSeed,
          runId,
          config.title,
          0,
          totalGames
        );
        if (!gamesA) {
          self.postMessage({ type: 'cancelled', runId } satisfies WorkerOutMessage);
          return;
        }

        const summaryA = computeArmSummary(gamesA);
        const elapsedMs = Math.round(performance.now() - t0);
        const result: ExperimentRunResult = {
          id: runId,
          runNumber,
          timestampIso: new Date().toISOString(),
          config,
          signature: buildExperimentSignature(config),
          summaryA,
          elapsedMs,
          gamesA,
        };

        self.postMessage({ type: 'result', runId, result } satisfies WorkerOutMessage);
      }
    } catch (err) {
      self.postMessage({
        type: 'error',
        runId,
        error: err instanceof Error ? err.message : String(err),
      } satisfies WorkerOutMessage);
    }
  }
};
