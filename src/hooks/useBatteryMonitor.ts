import {useCallback, useEffect, useRef, useState} from 'react';
import {BatteryTelemetry, TelemetrySource} from '../types/battery';

interface BatteryManagerLike extends EventTarget {
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
  level: number;
  addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void;
  removeEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void;
}

interface NavigatorWithBattery {
  getBattery?: () => Promise<BatteryManagerLike>;
}

interface SessionBoundaryEvent {
  startedAt: number;
  endedAt: number;
  startLevel: number;
  endLevel: number;
  source: TelemetrySource;
}

export function useBatteryMonitor(onSessionCompleted: (event: SessionBoundaryEvent) => void) {
  const [source, setSource] = useState<TelemetrySource>('hardware');
  const [hardwareSupported, setHardwareSupported] = useState<boolean>(true);
  const [hardwareState, setHardwareState] = useState<{
    level: number;
    charging: boolean;
    chargingTime: number;
    dischargingTime: number;
  }>({
    level: 76,
    charging: false,
    chargingTime: Infinity,
    dischargingTime: Infinity,
  });

  // Simulator controls for testing alarms on any device or browser
  const [simLevel, setSimLevel] = useState<number>(82);
  const [simCharging, setSimCharging] = useState<boolean>(true);
  const [simAutoCharging, setSimAutoCharging] = useState<boolean>(false);

  const [chargeRatePerMin, setChargeRatePerMin] = useState<number | null>(null);
  const lastSampleRef = useRef<{level: number; time: number} | null>(null);
  const activeSessionRef = useRef<{startedAt: number; startLevel: number; source: TelemetrySource} | null>(null);
  const onSessionRef = useRef(onSessionCompleted);
  onSessionRef.current = onSessionCompleted;

  // Bind to real Web Battery Status API on Android Chrome / Chromium
  useEffect(() => {
    const nav = navigator as unknown as NavigatorWithBattery;
    if (typeof nav.getBattery !== 'function') {
      setHardwareSupported(false);
      setSource('simulator');
      return;
    }

    let batteryObj: BatteryManagerLike | null = null;
    let mounted = true;

    const syncFromHardware = () => {
      if (!batteryObj || !mounted) return;
      const pct = Math.round(batteryObj.level * 100);
      setHardwareState({
        level: pct,
        charging: batteryObj.charging,
        chargingTime: batteryObj.chargingTime,
        dischargingTime: batteryObj.dischargingTime,
      });
    };

    nav
      .getBattery()
      .then((battery) => {
        if (!mounted) return;
        batteryObj = battery;
        setHardwareSupported(true);
        syncFromHardware();

        battery.addEventListener('levelchange', syncFromHardware);
        battery.addEventListener('chargingchange', syncFromHardware);
        battery.addEventListener('chargingtimechange', syncFromHardware);
        battery.addEventListener('dischargingtimechange', syncFromHardware);
      })
      .catch(() => {
        if (!mounted) return;
        setHardwareSupported(false);
        setSource('simulator');
      });

    return () => {
      mounted = false;
      if (batteryObj) {
        batteryObj.removeEventListener('levelchange', syncFromHardware);
        batteryObj.removeEventListener('chargingchange', syncFromHardware);
        batteryObj.removeEventListener('chargingtimechange', syncFromHardware);
        batteryObj.removeEventListener('dischargingtimechange', syncFromHardware);
      }
    };
  }, []);

  // Fast-charge simulator loop (+2% per second)
  useEffect(() => {
    if (source !== 'simulator' || !simAutoCharging || !simCharging) return;
    const timer = window.setInterval(() => {
      setSimLevel((prev) => {
        if (prev >= 100) {
          setSimAutoCharging(false);
          return 100;
        }
        return Math.min(100, prev + 2);
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [source, simAutoCharging, simCharging]);

  const currentLevel = source === 'hardware' ? hardwareState.level : simLevel;
  const currentCharging = source === 'hardware' ? hardwareState.charging : simCharging;

  // Estimate live charge rate %/min
  useEffect(() => {
    if (!currentCharging) {
      setChargeRatePerMin(null);
      lastSampleRef.current = null;
      return;
    }

    if (source === 'simulator' && simAutoCharging) {
      setChargeRatePerMin(120); // Simulated fast test rate
      return;
    }

    const now = Date.now();
    const prev = lastSampleRef.current;
    if (!prev) {
      lastSampleRef.current = {level: currentLevel, time: now};
      return;
    }
    const deltaPct = currentLevel - prev.level;
    const deltaMin = (now - prev.time) / 60000;
    if (deltaPct > 0 && deltaMin >= 0.05) {
      setChargeRatePerMin(Number((deltaPct / deltaMin).toFixed(2)));
      lastSampleRef.current = {level: currentLevel, time: now};
    }
  }, [currentLevel, currentCharging, source, simAutoCharging]);

  // Track charging session start/end automatically
  useEffect(() => {
    if (currentCharging && !activeSessionRef.current) {
      activeSessionRef.current = {
        startedAt: Date.now(),
        startLevel: currentLevel,
        source,
      };
    } else if (!currentCharging && activeSessionRef.current) {
      const started = activeSessionRef.current;
      activeSessionRef.current = null;
      if (currentLevel > started.startLevel) {
        onSessionRef.current({
          startedAt: started.startedAt,
          endedAt: Date.now(),
          startLevel: started.startLevel,
          endLevel: currentLevel,
          source: started.source,
        });
      }
    }
  }, [currentCharging, currentLevel, source]);

  const switchSource = useCallback(
    (nextSource: TelemetrySource) => {
      if (nextSource === 'hardware' && !hardwareSupported) return;
      setSimAutoCharging(false);
      activeSessionRef.current = null;
      setSource(nextSource);
    },
    [hardwareSupported]
  );

  const toggleSimCharging = useCallback((nextCharging?: boolean) => {
    setSimCharging((prev) => {
      const target = typeof nextCharging === 'boolean' ? nextCharging : !prev;
      if (!target) {
        setSimAutoCharging(false);
      }
      return target;
    });
  }, []);

  const telemetry: BatteryTelemetry = {
    level: currentLevel,
    charging: currentCharging,
    chargingTime:
      source === 'hardware'
        ? hardwareState.chargingTime
        : simCharging && simLevel < 100
          ? Math.round(((100 - simLevel) / 1.15) * 60)
          : Infinity,
    dischargingTime:
      source === 'hardware'
        ? hardwareState.dischargingTime
        : !simCharging
          ? Math.round((simLevel / 100) * 14 * 3600)
          : Infinity,
    source,
    hardwareSupported,
    chargeRatePerMin,
    lastUpdated: Date.now(),
  };

  return {
    telemetry,
    switchSource,
    simLevel,
    setSimLevel,
    simCharging,
    toggleSimCharging,
    simAutoCharging,
    setSimAutoCharging,
  };
}
