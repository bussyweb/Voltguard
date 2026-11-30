import React, {useState} from 'react';
import {CheckCircle2, PlusCircle, Trash2, AlertTriangle, TrendingUp} from 'lucide-react';
import {BatteryTelemetry, ChargeSession, GuardSettings} from '../types/battery';
import {TranslationBundle} from '../i18n/translations';
import {
  computeHabitHealthScore,
  interpolateWearPoint,
  LITHIUM_WEAR_CURVE,
} from '../utils/batteryHealth';

interface HealthViewProps {
  telemetry: BatteryTelemetry;
  settings: GuardSettings;
  sessions: ChargeSession[];
  t: TranslationBundle;
  onLogManualSnapshot: () => void;
  onClearHistory: () => void;
}

export const HealthView: React.FC<HealthViewProps> = ({
  telemetry,
  settings,
  sessions,
  t,
  onLogManualSnapshot,
  onClearHistory,
}) => {
  const targetPoint = interpolateWearPoint(settings.maxLimit);
  const habitScore = computeHabitHealthScore(settings.maxLimit, sessions);
  const wearReductionPct = Math.round((1 - targetPoint.wearPerCharge) * 100);

  // Selected point on the SVG longevity curve for inspection
  const [selectedIdx, setSelectedIdx] = useState<number>(4); // defaults to 90%
  const activePoint = LITHIUM_WEAR_CURVE[selectedIdx] ?? LITHIUM_WEAR_CURVE[4];

  // SVG chart coordinates
  const width = 560;
  const height = 220;
  const padL = 48;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxCycles = 2500;
  const getX = (pct: number) => padL + ((pct - 70) / 30) * plotW;
  const getY = (cycles: number) => padT + plotH - (cycles / maxCycles) * plotH;

  const polylinePoints = LITHIUM_WEAR_CURVE.map(
    (p) => `${getX(p.stopPercent).toFixed(1)},${getY(p.estimatedCycles).toFixed(1)}`
  ).join(' ');

  const areaPath = [
    `M ${getX(70).toFixed(1)} ${(padT + plotH).toFixed(1)}`,
    ...LITHIUM_WEAR_CURVE.map(
      (p) => `L ${getX(p.stopPercent).toFixed(1)} ${getY(p.estimatedCycles).toFixed(1)}`
    ),
    `L ${getX(100).toFixed(1)} ${(padT + plotH).toFixed(1)}`,
    'Z',
  ].join(' ');

  const targetX = getX(Math.max(70, Math.min(100, settings.maxLimit)));

  const formatSessionTime = (ts: number) =>
    new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="space-y-6">
      {/* Top 4-column Health Telemetry Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-5">
          <div className="text-xs text-slate-400">{t.health.scoreLabel}</div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="font-mono text-3xl font-bold text-emerald-400 tabular-nums">
              {habitScore}
            </span>
            <span className="font-mono text-xs text-slate-500">/ 100</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-5">
          <div className="text-xs text-slate-400">{t.health.wearSavedLabel}</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-bold text-slate-100 tabular-nums">
              {wearReductionPct}%
            </span>
            <span className="text-xs text-slate-500">{t.health.wearSavedUnit}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-5">
          <div className="text-xs text-slate-400">
            {t.health.cyclesAtLimitLabel} ({settings.maxLimit}%)
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-bold text-slate-100 tabular-nums">
              ~{targetPoint.estimatedCycles}
            </span>
            <span className="font-mono text-xs text-emerald-400">
              {(targetPoint.estimatedCycles / 500).toFixed(1)}×
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-5">
          <div className="text-xs text-slate-400">{t.health.curveVoltageStress}</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-bold text-slate-100 tabular-nums">
              {targetPoint.peakVoltage.toFixed(2)}
            </span>
            <span className="font-mono text-xs text-slate-500">V / cell</span>
          </div>
        </div>
      </section>

      {/* Main 2-column split: Interactive SVG Stress Curve + Charging Session History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive SVG Charge Limit vs Cycle Life Chart */}
        <section className="lg:col-span-7 rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                {t.health.curveTitle}
              </h2>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                {t.health.curveSubtitle}
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
              <span>
                {settings.maxLimit}% → {targetPoint.estimatedCycles} cyc
              </span>
            </div>
          </div>

          <div className="mt-5 rounded-xl bg-[#05070A] border border-[#1F2937] p-3 sm:p-4">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label={t.health.curveTitle}
            >
              <defs>
                <linearGradient id="cycleFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[500, 1000, 1500, 2000, 2500].map((val) => {
                const y = getY(val);
                return (
                  <g key={val}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={width - padR}
                      y2={y}
                      stroke="#1F2937"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-500 font-mono text-[10px]"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Vertical line showing user's active limit */}
              <line
                x1={targetX}
                y1={padT}
                x2={targetX}
                y2={padT + plotH}
                stroke="#F43F5E"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text
                x={targetX}
                y={padT - 6}
                textAnchor="middle"
                className="fill-rose-400 font-mono text-[10px] font-semibold"
              >
                Limit {settings.maxLimit}%
              </text>

              {/* Area + curve */}
              <path d={areaPath} fill="url(#cycleFill)" />
              <polyline
                points={polylinePoints}
                fill="none"
                stroke="#10B981"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive nodes */}
              {LITHIUM_WEAR_CURVE.map((point, idx) => {
                const cx = getX(point.stopPercent);
                const cy = getY(point.estimatedCycles);
                const isSelected = idx === selectedIdx;
                const isDanger = point.stopPercent >= 95;
                return (
                  <g
                    key={point.stopPercent}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => setSelectedIdx(idx)}
                    className="cursor-pointer"
                  >
                    <circle cx={cx} cy={cy} r={16} fill="transparent" />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 6.5 : 4.5}
                      fill={isDanger ? '#F43F5E' : '#10B981'}
                      stroke="#05070A"
                      strokeWidth="2"
                    />
                    <text
                      x={cx}
                      y={height - 10}
                      textAnchor="middle"
                      className={`font-mono text-[11px] ${
                        isSelected ? 'fill-white font-semibold' : 'fill-slate-500'
                      }`}
                    >
                      {point.stopPercent}%
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Inspected Curve Point Readout HUD */}
            <div className="mt-3 pt-3 border-t border-[#1F2937] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <div className="text-slate-500">{t.health.curveChargeTo}</div>
                <div className="mt-0.5 font-mono font-semibold text-white tabular-nums">
                  {activePoint.stopPercent}%
                </div>
              </div>
              <div>
                <div className="text-slate-500">{t.health.curveEstCycles}</div>
                <div className="mt-0.5 font-mono font-semibold text-emerald-400 tabular-nums">
                  {activePoint.estimatedCycles}
                </div>
              </div>
              <div>
                <div className="text-slate-500">{t.health.curveWearPerCharge}</div>
                <div className="mt-0.5 font-mono font-semibold text-slate-200 tabular-nums">
                  {activePoint.wearPerCharge.toFixed(2)} cyc
                </div>
              </div>
              <div>
                <div className="text-slate-500">{t.health.curveVoltageStress}</div>
                <div className="mt-0.5 font-mono font-semibold text-slate-200 tabular-nums">
                  {activePoint.peakVoltage.toFixed(2)} V
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Charging Session History */}
        <section className="lg:col-span-5 rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                {t.health.historyTitle}
              </h2>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                {t.health.historySubtitle}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onLogManualSnapshot}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {t.health.logSnapshot} ({telemetry.level}%)
              </span>
            </button>
            {sessions.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#1F2937] bg-[#05070A] px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-rose-300 hover:border-rose-500/40 transition cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.health.clearHistory}</span>
              </button>
            )}
          </div>

          {sessions.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#1F2937] bg-[#05070A] p-6 text-center">
              <p className="text-sm font-medium text-slate-200">{t.health.emptyHistoryTitle}</p>
              <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                {t.health.emptyHistoryBody}
              </p>
            </div>
          ) : (
            <ul className="mt-5 divide-y divide-[#1F2937] max-h-[340px] overflow-y-auto pr-1">
              {sessions.map((session) => {
                const isOver = session.status === 'overcharged';
                return (
                  <li key={session.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-mono text-sm font-semibold text-slate-100 tabular-nums">
                        <span>
                          {session.startLevel}% → {session.endLevel}%
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-sans font-medium ${
                            isOver ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {isOver ? (
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {session.status === 'optimal'
                              ? t.health.sessionOptimal
                              : session.status === 'overcharged'
                                ? t.health.sessionOvercharged
                                : t.health.sessionPartial}
                          </span>
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500 flex items-center gap-2">
                        <span>{formatSessionTime(session.endedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{session.durationMinutes} min</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-xs font-semibold text-slate-300 tabular-nums">
                        {session.estimatedCycleWear.toFixed(2)} {t.health.wearDelta}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Practical Battery Care Rules */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6">
        <h2 className="font-display text-lg font-semibold text-white">{t.health.careTitle}</h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {t.health.careTips.map((tip, idx) => (
            <div
              key={tip.title}
              className="rounded-xl border border-[#1F2937] bg-[#05070A] p-4"
            >
              <h3 className="font-display text-sm font-semibold text-slate-100">
                0{idx + 1}. {tip.title}
              </h3>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{tip.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
