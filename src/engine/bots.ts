import {
  BOERS_START_NODES,
  BRITISH_START_NODES,
  GRAPH_ADJACENCY,
  GRAPH_CORRIDORS,
  GRAPH_NODES,
} from './graph';
import { mulberry32, pickRandom } from './prng';
import {
  BotLevel,
  GameConfig,
  GameRecord,
  GameState,
  getPositionKey,
  Move,
  MoveKind,
  otherSide,
} from './rules';

// Fast integer lookup tables for 48 nodes (0..47)
const NODE_ID_TO_IDX = new Map<string, number>();
const IDX_TO_NODE_ID: string[] = [];

GRAPH_NODES.forEach((n, idx) => {
  NODE_ID_TO_IDX.set(n.id, idx);
  IDX_TO_NODE_ID.push(n.id);
});

const START_BRITISH_IDX = BRITISH_START_NODES.map((id) => NODE_ID_TO_IDX.get(id)!);
const START_BOERS_IDX = BOERS_START_NODES.map((id) => NODE_ID_TO_IDX.get(id)!);

// Flat packed straight neighbor table: max 4 straight neighbors per node
const STRAIGHT_COUNT = new Uint8Array(48);
const STRAIGHT_FLAT = new Uint8Array(48 * 4);
const CIRCLE_PREV_IDX = new Uint8Array(48);
const CIRCLE_NEXT_IDX = new Uint8Array(48);
const CIRCLE_PREV2_IDX = new Uint8Array(48);
const CIRCLE_NEXT2_IDX = new Uint8Array(48);

for (let i = 0; i < 48; i++) {
  const id = IDX_TO_NODE_ID[i];
  const adj = GRAPH_ADJACENCY[id];
  const sNbrs = adj.straightNeighbors;
  STRAIGHT_COUNT[i] = sNbrs.length;
  for (let k = 0; k < sNbrs.length; k++) {
    STRAIGHT_FLAT[i * 4 + k] = NODE_ID_TO_IDX.get(sNbrs[k])!;
  }
  CIRCLE_PREV_IDX[i] = NODE_ID_TO_IDX.get(adj.circlePrev)!;
  CIRCLE_NEXT_IDX[i] = NODE_ID_TO_IDX.get(adj.circleNext)!;
  CIRCLE_PREV2_IDX[i] = NODE_ID_TO_IDX.get(adj.circlePrev2)!;
  CIRCLE_NEXT2_IDX[i] = NODE_ID_TO_IDX.get(adj.circleNext2)!;
}

// Shortest 1-step graph distance table [from * 48 + to] for symmetric piece compactness
const DIST_FLAT = new Uint8Array(48 * 48).fill(99);
for (let s = 0; s < 48; s++) {
  DIST_FLAT[s * 48 + s] = 0;
  const queue = [s];
  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    const adj = GRAPH_ADJACENCY[IDX_TO_NODE_ID[u]];
    const sNbrs = adj.straightNeighbors;
    for (let k = 0; k < sNbrs.length; k++) {
      const v = NODE_ID_TO_IDX.get(sNbrs[k])!;
      if (DIST_FLAT[s * 48 + v] === 99) {
        DIST_FLAT[s * 48 + v] = DIST_FLAT[s * 48 + u] + 1;
        queue.push(v);
      }
    }
    for (const vId of [adj.circlePrev, adj.circleNext]) {
      const v = NODE_ID_TO_IDX.get(vId)!;
      if (DIST_FLAT[s * 48 + v] === 99) {
        DIST_FLAT[s * 48 + v] = DIST_FLAT[s * 48 + u] + 1;
        queue.push(v);
      }
    }
  }
}

// 16 corridors -> inverse node -> corridors (max 2 corridors per node)
const CORRIDOR_IDS = GRAPH_CORRIDORS.map((c) => c.id);
const CORRIDOR_ANCHORS = GRAPH_CORRIDORS.map((c) => c.anchorKind);
const NODE_CORR_COUNT = new Uint8Array(48);
const NODE_CORR_LIST = new Uint8Array(48 * 2);

for (let c = 0; c < 16; c++) {
  const nodes = GRAPH_CORRIDORS[c].nodes;
  for (let k = 0; k < 4; k++) {
    const nIdx = NODE_ID_TO_IDX.get(nodes[k])!;
    const cnt = NODE_CORR_COUNT[nIdx];
    NODE_CORR_LIST[nIdx * 2 + cnt] = c;
    NODE_CORR_COUNT[nIdx] = cnt + 1;
  }
}

// Pre-allocated flat move buffers per search depth (0..7)
const MAX_SEARCH_DEPTH = 8;
const MAX_MOVES_PER_PLY = 32;
const BUF_SLOT = Array.from({ length: MAX_SEARCH_DEPTH }, () => new Uint8Array(MAX_MOVES_PER_PLY));
const BUF_FROM = Array.from({ length: MAX_SEARCH_DEPTH }, () => new Uint8Array(MAX_MOVES_PER_PLY));
const BUF_TO = Array.from({ length: MAX_SEARCH_DEPTH }, () => new Uint8Array(MAX_MOVES_PER_PLY));
const BUF_IS_JUMP = Array.from({ length: MAX_SEARCH_DEPTH }, () => new Uint8Array(MAX_MOVES_PER_PLY));
const BUF_SCORE = Array.from({ length: MAX_SEARCH_DEPTH }, () => new Int32Array(MAX_MOVES_PER_PLY));

const SEEN_STAMP = new Uint32Array(48);
let GLOBAL_STAMP = 1;

interface FastBoard {
  occ: Int8Array; // length 48: 1 = boers, -1 = british, 0 = empty
  boers: Uint8Array; // length 4
  british: Uint8Array; // length 4
  boerCorr: Uint8Array; // length 16: count of boer pieces on corridor c
  britCorr: Uint8Array; // length 16: count of british pieces on corridor c
}

function initCorridorCounts(board: FastBoard): void {
  board.boerCorr.fill(0);
  board.britCorr.fill(0);
  for (let i = 0; i < 4; i++) {
    const bi = board.british[i];
    const bCnt = NODE_CORR_COUNT[bi];
    for (let k = 0; k < bCnt; k++) {
      board.britCorr[NODE_CORR_LIST[bi * 2 + k]]++;
    }
    const ti = board.boers[i];
    const tCnt = NODE_CORR_COUNT[ti];
    for (let k = 0; k < tCnt; k++) {
      board.boerCorr[NODE_CORR_LIST[ti * 2 + k]]++;
    }
  }
}

function createStartFastBoard(): FastBoard {
  const occ = new Int8Array(48);
  const boers = new Uint8Array(4);
  const british = new Uint8Array(4);
  for (let i = 0; i < 4; i++) {
    const bi = START_BRITISH_IDX[i];
    british[i] = bi;
    occ[bi] = -1;
    const ti = START_BOERS_IDX[i];
    boers[i] = ti;
    occ[ti] = 1;
  }
  const board: FastBoard = {
    occ,
    boers,
    british,
    boerCorr: new Uint8Array(16),
    britCorr: new Uint8Array(16),
  };
  initCorridorCounts(board);
  return board;
}

function buildFastBoardFromStrings(
  britishIds: readonly string[],
  boersIds: readonly string[]
): FastBoard {
  const occ = new Int8Array(48);
  const boers = new Uint8Array(4);
  const british = new Uint8Array(4);
  for (let i = 0; i < 4; i++) {
    const bi = NODE_ID_TO_IDX.get(britishIds[i])!;
    british[i] = bi;
    occ[bi] = -1;
    const ti = NODE_ID_TO_IDX.get(boersIds[i])!;
    boers[i] = ti;
    occ[ti] = 1;
  }
  const board: FastBoard = {
    occ,
    boers,
    british,
    boerCorr: new Uint8Array(16),
    britCorr: new Uint8Array(16),
  };
  initCorridorCounts(board);
  return board;
}

function applyMoveCounts(
  corr: Uint8Array,
  from: number,
  to: number
): boolean {
  const fc = NODE_CORR_COUNT[from];
  for (let k = 0; k < fc; k++) {
    corr[NODE_CORR_LIST[from * 2 + k]]--;
  }
  const tc = NODE_CORR_COUNT[to];
  let won = false;
  for (let k = 0; k < tc; k++) {
    const c = NODE_CORR_LIST[to * 2 + k];
    const next = corr[c] + 1;
    corr[c] = next;
    if (next === 4) won = true;
  }
  return won;
}

function unapplyMoveCounts(corr: Uint8Array, from: number, to: number): void {
  const tc = NODE_CORR_COUNT[to];
  for (let k = 0; k < tc; k++) {
    corr[NODE_CORR_LIST[to * 2 + k]]--;
  }
  const fc = NODE_CORR_COUNT[from];
  for (let k = 0; k < fc; k++) {
    corr[NODE_CORR_LIST[from * 2 + k]]++;
  }
}

function findWinCorridorFromCounts(corr: Uint8Array): number {
  for (let c = 0; c < 16; c++) {
    if (corr[c] === 4) return c;
  }
  return -1;
}

function encodePositionKeyFast(
  turnSign: 1 | -1,
  british: Uint8Array,
  boers: Uint8Array
): number {
  let b0 = british[0];
  let b1 = british[1];
  let b2 = british[2];
  let b3 = british[3];
  if (b0 > b1) { const t = b0; b0 = b1; b1 = t; }
  if (b2 > b3) { const t = b2; b2 = b3; b3 = t; }
  if (b0 > b2) { const t = b0; b0 = b2; b2 = t; }
  if (b1 > b3) { const t = b1; b1 = b3; b3 = t; }
  if (b1 > b2) { const t = b1; b1 = b2; b2 = t; }

  let t0 = boers[0];
  let t1 = boers[1];
  let t2 = boers[2];
  let t3 = boers[3];
  if (t0 > t1) { const t = t0; t0 = t1; t1 = t; }
  if (t2 > t3) { const t = t2; t2 = t3; t3 = t; }
  if (t0 > t2) { const t = t0; t0 = t2; t2 = t; }
  if (t1 > t3) { const t = t1; t1 = t3; t3 = t; }
  if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }

  const lo = b0 | (b1 << 6) | (b2 << 12) | (b3 << 18) | (t0 << 24);
  const turnBit = turnSign === 1 ? 1 : 0;
  const hi = t1 | (t2 << 6) | (t3 << 12) | (turnBit << 18);
  return hi * 1073741824 + lo;
}

function genMovesIntoBuffer(
  board: FastBoard,
  sideSign: 1 | -1,
  enemyOnly2: boolean,
  bufIdx: number
): number {
  const occ = board.occ;
  const pieces = sideSign === 1 ? board.boers : board.british;
  const enemySign = -sideSign;
  const slots = BUF_SLOT[bufIdx];
  const froms = BUF_FROM[bufIdx];
  const tos = BUF_TO[bufIdx];
  const jumps = BUF_IS_JUMP[bufIdx];
  let count = 0;

  for (let slot = 0; slot < 4; slot++) {
    const from = pieces[slot];
    const stamp = ++GLOBAL_STAMP;
    if (GLOBAL_STAMP > 0x7fffffff) {
      SEEN_STAMP.fill(0);
      GLOBAL_STAMP = 1;
    }

    const sBase = from * 4;
    const sLen = STRAIGHT_COUNT[from];
    for (let j = 0; j < sLen; j++) {
      const to = STRAIGHT_FLAT[sBase + j];
      if (occ[to] === 0 && SEEN_STAMP[to] !== stamp) {
        SEEN_STAMP[to] = stamp;
        slots[count] = slot;
        froms[count] = from;
        tos[count] = to;
        jumps[count] = 0;
        count++;
      }
    }

    const cp = CIRCLE_PREV_IDX[from];
    if (occ[cp] === 0 && SEEN_STAMP[cp] !== stamp) {
      SEEN_STAMP[cp] = stamp;
      slots[count] = slot;
      froms[count] = from;
      tos[count] = cp;
      jumps[count] = 0;
      count++;
    }

    const cn = CIRCLE_NEXT_IDX[from];
    if (occ[cn] === 0 && SEEN_STAMP[cn] !== stamp) {
      SEEN_STAMP[cn] = stamp;
      slots[count] = slot;
      froms[count] = from;
      tos[count] = cn;
      jumps[count] = 0;
      count++;
    }

    const cp2 = CIRCLE_PREV2_IDX[from];
    if (occ[cp2] === 0 && SEEN_STAMP[cp2] !== stamp) {
      const mid = occ[cp];
      if (mid !== sideSign && (!enemyOnly2 || mid === enemySign)) {
        SEEN_STAMP[cp2] = stamp;
        slots[count] = slot;
        froms[count] = from;
        tos[count] = cp2;
        jumps[count] = mid === enemySign ? 2 : 1;
        count++;
      }
    }

    const cn2 = CIRCLE_NEXT2_IDX[from];
    if (occ[cn2] === 0 && SEEN_STAMP[cn2] !== stamp) {
      const mid = occ[cn];
      if (mid !== sideSign && (!enemyOnly2 || mid === enemySign)) {
        SEEN_STAMP[cn2] = stamp;
        slots[count] = slot;
        froms[count] = from;
        tos[count] = cn2;
        jumps[count] = mid === enemySign ? 2 : 1;
        count++;
      }
    }
  }

  return count;
}

function greedyScoreFromCounts(board: FastBoard, perspSign: 1 | -1): number {
  const myCorr = perspSign === 1 ? board.boerCorr : board.britCorr;
  const oppCorr = perspSign === 1 ? board.britCorr : board.boerCorr;

  let bestFriendly = 0;
  let totalPotential = 0;
  let oppThreeThreats = 0;
  let myThreeThreats = 0;

  for (let c = 0; c < 16; c++) {
    const myCount = myCorr[c];
    const oppCount = oppCorr[c];
    if (myCount === 4) return 100000;
    if (oppCount === 0 && myCount > 0) {
      if (myCount > bestFriendly) bestFriendly = myCount;
      if (myCount === 3) myThreeThreats++;
      totalPotential += myCount * myCount * 10;
    } else if (myCount === 0 && oppCount === 3) {
      oppThreeThreats++;
    }
  }

  return bestFriendly * 1000 + myThreeThreats * 220 + totalPotential - oppThreeThreats * 260;
}

function evaluateTacticalFromCounts(
  board: FastBoard,
  turnSign: 1 | -1,
  perspSign: 1 | -1
): number {
  const myCorr = perspSign === 1 ? board.boerCorr : board.britCorr;
  const oppCorr = perspSign === 1 ? board.britCorr : board.boerCorr;

  let myScore = 0;
  let oppScore = 0;
  let myThreats3 = 0;
  let oppThreats3 = 0;

  for (let c = 0; c < 16; c++) {
    const myCount = myCorr[c];
    const oppCount = oppCorr[c];

    if (myCount === 4) return 90000;
    if (oppCount === 4) return -90000;

    if (oppCount === 0 && myCount > 0) {
      if (myCount === 3) {
        myScore += 180;
        myThreats3++;
      } else if (myCount === 2) {
        myScore += 36;
      } else {
        myScore += 6;
      }
    } else if (myCount === 0 && oppCount > 0) {
      if (oppCount === 3) {
        oppScore += 160;
        oppThreats3++;
      } else if (oppCount === 2) {
        oppScore += 24;
      } else {
        oppScore += 4;
      }
    }
  }

  if (myThreats3 >= 2) myScore += 500;
  if (oppThreats3 >= 2) oppScore += 500;
  if (turnSign === perspSign && myThreats3 >= 1) myScore += 500;
  if (turnSign !== perspSign && oppThreats3 >= 1) oppScore += 500;

  // Symmetric piece compactness via O(1) DIST_FLAT lookup (eliminates aimless shuffling in winning endgames)
  const myPieces = perspSign === 1 ? board.boers : board.british;
  const oppPieces = perspSign === 1 ? board.british : board.boers;
  const m0 = myPieces[0] * 48;
  const m1 = myPieces[1] * 48;
  const m2 = myPieces[2] * 48;
  const myDist =
    DIST_FLAT[m0 + myPieces[1]] +
    DIST_FLAT[m0 + myPieces[2]] +
    DIST_FLAT[m0 + myPieces[3]] +
    DIST_FLAT[m1 + myPieces[2]] +
    DIST_FLAT[m1 + myPieces[3]] +
    DIST_FLAT[m2 + myPieces[3]];

  const o0 = oppPieces[0] * 48;
  const o1 = oppPieces[1] * 48;
  const o2 = oppPieces[2] * 48;
  const oppDist =
    DIST_FLAT[o0 + oppPieces[1]] +
    DIST_FLAT[o0 + oppPieces[2]] +
    DIST_FLAT[o0 + oppPieces[3]] +
    DIST_FLAT[o1 + oppPieces[2]] +
    DIST_FLAT[o1 + oppPieces[3]] +
    DIST_FLAT[o2 + oppPieces[3]];

  return myScore - oppScore + (oppDist - myDist) * 2;
}

function sortMoveBuffer(bufIdx: number, count: number): void {
  const slots = BUF_SLOT[bufIdx];
  const froms = BUF_FROM[bufIdx];
  const tos = BUF_TO[bufIdx];
  const jumps = BUF_IS_JUMP[bufIdx];
  const scores = BUF_SCORE[bufIdx];

  for (let i = 1; i < count; i++) {
    const sc = scores[i];
    const sl = slots[i];
    const fr = froms[i];
    const to = tos[i];
    const jp = jumps[i];
    let j = i - 1;
    while (j >= 0 && scores[j] < sc) {
      scores[j + 1] = scores[j];
      slots[j + 1] = slots[j];
      froms[j + 1] = froms[j];
      tos[j + 1] = tos[j];
      jumps[j + 1] = jumps[j];
      j--;
    }
    scores[j + 1] = sc;
    slots[j + 1] = sl;
    froms[j + 1] = fr;
    tos[j + 1] = to;
    jumps[j + 1] = jp;
  }
}

function alphaBetaFast(
  board: FastBoard,
  depth: number,
  alpha: number,
  beta: number,
  turnSign: 1 | -1,
  perspSign: 1 | -1,
  enemyOnly2: boolean,
  bufIdx: number
): number {
  if (depth === 0) {
    return evaluateTacticalFromCounts(board, turnSign, perspSign);
  }

  const count = genMovesIntoBuffer(board, turnSign, enemyOnly2, bufIdx);
  if (count === 0) {
    return turnSign === perspSign ? -95000 - depth : 95000 + depth;
  }

  const occ = board.occ;
  const slots = BUF_SLOT[bufIdx];
  const froms = BUF_FROM[bufIdx];
  const tos = BUF_TO[bufIdx];
  const jumps = BUF_IS_JUMP[bufIdx];
  const scores = BUF_SCORE[bufIdx];
  const pieces = turnSign === 1 ? board.boers : board.british;
  const myCorr = turnSign === 1 ? board.boerCorr : board.britCorr;
  const oppCorr = turnSign === 1 ? board.britCorr : board.boerCorr;
  const nextTurn = (turnSign === 1 ? -1 : 1) as 1 | -1;
  const maximizing = turnSign === perspSign;

  // Immediate mate-in-1 precheck at final ply without full sorting overhead
  if (depth === 1) {
    for (let i = 0; i < count; i++) {
      const fr = froms[i];
      const to = tos[i];
      const fc = NODE_CORR_COUNT[fr];
      const fc0 = NODE_CORR_LIST[fr * 2];
      const fc1 = fc > 1 ? NODE_CORR_LIST[fr * 2 + 1] : 255;
      const tc = NODE_CORR_COUNT[to];
      for (let k = 0; k < tc; k++) {
        const c = NODE_CORR_LIST[to * 2 + k];
        if (myCorr[c] === 3 && oppCorr[c] === 0 && c !== fc0 && c !== fc1) {
          return maximizing ? 100001 : -100001;
        }
      }
    }
  } else if (count > 1) {
    for (let i = 0; i < count; i++) {
      const to = tos[i];
      let s = jumps[i] * 4;
      const tc = NODE_CORR_COUNT[to];
      for (let k = 0; k < tc; k++) {
        const c = NODE_CORR_LIST[to * 2 + k];
        if (myCorr[c] === 3 && oppCorr[c] === 0) {
          s = 50000;
          break;
        }
        if (oppCorr[c] === 3 && myCorr[c] === 0) s += 400;
        else if (oppCorr[c] === 0) s += (myCorr[c] + 1) * 15;
      }
      scores[i] = s;
    }
    sortMoveBuffer(bufIdx, count);
  }

  if (maximizing) {
    let value = -Infinity;
    for (let i = 0; i < count; i++) {
      const sl = slots[i];
      const fr = froms[i];
      const to = tos[i];
      occ[fr] = 0;
      occ[to] = turnSign;
      pieces[sl] = to;
      const won = applyMoveCounts(myCorr, fr, to);

      const child = won
        ? 100000 + depth
        : alphaBetaFast(board, depth - 1, alpha, beta, nextTurn, perspSign, enemyOnly2, bufIdx + 1);

      unapplyMoveCounts(myCorr, fr, to);
      pieces[sl] = fr;
      occ[to] = 0;
      occ[fr] = turnSign;

      if (child > value) value = child;
      if (value > alpha) alpha = value;
      if (alpha >= beta) break;
    }
    return value;
  } else {
    let value = Infinity;
    for (let i = 0; i < count; i++) {
      const sl = slots[i];
      const fr = froms[i];
      const to = tos[i];
      occ[fr] = 0;
      occ[to] = turnSign;
      pieces[sl] = to;
      const won = applyMoveCounts(myCorr, fr, to);

      const child = won
        ? -100000 - depth
        : alphaBetaFast(board, depth - 1, alpha, beta, nextTurn, perspSign, enemyOnly2, bufIdx + 1);

      unapplyMoveCounts(myCorr, fr, to);
      pieces[sl] = fr;
      occ[to] = 0;
      occ[fr] = turnSign;

      if (child < value) value = child;
      if (value < beta) beta = value;
      if (alpha >= beta) break;
    }
    return value;
  }
}

function chooseSlotMoveFast(
  board: FastBoard,
  turnSign: 1 | -1,
  level: BotLevel,
  enemyOnly2: boolean,
  rng: () => number,
  getRepetitionCount: (nextTurn: 1 | -1, board: FastBoard) => number
): { slot: number; from: number; to: number } | null {
  const count = genMovesIntoBuffer(board, turnSign, enemyOnly2, 0);
  if (count === 0) return null;

  const slots = BUF_SLOT[0];
  const froms = BUF_FROM[0];
  const tos = BUF_TO[0];
  const jumps = BUF_IS_JUMP[0];
  const scores = BUF_SCORE[0];

  if (count === 1) {
    return { slot: slots[0], from: froms[0], to: tos[0] };
  }

  if (level === 'random') {
    const idx = Math.floor(rng() * count);
    const pick = idx >= count ? count - 1 : idx;
    return { slot: slots[pick], from: froms[pick], to: tos[pick] };
  }

  const occ = board.occ;
  const pieces = turnSign === 1 ? board.boers : board.british;
  const myCorr = turnSign === 1 ? board.boerCorr : board.britCorr;
  const oppCorr = turnSign === 1 ? board.britCorr : board.boerCorr;
  const nextTurn = (turnSign === 1 ? -1 : 1) as 1 | -1;

  if (level === 'greedy') {
    let bestScore = -Infinity;
    let bestCount = 0;
    const bestIdx = new Uint8Array(count);

    for (let i = 0; i < count; i++) {
      const fr = froms[i];
      const to = tos[i];
      const won = applyMoveCounts(myCorr, fr, to);
      if (won) {
        unapplyMoveCounts(myCorr, fr, to);
        return { slot: slots[i], from: fr, to };
      }
      const sc = greedyScoreFromCounts(board, turnSign);
      unapplyMoveCounts(myCorr, fr, to);

      if (sc > bestScore) {
        bestScore = sc;
        bestIdx[0] = i;
        bestCount = 1;
      } else if (sc === bestScore) {
        bestIdx[bestCount++] = i;
      }
    }
    const pick = bestIdx[Math.floor(rng() * bestCount) % bestCount];
    return { slot: slots[pick], from: froms[pick], to: tos[pick] };
  }

  // Tactical (3-ply Minimax): instant win check + lightweight corridor-based ordering
  for (let i = 0; i < count; i++) {
    const fr = froms[i];
    const to = tos[i];
    const won = applyMoveCounts(myCorr, fr, to);
    if (won) {
      unapplyMoveCounts(myCorr, fr, to);
      return { slot: slots[i], from: fr, to };
    }
    unapplyMoveCounts(myCorr, fr, to);
    let s = jumps[i] * 4;
    const tc = NODE_CORR_COUNT[to];
    for (let k = 0; k < tc; k++) {
      const c = NODE_CORR_LIST[to * 2 + k];
      if (oppCorr[c] === 3 && myCorr[c] === 0) s += 400;
      else if (oppCorr[c] === 0) s += (myCorr[c] + 1) * 15;
    }
    scores[i] = s;
  }

  sortMoveBuffer(0, count);

  let bestScore = -Infinity;
  let bestCount = 0;
  const bestIdx = new Uint8Array(count);

  for (let i = 0; i < count; i++) {
    const sl = slots[i];
    const fr = froms[i];
    const to = tos[i];
    occ[fr] = 0;
    occ[to] = turnSign;
    pieces[sl] = to;
    applyMoveCounts(myCorr, fr, to);

    const seen = getRepetitionCount(nextTurn, board);
    const repPenalty = seen >= 2 ? 350 : seen === 1 ? 45 : 0;

    // 3-ply alpha-beta minimax (depth = 2 remaining) with exact -1 tie-break margin
    const rawScore = alphaBetaFast(
      board,
      2,
      bestScore === -Infinity ? -Infinity : bestScore + repPenalty - 1,
      Infinity,
      nextTurn,
      turnSign,
      enemyOnly2,
      1
    );
    const score = rawScore - repPenalty;

    unapplyMoveCounts(myCorr, fr, to);
    pieces[sl] = fr;
    occ[to] = 0;
    occ[fr] = turnSign;

    if (score > bestScore) {
      bestScore = score;
      bestIdx[0] = i;
      bestCount = 1;
    } else if (score === bestScore) {
      bestIdx[bestCount++] = i;
    }
  }

  const pick = bestIdx[Math.floor(rng() * bestCount) % bestCount];
  return { slot: slots[pick], from: froms[pick], to: tos[pick] };
}

function toPublicMove(
  fromIdx: number,
  toIdx: number,
  occ: Int8Array,
  sideSign: 1 | -1
): Move {
  const from = IDX_TO_NODE_ID[fromIdx];
  const to = IDX_TO_NODE_ID[toIdx];
  let kind: MoveKind = 'straight';
  let jumpedOver: string | undefined;

  let isStraight = false;
  const sBase = fromIdx * 4;
  const sLen = STRAIGHT_COUNT[fromIdx];
  for (let k = 0; k < sLen; k++) {
    if (STRAIGHT_FLAT[sBase + k] === toIdx) {
      isStraight = true;
      break;
    }
  }

  if (isStraight) {
    kind = 'straight';
  } else if (CIRCLE_PREV_IDX[fromIdx] === toIdx || CIRCLE_NEXT_IDX[fromIdx] === toIdx) {
    kind = 'circle1';
  } else {
    kind = 'circle2';
    const midIdx =
      CIRCLE_PREV2_IDX[fromIdx] === toIdx
        ? CIRCLE_PREV_IDX[fromIdx]
        : CIRCLE_NEXT_IDX[fromIdx];
    if (occ[midIdx] === -sideSign) {
      jumpedOver = IDX_TO_NODE_ID[midIdx];
    }
  }

  return { from, to, kind, jumpedOver };
}

export function chooseBotMove(
  state: GameState,
  level: BotLevel,
  rng: () => number
): Move | null {
  if (state.winner !== null) return null;
  const perspSign: 1 | -1 = state.turn === 'boers' ? 1 : -1;
  const enemyOnly2 = state.circleJumpMode === 'enemyOnly2';
  const board = buildFastBoardFromStrings(state.british, state.boers);

  if (level === 'random') {
    const count = genMovesIntoBuffer(board, perspSign, enemyOnly2, 0);
    if (count === 0) return null;
    const pick = Math.floor(rng() * count);
    const idx = pick >= count ? count - 1 : pick;
    return toPublicMove(BUF_FROM[0][idx], BUF_TO[0][idx], board.occ, perspSign);
  }

  const chosen = chooseSlotMoveFast(board, perspSign, level, enemyOnly2, rng, (nextTurn, b) => {
    const nextSide = nextTurn === 1 ? 'boers' : 'british';
    const bStr = [
      IDX_TO_NODE_ID[b.british[0]],
      IDX_TO_NODE_ID[b.british[1]],
      IDX_TO_NODE_ID[b.british[2]],
      IDX_TO_NODE_ID[b.british[3]],
    ];
    const tStr = [
      IDX_TO_NODE_ID[b.boers[0]],
      IDX_TO_NODE_ID[b.boers[1]],
      IDX_TO_NODE_ID[b.boers[2]],
      IDX_TO_NODE_ID[b.boers[3]],
    ];
    const key = getPositionKey(nextSide, bStr, tStr);
    return state.positionCounts[key] ?? 0;
  });

  if (!chosen) return null;
  return toPublicMove(chosen.from, chosen.to, board.occ, perspSign);
}

export function playSingleGame(
  config: GameConfig,
  seed: number,
  index = 0
): GameRecord {
  const rng = mulberry32(seed);
  const board = createStartFastBoard();
  const enemyOnly2 = config.circleJumpMode === 'enemyOnly2';
  let turnSign: 1 | -1 = config.firstPlayer === 'boers' ? 1 : -1;
  let ply = 0;

  const posCounts = new Map<number, number>();
  posCounts.set(encodePositionKeyFast(turnSign, board.british, board.boers), 1);

  while (true) {
    const level = turnSign === 1 ? config.botBoers : config.botBritish;
    const chosen = chooseSlotMoveFast(
      board,
      turnSign,
      level,
      enemyOnly2,
      rng,
      (nextTurn, b) => posCounts.get(encodePositionKeyFast(nextTurn, b.british, b.boers)) ?? 0
    );

    if (!chosen) {
      return {
        index,
        seed,
        winner: turnSign === 1 ? 'british' : 'boers',
        winReason: 'no_moves',
        winningCorridorId: null,
        winningCorridorAnchor: null,
        moves: ply,
        firstPlayer: config.firstPlayer,
        circleJumpMode: config.circleJumpMode,
        botBoers: config.botBoers,
        botBritish: config.botBritish,
      };
    }

    const pieces = turnSign === 1 ? board.boers : board.british;
    const myCorr = turnSign === 1 ? board.boerCorr : board.britCorr;
    board.occ[chosen.from] = 0;
    board.occ[chosen.to] = turnSign;
    pieces[chosen.slot] = chosen.to;
    const won = applyMoveCounts(myCorr, chosen.from, chosen.to);
    ply++;

    // 1. Check corridor win
    if (won) {
      const winCorrIdx = findWinCorridorFromCounts(myCorr);
      return {
        index,
        seed,
        winner: turnSign === 1 ? 'boers' : 'british',
        winReason: 'corridor',
        winningCorridorId: CORRIDOR_IDS[winCorrIdx],
        winningCorridorAnchor: CORRIDOR_ANCHORS[winCorrIdx],
        moves: ply,
        firstPlayer: config.firstPlayer,
        circleJumpMode: config.circleJumpMode,
        botBoers: config.botBoers,
        botBritish: config.botBritish,
      };
    }

    const nextTurn = (turnSign === 1 ? -1 : 1) as 1 | -1;
    const key = encodePositionKeyFast(nextTurn, board.british, board.boers);
    const nextCount = (posCounts.get(key) ?? 0) + 1;
    posCounts.set(key, nextCount);

    // 2. Threefold repetition
    if (nextCount >= 3) {
      return {
        index,
        seed,
        winner: 'draw',
        winReason: 'threefold_repetition',
        winningCorridorId: null,
        winningCorridorAnchor: null,
        moves: ply,
        firstPlayer: config.firstPlayer,
        circleJumpMode: config.circleJumpMode,
        botBoers: config.botBoers,
        botBritish: config.botBritish,
      };
    }

    // 3. Check if next side has any legal move
    const nextMovesCount = genMovesIntoBuffer(board, nextTurn, enemyOnly2, 0);
    if (nextMovesCount === 0) {
      return {
        index,
        seed,
        winner: turnSign === 1 ? 'boers' : 'british',
        winReason: 'no_moves',
        winningCorridorId: null,
        winningCorridorAnchor: null,
        moves: ply,
        firstPlayer: config.firstPlayer,
        circleJumpMode: config.circleJumpMode,
        botBoers: config.botBoers,
        botBritish: config.botBritish,
      };
    }

    // 4. Max moves safeguard
    if (ply >= config.maxMoves) {
      return {
        index,
        seed,
        winner: 'draw',
        winReason: 'max_moves',
        winningCorridorId: null,
        winningCorridorAnchor: null,
        moves: ply,
        firstPlayer: config.firstPlayer,
        circleJumpMode: config.circleJumpMode,
        botBoers: config.botBoers,
        botBritish: config.botBritish,
      };
    }

    turnSign = nextTurn;
  }
}

export { pickRandom, otherSide };
