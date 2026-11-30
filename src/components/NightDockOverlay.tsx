import React from 'react';
import {BatteryCharging, Moon, ShieldCheck, X} from 'lucide-react';
import {BatteryTelemetry} from '../types/battery';
import {TranslationBundle} from '../i18n/translations';

interface NightDockOverlayProps {
  telemetry: BatteryTelemetry;
  maxLimit: number;
  guardArmed: boolean;
  wakeLockActive: boolean;
  t: TranslationBundle;
  onClose: () => void;
}

export const NightDockOverlay: React.FC<NightDockOverlayProps> = ({
  telemetry,
  maxLimit,
  guardArmed,
  wakeLockActive,
  t,
  onClose,
}) => {
  const isAtLimit = telemetry.charging && telemetry.level >= maxLimit;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.dock.title}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black px-6 py-10 text-center select-none"
    >
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Moon className="h-4 w-4 text-emerald-600" aria-hidden="true" />
        <span>{t.dock.title}</span>
      </div>

      <div className="flex flex-col items-center">
        <div
          className={`font-display text-[112px] sm:text-[148px] font-bold leading-none tabular-nums tracking-tight ${
            isAtLimit ? 'text-rose-500' : 'text-emerald-500/85'
          }`}
        >
          {telemetry.level}
          <span className="text-4xl sm:text-5xl font-mono text-slate-600 ml-1">%</span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <BatteryCharging className="h-4 w-4 text-emerald-500/80" aria-hidden="true" />
            <span>{telemetry.charging ? t.monitor.statusCharging : t.monitor.statusDischarging}</span>
          </span>
          <span aria-hidden="true" className="text-slate-700">
            ·
          </span>
          <span className="font-mono tabular-nums">
            {t.dock.stopAt} <strong className="text-slate-200">{maxLimit}%</strong>
          </span>
          <span aria-hidden="true" className="text-slate-700">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-500/80" aria-hidden="true" />
            <span>{guardArmed ? t.dock.guardOn : t.dock.guardOff}</span>
          </span>
        </div>

        {wakeLockActive && (
          <p className="mt-3 text-xs font-mono text-emerald-600">{t.dock.wakeLockOn}</p>
        )}
      </div>

      <div className="flex flex-col items-center gap-4">
        <p className="max-w-xs text-xs text-slate-600">{t.dock.tapToWake}</p>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0D1117] px-6 py-3 text-sm font-medium text-slate-200 hover:bg-slate-800 transition cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span>{t.dock.exit}</span>
        </button>
      </div>
    </div>
  );
};
