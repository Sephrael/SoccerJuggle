import { useState } from 'react';
import type { ChartPoint } from '../lib/stats';

interface ProgressChartProps {
  recentSets: ChartPoint[];
  dailyBest: ChartPoint[];
  goal: number;
}

type ChartMode = 'recent' | 'daily';

export function ProgressChart({ recentSets, dailyBest, goal }: ProgressChartProps) {
  const [mode, setMode] = useState<ChartMode>('recent');
  const points = mode === 'recent' ? recentSets : dailyBest;

  if (recentSets.length === 0) {
    return (
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Progress
          </h2>
          <span className="text-xs font-medium text-slate-400">Goal: {goal}</span>
        </div>
        <p className="py-6 text-center text-sm text-slate-500">
          Log your first set above to start tracking trends.
        </p>
      </section>
    );
  }

  const maxDataValue = Math.max(...points.map((p) => p.value), 1);
  const chartMax = Math.max(maxDataValue, goal > 0 ? Math.min(goal, maxDataValue * 1.45 + 5) : 0, 5);

  const width = 320;
  const height = 148;
  const padTop = 22;
  const padBottom = 26;
  const padX = 8;
  const plotHeight = height - padTop - padBottom;
  const plotWidth = width - padX * 2;
  const slotWidth = plotWidth / Math.max(points.length, 1);
  const barWidth = Math.min(28, Math.max(12, slotWidth * 0.56));

  const yFor = (val: number) => padTop + plotHeight - (Math.min(val, chartMax) / chartMax) * plotHeight;
  const showGoalLine = goal > 0 && goal <= chartMax;
  const goalY = yFor(goal);

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Progress
        </h2>

        <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setMode('recent')}
            aria-pressed={mode === 'recent'}
            className={`min-h-8 rounded-md px-2.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${
              mode === 'recent'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Recent Sets
          </button>
          <button
            type="button"
            onClick={() => setMode('daily')}
            aria-pressed={mode === 'daily'}
            className={`min-h-8 rounded-md px-2.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${
              mode === 'daily'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Daily Best
          </button>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label={
          mode === 'recent'
            ? `Bar chart of the last ${points.length} juggling sets`
            : `Bar chart of daily best juggling sets across ${points.length} days`
        }
      >
        {/* Baseline */}
        <line
          x1={padX}
          y1={padTop + plotHeight}
          x2={width - padX}
          y2={padTop + plotHeight}
          stroke="#e2e8f0"
          strokeWidth="1"
        />

        {/* Target goal line */}
        {showGoalLine && (
          <g>
            <line
              x1={padX}
              y1={goalY}
              x2={width - padX}
              y2={goalY}
              stroke="#10b981"
              strokeWidth="1"
              strokeDasharray="4 4"
              opacity="0.7"
            />
            <text
              x={width - padX}
              y={goalY - 4}
              textAnchor="end"
              className="fill-emerald-700 text-[10px] font-semibold"
            >
              Goal {goal}
            </text>
          </g>
        )}

        {/* Bars */}
        {points.map((point, index) => {
          const centerX = padX + slotWidth * index + slotWidth / 2;
          const x = centerX - barWidth / 2;
          const y = yFor(point.value);
          const barHeight = Math.max(4, padTop + plotHeight - y);

          return (
            <g key={point.id}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={5}
                className={point.isPR ? 'fill-amber-400' : 'fill-emerald-500'}
              />
              <text
                x={centerX}
                y={y - 5}
                textAnchor="middle"
                className="fill-slate-700 text-[11px] font-semibold tabular-nums"
              >
                {point.value}
              </text>
              <text
                x={centerX}
                y={height - 6}
                textAnchor="middle"
                className="fill-slate-400 text-[10px]"
              >
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>
    </section>
  );
}
