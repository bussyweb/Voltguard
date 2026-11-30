import React from 'react';
import {
  Activity,
  BatteryCharging,
  Clock,
  Cpu,
  FlaskConical,
  Moon,
  Play,
  Plug,
  Shield,
  ShieldCheck,
  Sliders,
  Square,
  Unplug,
  Zap,
} from 'lucide-react';
import {BatteryTelemetry, GuardSettings, TelemetrySource} from '../types/battery';
import {TranslationBundle} from '../i18n/translations';
import {estimateTimeToLimitSeconds, formatDurationSeconds, getStressZone} from '../utils/batteryHealth';
import {RadialBatteryGauge} from './RadialBatteryGauge';

interface MonitorViewProps {
  telemetry: BatteryTelemetry;
  settings: GuardSettings;
  alarmType: 'max' | 'low' | null;
  audioUnlocked: boolean;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  simAutoCharging: boolean;
  t: TranslationBundle;
  onToggleGuard: () => void;
  onUpdateSettings: (patch: Partial<GuardSettings>) => void;
  onOpenNightDock: () => void;
  onSwitchSource: (source: TelemetrySource) => void;
  onSetSimLevel: (level: number) => void;
  onToggleSimCharging: (charging?: boolean) => void;
  onToggleSimAutoCharge: () => void;
  onJumpToMaxLimit: () => void;
  onJumpToLowLimit: () => void;
}

export const MonitorView: React.FC<MonitorViewProps> = ({
  telemetry,
  settings,
  alarmType,
  audioUnlocked,
  wakeLockSupported,
  wakeLockActive,
  simAutoCharging,
  t,
  onToggleGuard,
  onUpdateSettings,
  onOpenNightDock,
  onSwitchSource,
  onSetSimLevel,
  onToggleSimCharging,
  onToggleSimAutoCharge,
  onJumpToMaxLimit,
  onJumpToLowLimit,
}) => {
  const stressZone = getStressZone(telemetry.level, settings.lowLimit, settings.maxLimit);

  const stressMeta = {
    low: {
      label: t.stress.lowLabel,
      desc: t.stress.lowDesc,
      color: 'text-amber-400',
    },
    optimal: {
      label: t.stress.optimalLabel,
      desc: t.stress.optimalDesc,
      color: 'text-emerald-400',
    },
    'safe-cap': {
      label: t.stress.safeCapLabel,
      desc: t.stress.safeCapDesc,
      color: 'text-emerald-300',
    },
    'high-stress': {
      label: t.stress.highStressLabel,
      desc: t.stress.highStressDesc,
      color: 'text-rose-400',
    },
  }[stressZone];

  const estLimitSec = estimateTimeToLimitSeconds(
    telemetry.level,
    settings.maxLimit,
    telemetry.charging,
    telemetry.chargingTime,
    telemetry.chargeRatePerMin
  );

  const timeToLimitLabel = (() => {
    if (!telemetry.charging) return t.monitor.unplugged;
    if (telemetry.level >= settings.maxLimit) return t.monitor.reached;
    if (estLimitSec === null) return t.monitor.calculating;
    return formatDurationSeconds(estLimitSec) ?? t.monitor.calculating;
  })();

  const runtimeLabel = (() => {
    if (telemetry.charging) {
      const toFull = formatDurationSeconds(telemetry.chargingTime);
      return toFull ? `${toFull} (100%)` : t.monitor.calculating;
    }
    return formatDurationSeconds(telemetry.dischargingTime) ?? t.monitor.calculating;
  })();

  const presets = [80, 85, 90];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Focal Column: Radial Gauge + Primary Guard Controls */}
      <section className="lg:col-span-5 rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6 sm:p-7 flex flex-col items-center">
        <div className="w-full flex items-center justify-between gap-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
            {telemetry.source === 'hardware' ? (
              <Cpu className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <FlaskConical className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            )}
            <span>
              {telemetry.source === 'hardware' ? t.monitor.sourceHardware : t.monitor.sourceSimulator}
            </span>
          </span>
          <span className="font-mono tabular-nums text-slate-500">
            {settings.lowLimit}%–{settings.maxLimit}%
          </span>
        </div>

        <div className="my-4">
          <RadialBatteryGauge
            telemetry={telemetry}
            maxLimit={settings.maxLimit}
            lowLimit={settings.lowLimit}
            guardArmed={settings.guardArmed}
            alarmType={alarmType}
            t={t}
          />
        </div>

        {/* Primary CTA: Activate / Pause Charge Guard */}
        <div className="w-full space-y-3">
          <button
            type="button"
            onClick={onToggleGuard}
            className={`w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-sm font-semibold transition active:scale-[0.98] cursor-pointer ${
              settings.guardArmed
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/20'
                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
            }`}
          >
            {settings.guardArmed ? (
              <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <Shield className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
            <span>{settings.guardArmed ? t.monitor.disarmGuard : t.monitor.activateGuard}</span>
          </button>

          <button
            type="button"
            onClick={onOpenNightDock}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#1F2937] bg-[#05070A] px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-[#141B24] transition cursor-pointer"
          >
            <Moon className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{t.monitor.openNightDock}</span>
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-500 text-center">
          {audioUnlocked ? t.monitor.audioReady : t.monitor.tapToUnlockAudio}
        </p>

        {/* Quick Stop-Charge Limit Presets */}
        <div className="mt-6 pt-5 border-t border-[#1F2937] w-full">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
            <span>{t.monitor.quickPresets}</span>
            <span className="font-mono tabular-nums text-emerald-400">{settings.maxLimit}%</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {presets.map((preset) => {
              const active = settings.maxLimit === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onUpdateSettings({maxLimit: preset})}
                  className={`min-h-[44px] rounded-xl font-mono text-sm font-semibold tabular-nums transition cursor-pointer ${
                    active
                      ? 'bg-emerald-500 text-slate-950'
                      : 'border border-[#1F2937] bg-[#05070A] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {preset}%
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Right Column: Telemetry Grid + Simulator + No-Root Explainer */}
      <div className="lg:col-span-7 space-y-6">
        {/* Live Telemetry Panel */}
        <section className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <h2 className="font-display text-lg font-semibold text-white">
              {t.monitor.telemetryHeading}
            </h2>
            <span className="text-xs text-slate-400">
              {t.monitor.metricWakeLock}:{' '}
              <strong
                className={
                  wakeLockActive ? 'text-emerald-400 font-medium' : 'text-slate-300 font-medium'
                }
              >
                {!wakeLockSupported
                  ? t.monitor.wakeLockUnsupported
                  : wakeLockActive
                    ? t.monitor.wakeLockActive
                    : t.monitor.wakeLockOff}
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#05070A] border border-[#1F2937] p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <BatteryCharging className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>{t.monitor.metricState}</span>
              </div>
              <div className="mt-2 font-display text-xl font-semibold text-slate-100">
                {telemetry.charging ? t.monitor.statusCharging : t.monitor.statusDischarging}
              </div>
              <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                {t.monitor.metricTimeRemaining}: {runtimeLabel}
              </div>
            </div>

            <div className="rounded-xl bg-[#05070A] border border-[#1F2937] p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Clock className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>
                  {t.monitor.metricTimeToLimit} ({settings.maxLimit}%)
                </span>
              </div>
              <div className="mt-2 font-mono text-xl font-semibold text-slate-100 tabular-nums">
                {timeToLimitLabel}
              </div>
              <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                {t.monitor.metricChargeSpeed}:{' '}
                {telemetry.chargeRatePerMin
                  ? `${telemetry.chargeRatePerMin}% / min`
                  : telemetry.charging
                    ? '~1.1% / min'
                    : '—'}
              </div>
            </div>

            <div className="sm:col-span-2 rounded-xl bg-[#05070A] border border-[#1F2937] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Activity className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>{t.monitor.metricStressZone}</span>
                </div>
                <div className={`mt-1.5 font-display text-lg font-semibold ${stressMeta.color}`}>
                  {stressMeta.label}
                </div>
              </div>
              <p className="text-xs text-slate-400 sm:text-right sm:max-w-xs leading-relaxed">
                {stressMeta.desc}
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Alarm Test & Charging Simulator */}
        <section className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                {t.monitor.simulatorTitle}
              </h2>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed max-w-xl">
                {t.monitor.simulatorDesc}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#05070A] border border-[#1F2937] shrink-0">
              <button
                type="button"
                disabled={!telemetry.hardwareSupported}
                onClick={() => onSwitchSource('hardware')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  telemetry.source === 'hardware'
                    ? 'bg-[#141B24] text-emerald-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.monitor.useLiveBattery}
              </button>
              <button
                type="button"
                onClick={() => onSwitchSource('simulator')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  telemetry.source === 'simulator'
                    ? 'bg-[#141B24] text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.monitor.enableSimulator}
              </button>
            </div>
          </div>

          {!telemetry.hardwareSupported && (
            <p className="mt-4 rounded-xl bg-[#05070A] border border-amber-500/30 px-4 py-3 text-xs text-amber-200/90 leading-relaxed">
              {t.monitor.hardwareUnavailableNote}
            </p>
          )}

          {telemetry.source === 'simulator' ? (
            <div className="mt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    <span>{t.monitor.simBatteryLevel}</span>
                  </span>
                  <span className="font-mono text-sm font-semibold text-white tabular-nums">
                    {telemetry.level}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  step={1}
                  value={telemetry.level}
                  onChange={(e) => onSetSimLevel(Number(e.target.value))}
                  aria-label={t.monitor.simBatteryLevel}
                  className="w-full volt-slider"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleSimCharging()}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    telemetry.charging
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                      : 'bg-[#05070A] text-slate-200 border border-[#1F2937] hover:border-slate-600'
                  }`}
                >
                  {telemetry.charging ? (
                    <Unplug className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Plug className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {telemetry.charging ? t.monitor.simUnplug : t.monitor.simPlugIn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSimAutoCharge}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    simAutoCharging
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-[#05070A] text-slate-200 border border-[#1F2937] hover:border-slate-600'
                  }`}
                >
                  {simAutoCharging ? (
                    <Square className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {simAutoCharging ? t.monitor.simStopFastCharge : t.monitor.simFastCharge}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onJumpToMaxLimit}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25 transition cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {t.monitor.simTest90Now} ({settings.maxLimit}%)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onJumpToLowLimit}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 transition cursor-pointer whitespace-nowrap"
                >
                  <span className="truncate">
                    {t.monitor.simTest20Now} ({settings.lowLimit}%)
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#05070A] border border-[#1F2937] px-4 py-3 text-xs text-slate-400">
              <span>{t.monitor.sourceHardware}</span>
              <button
                type="button"
                onClick={() => onSwitchSource('simulator')}
                className="text-emerald-400 font-medium hover:text-emerald-300 whitespace-nowrap cursor-pointer"
              >
                {t.monitor.enableSimulator} →
              </button>
            </div>
          )}
        </section>

        {/* Transparent No-Root Hardware Explanation */}
        <section className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6">
          <h3 className="font-display text-base font-semibold text-white">
            {t.monitor.noRootCardTitle}
          </h3>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">{t.monitor.noRootCardBody}</p>
        </section>
      </div>
    </div>
  );
};
