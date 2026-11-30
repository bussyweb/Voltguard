/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useState} from 'react';
import {Activity, BellRing, Code2, Gauge, Languages, Moon} from 'lucide-react';
import {
  ActiveAlarm,
  ChargeSession,
  GuardSettings,
  Language,
  NavTab,
} from './types/battery';
import {TRANSLATIONS} from './i18n/translations';
import {voltAudioEngine} from './utils/audioEngine';
import {computeSessionWear} from './utils/batteryHealth';
import {useBatteryMonitor} from './hooks/useBatteryMonitor';
import {useWakeLock} from './hooks/useWakeLock';
import {usePWAInstall} from './hooks/usePWAInstall';
import {MonitorView} from './components/MonitorView';
import {HealthView} from './components/HealthView';
import {AlertsView} from './components/AlertsView';
import {AndroidApkView} from './components/AndroidApkView';
import {AlarmOverlay} from './components/AlarmOverlay';
import {NightDockOverlay} from './components/NightDockOverlay';
import {PWAInstallButton} from './components/PWAInstallButton';
import {OfflineIndicator} from './components/OfflineIndicator';

const SETTINGS_STORAGE_KEY = 'voltguard_settings_v1';
const HISTORY_STORAGE_KEY = 'voltguard_history_v1';

const DEFAULT_SETTINGS: GuardSettings = {
  maxLimit: 90,
  lowLimit: 20,
  lowAlertEnabled: true,
  alarmTone: 'pulse',
  volume: 0.85,
  voiceEnabled: true,
  vibrationEnabled: true,
  wakeLockEnabled: true,
  language: 'en',
  guardArmed: false,
};

function loadStoredSettings(): GuardSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return {...DEFAULT_SETTINGS, ...JSON.parse(raw)};
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadStoredHistory(): ChargeSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [settings, setSettings] = useState<GuardSettings>(loadStoredSettings);
  const [sessions, setSessions] = useState<ChargeSession[]>(loadStoredHistory);
  const [activeTab, setActiveTab] = useState<NavTab>('monitor');
  const [nightDockOpen, setNightDockOpen] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const [alarm, setAlarm] = useState<ActiveAlarm>({
    type: null,
    triggeredAt: null,
    snoozedUntilLevel: null,
    acknowledgedAtLevel: null,
  });

  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const t = TRANSLATIONS[settings.language];
  const {isInstallable, isIOS} = usePWAInstall();

  // Persist settings locally for offline PWA operation
  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Persist charge session history locally
  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(sessions.slice(0, 40)));
    } catch {
      // Ignore storage quota errors
    }
  }, [sessions]);

  const handleSessionCompleted = useCallback(
    (evt: {
      startedAt: number;
      endedAt: number;
      startLevel: number;
      endLevel: number;
      source: 'hardware' | 'simulator';
    }) => {
      const durationMinutes = Math.max(1, Math.round((evt.endedAt - evt.startedAt) / 60000));
      const status: ChargeSession['status'] =
        evt.endLevel > settings.maxLimit + 1
          ? 'overcharged'
          : evt.endLevel >= settings.maxLimit - 3
            ? 'optimal'
            : 'partial';

      const record: ChargeSession = {
        id: `${evt.endedAt}-${Math.random().toString(36).slice(2, 7)}`,
        startedAt: evt.startedAt,
        endedAt: evt.endedAt,
        startLevel: evt.startLevel,
        endLevel: evt.endLevel,
        durationMinutes,
        maxLimitAtSession: settings.maxLimit,
        status,
        estimatedCycleWear: computeSessionWear(evt.startLevel, evt.endLevel),
        source: evt.source,
      };

      setSessions((prev) => [record, ...prev].slice(0, 40));
    },
    [settings.maxLimit]
  );

  const {
    telemetry,
    switchSource,
    setSimLevel,
    toggleSimCharging,
    simAutoCharging,
    setSimAutoCharging,
  } = useBatteryMonitor(handleSessionCompleted);

  // Screen Wake Lock keeps Android Chrome awake while charging or in Night Dock
  const shouldKeepAwake =
    (settings.guardArmed && settings.wakeLockEnabled && telemetry.charging) || nightDockOpen;
  const wakeLock = useWakeLock(shouldKeepAwake);

  const updateSettings = useCallback((patch: Partial<GuardSettings>) => {
    setSettings((prev) => ({...prev, ...patch}));
  }, []);

  const requestNotifications = useCallback(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    void Notification.requestPermission().then((perm) => {
      setNotificationPermission(perm);
    });
  }, []);

  const toggleGuard = useCallback(() => {
    const unlocked = voltAudioEngine.unlock();
    setAudioUnlocked(unlocked);

    setSettings((prev) => {
      const nextArmed = !prev.guardArmed;
      if (!nextArmed) {
        voltAudioEngine.stopAll();
        setAlarm({
          type: null,
          triggeredAt: null,
          snoozedUntilLevel: null,
          acknowledgedAtLevel: null,
        });
      } else if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'default'
      ) {
        void Notification.requestPermission().then((perm) => setNotificationPermission(perm));
      }
      return {...prev, guardArmed: nextArmed};
    });
  }, []);

  const stopActiveAlarm = useCallback(() => {
    voltAudioEngine.stopAll();
    setAlarm((prev) => ({
      ...prev,
      type: null,
      triggeredAt: null,
      acknowledgedAtLevel: telemetry.level,
    }));
  }, [telemetry.level]);

  const snoozeActiveAlarm = useCallback(() => {
    voltAudioEngine.stopAll();
    setAlarm({
      type: null,
      triggeredAt: null,
      snoozedUntilLevel: Math.min(100, telemetry.level + 2),
      acknowledgedAtLevel: null,
    });
  }, [telemetry.level]);

  // Core charge-limit & low-battery threshold monitor
  useEffect(() => {
    if (!settings.guardArmed) return;

    // Auto-clear max alarm if charger is unplugged
    if (!telemetry.charging && alarm.type === 'max') {
      voltAudioEngine.stopAll();
      setAlarm({
        type: null,
        triggeredAt: null,
        snoozedUntilLevel: null,
        acknowledgedAtLevel: null,
      });
      return;
    }

    // Auto-clear low alarm if charger is plugged in
    if (telemetry.charging && alarm.type === 'low') {
      voltAudioEngine.stopAll();
      setAlarm({
        type: null,
        triggeredAt: null,
        snoozedUntilLevel: null,
        acknowledgedAtLevel: null,
      });
      return;
    }

    // Reset acknowledgment when level drops below maxLimit or rises above lowLimit
    if (
      alarm.acknowledgedAtLevel !== null &&
      telemetry.level < settings.maxLimit &&
      telemetry.level > settings.lowLimit
    ) {
      setAlarm((prev) => ({
        ...prev,
        acknowledgedAtLevel: null,
        snoozedUntilLevel: null,
      }));
    }

    // Trigger Max Charge Limit Alarm (e.g., 90%)
    const effectiveMaxTrigger = alarm.snoozedUntilLevel ?? settings.maxLimit;
    if (
      telemetry.charging &&
      telemetry.level >= effectiveMaxTrigger &&
      alarm.type !== 'max' &&
      (alarm.acknowledgedAtLevel === null || telemetry.level > alarm.acknowledgedAtLevel)
    ) {
      setSimAutoCharging(false);
      setAlarm({
        type: 'max',
        triggeredAt: Date.now(),
        snoozedUntilLevel: null,
        acknowledgedAtLevel: null,
      });
      voltAudioEngine.startAlarmLoop({
        type: 'max',
        tone: settings.alarmTone,
        volume: settings.volume,
        voiceEnabled: settings.voiceEnabled,
        vibrationEnabled: settings.vibrationEnabled,
        language: settings.language,
        level: telemetry.level,
        limit: settings.maxLimit,
      });
      return;
    }

    // Trigger Low Battery Warning (e.g., 20%)
    if (
      settings.lowAlertEnabled &&
      !telemetry.charging &&
      telemetry.level <= settings.lowLimit &&
      alarm.type !== 'low' &&
      (alarm.acknowledgedAtLevel === null || telemetry.level < alarm.acknowledgedAtLevel)
    ) {
      setAlarm({
        type: 'low',
        triggeredAt: Date.now(),
        snoozedUntilLevel: null,
        acknowledgedAtLevel: null,
      });
      voltAudioEngine.startAlarmLoop({
        type: 'low',
        tone: settings.alarmTone,
        volume: settings.volume,
        voiceEnabled: settings.voiceEnabled,
        vibrationEnabled: settings.vibrationEnabled,
        language: settings.language,
        level: telemetry.level,
        limit: settings.lowLimit,
      });
    }
  }, [
    settings.guardArmed,
    settings.maxLimit,
    settings.lowLimit,
    settings.lowAlertEnabled,
    settings.alarmTone,
    settings.volume,
    settings.voiceEnabled,
    settings.vibrationEnabled,
    settings.language,
    telemetry.charging,
    telemetry.level,
    alarm.type,
    alarm.snoozedUntilLevel,
    alarm.acknowledgedAtLevel,
    setSimAutoCharging,
  ]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      voltAudioEngine.stopAll();
    };
  }, []);

  const handleJumpToMaxLimit = () => {
    const unlocked = voltAudioEngine.unlock();
    setAudioUnlocked(unlocked);
    switchSource('simulator');
    toggleSimCharging(true);
    setAlarm({
      type: null,
      triggeredAt: null,
      snoozedUntilLevel: null,
      acknowledgedAtLevel: null,
    });
    setSettings((prev) => ({...prev, guardArmed: true}));
    setSimLevel(settings.maxLimit);
  };

  const handleJumpToLowLimit = () => {
    const unlocked = voltAudioEngine.unlock();
    setAudioUnlocked(unlocked);
    switchSource('simulator');
    toggleSimCharging(false);
    setAlarm({
      type: null,
      triggeredAt: null,
      snoozedUntilLevel: null,
      acknowledgedAtLevel: null,
    });
    setSettings((prev) => ({...prev, guardArmed: true, lowAlertEnabled: true}));
    setSimLevel(settings.lowLimit);
  };

  const handleTriggerFullTestAlarm = () => {
    const unlocked = voltAudioEngine.unlock();
    setAudioUnlocked(unlocked);
    setAlarm({
      type: 'max',
      triggeredAt: Date.now(),
      snoozedUntilLevel: null,
      acknowledgedAtLevel: null,
    });
    voltAudioEngine.startAlarmLoop({
      type: 'max',
      tone: settings.alarmTone,
      volume: settings.volume,
      voiceEnabled: settings.voiceEnabled,
      vibrationEnabled: settings.vibrationEnabled,
      language: settings.language,
      level: settings.maxLimit,
      limit: settings.maxLimit,
    });
  };

  const handleLogManualSnapshot = () => {
    const now = Date.now();
    const startEst = Math.max(15, telemetry.level - 25);
    const status: ChargeSession['status'] =
      telemetry.level > settings.maxLimit + 1
        ? 'overcharged'
        : telemetry.level >= settings.maxLimit - 3
          ? 'optimal'
          : 'partial';

    const record: ChargeSession = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      startedAt: now - 25 * 60000,
      endedAt: now,
      startLevel: startEst,
      endLevel: telemetry.level,
      durationMinutes: 25,
      maxLimitAtSession: settings.maxLimit,
      status,
      estimatedCycleWear: computeSessionWear(startEst, telemetry.level),
      source: telemetry.source,
    };
    setSessions((prev) => [record, ...prev].slice(0, 40));
  };

  const navItems: Array<{id: NavTab; label: string; icon: typeof Gauge}> = [
    {id: 'monitor', label: t.nav.monitor, icon: Gauge},
    {id: 'health', label: t.nav.health, icon: Activity},
    {id: 'alerts', label: t.nav.alerts, icon: BellRing},
    {id: 'apk', label: t.nav.apk, icon: Code2},
  ];

  const pageHeading = {
    monitor: {title: t.monitor.title, subtitle: t.monitor.subtitle},
    health: {title: t.health.title, subtitle: t.health.subtitle},
    alerts: {title: t.alerts.title, subtitle: t.alerts.subtitle},
    apk: {title: t.apk.title, subtitle: t.apk.subtitle},
  }[activeTab];

  const setLanguage = (lang: Language) => updateSettings({language: lang});

  return (
    <div className="min-h-screen bg-[#05070A] text-[#F1F5F9] flex flex-col">
      {/* Top Bar: Strict 3-Zone Contract (Desktop) / Compact 52px Bar (Mobile) */}
      <header className="sticky top-0 z-30 h-[52px] md:h-16 border-b border-[#1F2937] bg-[#05070A]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('monitor')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            VoltGuard
          </button>

          {/* Zone 2: 4 concise single-line nav links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition cursor-pointer ${
                    active ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary contextual action */}
          <div className="flex items-center shrink-0">
            {isInstallable || isIOS ? (
              <PWAInstallButton t={t} compact />
            ) : (
              <button
                type="button"
                onClick={() => setNightDockOpen(true)}
                className="inline-flex h-9 md:h-10 items-center justify-center gap-2 rounded-lg border border-[#1F2937] bg-[#0D1117] px-3.5 text-xs md:text-sm font-medium text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300 transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Moon className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>{t.header.nightDock}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-5 pb-24 md:py-8">
        {/* Workspace Title & Language Switcher Row */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {pageHeading.title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{pageHeading.subtitle}</p>
          </div>

          {/* English / Hinglish Segmented Toggle */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center gap-1 self-start sm:self-auto rounded-xl border border-[#1F2937] bg-[#0D1117] p-1 shrink-0"
          >
            <Languages className="w-4 h-4 text-slate-500 ml-2 mr-1 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                settings.language === 'en'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hinglish')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                settings.language === 'hinglish'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Hinglish
            </button>
          </div>
        </div>

        {/* Active View */}
        {activeTab === 'monitor' && (
          <MonitorView
            telemetry={telemetry}
            settings={settings}
            alarmType={alarm.type}
            audioUnlocked={audioUnlocked}
            wakeLockSupported={wakeLock.supported}
            wakeLockActive={wakeLock.isActive}
            simAutoCharging={simAutoCharging}
            t={t}
            onToggleGuard={toggleGuard}
            onUpdateSettings={updateSettings}
            onOpenNightDock={() => setNightDockOpen(true)}
            onSwitchSource={switchSource}
            onSetSimLevel={setSimLevel}
            onToggleSimCharging={toggleSimCharging}
            onToggleSimAutoCharge={() => {
              voltAudioEngine.unlock();
              setAudioUnlocked(true);
              toggleSimCharging(true);
              setSimAutoCharging((prev) => !prev);
            }}
            onJumpToMaxLimit={handleJumpToMaxLimit}
            onJumpToLowLimit={handleJumpToLowLimit}
          />
        )}

        {activeTab === 'health' && (
          <HealthView
            telemetry={telemetry}
            settings={settings}
            sessions={sessions}
            t={t}
            onLogManualSnapshot={handleLogManualSnapshot}
            onClearHistory={() => setSessions([])}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsView
            settings={settings}
            notificationPermission={notificationPermission}
            t={t}
            onUpdateSettings={updateSettings}
            onRequestNotifications={requestNotifications}
            onTriggerTestAlarm={handleTriggerFullTestAlarm}
          />
        )}

        {activeTab === 'apk' && <AndroidApkView settings={settings} t={t} />}
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Navigation Bar (64px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#1F2937] bg-[#05070A]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  active ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline PWA Banner */}
      <OfflineIndicator t={t} />

      {/* Full-Screen Unplug / Low-Battery Alarm Overlay */}
      {alarm.type && (
        <AlarmOverlay
          type={alarm.type}
          level={telemetry.level}
          limit={alarm.type === 'max' ? settings.maxLimit : settings.lowLimit}
          t={t}
          onStop={stopActiveAlarm}
          onSnooze={snoozeActiveAlarm}
        />
      )}

      {/* Pure Black OLED Night Charging Dock Overlay */}
      {nightDockOpen && !alarm.type && (
        <NightDockOverlay
          telemetry={telemetry}
          maxLimit={settings.maxLimit}
          guardArmed={settings.guardArmed}
          wakeLockActive={wakeLock.isActive}
          t={t}
          onClose={() => setNightDockOpen(false)}
        />
      )}
    </div>
  );
}
