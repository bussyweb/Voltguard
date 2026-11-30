export type Language = 'en' | 'hinglish';

export type NavTab = 'monitor' | 'health' | 'alerts' | 'apk';

export type AlarmToneId = 'pulse' | 'siren' | 'bell' | 'radar';

export type TelemetrySource = 'hardware' | 'simulator';

export interface GuardSettings {
  maxLimit: number;
  lowLimit: number;
  lowAlertEnabled: boolean;
  alarmTone: AlarmToneId;
  volume: number;
  voiceEnabled: boolean;
  vibrationEnabled: boolean;
  wakeLockEnabled: boolean;
  language: Language;
  guardArmed: boolean;
}

export interface BatteryTelemetry {
  level: number; // 0 - 100 integer
  charging: boolean;
  chargingTime: number; // seconds or Infinity
  dischargingTime: number; // seconds or Infinity
  source: TelemetrySource;
  hardwareSupported: boolean;
  chargeRatePerMin: number | null; // % per minute
  lastUpdated: number;
}

export interface ChargeSession {
  id: string;
  startedAt: number;
  endedAt: number;
  startLevel: number;
  endLevel: number;
  durationMinutes: number;
  maxLimitAtSession: number;
  status: 'optimal' | 'overcharged' | 'partial';
  estimatedCycleWear: number;
  source: TelemetrySource;
}

export interface ActiveAlarm {
  type: 'max' | 'low' | null;
  triggeredAt: number | null;
  snoozedUntilLevel: number | null;
  acknowledgedAtLevel: number | null;
}

export type StressZone = 'low' | 'optimal' | 'safe-cap' | 'high-stress';
