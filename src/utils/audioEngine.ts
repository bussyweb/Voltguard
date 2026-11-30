import {AlarmToneId, Language} from '../types/battery';
import {TRANSLATIONS} from '../i18n/translations';

class VoltAudioEngine {
  private ctx: AudioContext | null = null;
  private loopTimer: number | null = null;
  private voiceTimer: number | null = null;
  private vibrationTimer: number | null = null;
  private isPlayingLoop = false;

  public unlock(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return false;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return true;
  }

  public isUnlocked(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  private playTonePattern(tone: AlarmToneId, volume: number): void {
    if (!this.unlock() || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const gainLevel = Math.max(0.05, Math.min(1, volume)) * 0.35;

    const scheduleNote = (
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType = 'sine',
      endFreq?: number,
      peakScale = 1
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + startOffset + duration);
      }

      const peak = gainLevel * peakScale;
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(peak, now + startOffset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.03);
    };

    if (tone === 'pulse') {
      scheduleNote(880, 0, 0.22, 'triangle', undefined, 0.9);
      scheduleNote(1174.66, 0.26, 0.28, 'triangle', undefined, 1.0);
      scheduleNote(1318.51, 0.58, 0.42, 'sine', undefined, 0.95);
    } else if (tone === 'siren') {
      scheduleNote(620, 0, 0.45, 'sawtooth', 1240, 0.72);
      scheduleNote(1240, 0.48, 0.45, 'sawtooth', 680, 0.72);
    } else if (tone === 'bell') {
      scheduleNote(523.25, 0, 1.05, 'sine', undefined, 1.0);
      scheduleNote(1046.5, 0, 0.75, 'sine', undefined, 0.42);
      scheduleNote(1567.98, 0.02, 0.5, 'triangle', undefined, 0.22);
    } else if (tone === 'radar') {
      scheduleNote(1480, 0, 0.12, 'square', undefined, 0.55);
      scheduleNote(1480, 0.18, 0.12, 'square', undefined, 0.55);
      scheduleNote(1760, 0.36, 0.24, 'square', undefined, 0.65);
    }
  }

  public previewTone(tone: AlarmToneId, volume: number): void {
    this.stopAll();
    this.playTonePattern(tone, volume);
  }

  public speak(text: string, language: Language): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'hinglish' ? 'en-IN' : 'en-US';
      utterance.rate = 0.98;
      utterance.pitch = 1.02;
      utterance.volume = 1;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore synthesis errors in restricted sandboxes
    }
  }

  public vibrate(pattern: number[]): void {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore if unsupported
      }
    }
  }

  public sendNotification(title: string, body: string): void {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: 'voltguard-charge-alarm',
          requireInteraction: true,
        });
      } catch {
        // Some mobile browsers require ServiceWorkerRegistration.showNotification
        if ('serviceWorker' in navigator) {
          void navigator.serviceWorker.ready.then((reg) => {
            void reg.showNotification(title, {
              body,
              icon: '/pwa-192x192.png',
              tag: 'voltguard-charge-alarm',
            });
          });
        }
      }
    }
  }

  public startAlarmLoop(options: {
    type: 'max' | 'low';
    tone: AlarmToneId;
    volume: number;
    voiceEnabled: boolean;
    vibrationEnabled: boolean;
    language: Language;
    level: number;
    limit: number;
  }): void {
    this.stopAll();
    this.isPlayingLoop = true;

    const t = TRANSLATIONS[options.language].alarm;
    const voiceText = options.type === 'max' ? t.voiceMax(options.limit) : t.voiceLow(options.level);
    const notifTitle = options.type === 'max' ? t.notifMaxTitle(options.level) : t.notifLowTitle(options.level);
    const notifBody = options.type === 'max' ? t.notifMaxBody(options.limit) : t.notifLowBody(options.limit);

    this.sendNotification(notifTitle, notifBody);
    this.playTonePattern(options.tone, options.volume);

    if (options.vibrationEnabled) {
      this.vibrate([320, 160, 320, 160, 480]);
    }

    if (options.voiceEnabled) {
      window.setTimeout(() => {
        if (this.isPlayingLoop) {
          this.speak(voiceText, options.language);
        }
      }, 950);
    }

    // Continuous loop for max charge limit; gentle 3-pulse reminder for low battery
    const intervalMs = options.tone === 'bell' ? 2200 : 1850;
    let ticks = 0;
    this.loopTimer = window.setInterval(() => {
      if (!this.isPlayingLoop) return;
      ticks += 1;
      if (options.type === 'low' && ticks >= 3) {
        this.stopAudioOnly();
        return;
      }
      this.playTonePattern(options.tone, options.volume);
    }, intervalMs);

    if (options.vibrationEnabled && options.type === 'max') {
      this.vibrationTimer = window.setInterval(() => {
        if (!this.isPlayingLoop) return;
        this.vibrate([300, 150, 300]);
      }, 2400);
    }

    if (options.voiceEnabled && options.type === 'max') {
      this.voiceTimer = window.setInterval(() => {
        if (!this.isPlayingLoop) return;
        this.speak(voiceText, options.language);
      }, 9500);
    }
  }

  private stopAudioOnly(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.vibrationTimer !== null) {
      window.clearInterval(this.vibrationTimer);
      this.vibrationTimer = null;
    }
    if (this.voiceTimer !== null) {
      window.clearInterval(this.voiceTimer);
      this.voiceTimer = null;
    }
  }

  public stopAll(): void {
    this.isPlayingLoop = false;
    this.stopAudioOnly();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    this.vibrate([0]);
  }
}

export const voltAudioEngine = new VoltAudioEngine();
