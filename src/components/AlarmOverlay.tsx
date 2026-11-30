import React from 'react';
import {AlertTriangle, BatteryLow, BellOff, Clock, PlugZap} from 'lucide-react';
import {TranslationBundle} from '../i18n/translations';

interface AlarmOverlayProps {
  type: 'max' | 'low';
  level: number;
  limit: number;
  t: TranslationBundle;
  onStop: () => void;
  onSnooze: () => void;
}

export const AlarmOverlay: React.FC<AlarmOverlayProps> = ({
  type,
  level,
  limit,
  t,
  onStop,
  onSnooze,
}) => {
  const isMax = type === 'max';

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="voltguard-alarm-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070A]/95 backdrop-blur-md p-4"
    >
      <div
        className={`w-full max-w-md rounded-2xl border p-6 sm:p-8 text-center ${
          isMax ? 'border-rose-500/60 bg-[#0D1117]' : 'border-amber-500/60 bg-[#0D1117]'
        }`}
      >
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            isMax ? 'bg-rose-500/15 text-rose-400' : 'bg-amber-500/15 text-amber-400'
          }`}
        >
          {isMax ? <PlugZap className="h-8 w-8" /> : <BatteryLow className="h-8 w-8" />}
        </div>

        <div className="mt-5 font-mono text-6xl font-bold tabular-nums text-white">
          {level}
          <span className="text-2xl text-slate-400 ml-1">%</span>
        </div>

        <div
          className={`mt-2 inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider ${
            isMax ? 'text-rose-400' : 'text-amber-400'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Target {limit}%</span>
        </div>

        <h2
          id="voltguard-alarm-heading"
          className="mt-3 font-display text-2xl font-bold text-white"
        >
          {isMax ? t.alarm.maxTitle : t.alarm.lowTitle}
        </h2>

        <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
          {isMax ? t.alarm.maxBody : t.alarm.lowBody}
        </p>

        <div className="mt-7 flex flex-col gap-3">
          <button
            type="button"
            onClick={onStop}
            className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition active:scale-[0.98] cursor-pointer ${
              isMax
                ? 'bg-rose-500 text-white hover:bg-rose-400'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            <BellOff className="h-4 w-4" aria-hidden="true" />
            <span>{t.alarm.stopButton}</span>
          </button>

          {isMax && level < 98 && (
            <button
              type="button"
              onClick={onSnooze}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition cursor-pointer"
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>{t.alarm.snoozeButton}</span>
            </button>
          )}
        </div>

        {isMax && (
          <p className="mt-5 text-xs text-slate-500 leading-relaxed">{t.alarm.unplugHint}</p>
        )}
      </div>
    </div>
  );
};
