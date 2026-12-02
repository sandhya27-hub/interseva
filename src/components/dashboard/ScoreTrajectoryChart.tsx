import type {TrajectoryPoint} from '../../lib/dashboardMetrics';

export interface ScoreTrajectoryChartProps {
  points: readonly TrajectoryPoint[];
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 176;
const PAD_LEFT = 36;
const PAD_RIGHT = 16;
const PAD_TOP = 12;
const PAD_BOTTOM = 24;
const PLOT_WIDTH = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_HEIGHT = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

const GRID_TICKS = [100, 80, 60, 40, 0] as const;

function scoreToY(score: number): number {
  const clamped = Math.max(0, Math.min(100, score));
  return PAD_TOP + ((100 - clamped) / 100) * PLOT_HEIGHT;
}

export function ScoreTrajectoryChart({points}: ScoreTrajectoryChartProps) {
  if (points.length < 2) {
    return null;
  }

  const coords = points.map((point, idx) => {
    const x =
      points.length === 1
        ? PAD_LEFT + PLOT_WIDTH / 2
        : PAD_LEFT + (idx / (points.length - 1)) * PLOT_WIDTH;
    const y = scoreToY(point.score);
    return {...point, x, y};
  });

  const polylinePoints = coords
    .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        role="img"
        aria-label={`Recent score trajectory across your last ${points.length} scored attempts`}
        className="w-full h-auto block select-none"
      >
        {GRID_TICKS.map((tick) => {
          const y = scoreToY(tick);
          return (
            <g key={tick}>
              <line
                x1={PAD_LEFT}
                y1={y}
                x2={CHART_WIDTH - PAD_RIGHT}
                y2={y}
                className="stroke-border"
                strokeWidth={1}
                strokeDasharray={tick === 0 || tick === 100 ? undefined : '3 3'}
              />
              <text
                x={PAD_LEFT - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-ink-muted font-mono text-code-sm"
              >
                {tick}
              </text>
            </g>
          );
        })}

        <polyline
          fill="none"
          points={polylinePoints}
          className="stroke-accent"
          strokeWidth={1.75}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {coords.map((point, idx) => {
          const isLatest = idx === coords.length - 1;
          return (
            <g key={point.attemptId}>
              <circle
                cx={point.x}
                cy={point.y}
                r={isLatest ? 4 : 3}
                className={
                  isLatest
                    ? 'fill-accent stroke-canvas'
                    : 'fill-canvas stroke-accent'
                }
                strokeWidth={1.5}
              >
                <title>
                  {`${point.domainName}: ${point.score}/100`}
                </title>
              </circle>
              <text
                x={point.x}
                y={CHART_HEIGHT - 6}
                textAnchor="middle"
                className="fill-ink-muted font-mono text-code-sm"
              >
                {`#${point.index}`}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export interface DomainMiniBarChartProps {
  scores: readonly number[];
  domainName: string;
}

export function DomainMiniBarChart({
  scores,
  domainName,
}: DomainMiniBarChartProps) {
  if (scores.length === 0) {
    return null;
  }

  const maxSlots = 8;
  const barWidth = 8;
  const gap = 4;
  const width = maxSlots * barWidth + (maxSlots - 1) * gap;
  const height = 24;
  const paddedOffset = maxSlots - scores.length;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Recent scores in ${domainName}: ${scores.join(', ')}`}
      className="w-12 h-3 shrink-0 block"
    >
      <line
        x1={0}
        y1={height - 1}
        x2={width}
        y2={height - 1}
        className="stroke-border"
        strokeWidth={1}
      />
      {scores.map((score, idx) => {
        const clamped = Math.max(8, Math.min(100, score));
        const barHeight = Math.max(2, Math.round((clamped / 100) * (height - 2)));
        const x = (paddedOffset + idx) * (barWidth + gap);
        const y = height - 1 - barHeight;
        const isLatest = idx === scores.length - 1;
        return (
          <rect
            key={`${domainName}-bar-${idx}`}
            x={x}
            y={y}
            width={barWidth}
            height={barHeight}
            rx={1}
            className={isLatest ? 'fill-accent' : 'fill-ink-muted/35'}
          >
            <title>{`${score}/100`}</title>
          </rect>
        );
      })}
    </svg>
  );
}
