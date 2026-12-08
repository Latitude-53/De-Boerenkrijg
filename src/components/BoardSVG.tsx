import React, { useMemo, useState } from 'react';
import {
  CIRCLE_NAMES,
  CIRCLE_RADII,
  Corridor,
  GRAPH_CHORDS,
  GRAPH_CORRIDORS,
  GRAPH_NODES,
  GRAPH_NODES_MAP,
  GraphNode,
} from '../engine/graph';
import { Move, Side } from '../engine/rules';
import { assetUrl, T_PLAY, useI18n } from '../i18n';

export type BoardEdition = 'clean' | 'historical';

interface BoardSVGProps {
  british: readonly string[];
  boers: readonly string[];
  turn: Side;
  winner: Side | 'draw' | null;
  winningCorridor: Corridor | null;
  selectedNodeId: string | null;
  legalMovesForSelected: readonly Move[];
  lastMove: Move | null;
  lastMoveSeq: number;
  showNodeIds: boolean;
  showThreats: boolean;
  boardEdition: BoardEdition;
  interactive: boolean;
  compactCompare?: boolean;
  onNodeClick: (nodeId: string) => void;
}

const S = 100; // Scale mathematical unit disk [-1, 1] -> [-100, 100]

function buildTrajectoryPath(fromNode: GraphNode, toNode: GraphNode, kind: Move['kind']): string {
  const x1 = fromNode.x * S;
  const y1 = fromNode.y * S;
  const x2 = toNode.x * S;
  const y2 = toNode.y * S;

  if (kind === 'straight') {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }

  // Shortest clockwise/counterclockwise arc along the circle radius
  const r = CIRCLE_RADII[fromNode.circle] * S;
  let dAngle = toNode.angleDeg - fromNode.angleDeg;
  if (dAngle > 180) dAngle -= 360;
  if (dAngle < -180) dAngle += 360;
  const sweepFlag = dAngle >= 0 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 0 ${sweepFlag} ${x2} ${y2}`;
}

function describeMoveHoverHint(
  move: Move,
  turn: Side,
  british: readonly string[],
  boers: readonly string[],
  t: (typeof T_PLAY)['ru']
): string {
  const fromNode = GRAPH_NODES_MAP.get(move.from);
  const circleIdx = fromNode?.circle ?? 3;
  const circleShort = t.circleShort[circleIdx] ?? t.circleShort[3];

  let baseDesc = t.hintStraight;
  if (move.kind === 'circle1') {
    baseDesc = t.hintCircle1(circleShort);
  } else if (move.kind === 'circle2') {
    baseDesc = move.jumpedOver
      ? t.hintCircle2Jump(circleShort)
      : t.hintCircle2Free(circleShort);
  }

  // Hypothetical board after move to inspect tactical consequence
  const myNext = (turn === 'boers' ? boers : british).map((id) =>
    id === move.from ? move.to : id
  );
  const oppCurrent = turn === 'boers' ? british : boers;

  let winsCorridor: Corridor | null = null;
  let builds3Corridor: Corridor | null = null;
  let blocksThreat = false;

  for (const c of GRAPH_CORRIDORS) {
    let myCnt = 0;
    let oppCnt = 0;
    let oppBeforeCnt = 0;
    let myBeforeCnt = 0;
    const myBefore = turn === 'boers' ? boers : british;

    for (const nid of c.nodes) {
      if (myNext.includes(nid)) myCnt++;
      if (oppCurrent.includes(nid)) {
        oppCnt++;
        oppBeforeCnt++;
      }
      if (myBefore.includes(nid)) myBeforeCnt++;
    }

    if (myCnt === 4) {
      winsCorridor = c;
      break;
    }
    if (oppCnt === 0 && myCnt === 3 && myBeforeCnt < 3 && !builds3Corridor) {
      builds3Corridor = c;
    }
    if (oppBeforeCnt === 3 && myBeforeCnt === 0 && c.nodes.includes(move.to)) {
      blocksThreat = true;
    }
  }

  if (winsCorridor) {
    return `${baseDesc} · ${t.hintWins(winsCorridor.label)}`;
  }
  if (builds3Corridor) {
    return `${baseDesc} · ${t.hintBuilds3(builds3Corridor.label)}`;
  }
  if (blocksThreat) {
    return `${baseDesc} · ${t.hintBlocks}`;
  }
  return baseDesc;
}

export const BoardSVG: React.FC<BoardSVGProps> = ({
  british,
  boers,
  turn,
  winner,
  winningCorridor,
  selectedNodeId,
  legalMovesForSelected,
  lastMove,
  lastMoveSeq,
  showNodeIds,
  showThreats,
  boardEdition,
  interactive,
  compactCompare = false,
  onNodeClick,
}) => {
  const { lang } = useI18n();
  const t = T_PLAY[lang];
  const [hoveredDestId, setHoveredDestId] = useState<string | null>(null);

  const legalDestMap = useMemo(() => {
    const m = new Map<string, Move>();
    for (const mv of legalMovesForSelected) m.set(mv.to, mv);
    return m;
  }, [legalMovesForSelected]);

  const hoveredMove = hoveredDestId ? legalDestMap.get(hoveredDestId) ?? null : null;

  const hoverHintText = useMemo(() => {
    if (!hoveredMove) {
      if (selectedNodeId) {
        const sNode = GRAPH_NODES_MAP.get(selectedNodeId);
        return t.hintSelected(sNode?.label ? `${sNode.label} (${sNode.id})` : selectedNodeId);
      }
      return t.hintDefault;
    }
    return describeMoveHoverHint(hoveredMove, turn, british, boers, t);
  }, [hoveredMove, selectedNodeId, turn, british, boers, t]);

  // Detect active 3-of-4 threats on enemy-free corridors
  const threatCorridors = useMemo(() => {
    if (!showThreats || winner !== null) return [];
    const list: Array<{ corridor: Corridor; side: Side; emptyNodeId: string }> = [];
    for (const c of GRAPH_CORRIDORS) {
      let boerCnt = 0;
      let britCnt = 0;
      let emptyId = '';
      for (const nid of c.nodes) {
        if (boers.includes(nid)) boerCnt++;
        else if (british.includes(nid)) britCnt++;
        else emptyId = nid;
      }
      if (boerCnt === 3 && britCnt === 0) {
        list.push({ corridor: c, side: 'boers', emptyNodeId: emptyId });
      } else if (britCnt === 3 && boerCnt === 0) {
        list.push({ corridor: c, side: 'british', emptyNodeId: emptyId });
      }
    }
    return list;
  }, [showThreats, winner, boers, british]);

  const winningNodes = useMemo(
    () => new Set<string>(winningCorridor?.nodes ?? []),
    [winningCorridor]
  );

  const isHistorical = boardEdition === 'historical';

  return (
    <div
      className="relative w-full mx-auto select-none space-y-1"
      style={{
        maxWidth: compactCompare
          ? '100%'
          : isHistorical
          ? 'clamp(260px, calc((100vh - 360px) * 0.90), 560px)'
          : 'clamp(260px, calc((100vh - 360px) * 0.97), 560px)',
      }}
    >
      <svg
        viewBox={isHistorical ? '-122 -141 244 269' : '-122 -122 244 244'}
        className="w-full h-auto block"
        role="img"
        aria-label={t.boardAria}
        data-testid="boerenkrijg-board"
        data-edition={boardEdition}
      >
        <defs>
          <radialGradient id="coin-boers-grad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#267D47" />
            <stop offset="65%" stopColor="#14532D" />
            <stop offset="100%" stopColor="#0C351C" />
          </radialGradient>
          <radialGradient id="coin-british-grad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#CC2B2B" />
            <stop offset="65%" stopColor="#991B1B" />
            <stop offset="100%" stopColor="#601010" />
          </radialGradient>
          <filter id="coin-drop-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="1.3" stdDeviation="1.1" floodColor="#1C1917" floodOpacity="0.38" />
          </filter>

          {/* Lift aged cream lithograph paper highlights to pure white so multiply blending leaves zero rectangular box */}
          <filter id="clean-litho-paper" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="1.16 0 0 0 -0.02  0 1.18 0 0 -0.02  0 0 1.32 0 -0.02  0 0 0 1 0"
            />
          </filter>

          {/* Historical artwork clips & masks (isolating archival engravings from scan rings) */}
          <clipPath id="kruger-medallion-clip">
            <circle cx={0} cy={0} r={20.5} />
          </clipPath>

          <mask id="ribbon-archival-mask">
            <rect x={-120} y={-141} width={240} height={87} fill="white" />
            {/* Punch out the mathematical circle interior and shifted scan arcs so zero red/blue scan lines leak */}
            <circle cx={0} cy={0} r={100.8} fill="black" />
            <circle cx={0} cy={-5} r={100.2} fill="black" />
          </mask>

          <radialGradient id="vignette-feather" cx="50%" cy="50%" r="50%">
            <stop offset="70%" stopColor="white" stopOpacity="1" />
            <stop offset="94%" stopColor="white" stopOpacity="0.65" />
            <stop offset="100%" stopColor="black" stopOpacity="0" />
          </radialGradient>

          <mask id="boer-portrait-mask">
            <ellipse cx={-97} cy={92} rx={20} ry={20} fill="url(#vignette-feather)" />
            <circle cx={0} cy={0} r={102.2} fill="black" />
            {/* Punch out the shifted scan's own red outer circle (x shifted -16, y +4) */}
            <circle cx={-16} cy={4} r={104.5} fill="black" />
          </mask>

          <mask id="british-portrait-mask">
            <ellipse cx={96} cy={92} rx={21} ry={20} fill="url(#vignette-feather)" />
            <circle cx={0} cy={0} r={102.2} fill="black" />
            <circle cx={11} cy={4} r={104.5} fill="black" />
          </mask>
        </defs>

        {/* Outer archival plate: authentic 1900 lithographed sheet in Historical mode */}
        {isHistorical ? (
          <g pointerEvents="none">
            <rect
              x={-120}
              y={-139}
              width={240}
              height={265}
              rx={1.5}
              fill="#F1E9D2"
              stroke="#C9BFA9"
              strokeWidth={1.1}
            />
            <rect
              x={-117.5}
              y={-136.5}
              width={235}
              height={260}
              fill="none"
              stroke="#DDD2B8"
              strokeWidth={0.5}
            />

            {/* Top 1900 Dutch Tricolor Ribbon & Olive Cartouche (masked Rijksmuseum crop) */}
            <g mask="url(#ribbon-archival-mask)" data-testid="historical-ribbon">
              <image
                href={assetUrl('assets/aistudio/image_78ffa2c9.png')}
                x={-106}
                y={-137}
                width={212}
                height={77.5}
                preserveAspectRatio="xMidYMid meet"
                filter="url(#clean-litho-paper)"
                style={{ mixBlendMode: 'multiply' }}
              />
            </g>

            {/* Bottom-left Boer Commander Portrait (masked & feathered Rijksmuseum crop) */}
            <g mask="url(#boer-portrait-mask)" data-testid="historical-boer-portrait">
              <image
                href={assetUrl('assets/aistudio/image_3d00e2cf.png')}
                x={-116.5}
                y={60}
                width={206}
                height={53.4}
                preserveAspectRatio="xMidYMid meet"
                filter="url(#clean-litho-paper)"
                style={{ mixBlendMode: 'multiply' }}
              />
            </g>

            {/* Bottom-right British Statesman at Desk (masked & feathered Rijksmuseum crop) */}
            <g mask="url(#british-portrait-mask)" data-testid="historical-british-portrait">
              <image
                href={assetUrl('assets/aistudio/image_3d00e2cf.png')}
                x={-89.5}
                y={60}
                width={206}
                height={53.4}
                preserveAspectRatio="xMidYMid meet"
                filter="url(#clean-litho-paper)"
                style={{ mixBlendMode: 'multiply' }}
              />
            </g>

            {/* Bottom 1900 Publisher Colophon */}
            <text
              x={-108}
              y={119.5}
              textAnchor="start"
              fontSize={3.3}
              fontFamily="Source Serif 4, Georgia, serif"
              fill="#57534E"
            >
              Gedeponeerd.
            </text>
            <text
              x={0}
              y={119.5}
              textAnchor="middle"
              fontSize={3.5}
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontWeight="700"
              letterSpacing="0.3"
              fill="#44403C"
            >
              UITGAVE VAN J. J. GREWER · AMSTERDAM 1900
            </text>
            <text
              x={108}
              y={119.5}
              textAnchor="end"
              fontSize={3.3}
              fontFamily="Source Serif 4, Georgia, serif"
              fill="#57534E"
            >
              Gedeponeerd.
            </text>
          </g>
        ) : (
          <circle
            cx={0}
            cy={0}
            r={119}
            fill="#F8F3E6"
            stroke="#D6CEBE"
            strokeWidth={1.2}
          />
        )}

        {!isHistorical && (
          <circle
            cx={0}
            cy={0}
            r={114}
            fill="none"
            stroke="#E5DEC9"
            strokeWidth={0.4}
          />
        )}

        {/* 4 Concentric Circles */}
        <circle
          cx={0}
          cy={0}
          r={CIRCLE_RADII[0] * S}
          fill="none"
          stroke="#B91C1C"
          strokeWidth={2.4}
        />
        <circle
          cx={0}
          cy={0}
          r={CIRCLE_RADII[1] * S}
          fill="none"
          stroke="#1E3A8A"
          strokeWidth={2.2}
        />
        <circle
          cx={0}
          cy={0}
          r={CIRCLE_RADII[2] * S}
          fill="none"
          stroke="#D97706"
          strokeWidth={2.2}
        />
        <circle
          cx={0}
          cy={0}
          r={CIRCLE_RADII[3] * S}
          fill="none"
          stroke="#15803D"
          strokeWidth={2.0}
        />

        {/* 8 Straight Chords L0..L7 */}
        {GRAPH_CHORDS.map((chord) => {
          const p0 = GRAPH_NODES_MAP.get(chord.nodes[0])!;
          const p1 = GRAPH_NODES_MAP.get(chord.nodes[7])!;
          return (
            <line
              key={chord.id}
              x1={p0.x * S}
              y1={p0.y * S}
              x2={p1.x * S}
              y2={p1.y * S}
              stroke="#2D4A22"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          );
        })}

        {/* Threat Corridors (3 of 4 on enemy-free Kopje) */}
        {threatCorridors.map((t) => {
          const n0 = GRAPH_NODES_MAP.get(t.corridor.nodes[0])!;
          const n3 = GRAPH_NODES_MAP.get(t.corridor.nodes[3])!;
          const emptyN = GRAPH_NODES_MAP.get(t.emptyNodeId)!;
          const color = t.side === 'boers' ? '#14532D' : '#991B1B';
          return (
            <g key={`threat-${t.corridor.id}-${t.side}`} pointerEvents="none">
              <line
                x1={n0.x * S}
                y1={n0.y * S}
                x2={n3.x * S}
                y2={n3.y * S}
                stroke={color}
                strokeWidth={5.2}
                strokeLinecap="round"
                className="animate-threat-pulse"
              />
              <circle
                cx={emptyN.x * S}
                cy={emptyN.y * S}
                r={6.4}
                fill="none"
                stroke={color}
                strokeWidth={1.3}
                strokeDasharray="1.8 1.2"
              />
            </g>
          );
        })}

        {/* Winning Corridor Highlight */}
        {winningCorridor && (() => {
          const n0 = GRAPH_NODES_MAP.get(winningCorridor.nodes[0])!;
          const n3 = GRAPH_NODES_MAP.get(winningCorridor.nodes[3])!;
          const winStroke = winner === 'boers' ? '#14532D' : '#991B1B';
          return (
            <line
              x1={n0.x * S}
              y1={n0.y * S}
              x2={n3.x * S}
              y2={n3.y * S}
              stroke={winStroke}
              strokeWidth={6.0}
              strokeOpacity={0.38}
              strokeLinecap="round"
            />
          );
        })()}

        {/* Last Move Vector Trail (Curved Arc for Circle Moves) */}
        {lastMove && (() => {
          const fromN = GRAPH_NODES_MAP.get(lastMove.from);
          const toN = GRAPH_NODES_MAP.get(lastMove.to);
          if (!fromN || !toN) return null;
          const pathD = buildTrajectoryPath(fromN, toN, lastMove.kind);
          return (
            <g pointerEvents="none">
              <circle
                cx={fromN.x * S}
                cy={fromN.y * S}
                r={5.2}
                fill="none"
                stroke="#57534E"
                strokeWidth={0.9}
                strokeDasharray="1.8 1.4"
              />
              <path
                d={pathD}
                fill="none"
                stroke="#1C1917"
                strokeWidth={1.5}
                strokeOpacity={0.5}
                strokeDasharray="3.2 2.0"
                strokeLinecap="round"
              />
              <circle
                cx={toN.x * S}
                cy={toN.y * S}
                r={9.8}
                fill="rgba(245, 158, 11, 0.16)"
                stroke="#D97706"
                strokeWidth={0.9}
              />
            </g>
          );
        })()}

        {/* Hover Trajectory Preview */}
        {selectedNodeId && hoveredMove && (() => {
          const fromN = GRAPH_NODES_MAP.get(selectedNodeId);
          const toN = GRAPH_NODES_MAP.get(hoveredMove.to);
          if (!fromN || !toN) return null;
          const previewD = buildTrajectoryPath(fromN, toN, hoveredMove.kind);
          const isJump = hoveredMove.kind === 'circle2';
          return (
            <path
              d={previewD}
              fill="none"
              stroke={isJump ? '#B45309' : '#14532D'}
              strokeWidth={2.2}
              strokeDasharray={isJump ? '3 1.8' : undefined}
              strokeLinecap="round"
              pointerEvents="none"
            />
          );
        })()}

        {/* Central Medallion: Engraved Kruger Portrait (Historical crop) or Clean Typographic Seal */}
        {isHistorical ? (
          <g pointerEvents="none" data-testid="historical-kruger-medallion">
            <circle cx={0} cy={0} r={22.2} fill="#F1E9D2" stroke="#C5B99E" strokeWidth={0.75} />
            <circle
              cx={0}
              cy={0}
              r={20.8}
              fill="none"
              stroke="#2D4A22"
              strokeWidth={0.35}
              strokeDasharray="1.3 1.1"
              opacity={0.7}
            />
            <g clipPath="url(#kruger-medallion-clip)">
              <image
                href={assetUrl('assets/aistudio/image_0b5a9553.png')}
                x={-45.2}
                y={-41.8}
                width={98}
                height={87.3}
                preserveAspectRatio="xMidYMid meet"
                filter="url(#clean-litho-paper)"
                style={{ mixBlendMode: 'multiply' }}
              />
            </g>
          </g>
        ) : (
          <g pointerEvents="none" opacity={0.92} data-testid="clean-seal-medallion">
            <circle cx={0} cy={0} r={23.2} fill="#EFE8D6" stroke="#C5B99E" strokeWidth={0.8} />
            <circle
              cx={0}
              cy={0}
              r={20.5}
              fill="none"
              stroke="#15803D"
              strokeWidth={0.4}
              strokeDasharray="1.5 1.2"
            />
            <text
              x={0}
              y={-2.2}
              textAnchor="middle"
              fontSize={4.2}
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontWeight="700"
              letterSpacing="0.3"
              fill="#1C1917"
            >
              DE BOERENKRIJG
            </text>
            <text
              x={0}
              y={4.8}
              textAnchor="middle"
              fontSize={3.6}
              fontFamily="IBM Plex Mono, monospace"
              fill="#57534E"
            >
              ANNO 1900
            </text>
          </g>
        )}

        {/* Layer 1: Static Vertex Dots, Labels, Legal Highlights & Jumped Pulse */}
        {GRAPH_NODES.map((node) => {
          const isBrit = british.includes(node.id);
          const isBoer = boers.includes(node.id);
          const legalMove = legalDestMap.get(node.id);
          const isWinningNode = winningNodes.has(node.id);
          const isHoveredDest = hoveredDestId === node.id;
          const isJumpedEnemy = lastMove?.jumpedOver === node.id;
          const baseNodeColor = node.circle === 3 ? '#15803D' : '#B91C1C';

          return (
            <g
              key={`dot-${node.id}`}
              transform={`translate(${node.x * S}, ${node.y * S})`}
              pointerEvents="none"
            >
              <circle
                cx={0}
                cy={0}
                r={node.label ? 4.8 : 3.6}
                fill={baseNodeColor}
                stroke="#FAF7F0"
                strokeWidth={0.8}
              />

              {node.label && !isBrit && !isBoer && (
                <text
                  x={0}
                  y={1.7}
                  textAnchor="middle"
                  fontSize={5.2}
                  fontFamily="Source Serif 4, Georgia, serif"
                  fontWeight="700"
                  fill="#FAF7F0"
                >
                  {node.label}
                </text>
              )}

              {legalMove && (
                <g>
                  <circle
                    cx={0}
                    cy={0}
                    r={isHoveredDest ? 7.8 : 6.8}
                    fill={
                      legalMove.kind === 'circle2'
                        ? 'rgba(217, 119, 6, 0.25)'
                        : 'rgba(20, 83, 45, 0.2)'
                    }
                    stroke={legalMove.kind === 'circle2' ? '#B45309' : '#14532D'}
                    strokeWidth={isHoveredDest ? 1.8 : 1.4}
                    strokeDasharray={legalMove.kind === 'circle2' ? '2.2 1.2' : undefined}
                  />
                  <circle
                    cx={0}
                    cy={0}
                    r={1.8}
                    fill={legalMove.kind === 'circle2' ? '#B45309' : '#14532D'}
                  />
                </g>
              )}

              {isWinningNode && (
                <circle
                  cx={0}
                  cy={0}
                  r={9.5}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={1.5}
                />
              )}

              {isJumpedEnemy && (
                <circle
                  key={`jump-pulse-${lastMoveSeq}`}
                  cx={0}
                  cy={0}
                  r={9.2}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2.0}
                  className="animate-jumped-pulse"
                />
              )}

              {showNodeIds && (
                <text
                  x={0}
                  y={-8.4}
                  textAnchor="middle"
                  fontSize={4.4}
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="600"
                  fill="#1C1917"
                  stroke="#FAF7F0"
                  strokeWidth={1.2}
                  paintOrder="stroke fill"
                >
                  {node.id}
                </text>
              )}
            </g>
          );
        })}

        {/* Layer 2: 8 Persistent Animated 1900 Coin Pieces ("Muntstukjes") */}
        {british.map((nodeId, slotIdx) => {
          const node = GRAPH_NODES_MAP.get(nodeId);
          if (!node) return null;
          const isSelected = selectedNodeId === nodeId;
          const isLeaping =
            lastMove?.to === nodeId && lastMove?.kind === 'circle2';

          return (
            <g
              key={`piece-british-${slotIdx}`}
              pointerEvents="none"
              style={{
                transform: `translate(${node.x * S}px, ${node.y * S}px)`,
                transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <g
                key={isLeaping ? `leap-${lastMoveSeq}` : 'rest'}
                className={isLeaping ? 'animate-piece-leap' : undefined}
                filter="url(#coin-drop-shadow)"
              >
                {isSelected && (
                  <circle
                    cx={0}
                    cy={0}
                    r={9.8}
                    fill="none"
                    stroke="#1C1917"
                    strokeWidth={1.6}
                  />
                )}
                {/* Copper-crimson 1900 coin */}
                <circle
                  cx={0}
                  cy={0}
                  r={7.5}
                  fill="url(#coin-british-grad)"
                  stroke="#F5E1D8"
                  strokeWidth={1.0}
                />
                <circle
                  cx={0}
                  cy={0}
                  r={5.8}
                  fill="none"
                  stroke="#E5A48B"
                  strokeWidth={0.65}
                  strokeDasharray="1.1 0.6"
                />
                <text
                  x={0}
                  y={1.9}
                  textAnchor="middle"
                  fontSize={5.5}
                  fontFamily="Cormorant Garamond, Georgia, serif"
                  fontWeight="700"
                  fill="#FEF2F2"
                >
                  E
                </text>
              </g>
            </g>
          );
        })}

        {boers.map((nodeId, slotIdx) => {
          const node = GRAPH_NODES_MAP.get(nodeId);
          if (!node) return null;
          const isSelected = selectedNodeId === nodeId;
          const isLeaping =
            lastMove?.to === nodeId && lastMove?.kind === 'circle2';

          return (
            <g
              key={`piece-boers-${slotIdx}`}
              pointerEvents="none"
              style={{
                transform: `translate(${node.x * S}px, ${node.y * S}px)`,
                transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <g
                key={isLeaping ? `leap-${lastMoveSeq}` : 'rest'}
                className={isLeaping ? 'animate-piece-leap' : undefined}
                filter="url(#coin-drop-shadow)"
              >
                {isSelected && (
                  <circle
                    cx={0}
                    cy={0}
                    r={9.8}
                    fill="none"
                    stroke="#1C1917"
                    strokeWidth={1.6}
                  />
                )}
                {/* Bronze-green 1900 coin */}
                <circle
                  cx={0}
                  cy={0}
                  r={7.5}
                  fill="url(#coin-boers-grad)"
                  stroke="#E5EFE5"
                  strokeWidth={1.0}
                />
                <circle
                  cx={0}
                  cy={0}
                  r={5.8}
                  fill="none"
                  stroke="#C8A96A"
                  strokeWidth={0.65}
                  strokeDasharray="1.1 0.6"
                />
                <text
                  x={0}
                  y={1.9}
                  textAnchor="middle"
                  fontSize={5.5}
                  fontFamily="Cormorant Garamond, Georgia, serif"
                  fontWeight="700"
                  fill="#F0FDF4"
                >
                  T
                </text>
              </g>
            </g>
          );
        })}

        {/* Layer 3: Invisible Generous Hit Targets on top */}
        {GRAPH_NODES.map((node) => {
          const isBrit = british.includes(node.id);
          const isBoer = boers.includes(node.id);
          const legalMove = legalDestMap.get(node.id);

          const canClick =
            interactive &&
            winner === null &&
            ((turn === 'boers' && isBoer) ||
              (turn === 'british' && isBrit) ||
              Boolean(legalMove));

          const occKey = isBoer ? 'boers' : isBrit ? 'british' : 'empty';
          const ariaName = t.nodeAria(node.id, node.label, occKey, Boolean(legalMove));

          return (
            <g
              key={`hit-${node.id}`}
              transform={`translate(${node.x * S}, ${node.y * S})`}
              onClick={() => {
                if (canClick) {
                  setHoveredDestId(null);
                  onNodeClick(node.id);
                }
              }}
              onMouseEnter={() => {
                if (legalMove) setHoveredDestId(node.id);
              }}
              onMouseLeave={() => {
                if (hoveredDestId === node.id) setHoveredDestId(null);
              }}
              onKeyDown={(e) => {
                if (canClick && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  setHoveredDestId(null);
                  onNodeClick(node.id);
                }
              }}
              role={canClick ? 'button' : undefined}
              tabIndex={canClick ? 0 : undefined}
              aria-label={ariaName}
              data-testid={`node-${node.id}`}
              data-occupied={isBoer ? 'boers' : isBrit ? 'british' : 'empty'}
              className="outline-none focus:outline-none"
              style={{ cursor: canClick ? 'pointer' : 'default' }}
            >
              <circle cx={0} cy={0} r={9.0} fill="transparent" />
            </g>
          );
        })}

        {/* Outer Cardinal Anchor Labels (Clean mathematical mode only; Historical mode uses node labels inside circles) */}
        {!isHistorical && (
          <g
            pointerEvents="none"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontWeight="700"
            fontSize={9}
            fill="#1C1917"
          >
            <text x={0} y={-108} textAnchor="middle">C</text>
            <text x={109} y={3} textAnchor="middle">B</text>
            <text x={0} y={113} textAnchor="middle">A</text>
            <text x={-109} y={3} textAnchor="middle">D</text>
          </g>
        )}
      </svg>

      {/* Fixed-height Hover Micro-Hint Strip (prevents layout jitter) */}
      <div
        className="min-h-[24px] px-2.5 py-0.5 bg-[#F5F0E6] border border-[#E5DEC9] text-[11px] text-[#57534E] flex items-center justify-between gap-2"
        data-testid="board-hover-hint"
      >
        <span className="truncate font-medium text-[#1C1917]">{hoverHintText}</span>
        {threatCorridors.length > 0 && (
          <span className="font-mono-tabular text-[11px] text-[#991B1B] shrink-0">
            {t.threatsCounter(threatCorridors.length)}
          </span>
        )}
      </div>
    </div>
  );
};

// Keep unused CIRCLE_NAMES reference clean if needed elsewhere
export { CIRCLE_NAMES };
