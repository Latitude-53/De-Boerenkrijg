import {
  BOERS_START_NODES,
  BRITISH_START_NODES,
  Corridor,
  GRAPH_ADJACENCY,
  GRAPH_CORRIDORS,
  GRAPH_NODES,
} from './graph';

export type Side = 'boers' | 'british';
export type CircleJumpMode = 'free2' | 'enemyOnly2';
export type BotLevel = 'random' | 'greedy' | 'tactical';
export type MoveKind = 'straight' | 'circle1' | 'circle2';
export type WinReason = 'corridor' | 'no_moves' | 'threefold_repetition' | 'max_moves';

export interface Move {
  from: string;
  to: string;
  kind: MoveKind;
  jumpedOver?: string;
}

export interface MoveLogEntry {
  ply: number;
  side: Side;
  move: Move;
  positionKey: string;
}

export interface GameConfig {
  firstPlayer: Side;
  circleJumpMode: CircleJumpMode;
  maxMoves: number;
  botBoers: BotLevel;
  botBritish: BotLevel;
}

export interface GameState {
  turn: Side;
  british: string[];
  boers: string[];
  ply: number;
  maxMoves: number;
  circleJumpMode: CircleJumpMode;
  firstPlayer: Side;
  winner: Side | 'draw' | null;
  winReason: WinReason | null;
  winningCorridor: Corridor | null;
  positionCounts: Record<string, number>;
  history: MoveLogEntry[];
}

export interface GameRecord {
  index: number;
  seed: number;
  winner: Side | 'draw';
  winReason: WinReason;
  winningCorridorId: string | null;
  winningCorridorAnchor: 'cardinal_outer' | 'cardinal_inner' | null;
  moves: number;
  firstPlayer: Side;
  circleJumpMode: CircleJumpMode;
  botBoers: BotLevel;
  botBritish: BotLevel;
}

export const DEFAULT_GAME_CONFIG: GameConfig = {
  firstPlayer: 'boers',
  circleJumpMode: 'free2',
  maxMoves: 200,
  botBoers: 'tactical',
  botBritish: 'tactical',
};

export function otherSide(side: Side): Side {
  return side === 'boers' ? 'british' : 'boers';
}

export function getPositionKey(
  turn: Side,
  british: readonly string[],
  boers: readonly string[]
): string {
  const bSorted = [...british].sort().join(',');
  const tSorted = [...boers].sort().join(',');
  return `${turn}|${bSorted}|${tSorted}`;
}

export function getWinningCorridor(positions: readonly string[]): Corridor | null {
  for (let i = 0; i < GRAPH_CORRIDORS.length; i++) {
    const c = GRAPH_CORRIDORS[i];
    if (
      positions.includes(c.nodes[0]) &&
      positions.includes(c.nodes[1]) &&
      positions.includes(c.nodes[2]) &&
      positions.includes(c.nodes[3])
    ) {
      return c;
    }
  }
  return null;
}

export function createInitialState(
  options: Partial<Pick<GameConfig, 'firstPlayer' | 'circleJumpMode' | 'maxMoves'>> = {}
): GameState {
  const firstPlayer: Side = options.firstPlayer ?? 'boers';
  const circleJumpMode: CircleJumpMode = options.circleJumpMode ?? 'free2';
  const maxMoves = options.maxMoves ?? 200;
  const british = [...BRITISH_START_NODES];
  const boers = [...BOERS_START_NODES];
  const initKey = getPositionKey(firstPlayer, british, boers);

  return {
    turn: firstPlayer,
    british,
    boers,
    ply: 0,
    maxMoves,
    circleJumpMode,
    firstPlayer,
    winner: null,
    winReason: null,
    winningCorridor: null,
    positionCounts: { [initKey]: 1 },
    history: [],
  };
}

function buildOccupancyMap(
  british: readonly string[],
  boers: readonly string[]
): Record<string, Side> {
  const occ: Record<string, Side> = {};
  for (let i = 0; i < british.length; i++) occ[british[i]] = 'british';
  for (let i = 0; i < boers.length; i++) occ[boers[i]] = 'boers';
  return occ;
}

export function getLegalMovesForSide(
  british: readonly string[],
  boers: readonly string[],
  side: Side,
  circleJumpMode: CircleJumpMode
): Move[] {
  const occ = buildOccupancyMap(british, boers);
  const myPieces = side === 'boers' ? boers : british;
  const enemy: Side = side === 'boers' ? 'british' : 'boers';
  const moves: Move[] = [];

  for (let i = 0; i < myPieces.length; i++) {
    const from = myPieces[i];
    const adj = GRAPH_ADJACENCY[from];
    const seenDest = new Set<string>();

    // 1. Straight line: 1 step to adjacent empty node
    for (let j = 0; j < adj.straightNeighbors.length; j++) {
      const to = adj.straightNeighbors[j];
      if (!occ[to] && !seenDest.has(to)) {
        seenDest.add(to);
        moves.push({ from, to, kind: 'straight' });
      }
    }

    // 2. Circle 1-step left/right to empty node
    const oneStepTargets = [adj.circlePrev, adj.circleNext];
    for (let j = 0; j < oneStepTargets.length; j++) {
      const to = oneStepTargets[j];
      if (!occ[to] && !seenDest.has(to)) {
        seenDest.add(to);
        moves.push({ from, to, kind: 'circle1' });
      }
    }

    // 3. Circle 2-step left/right to empty node
    const twoStepSpecs: Array<[string, string]> = [
      [adj.circlePrev, adj.circlePrev2],
      [adj.circleNext, adj.circleNext2],
    ];
    for (let j = 0; j < twoStepSpecs.length; j++) {
      const [mid, to] = twoStepSpecs[j];
      if (occ[to] || seenDest.has(to)) continue;
      const midOcc = occ[mid];
      // Own pieces cannot be jumped over
      if (midOcc === side) continue;
      if (circleJumpMode === 'enemyOnly2') {
        if (midOcc === enemy) {
          seenDest.add(to);
          moves.push({ from, to, kind: 'circle2', jumpedOver: mid });
        }
      } else {
        // 'free2': intermediate node empty OR occupied by enemy
        seenDest.add(to);
        moves.push({
          from,
          to,
          kind: 'circle2',
          jumpedOver: midOcc === enemy ? mid : undefined,
        });
      }
    }
  }

  return moves;
}

export function getLegalMoves(state: GameState, side: Side = state.turn): Move[] {
  if (state.winner !== null) return [];
  return getLegalMovesForSide(state.british, state.boers, side, state.circleJumpMode);
}

export function applyMove(state: GameState, move: Move): GameState {
  if (state.winner !== null) {
    throw new Error('Cannot apply move to finished game');
  }

  const movingSide = state.turn;
  const myArr = movingSide === 'boers' ? [...state.boers] : [...state.british];
  const oppArr = movingSide === 'boers' ? [...state.british] : [...state.boers];

  const idx = myArr.indexOf(move.from);
  if (idx === -1) {
    throw new Error(`No ${movingSide} piece at ${move.from}`);
  }
  if (myArr.includes(move.to) || oppArr.includes(move.to)) {
    throw new Error(`Destination ${move.to} is occupied`);
  }

  myArr[idx] = move.to;

  const nextBritish = movingSide === 'british' ? myArr : oppArr;
  const nextBoers = movingSide === 'boers' ? myArr : oppArr;
  const nextTurn = otherSide(movingSide);
  const nextPly = state.ply + 1;
  const nextKey = getPositionKey(nextTurn, nextBritish, nextBoers);
  const prevCount = state.positionCounts[nextKey] ?? 0;
  const nextCounts = { ...state.positionCounts, [nextKey]: prevCount + 1 };

  const history = [
    ...state.history,
    { ply: nextPly, side: movingSide, move, positionKey: nextKey },
  ];

  // 1. Check corridor win for the side that just moved
  const winCorridor = getWinningCorridor(myArr);
  if (winCorridor) {
    return {
      ...state,
      turn: nextTurn,
      british: nextBritish,
      boers: nextBoers,
      ply: nextPly,
      winner: movingSide,
      winReason: 'corridor',
      winningCorridor: winCorridor,
      positionCounts: nextCounts,
      history,
    };
  }

  // 2. Check threefold repetition
  if (nextCounts[nextKey] >= 3) {
    return {
      ...state,
      turn: nextTurn,
      british: nextBritish,
      boers: nextBoers,
      ply: nextPly,
      winner: 'draw',
      winReason: 'threefold_repetition',
      winningCorridor: null,
      positionCounts: nextCounts,
      history,
    };
  }

  // 3. Check if next player has no legal moves -> immediate win for movingSide
  const nextLegal = getLegalMovesForSide(
    nextBritish,
    nextBoers,
    nextTurn,
    state.circleJumpMode
  );
  if (nextLegal.length === 0) {
    return {
      ...state,
      turn: nextTurn,
      british: nextBritish,
      boers: nextBoers,
      ply: nextPly,
      winner: movingSide,
      winReason: 'no_moves',
      winningCorridor: null,
      positionCounts: nextCounts,
      history,
    };
  }

  // 4. Check maxMoves safeguard
  if (nextPly >= state.maxMoves) {
    return {
      ...state,
      turn: nextTurn,
      british: nextBritish,
      boers: nextBoers,
      ply: nextPly,
      winner: 'draw',
      winReason: 'max_moves',
      winningCorridor: null,
      positionCounts: nextCounts,
      history,
    };
  }

  return {
    ...state,
    turn: nextTurn,
    british: nextBritish,
    boers: nextBoers,
    ply: nextPly,
    winner: null,
    winReason: null,
    winningCorridor: null,
    positionCounts: nextCounts,
    history,
  };
}

export function describeAllGraphNodesCount(): number {
  return GRAPH_NODES.length;
}
