import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIRCLE_RADII,
  GRAPH_ADJACENCY,
  GRAPH_CHORDS,
  GRAPH_CORRIDORS,
  GRAPH_NODES,
  GRAPH_NODES_MAP,
  GRAPH_RINGS,
} from '../engine/graph';
import { gameSeed } from '../engine/prng';
import {
  applyMove,
  createInitialState,
  getLegalMoves,
  getLegalMovesForSide,
} from '../engine/rules';
import { playSingleGame } from '../engine/bots';
import { pairedDelta, wilson } from '../stats/statistics';

test('graph has exactly 48 vertices across 4 concentric circles', () => {
  assert.equal(GRAPH_NODES.length, 48);
  assert.equal(GRAPH_RINGS[0].length, 8);
  assert.equal(GRAPH_RINGS[1].length, 16);
  assert.equal(GRAPH_RINGS[2].length, 16);
  assert.equal(GRAPH_RINGS[3].length, 8);

  for (const node of GRAPH_NODES) {
    const r = Math.hypot(node.x, node.y);
    const expectedR = CIRCLE_RADII[node.circle];
    assert.ok(
      Math.abs(r - expectedR) < 1e-9,
      `Node ${node.id} radius ${r} != ${expectedR}`
    );
  }
});

test('every vertex has unique 1-step graph degree === 4 and 8 chords have 8 ordered nodes', () => {
  assert.equal(GRAPH_CHORDS.length, 8);
  for (const chord of GRAPH_CHORDS) {
    assert.equal(chord.nodes.length, 8);
  }

  for (const node of GRAPH_NODES) {
    const adj = GRAPH_ADJACENCY[node.id];
    assert.ok(adj, `Missing adjacency for ${node.id}`);
    assert.equal(
      adj.uniqueNeighbors.length,
      4,
      `Node ${node.id} has degree ${adj.uniqueNeighbors.length}: ${adj.uniqueNeighbors.join(',')}`
    );
    // Symmetric check
    for (const nbr of adj.uniqueNeighbors) {
      assert.ok(
        GRAPH_ADJACENCY[nbr].uniqueNeighbors.includes(node.id),
        `Asymmetric edge ${node.id} <-> ${nbr}`
      );
    }
  }
});

test('exactly 16 corridors of length 4, each containing 1 node from each of the 4 circles', () => {
  assert.equal(GRAPH_CORRIDORS.length, 16);
  const seenSignatures = new Set<string>();
  let outerCount = 0;
  let innerCount = 0;

  for (const corridor of GRAPH_CORRIDORS) {
    assert.equal(corridor.nodes.length, 4);
    const circles = corridor.nodes.map((id) => GRAPH_NODES_MAP.get(id)!.circle);
    assert.deepEqual([...circles].sort(), [0, 1, 2, 3]);
    const sig = [...corridor.nodes].sort().join(',');
    assert.equal(seenSignatures.has(sig), false, `Duplicate corridor ${sig}`);
    seenSignatures.add(sig);

    if (corridor.anchorKind === 'cardinal_outer') outerCount++;
    else innerCount++;
  }

  assert.equal(outerCount, 8);
  assert.equal(innerCount, 8);
});

test('circleJumpMode free2 vs enemyOnly2 and no-own-jump rules are enforced', () => {
  // Place British pieces at R0 and R1, Boers at R2; test R0 jumping clockwise
  const british = ['R0', 'R1', 'R4', 'R6'];
  const boers = ['R2', 'G0', 'G2', 'G4'];

  // From R0: clockwise 1-step R1 is occupied by own piece; 2-step R2 is occupied by enemy -> blocked
  // Counterclockwise 1-step R7 is empty; 2-step R6 is occupied by own piece -> blocked
  const movesFree = getLegalMovesForSide(british, boers, 'british', 'free2');
  const r0MovesFree = movesFree.filter((m) => m.from === 'R0').map((m) => m.to);
  assert.ok(r0MovesFree.includes('R7'));
  assert.ok(!r0MovesFree.includes('R2')); // R2 occupied by Boers
  assert.ok(!r0MovesFree.includes('R1')); // R1 occupied by own

  // Now put British at R0, Boers at R1, R2 empty
  const british2 = ['R0', 'R4', 'R5', 'R6'];
  const boers2 = ['R1', 'G0', 'G2', 'G4'];

  // Both free2 and enemyOnly2 allow R0 -> R2 (jumping over enemy R1)
  const mFree = getLegalMovesForSide(british2, boers2, 'british', 'free2').filter(
    (m) => m.from === 'R0'
  );
  const mEnemyOnly = getLegalMovesForSide(
    british2,
    boers2,
    'british',
    'enemyOnly2'
  ).filter((m) => m.from === 'R0');

  assert.ok(mFree.some((m) => m.to === 'R2' && m.kind === 'circle2'));
  assert.ok(mEnemyOnly.some((m) => m.to === 'R2' && m.kind === 'circle2'));

  // Counterclockwise: R7 is empty, R6 is own -> R0->R6 blocked; test R7->R5 empty:
  // Put R0 alone on top, R7 empty, R6 empty -> free2 allows R0->R6, enemyOnly2 does NOT
  const british3 = ['R0', 'R3', 'R4', 'R5'];
  const boers3 = ['G0', 'G2', 'G4', 'G6'];
  const mFree3 = getLegalMovesForSide(british3, boers3, 'british', 'free2').filter(
    (m) => m.from === 'R0'
  );
  const mEnemyOnly3 = getLegalMovesForSide(
    british3,
    boers3,
    'british',
    'enemyOnly2'
  ).filter((m) => m.from === 'R0');

  assert.ok(mFree3.some((m) => m.to === 'R6' && m.kind === 'circle2'));
  assert.ok(!mEnemyOnly3.some((m) => m.to === 'R6'));
});

test('threefold repetition triggers draw with threefold_repetition reason', () => {
  let state = createInitialState({ firstPlayer: 'boers', circleJumpMode: 'free2' });
  const boerMoveForward = getLegalMoves(state).find((m) => m.from === 'G0' && m.to === 'G1')!;
  const boerMoveBack = { from: 'G1', to: 'G0', kind: 'circle1' as const };
  const britMoveForward = { from: 'R0', to: 'R1', kind: 'circle1' as const };
  const britMoveBack = { from: 'R1', to: 'R0', kind: 'circle1' as const };

  // Cycle 1 -> returns to initial pos (count = 2)
  state = applyMove(state, boerMoveForward);
  state = applyMove(state, britMoveForward);
  state = applyMove(state, boerMoveBack);
  state = applyMove(state, britMoveBack);
  assert.equal(state.winner, null);

  // Cycle 2 -> returns to initial pos (count = 3 -> threefold draw)
  state = applyMove(state, boerMoveForward);
  state = applyMove(state, britMoveForward);
  state = applyMove(state, boerMoveBack);
  state = applyMove(state, britMoveBack);
  assert.equal(state.winner, 'draw');
  assert.equal(state.winReason, 'threefold_repetition');
});

test('exact seed determinism for playSingleGame', () => {
  const cfg = {
    firstPlayer: 'boers' as const,
    circleJumpMode: 'free2' as const,
    maxMoves: 200,
    botBoers: 'tactical' as const,
    botBritish: 'greedy' as const,
  };
  const s = gameSeed(1900, 7);
  const run1 = playSingleGame(cfg, s, 7);
  const run2 = playSingleGame(cfg, s, 7);
  assert.deepEqual(run1, run2);
});

test('wilson(k, n) and pairedDelta match exact statistical formulas', () => {
  const w50 = wilson(50, 100);
  assert.ok(Math.abs(w50.p - 0.5) < 1e-12);
  // Standard Wilson 95% CI for 50/100: (0.5 + 1.96^2/200 ± 1.96*sqrt(0.25/100 + 1.96^2/40000))/(1 + 1.96^2/100)
  const z = 1.96;
  const z2 = z * z;
  const expectedHalf =
    (z * Math.sqrt(0.25 / 100 + z2 / 40000)) / (1 + z2 / 100);
  assert.ok(Math.abs(w50.low - (0.5 - expectedHalf)) < 1e-12);
  assert.ok(Math.abs(w50.high - (0.5 + expectedHalf)) < 1e-12);

  const wZero = wilson(0, 0);
  assert.equal(wZero.low, 0);
  assert.equal(wZero.high, 1);

  // Paired delta test
  const a = [1, 1, 0.5, 1];
  const b = [0, 0.5, 0.5, 0];
  // diffs = [1, 0.5, 0, 1], mean = 0.625
  const pd = pairedDelta(a, b);
  assert.equal(pd.n, 4);
  assert.ok(Math.abs(pd.delta - 0.625) < 1e-12);
  const diffs = [1, 0.5, 0, 1];
  const ss = diffs.reduce((acc, d) => acc + (d - 0.625) ** 2, 0);
  const expectedSd = Math.sqrt(ss / 3);
  const expectedSe = expectedSd / 2;
  assert.ok(Math.abs(pd.sd - expectedSd) < 1e-12);
  assert.ok(Math.abs(pd.ciLow - (0.625 - 1.96 * expectedSe)) < 1e-12);
  assert.ok(Math.abs(pd.ciHigh - (0.625 + 1.96 * expectedSe)) < 1e-12);
  assert.equal(pd.significant, true);
});

test('200-game simulation batch runs cleanly without errors', () => {
  const cfg = {
    firstPlayer: 'boers' as const,
    circleJumpMode: 'free2' as const,
    maxMoves: 200,
    botBoers: 'greedy' as const,
    botBritish: 'random' as const,
  };
  let boers = 0;
  let british = 0;
  let draws = 0;
  for (let i = 0; i < 200; i++) {
    const rec = playSingleGame(cfg, gameSeed(1900, i), i);
    assert.ok(rec.moves > 0 && rec.moves <= 200);
    if (rec.winner === 'boers') boers++;
    else if (rec.winner === 'british') british++;
    else draws++;
  }
  assert.equal(boers + british + draws, 200);
  assert.ok(boers > british, `Expected greedy Boers (${boers}) > random British (${british})`);
});

test('3-ply Tactical bot is symmetric vs Random (0 losses, <3% draws) and Exp II paired arms differ properly', () => {
  const cfgTacVsRnd = {
    firstPlayer: 'boers' as const,
    circleJumpMode: 'free2' as const,
    maxMoves: 200,
    botBoers: 'tactical' as const,
    botBritish: 'random' as const,
  };
  const cfgRndVsTac = {
    ...cfgTacVsRnd,
    botBoers: 'random' as const,
    botBritish: 'tactical' as const,
  };

  let tacBoerLosses = 0;
  let tacBoerDraws = 0;
  let tacBritLosses = 0;
  let tacBritDraws = 0;

  for (let i = 0; i < 150; i++) {
    const r1 = playSingleGame(cfgTacVsRnd, gameSeed(1900, i), i);
    if (r1.winner === 'british') tacBoerLosses++;
    else if (r1.winner === 'draw') tacBoerDraws++;

    const r2 = playSingleGame(cfgRndVsTac, gameSeed(1900, i), i);
    if (r2.winner === 'boers') tacBritLosses++;
    else if (r2.winner === 'draw') tacBritDraws++;
  }

  assert.equal(tacBoerLosses, 0, `Tactical(Boers) lost ${tacBoerLosses} games to Random`);
  assert.equal(tacBritLosses, 0, `Tactical(British) lost ${tacBritLosses} games to Random`);
  assert.ok(tacBoerDraws <= 4, `Tactical(Boers) vs Random draws=${tacBoerDraws}/150`);
  assert.ok(tacBritDraws <= 4, `Random vs Tactical(British) draws=${tacBritDraws}/150`);

  const cfgA = {
    firstPlayer: 'boers' as const,
    circleJumpMode: 'free2' as const,
    maxMoves: 200,
    botBoers: 'tactical' as const,
    botBritish: 'tactical' as const,
  };
  const cfgB = {
    ...cfgA,
    firstPlayer: 'british' as const,
  };

  const t0 = performance.now();
  let winsA = 0;
  let winsB = 0;
  for (let i = 0; i < 200; i++) {
    const rec = playSingleGame(cfgA, gameSeed(1900, i), i);
    if (rec.winner === 'boers') winsA++;
    else if (rec.winner === 'british') winsB++;
  }
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 8000, `200 3-ply Tactical vs Tactical games took ${elapsed.toFixed(1)}ms (> 8000ms)`);
  assert.ok(winsA + winsB > 0);

  // Verify Exp II Arm A (boers first) vs Arm B (british first) record honest firstPlayer tags
  const gA = playSingleGame(cfgA, gameSeed(1900, 0), 0);
  const gB = playSingleGame(cfgB, gameSeed(1900, 0), 0);
  assert.equal(gA.firstPlayer, 'boers');
  assert.equal(gB.firstPlayer, 'british');
});

