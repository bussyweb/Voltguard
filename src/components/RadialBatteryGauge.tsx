import React from 'react';
import {AlertTriangle, BatteryCharging, BatteryLow, CheckCircle2, Zap} from 'lucide-react';
import {BatteryTelemetry} from '../types/battery';
import {TranslationBundle} from '../i18n/translations';

interface RadialBatteryGaugeProps {
  telemetry: BatteryTelemetry;
  maxLimit: number;
  lowLimit: number;
  guardArmed: boolean;
  alarmType: 'max' | 'low' | null;
  t: TranslationBundle;
}

export const RadialBatteryGauge: React.FC<RadialBatteryGaugeProps> = ({
  telemetry,
  maxLimit,
  lowLimit,
  guardArmed,
  alarmType,
  t,
}) => {
  const size = 288;
  const center = size / 2;
  const radius = 114;
  const circumference = 2 * Math.PI * radius;

  // 270-degree open instrument arc (starts at 135deg bottom-left, sweeps clockwise to 405deg bottom-right)
  const arcFraction = 0.75;
  const arcLength = circumference * arcFraction;
  const levelClamped = Math.max(0, Math.min(100, telemetry.level));
  const activeLength = arcLength * (levelClamped / 100);

  const isOverLimit = telemetry.charging && levelClamped >= maxLimit;
  const isLow = !telemetry.charging && levelClamped <= lowLimit;

  let accentStroke = '#10B981';
  let statusTextColor = 'text-emerald-400';
  let statusLabel = telemetry.charging ? t.monitor.statusCharging : t.monitor.statusDischarging;
  let StatusIcon = telemetry.charging ? BatteryCharging : Zap;

  if (alarmType === 'max' || isOverLimit) {
    accentStroke = '#F43F5E';
    statusTextColor = 'text-rose-400';
    statusLabel = t.monitor.statusLimitReached;
    StatusIcon = AlertTriangle;
  } else if (alarmType === 'low' || isLow) {
    accentStroke = '#F59E0B';
    statusTextColor = 'text-amber-400';
    statusLabel = t.monitor.statusLowBattery;
    StatusIcon = BatteryLow;
  } else if (levelClamped >= 100 && telemetry.charging) {
    accentStroke = '#F43F5E';
    statusTextColor = 'text-rose-400';
    statusLabel = t.monitor.statusFull;
    StatusIcon = CheckCircle2;
  }

  // Convert percentage (0..100) to angle on the 270-degree sweep (135deg -> 405deg)
  const percentToPoint = (pct: number, rOffset: number) => {
    const deg = 135 + (pct / 100) * 270;
    const rad = (deg * Math.PI) / 180;
    return {
      x: center + (radius + rOffset) * Math.cos(rad),
      y: center + (radius + rOffset) * Math.sin(rad),
    };
  };

  const maxOuter = percentToPoint(maxLimit, 14);
  const maxInner = percentToPoint(maxLimit, -10);
  const maxLabelPt = percentToPoint(maxLimit, 28);

  const lowOuter = percentToPoint(lowLimit, 12);
  const lowInner = percentToPoint(lowLimit, -8);

  const ticks = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <div className="relative w-[272px] h-[272px] sm:w-[296px] sm:h-[296px]">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={`Battery level ${levelClamped} percent, target stop limit ${maxLimit} percent`}
        >
          {/* Subtle calibration tick marks */}
          {ticks.map((tick) => {
            const p1 = percentToPoint(tick, -17);
            const p2 = percentToPoint(tick, tick % 20 === 0 ? -24 : -21);
            return (
              <line
                key={tick}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={tick <= levelClamped ? accentStroke : '#334155'}
                strokeOpacity={tick <= levelClamped ? 0.65 : 0.45}
                strokeWidth={tick % 20 === 0 ? 2 : 1}
                strokeLinecap="round"
              />
            );
          })}

          {/* Track arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#1A2332"
            strokeWidth={14}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            transform={`rotate(135 ${center} ${center})`}
          />

          {/* Active charge progress arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={accentStroke}
            strokeWidth={14}
            strokeLinecap="round"
            strokeDasharray={`${activeLength} ${circumference}`}
            transform={`rotate(135 ${center} ${center})`}
            style={{
              transition: 'stroke-dasharray 380ms cubic-bezier(0.16, 1, 0.3, 1), stroke 220ms ease',
            }}
          />

          {/* Low warning threshold tick */}
          <line
            x1={lowInner.x}
            y1={lowInner.y}
            x2={lowOuter.x}
            y2={lowOuter.y}
            stroke="#F59E0B"
            strokeWidth={2.5}
            strokeLinecap="round"
          />

          {/* Max charge limit threshold marker */}
          <line
            x1={maxInner.x}
            y1={maxInner.y}
            x2={maxOuter.x}
            y2={maxOuter.y}
            stroke="#F43F5E"
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          <text
            x={maxLabelPt.x}
            y={maxLabelPt.y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-rose-400 font-mono text-[11px] font-semibold"
          >
            {maxLimit}%
          </text>
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none pt-3">
          <div className={`flex items-center gap-1.5 text-xs font-medium ${statusTextColor}`}>
            <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="max-w-[165px] truncate">{statusLabel}</span>
          </div>

          <div className="mt-1 flex items-baseline justify-center">
            <span className="font-display text-6xl sm:text-[68px] font-bold tracking-tight text-slate-50 tabular-nums leading-none">
              {levelClamped}
            </span>
            <span className="ml-1 font-mono text-xl font-semibold text-slate-400">%</span>
          </div>

          <div className="mt-3 flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
            <span>
              {t.monitor.targetStopLimit}: <strong className="text-slate-200">{maxLimit}%</strong>
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {guardArmed ? t.monitor.guardArmed : t.monitor.guardStandby}
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {t.monitor.lowFloor} {lowLimit}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
