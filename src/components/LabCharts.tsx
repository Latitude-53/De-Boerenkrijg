import React, { useState } from 'react';
import { T_LAB, useI18n } from '../i18n';
import { ArmSummary, ConvergencePoint } from '../stats/statistics';

interface ConvergenceChartProps {
  points: readonly ConvergencePoint[];
  title?: string;
}

export const ConvergenceChart: React.FC<ConvergenceChartProps> = ({
  points,
  title,
}) => {
  const { lang } = useI18n();
  const t = T_LAB[lang];
  const resolvedTitle = title ?? t.convDefaultTitle;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-4 text-sm text-[#57534E]">
        {t.noConvData}
      </div>
    );
  }

  const W = 560;
  const H = 240;
  const padL = 48;
  const padR = 18;
  const padT = 20;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxK = points[points.length - 1].k;
  const xOf = (k: number) => padL + (maxK > 1 ? ((k - 1) / (maxK - 1)) * plotW : plotW / 2);
  const yOf = (v: number) => padT + (1 - v) * plotH;

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.k).toFixed(1)} ${yOf(pt.pHat).toFixed(1)}`)
    .join(' ');

  const upper = points.map((pt) => `${xOf(pt.k).toFixed(1)} ${yOf(pt.ciHigh).toFixed(1)}`);
  const lower = [...points]
    .reverse()
    .map((pt) => `${xOf(pt.k).toFixed(1)} ${yOf(pt.ciLow).toFixed(1)}`);
  const bandPath = `M ${upper.join(' L ')} L ${lower.join(' L ')} Z`;

  const activePt = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <h3 className="font-display text-lg font-bold text-[#1C1917]">{resolvedTitle}</h3>
        <span className="font-mono-tabular text-xs text-[#57534E]">
          k={activePt.k} · p̂={(activePt.pHat * 100).toFixed(1)}% · CI₉₅ [{(activePt.ciLow * 100).toFixed(1)}%;{' '}
          {(activePt.ciHigh * 100).toFixed(1)}%]
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block"
        role="img"
        aria-label={resolvedTitle}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const y = yOf(tick);
          const isHalf = tick === 0.5;
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={isHalf ? '#991B1B' : '#E5DEC9'}
                strokeWidth={isHalf ? 1.3 : 1}
                strokeDasharray={isHalf ? '5 4' : undefined}
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize={10}
                fontFamily="IBM Plex Mono, monospace"
                fill={isHalf ? '#991B1B' : '#57534E'}
              >
                {tick.toFixed(2)}
              </text>
            </g>
          );
        })}

        {/* H0 label */}
        <text
          x={W - padR - 4}
          y={yOf(0.5) - 5}
          textAnchor="end"
          fontSize={10}
          fontFamily="IBM Plex Mono, monospace"
          fill="#991B1B"
        >
          H₀ = 0.50
        </text>

        {/* Wilson 95% CI grey veil */}
        <path d={bandPath} fill="#78716C" fillOpacity={0.22} />

        {/* p_hat(k) line */}
        <path d={linePath} fill="none" stroke="#14532D" strokeWidth={2} />

        {/* Hover crosshair */}
        {hoverIdx !== null && (
          <g pointerEvents="none">
            <line
              x1={xOf(activePt.k)}
              y1={padT}
              x2={xOf(activePt.k)}
              y2={H - padB}
              stroke="#1C1917"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            <circle
              cx={xOf(activePt.k)}
              cy={yOf(activePt.pHat)}
              r={4}
              fill="#14532D"
              stroke="#FAF7F0"
              strokeWidth={1.5}
            />
          </g>
        )}

        {/* X axis labels */}
        <text
          x={padL}
          y={H - 10}
          fontSize={10}
          fontFamily="IBM Plex Mono, monospace"
          fill="#57534E"
        >
          k = 1
        </text>
        <text
          x={padL + plotW / 2}
          y={H - 10}
          textAnchor="middle"
          fontSize={10}
          fontFamily="IBM Plex Mono, monospace"
          fill="#57534E"
        >
          {t.convXAxis}
        </text>
        <text
          x={W - padR}
          y={H - 10}
          textAnchor="end"
          fontSize={10}
          fontFamily="IBM Plex Mono, monospace"
          fill="#57534E"
        >
          k = {maxK}
        </text>

        {/* Invisible hover slices */}
        {points.map((pt, idx) => {
          const x = xOf(pt.k);
          const sliceW = plotW / points.length;
          return (
            <rect
              key={pt.k}
              x={x - sliceW / 2}
              y={padT}
              width={Math.max(4, sliceW)}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(idx)}
            />
          );
        })}
      </svg>
    </div>
  );
};

interface GaltonBoardChartProps {
  summary: ArmSummary;
}

export const GaltonBoardChart: React.FC<GaltonBoardChartProps> = ({ summary }) => {
  const { lang } = useI18n();
  const t = T_LAB[lang];
  const buckets = summary.durationBuckets;
  const maxVal = Math.max(1, ...buckets.map((b) => b.total));

  const W = 560;
  const H = 240;
  const padL = 40;
  const padR = 16;
  const padT = 24;
  const padB = 38;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const colW = plotW / buckets.length;
  const barW = Math.min(44, colW * 0.62);

  return (
    <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <h3 className="font-display text-lg font-bold text-[#1C1917]">
          {t.galtonTitle}
        </h3>
        <div className="flex items-center gap-3 text-xs font-mono-tabular text-[#57534E]">
          <span>
            <strong className="text-[#14532D]">■</strong> {t.galtonBoers}
          </span>
          <span>
            <strong className="text-[#991B1B]">■</strong> {t.galtonBritish}
          </span>
          <span>
            <strong className="text-[#B45309]">■</strong> {t.galtonDraw}
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block"
        role="img"
        aria-label={t.galtonTitle}
      >
        {/* Baseline */}
        <line
          x1={padL}
          y1={H - padB}
          x2={W - padR}
          y2={H - padB}
          stroke="#1C1917"
          strokeWidth={1}
        />

        {buckets.map((b, idx) => {
          const cx = padL + idx * colW + colW / 2;
          const x = cx - barW / 2;
          const hBoers = (b.boers / maxVal) * plotH;
          const hBrit = (b.british / maxVal) * plotH;
          const hDraw = (b.draws / maxVal) * plotH;
          const totalH = hBoers + hBrit + hDraw;

          const yBoers = H - padB - hBoers;
          const yBrit = yBoers - hBrit;
          const yDraw = yBrit - hDraw;

          return (
            <g key={b.id}>
              {b.boers > 0 && (
                <rect x={x} y={yBoers} width={barW} height={hBoers} fill="#14532D" />
              )}
              {b.british > 0 && (
                <rect x={x} y={yBrit} width={barW} height={hBrit} fill="#991B1B" />
              )}
              {b.draws > 0 && (
                <rect x={x} y={yDraw} width={barW} height={hDraw} fill="#B45309" />
              )}

              {/* Total count above bar */}
              <text
                x={cx}
                y={H - padB - totalH - 5}
                textAnchor="middle"
                fontSize={10}
                fontFamily="IBM Plex Mono, monospace"
                fill="#1C1917"
              >
                {b.total}
              </text>

              {/* Bucket label */}
              <text
                x={cx}
                y={H - padB + 15}
                textAnchor="middle"
                fontSize={10}
                fontFamily="IBM Plex Mono, monospace"
                fill="#57534E"
              >
                {b.id === 'draw_limit' ? t.bucketDrawLabel : b.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

interface CorridorStatsChartProps {
  summary: ArmSummary;
}

export const CorridorStatsChart: React.FC<CorridorStatsChartProps> = ({ summary }) => {
  const { lang } = useI18n();
  const t = T_LAB[lang];
  const outer = summary.cardinalOuterWins;
  const inner = summary.cardinalInnerWins;
  const maxCorridorWins = Math.max(1, ...summary.corridorStats.map((c) => c.totalWins));

  return (
    <div className="bg-[#FAF7F0] border border-[#D6CEBE] p-4 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5DEC9] pb-2">
        <h3 className="font-display text-lg font-bold text-[#1C1917]">
          {t.corridorsTitle}
        </h3>
        <span className="font-mono-tabular text-xs text-[#57534E]">
          {t.corridorsSub(outer.total, outer.boers, outer.british, inner.total, inner.boers, inner.british)}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5">
        {summary.corridorStats.map((c) => {
          const boerPct = (c.boersWins / maxCorridorWins) * 100;
          const britPct = (c.britishWins / maxCorridorWins) * 100;
          return (
            <div key={c.corridorId} className="flex items-center gap-2 text-xs font-mono-tabular">
              <span className="w-28 truncate text-[#1C1917]" title={c.label}>
                {c.label}
              </span>
              <span className="w-12 text-[10px] text-[#57534E]">
                {c.anchorKind === 'cardinal_outer' ? t.outerShort : t.innerShort}
              </span>
              <div className="flex-1 h-3 bg-[#EDE6D6] flex overflow-hidden">
                <div
                  style={{ width: `${boerPct}%` }}
                  className="bg-[#14532D] h-full"
                  title={`${t.boersWord}: ${c.boersWins}`}
                />
                <div
                  style={{ width: `${britPct}%` }}
                  className="bg-[#991B1B] h-full"
                  title={`${t.britishWord}: ${c.britishWins}`}
                />
              </div>
              <span className="w-12 text-right text-[#57534E]">
                {c.boersWins}/{c.britishWins}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
