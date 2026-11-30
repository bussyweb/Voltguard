import React, {useState} from 'react';
import {
  Bell,
  BellRing,
  Check,
  Play,
  Smartphone,
  Square,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {AlarmToneId, GuardSettings} from '../types/battery';
import {TranslationBundle} from '../i18n/translations';
import {voltAudioEngine} from '../utils/audioEngine';

interface AlertsViewProps {
  settings: GuardSettings;
  notificationPermission: NotificationPermission | 'unsupported';
  t: TranslationBundle;
  onUpdateSettings: (patch: Partial<GuardSettings>) => void;
  onRequestNotifications: () => void;
  onTriggerTestAlarm: () => void;
}

const TONE_IDS: AlarmToneId[] = ['pulse', 'siren', 'bell', 'radar'];

export const AlertsView: React.FC<AlertsViewProps> = ({
  settings,
  notificationPermission,
  t,
  onUpdateSettings,
  onRequestNotifications,
  onTriggerTestAlarm,
}) => {
  const [previewingTone, setPreviewingTone] = useState<AlarmToneId | null>(null);

  const handlePreview = (tone: AlarmToneId) => {
    if (previewingTone === tone) {
      voltAudioEngine.stopAll();
      setPreviewingTone(null);
      return;
    }
    setPreviewingTone(tone);
    voltAudioEngine.previewTone(tone, settings.volume);
    window.setTimeout(() => {
      setPreviewingTone((curr) => (curr === tone ? null : curr));
    }, 1250);
  };

  const handleTestVoice = () => {
    voltAudioEngine.unlock();
    voltAudioEngine.speak(t.alarm.voiceMax(settings.maxLimit), settings.language);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Charge Threshold Sliders & Audio Ringtone Studio */}
      <div className="lg:col-span-7 space-y-6">
        <section className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6 space-y-6">
          <h2 className="font-display text-lg font-semibold text-white">
            {t.alerts.thresholdsHeading}
          </h2>

          {/* Max Charge Limit Slider */}
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">{t.alerts.maxLimitTitle}</h3>
                <p className="mt-0.5 text-xs text-slate-400">{t.alerts.maxLimitDesc}</p>
              </div>
              <span className="font-mono text-2xl font-bold text-emerald-400 tabular-nums shrink-0">
                {settings.maxLimit}%
              </span>
            </div>
            <input
              type="range"
              min={60}
              max={98}
              step={1}
              value={settings.maxLimit}
              onChange={(e) => onUpdateSettings({maxLimit: Number(e.target.value)})}
              aria-label={t.alerts.maxLimitTitle}
              className="mt-4 w-full volt-slider"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-500 tabular-nums">
              <span>60%</span>
              <span>80%</span>
              <span>90%</span>
              <span>98%</span>
            </div>
          </div>

          <div className="border-t border-[#1F2937] pt-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">{t.alerts.lowLimitTitle}</h3>
                <p className="mt-0.5 text-xs text-slate-400">{t.alerts.lowLimitDesc}</p>
              </div>
              <span className="font-mono text-2xl font-bold text-amber-400 tabular-nums shrink-0">
                {settings.lowLimit}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={35}
              step={1}
              value={settings.lowLimit}
              disabled={!settings.lowAlertEnabled}
              onChange={(e) => onUpdateSettings({lowLimit: Number(e.target.value)})}
              aria-label={t.alerts.lowLimitTitle}
              className="mt-4 w-full volt-slider volt-slider-amber disabled:opacity-40"
            />
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-slate-300">{t.alerts.enableLowAlert}</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.lowAlertEnabled}
                onClick={() => onUpdateSettings({lowAlertEnabled: !settings.lowAlertEnabled})}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition cursor-pointer ${
                  settings.lowAlertEnabled ? 'bg-amber-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-slate-950 transition ${
                    settings.lowAlertEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Offline Alarm Ringtone Selector */}
        <section className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6">
          <h2 className="font-display text-lg font-semibold text-white">
            {t.alerts.soundHeading}
          </h2>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TONE_IDS.map((toneId) => {
              const selected = settings.alarmTone === toneId;
              const isPlaying = previewingTone === toneId;
              const meta = t.alerts.toneLabels[toneId];

              return (
                <div
                  key={toneId}
                  onClick={() => onUpdateSettings({alarmTone: toneId})}
                  className={`rounded-xl border p-4 transition cursor-pointer flex flex-col justify-between gap-3 ${
                    selected
                      ? 'border-emerald-500/60 bg-emerald-500/10'
                      : 'border-[#1F2937] bg-[#05070A] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-white">{meta.name}</div>
                      <p className="mt-1 text-xs text-slate-400 leading-relaxed">{meta.desc}</p>
                    </div>
                    {selected && (
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateSettings({alarmTone: toneId});
                      handlePreview(toneId);
                    }}
                    className="min-h-[38px] self-start inline-flex items-center gap-1.5 rounded-lg border border-[#1F2937] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition cursor-pointer"
                  >
                    {isPlaying ? (
                      <Square className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                    ) : (
                      <Play className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    )}
                    <span>{isPlaying ? t.alerts.stopPreview : t.alerts.preview}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Volume Slider */}
          <div className="mt-5 pt-5 border-t border-[#1F2937]">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
                {settings.volume > 0 ? (
                  <Volume2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-500" aria-hidden="true" />
                )}
                <span>{t.alerts.volumeLabel}</span>
              </span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {Math.round(settings.volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) => onUpdateSettings({volume: Number(e.target.value)})}
              aria-label={t.alerts.volumeLabel}
              className="w-full volt-slider"
            />
          </div>
        </section>
      </div>

      {/* Right Column: Voice, Vibration, Wake Lock & Notification Controls */}
      <div className="lg:col-span-5 space-y-6">
        <section className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-white">
            {t.alerts.voiceVibrationHeading}
          </h2>

          {/* Spoken Voice Alert */}
          <div className="rounded-xl border border-[#1F2937] bg-[#05070A] p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-100">{t.alerts.voiceTitle}</div>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">{t.alerts.voiceDesc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.voiceEnabled}
                onClick={() => onUpdateSettings({voiceEnabled: !settings.voiceEnabled})}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
                  settings.voiceEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-slate-950 transition ${
                    settings.voiceEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <button
              type="button"
              onClick={handleTestVoice}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#1F2937] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-slate-800 transition cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.alerts.testVoice}</span>
            </button>
          </div>

          {/* Vibration */}
          <div className="rounded-xl border border-[#1F2937] bg-[#05070A] p-4 flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-100">
                <Smartphone className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>{t.alerts.vibrationTitle}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">{t.alerts.vibrationDesc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.vibrationEnabled}
              onClick={() => onUpdateSettings({vibrationEnabled: !settings.vibrationEnabled})}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
                settings.vibrationEnabled ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-slate-950 transition ${
                  settings.vibrationEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Screen Keep-Awake Guard */}
          <div className="rounded-xl border border-[#1F2937] bg-[#05070A] p-4 flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-100">
                <Sun className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>{t.alerts.wakeLockTitle}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">{t.alerts.wakeLockDesc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.wakeLockEnabled}
              onClick={() => onUpdateSettings({wakeLockEnabled: !settings.wakeLockEnabled})}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
                settings.wakeLockEnabled ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-slate-950 transition ${
                  settings.wakeLockEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Notification Permission */}
          <div className="rounded-xl border border-[#1F2937] bg-[#05070A] p-4 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-100">
              <Bell className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              <span>{t.alerts.notificationsTitle}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {notificationPermission === 'granted'
                ? t.alerts.notificationsGranted
                : notificationPermission === 'denied'
                  ? t.alerts.notificationsDenied
                  : t.alerts.notificationsDefault}
            </p>
            {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={onRequestNotifications}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.alerts.enableNotifications}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onTriggerTestAlarm}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 active:scale-[0.98] transition cursor-pointer"
          >
            <BellRing className="w-4 h-4" aria-hidden="true" />
            <span>{t.alerts.testFullAlarm}</span>
          </button>
        </section>
      </div>
    </div>
  );
};
