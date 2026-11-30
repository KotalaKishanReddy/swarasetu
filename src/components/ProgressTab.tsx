import React from 'react';
import { AlertTriangle, Activity, Info } from 'lucide-react';
import { ProgressPoint } from '../types';

interface ProgressTabProps {
  history: ProgressPoint[];
  baselineWpm: number;
}

const MiniLineChart: React.FC<{
  points: ProgressPoint[];
  metric: 'clarity' | 'rateWpm';
  baseline: number;
  color: string;
  unit: string;
}> = ({ points, metric, baseline, color, unit }) => {
  const width = 540;
  const height = 180;
  const pad = 28;

  const values = points.map((p) => p[metric]);
  const minVal = Math.max(0, Math.min(baseline, ...values) - 10);
  const maxVal = Math.max(100, baseline, ...values) + 5;
  const range = Math.max(1, maxVal - minVal);

  const getX = (idx: number) =>
    points.length <= 1
      ? width / 2
      : pad + (idx / (points.length - 1)) * (width - pad * 2);

  const getY = (val: number) =>
    height - pad - ((val - minVal) / range) * (height - pad * 2);

  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p[metric])}`)
    .join(' ');

  const baselineY = getY(baseline);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full min-w-[320px]"
        role="img"
        aria-label={`${metric} progress chart`}
      >
        {/* Baseline dashed line */}
        <line
          x1={pad}
          y1={baselineY}
          x2={width - pad}
          y2={baselineY}
          stroke="#94a3b8"
          strokeDasharray="6 4"
          strokeWidth="2"
        />
        <text
          x={pad + 4}
          y={baselineY - 6}
          className="fill-slate-500 text-[11px] font-bold"
        >
          Your Baseline ({baseline}
          {unit})
        </text>

        {/* Trend path */}
        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Points */}
        {points.map((p, i) => {
          const cx = getX(i);
          const cy = getY(p[metric]);
          return (
            <g key={i}>
              <circle
                cx={cx}
                cy={cy}
                r="5.5"
                fill={p.isSimulatedDemo ? '#ffffff' : color}
                stroke={color}
                strokeWidth="3"
              />
              <text
                x={cx}
                y={cy - 10}
                textAnchor="middle"
                className="fill-slate-800 text-[11px] font-bold"
              >
                {p[metric]}
              </text>
              <text
                x={cx}
                y={height - 6}
                textAnchor="middle"
                className="fill-slate-500 text-[10px] font-semibold"
              >
                {p.date.replace(' (Baseline)', '')}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const ProgressTab: React.FC<ProgressTabProps> = ({
  history,
  baselineWpm,
}) => {
  const baselineClarity = history[0]?.clarity ?? 54;
  const latest = history[history.length - 1];
  const prev = history[history.length - 2];
  const hasDip = latest && prev && latest.clarity < prev.clarity - 4;

  return (
    <div className="space-y-6">
      {/* Demo Data Disclosure */}
      <div className="flex items-start gap-3 rounded-2xl border-2 border-brand-200 bg-brand-50 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
        <div className="text-sm font-medium text-brand-950">
          <strong>Simulated Clinical Demo Data + Live Session Tracking:</strong>{' '}
          Hollow circles show simulated 14-day baseline demo data; filled circles
          show your real microphone & practice sessions recorded in this browser.
        </div>
      </div>

      {/* Non-Diagnostic Change Alert */}
      {hasDip && (
        <div
          role="status"
          className="rounded-3xl border-2 border-amber-500 bg-amber-50 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 shrink-0 text-amber-600" />
            <div>
              <h3 className="text-base font-extrabold text-amber-950">
                Non-Diagnostic Speech Change Notice
              </h3>
              <p className="mt-1 text-sm font-medium text-amber-900">
                Your recent clarity ({latest.clarity}%) dipped compared to your
                previous session ({prev.clarity}%). If you feel fatigued or
                notice new slurring, consider sharing this trend with your
                doctor or speech-language therapist.
              </p>
              <p className="mt-1.5 text-xs font-bold text-amber-800">
                Note: SwaraSetu tracks communication trends and does not provide
                a medical diagnosis.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="high-contrast-card rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Speech Clarity vs. Baseline
              </h3>
              <p className="text-xs font-semibold text-slate-500">
                Higher % indicates clearer intelligibility
              </p>
            </div>
            <Activity className="h-5 w-5 text-brand-500" />
          </div>
          <MiniLineChart
            points={history}
            metric="clarity"
            baseline={baselineClarity}
            color="#0b6bcb"
            unit="%"
          />
        </section>

        <section className="high-contrast-card rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Speaking Rate (WPM) vs. Baseline
              </h3>
              <p className="text-xs font-semibold text-slate-500">
                Steady pace is prioritized over speed
              </p>
            </div>
            <Activity className="h-5 w-5 text-emerald-600" />
          </div>
          <MiniLineChart
            points={history}
            metric="rateWpm"
            baseline={baselineWpm}
            color="#059669"
            unit=" WPM"
          />
        </section>
      </div>
    </div>
  );
};
