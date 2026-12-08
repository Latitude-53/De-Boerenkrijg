export type CircleIndex = 0 | 1 | 2 | 3;

export interface GraphNode {
  id: string;
  circle: CircleIndex;
  indexOnCircle: number;
  angleDeg: number;
  angleRad: number;
  x: number;
  y: number;
  label?: string;
  isCardinal: boolean;
  startSide?: 'british' | 'boers';
}

export interface Chord {
  id: string;
  index: number;
  nodes: readonly [string, string, string, string, string, string, string, string];
}

export type CorridorAnchorKind = 'cardinal_outer' | 'cardinal_inner';

export interface Corridor {
  id: string;
  chordIndex: number;
  side: 'A' | 'B';
  nodes: readonly [string, string, string, string];
  anchorKind: CorridorAnchorKind;
  anchorLabel: string;
  label: string;
}

export interface NodeAdjacency {
  straightNeighbors: string[];
  circlePrev: string;
  circleNext: string;
  circlePrev2: string;
  circleNext2: string;
  uniqueNeighbors: string[];
}

export const CIRCLE_RADII: Record<CircleIndex, number> = {
  0: 1.0,
  1: 0.78,
  2: 0.58,
  3: Math.SQRT2 - 1,
};

export const CIRCLE_NAMES: Record<CircleIndex, { ru: string; nl: string; color: string }> = {
  0: { ru: 'Внешний красный (R0 = 1.00)', nl: 'Rood', color: '#B91C1C' },
  1: { ru: 'Синий (R1 = 0.78)', nl: 'Blauw', color: '#1D4ED8' },
  2: { ru: 'Оранжевый (R2 = 0.58)', nl: 'Oranje', color: '#D97706' },
  3: { ru: 'Внутренний зелёный (R3 = √2 − 1)', nl: 'Groen', color: '#15803D' },
};

const RED_LABELS: Record<number, string> = {
  0: 'C',
  2: 'B',
  4: 'A',
  6: 'D',
};

const GREEN_LABELS: Record<number, string> = {
  0: '3',
  2: '2',
  4: '1',
  6: '4',
};

function polarToCartesian(radius: number, angleDeg: number): { x: number; y: number; angleRad: number } {
  const angleRad = (angleDeg * Math.PI) / 180;
  // Clockwise from 12 o'clock (0 deg = (0, -radius), 90 deg = (radius, 0))
  return {
    x: radius * Math.sin(angleRad),
    y: -radius * Math.cos(angleRad),
    angleRad,
  };
}

function cartesianToClockwiseDeg(x: number, y: number): number {
  const rad = Math.atan2(x, -y);
  let deg = (rad * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return deg;
}

/**
 * Analytically compute the two intersections of segment P0 -> P1 with circle of radius R.
 * Returns parameters t1 < t2 along P(t) = P0 + t*(P1 - P0) in [0, 1].
 */
function intersectSegmentWithCircle(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number
): [
  { t: number; x: number; y: number; angleDeg: number },
  { t: number; x: number; y: number; angleDeg: number }
] {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const a = dx * dx + dy * dy;
  const b = 2 * (x0 * dx + y0 * dy);
  const c = x0 * x0 + y0 * y0 - r * r;
  const disc = b * b - 4 * a * c;
  if (disc <= 0) {
    throw new Error(`Segment does not intersect circle r=${r} in two points`);
  }
  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) / (2 * a);
  const t2 = (-b + sqrtDisc) / (2 * a);
  const p1x = x0 + t1 * dx;
  const p1y = y0 + t1 * dy;
  const p2x = x0 + t2 * dx;
  const p2y = y0 + t2 * dy;
  return [
    { t: t1, x: p1x, y: p1y, angleDeg: cartesianToClockwiseDeg(p1x, p1y) },
    { t: t2, x: p2x, y: p2y, angleDeg: cartesianToClockwiseDeg(p2x, p2y) },
  ];
}

function buildGraph() {
  const nodesMap = new Map<string, GraphNode>();

  // 1. Circle 0 (Red, 8 nodes) & Circle 3 (Green, 8 nodes)
  for (let k = 0; k < 8; k++) {
    const angleDeg = k * 45;
    const redPos = polarToCartesian(CIRCLE_RADII[0], angleDeg);
    const redLabel = RED_LABELS[k];
    nodesMap.set(`R${k}`, {
      id: `R${k}`,
      circle: 0,
      indexOnCircle: k,
      angleDeg,
      angleRad: redPos.angleRad,
      x: redPos.x,
      y: redPos.y,
      label: redLabel,
      isCardinal: k % 2 === 0,
      startSide: redLabel ? 'british' : undefined,
    });

    const greenPos = polarToCartesian(CIRCLE_RADII[3], angleDeg);
    const greenLabel = GREEN_LABELS[k];
    nodesMap.set(`G${k}`, {
      id: `G${k}`,
      circle: 3,
      indexOnCircle: k,
      angleDeg,
      angleRad: greenPos.angleRad,
      x: greenPos.x,
      y: greenPos.y,
      label: greenLabel,
      isCardinal: k % 2 === 0,
      startSide: greenLabel ? 'boers' : undefined,
    });
  }

  // 2. 8 chords L_0..L_7 and analytical intersections with R1=0.78 and R2=0.58
  const chords: Chord[] = [];
  const blueNodesRaw: GraphNode[] = [];
  const orangeNodesRaw: GraphNode[] = [];

  for (let k = 0; k < 8; k++) {
    const startId = `R${k}`;
    const endId = `R${(k + 3) % 8}`;
    const startNode = nodesMap.get(startId)!;
    const endNode = nodesMap.get(endId)!;

    const [bA, bB] = intersectSegmentWithCircle(
      startNode.x,
      startNode.y,
      endNode.x,
      endNode.y,
      CIRCLE_RADII[1]
    );
    const [oA, oB] = intersectSegmentWithCircle(
      startNode.x,
      startNode.y,
      endNode.x,
      endNode.y,
      CIRCLE_RADII[2]
    );

    const bAId = `B${k}a`;
    const bBId = `B${k}b`;
    const oAId = `O${k}a`;
    const oBId = `O${k}b`;

    const nodeBA: GraphNode = {
      id: bAId,
      circle: 1,
      indexOnCircle: -1,
      angleDeg: bA.angleDeg,
      angleRad: (bA.angleDeg * Math.PI) / 180,
      x: bA.x,
      y: bA.y,
      isCardinal: false,
    };
    const nodeBB: GraphNode = {
      id: bBId,
      circle: 1,
      indexOnCircle: -1,
      angleDeg: bB.angleDeg,
      angleRad: (bB.angleDeg * Math.PI) / 180,
      x: bB.x,
      y: bB.y,
      isCardinal: false,
    };
    const nodeOA: GraphNode = {
      id: oAId,
      circle: 2,
      indexOnCircle: -1,
      angleDeg: oA.angleDeg,
      angleRad: (oA.angleDeg * Math.PI) / 180,
      x: oA.x,
      y: oA.y,
      isCardinal: false,
    };
    const nodeOB: GraphNode = {
      id: oBId,
      circle: 2,
      indexOnCircle: -1,
      angleDeg: oB.angleDeg,
      angleRad: (oB.angleDeg * Math.PI) / 180,
      x: oB.x,
      y: oB.y,
      isCardinal: false,
    };

    blueNodesRaw.push(nodeBA, nodeBB);
    orangeNodesRaw.push(nodeOA, nodeOB);
    nodesMap.set(bAId, nodeBA);
    nodesMap.set(bBId, nodeBB);
    nodesMap.set(oAId, nodeOA);
    nodesMap.set(oBId, nodeOB);

    const g1Id = `G${(k + 1) % 8}`;
    const g2Id = `G${(k + 2) % 8}`;

    chords.push({
      id: `L${k}`,
      index: k,
      nodes: [startId, bAId, oAId, g1Id, g2Id, oBId, bBId, endId],
    });
  }

  // 3. Sort each circle's vertices clockwise from 0 deg
  const ring0 = Array.from({ length: 8 }, (_, k) => `R${k}`);
  const ring3 = Array.from({ length: 8 }, (_, k) => `G${k}`);

  blueNodesRaw.sort((a, b) => a.angleDeg - b.angleDeg);
  blueNodesRaw.forEach((n, idx) => {
    n.indexOnCircle = idx;
  });
  const ring1 = blueNodesRaw.map((n) => n.id);

  orangeNodesRaw.sort((a, b) => a.angleDeg - b.angleDeg);
  orangeNodesRaw.forEach((n, idx) => {
    n.indexOnCircle = idx;
  });
  const ring2 = orangeNodesRaw.map((n) => n.id);

  const rings: Record<CircleIndex, readonly string[]> = {
    0: ring0,
    1: ring1,
    2: ring2,
    3: ring3,
  };

  // 4. Build adjacency
  const straightMap = new Map<string, Set<string>>();
  for (const id of nodesMap.keys()) {
    straightMap.set(id, new Set<string>());
  }
  for (const chord of chords) {
    for (let i = 0; i < chord.nodes.length - 1; i++) {
      const u = chord.nodes[i];
      const v = chord.nodes[i + 1];
      straightMap.get(u)!.add(v);
      straightMap.get(v)!.add(u);
    }
  }

  const adjacency: Record<string, NodeAdjacency> = {};
  for (const [id, node] of nodesMap.entries()) {
    const ring = rings[node.circle];
    const len = ring.length;
    const idx = node.indexOnCircle;
    const circlePrev = ring[(idx - 1 + len) % len];
    const circleNext = ring[(idx + 1) % len];
    const circlePrev2 = ring[(idx - 2 + len) % len];
    const circleNext2 = ring[(idx + 2) % len];
    const straightNeighbors = Array.from(straightMap.get(id)!);
    const uniqueSet = new Set<string>([...straightNeighbors, circlePrev, circleNext]);

    adjacency[id] = {
      straightNeighbors,
      circlePrev,
      circleNext,
      circlePrev2,
      circleNext2,
      uniqueNeighbors: Array.from(uniqueSet),
    };
  }

  // 5. Build the 16 radial corridors ("4 Копья")
  const corridors: Corridor[] = [];
  for (const chord of chords) {
    const [rStart, bA, oA, g1, g2, oB, bB, rEnd] = chord.nodes;
    const rStartNode = nodesMap.get(rStart)!;
    const g1Node = nodesMap.get(g1)!;
    const rEndNode = nodesMap.get(rEnd)!;
    const g2Node = nodesMap.get(g2)!;

    const anchorKindA: CorridorAnchorKind = rStartNode.isCardinal ? 'cardinal_outer' : 'cardinal_inner';
    const anchorLabelA = rStartNode.label
      ? `${rStartNode.label} (${rStart}→${g1})`
      : `${g1Node.label} (${rStart}→${g1})`;
    corridors.push({
      id: `C${chord.index}A`,
      chordIndex: chord.index,
      side: 'A',
      nodes: [rStart, bA, oA, g1],
      anchorKind: anchorKindA,
      anchorLabel: rStartNode.label ?? g1Node.label ?? rStart,
      label: anchorLabelA,
    });

    const anchorKindB: CorridorAnchorKind = rEndNode.isCardinal ? 'cardinal_outer' : 'cardinal_inner';
    const anchorLabelB = rEndNode.label
      ? `${rEndNode.label} (${rEnd}→${g2})`
      : `${g2Node.label} (${rEnd}→${g2})`;
    corridors.push({
      id: `C${chord.index}B`,
      chordIndex: chord.index,
      side: 'B',
      nodes: [rEnd, bB, oB, g2],
      anchorKind: anchorKindB,
      anchorLabel: rEndNode.label ?? g2Node.label ?? rEnd,
      label: anchorLabelB,
    });
  }

  const allNodes = Array.from(nodesMap.values());

  return {
    nodesMap,
    allNodes,
    chords,
    rings,
    adjacency,
    corridors,
  };
}

const BUILT = buildGraph();

export const GRAPH_NODES_MAP: ReadonlyMap<string, GraphNode> = BUILT.nodesMap;
export const GRAPH_NODES: readonly GraphNode[] = BUILT.allNodes;
export const GRAPH_CHORDS: readonly Chord[] = BUILT.chords;
export const GRAPH_RINGS: Readonly<Record<CircleIndex, readonly string[]>> = BUILT.rings;
export const GRAPH_ADJACENCY: Readonly<Record<string, NodeAdjacency>> = BUILT.adjacency;
export const GRAPH_CORRIDORS: readonly Corridor[] = BUILT.corridors;

export const BRITISH_START_NODES: readonly string[] = ['R4', 'R2', 'R0', 'R6']; // A, B, C, D
export const BOERS_START_NODES: readonly string[] = ['G4', 'G2', 'G0', 'G6']; // 1, 2, 3, 4

export function formatNodeShort(nodeId: string): string {
  const node = GRAPH_NODES_MAP.get(nodeId);
  if (!node) return nodeId;
  return node.label ? `${node.label}[${node.id}]` : node.id;
}
