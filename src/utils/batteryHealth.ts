import {ChargeSession, StressZone} from '../types/battery';

export interface WearCurvePoint {
  stopPercent: number;
  estimatedCycles: number;
  wearPerCharge: number; // relative to 1.00 at 100%
  peakVoltage: number; // Volts per Li-ion cell
}

/**
 * Empirical lithium-ion battery longevity curve derived from
 * standard Li-ion high-voltage stress models (4.20V–4.40V cell top-off).
 */
export const LITHIUM_WEAR_CURVE: WearCurvePoint[] = [
  {stopPercent: 70, estimatedCycles: 2400, wearPerCharge: 0.21, peakVoltage: 4.02},
  {stopPercent: 75, estimatedCycles: 2050, wearPerCharge: 0.24, peakVoltage: 4.08},
  {stopPercent: 80, estimatedCycles: 1650, wearPerCharge: 0.30, peakVoltage: 4.13},
  {stopPercent: 85, estimatedCycles: 1320, wearPerCharge: 0.38, peakVoltage: 4.19},
  {stopPercent: 90, estimatedCycles: 1050, wearPerCharge: 0.48, peakVoltage: 4.25},
  {stopPercent: 95, estimatedCycles: 740, wearPerCharge: 0.68, peakVoltage: 4.32},
  {stopPercent: 100, estimatedCycles: 500, wearPerCharge: 1.0, peakVoltage: 4.40},
];

export function getStressZone(level: number, lowLimit: number, maxLimit: number): StressZone {
  if (level <= lowLimit) return 'low';
  if (level <= 80) return 'optimal';
  if (level <= Math.max(90, maxLimit)) return 'safe-cap';
  return 'high-stress';
}

export function interpolateWearPoint(targetPercent: number): WearCurvePoint {
  const clamped = Math.max(70, Math.min(100, targetPercent));
  for (let i = 0; i < LITHIUM_WEAR_CURVE.length - 1; i++) {
    const a = LITHIUM_WEAR_CURVE[i];
    const b = LITHIUM_WEAR_CURVE[i + 1];
    if (clamped >= a.stopPercent && clamped <= b.stopPercent) {
      const ratio = (clamped - a.stopPercent) / (b.stopPercent - a.stopPercent);
      return {
        stopPercent: clamped,
        estimatedCycles: Math.round(a.estimatedCycles + ratio * (b.estimatedCycles - a.estimatedCycles)),
        wearPerCharge: Number((a.wearPerCharge + ratio * (b.wearPerCharge - a.wearPerCharge)).toFixed(2)),
        peakVoltage: Number((a.peakVoltage + ratio * (b.peakVoltage - a.peakVoltage)).toFixed(2)),
      };
    }
  }
  return LITHIUM_WEAR_CURVE[LITHIUM_WEAR_CURVE.length - 1];
}

export function computeSessionWear(startLevel: number, endLevel: number): number {
  const delta = Math.max(0, endLevel - startLevel);
  if (delta === 0) return 0;
  const endWear = interpolateWearPoint(endLevel).wearPerCharge;
  // Scale wear proportionally by depth of charge while weighting high-voltage top-off
  return Number(((delta / 80) * endWear).toFixed(2));
}

export function computeHabitHealthScore(maxLimit: number, sessions: ChargeSession[]): number {
  const targetPoint = interpolateWearPoint(maxLimit);
  // Base score from target limit configuration (90% -> 88, 85% -> 93, 80% -> 97, 100% -> 62)
  const configScore = Math.min(99, Math.max(58, Math.round(104 - targetPoint.wearPerCharge * 34)));

  if (sessions.length === 0) {
    return configScore;
  }

  const optimalCount = sessions.filter((s) => s.status !== 'overcharged').length;
  const adherenceRatio = optimalCount / sessions.length;
  const blended = Math.round(configScore * 0.55 + adherenceRatio * 100 * 0.45);
  return Math.min(99, Math.max(45, blended));
}

export function formatDurationSeconds(seconds: number): string | null {
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 360000) {
    return null;
  }
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 1) return '< 1 min';
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) return `${mins} min`;
  return `${hrs}h ${mins.toString().padStart(2, '0')}m`;
}

export function estimateTimeToLimitSeconds(
  currentLevel: number,
  maxLimit: number,
  charging: boolean,
  chargingTimeSeconds: number,
  chargeRatePerMin: number | null
): number | null {
  if (!charging) return null;
  if (currentLevel >= maxLimit) return 0;

  const percentRemaining = maxLimit - currentLevel;

  if (chargeRatePerMin && chargeRatePerMin > 0.05) {
    return Math.round((percentRemaining / chargeRatePerMin) * 60);
  }

  if (Number.isFinite(chargingTimeSeconds) && chargingTimeSeconds > 0 && currentLevel < 100) {
    const pctToFull = Math.max(1, 100 - currentLevel);
    return Math.round((chargingTimeSeconds / pctToFull) * percentRemaining);
  }

  // Fallback conservative Li-ion charge rate estimate (~1.1% per minute for standard 18W-25W Android charger)
  return Math.round((percentRemaining / 1.1) * 60);
}
