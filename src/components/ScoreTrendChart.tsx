import type { TrendPoint } from '../utils/itepScoring';

interface ScoreTrendChartProps {
  points: TrendPoint[];
  targetScore: number;
}

export function ScoreTrendChart({ points, targetScore }: ScoreTrendChartProps) {
  const width = 560;
  const height = 210;
  const padLeft = 40;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const plotPadX = 28;
  const plotW = Math.max(1, innerW - plotPadX * 2);

  const yForScore = (s: number) => {
    const clamped = Math.max(0, Math.min(6, s));
    return padTop + innerH - (clamped / 6) * innerH;
  };

  if (points.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50 text-sm text-slate-500">
        Complete a practice drill or mock exam to plot your progression trend.
      </div>
    );
  }

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padLeft + innerW / 2
        : padLeft + plotPadX + (idx / (points.length - 1)) * plotW;
    const y = yForScore(pt.score);
    return { ...pt, x, y };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `M ${coords[0].x} ${padTop + innerH} L ${coords
          .map((c) => `${c.x} ${c.y}`)
          .join(' L ')} L ${coords[coords.length - 1].x} ${padTop + innerH} Z`
      : '';

  const targetY = yForScore(targetScore);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto min-w-[340px]"
        role="img"
        aria-label="iTEP score progression chart"
      >
        {[0, 1.5, 3.0, 4.5, 6.0].map((tick) => {
          const y = yForScore(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono-tabular"
              >
                {tick.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Target score dashed line */}
        <line
          x1={padLeft}
          y1={targetY}
          x2={width - padRight}
          y2={targetY}
          stroke="#059669"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <text
          x={width - padRight}
          y={targetY - 5}
          textAnchor="end"
          className="fill-emerald-700 text-[10px] font-medium font-mono-tabular"
        >
          Target {targetScore.toFixed(1)}
        </text>

        {areaPath && (
          <path d={areaPath} fill="rgba(29, 78, 216, 0.08)" />
        )}

        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}

        {coords.map((c) => (
          <g key={`${c.label}-${c.date}`}>
            <circle cx={c.x} cy={c.y} r="4.5" fill="#ffffff" stroke="#1d4ed8" strokeWidth="2.5" />
            <text
              x={c.x}
              y={c.y - 10}
              textAnchor="middle"
              className="fill-slate-800 text-[10px] font-semibold font-mono-tabular"
            >
              {c.score.toFixed(1)}
            </text>
            <text
              x={c.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-slate-500 text-[10px]"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
