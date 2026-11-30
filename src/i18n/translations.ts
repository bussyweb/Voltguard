import {AlarmToneId, Language} from '../types/battery';

export interface TranslationBundle {
  nav: {
    monitor: string;
    health: string;
    alerts: string;
    apk: string;
  };
  header: {
    installApp: string;
    installIOS: string;
    nightDock: string;
    noRootNote: string;
    offlineBanner: string;
  };
  monitor: {
    title: string;
    subtitle: string;
    guardArmed: string;
    guardStandby: string;
    activateGuard: string;
    disarmGuard: string;
    audioReady: string;
    tapToUnlockAudio: string;
    openNightDock: string;
    quickPresets: string;
    targetStopLimit: string;
    lowFloor: string;
    statusCharging: string;
    statusDischarging: string;
    statusFull: string;
    statusLimitReached: string;
    statusLowBattery: string;
    telemetryHeading: string;
    metricState: string;
    metricTimeToLimit: string;
    metricTimeRemaining: string;
    metricChargeSpeed: string;
    metricStressZone: string;
    metricWakeLock: string;
    wakeLockActive: string;
    wakeLockOff: string;
    wakeLockUnsupported: string;
    calculating: string;
    reached: string;
    unplugged: string;
    sourceHardware: string;
    sourceSimulator: string;
    hardwareUnavailableNote: string;
    simulatorTitle: string;
    simulatorDesc: string;
    enableSimulator: string;
    useLiveBattery: string;
    simBatteryLevel: string;
    simChargerConnected: string;
    simPlugIn: string;
    simUnplug: string;
    simFastCharge: string;
    simStopFastCharge: string;
    simTest90Now: string;
    simTest20Now: string;
    noRootCardTitle: string;
    noRootCardBody: string;
  };
  stress: {
    lowLabel: string;
    lowDesc: string;
    optimalLabel: string;
    optimalDesc: string;
    safeCapLabel: string;
    safeCapDesc: string;
    highStressLabel: string;
    highStressDesc: string;
  };
  health: {
    title: string;
    subtitle: string;
    scoreLabel: string;
    wearSavedLabel: string;
    wearSavedUnit: string;
    lifespanBonusLabel: string;
    cyclesAtLimitLabel: string;
    curveTitle: string;
    curveSubtitle: string;
    curveHoverHint: string;
    curveChargeTo: string;
    curveEstCycles: string;
    curveWearPerCharge: string;
    curveVoltageStress: string;
    historyTitle: string;
    historySubtitle: string;
    logSnapshot: string;
    clearHistory: string;
    emptyHistoryTitle: string;
    emptyHistoryBody: string;
    sessionOptimal: string;
    sessionOvercharged: string;
    sessionPartial: string;
    wearDelta: string;
    careTitle: string;
    careTips: Array<{title: string; body: string}>;
  };
  alerts: {
    title: string;
    subtitle: string;
    thresholdsHeading: string;
    maxLimitTitle: string;
    maxLimitDesc: string;
    lowLimitTitle: string;
    lowLimitDesc: string;
    enableLowAlert: string;
    soundHeading: string;
    toneLabels: Record<AlarmToneId, {name: string; desc: string}>;
    preview: string;
    stopPreview: string;
    volumeLabel: string;
    voiceVibrationHeading: string;
    voiceTitle: string;
    voiceDesc: string;
    testVoice: string;
    vibrationTitle: string;
    vibrationDesc: string;
    wakeLockTitle: string;
    wakeLockDesc: string;
    notificationsTitle: string;
    notificationsGranted: string;
    notificationsDenied: string;
    notificationsDefault: string;
    enableNotifications: string;
    testFullAlarm: string;
  };
  apk: {
    title: string;
    subtitle: string;
    whyNativeTitle: string;
    whyNativeBody: string;
    privacyAuditTitle: string;
    privacyGuarantees: Array<{label: string; detail: string}>;
    syncedLimitNote: string;
    copyFile: string;
    copied: string;
    downloadFile: string;
    downloadAll: string;
    showAllFiles: string;
    showCoreFiles: string;
    stepsTitle: string;
    steps: Array<{title: string; body: string}>;
  };
  alarm: {
    maxTitle: string;
    maxBody: string;
    lowTitle: string;
    lowBody: string;
    stopButton: string;
    snoozeButton: string;
    unplugHint: string;
    voiceMax: (limit: number) => string;
    voiceLow: (level: number) => string;
    notifMaxTitle: (level: number) => string;
    notifMaxBody: (limit: number) => string;
    notifLowTitle: (level: number) => string;
    notifLowBody: (limit: number) => string;
  };
  dock: {
    title: string;
    exit: string;
    guardOn: string;
    guardOff: string;
    stopAt: string;
    wakeLockOn: string;
    tapToWake: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  en: {
    nav: {
      monitor: 'Monitor',
      health: 'Health',
      alerts: 'Alerts',
      apk: 'Android APK',
    },
    header: {
      installApp: 'Install App',
      installIOS: 'Add to Home',
      nightDock: 'Night Dock',
      noRootNote: 'No-root battery monitor',
      offlineBanner: 'Offline mode active — Alarm and battery guard continue working normally.',
    },
    monitor: {
      title: 'Battery Charge Guard',
      subtitle: 'Monitors live battery level without root and triggers a loud alarm before overcharging.',
      guardArmed: 'Guard Armed',
      guardStandby: 'Guard Standby',
      activateGuard: 'Activate Charge Guard',
      disarmGuard: 'Pause Charge Guard',
      audioReady: 'Alarm audio unlocked',
      tapToUnlockAudio: 'Tap Activate to arm alarm audio & notifications',
      openNightDock: 'OLED Night Dock',
      quickPresets: 'Quick Limit Presets',
      targetStopLimit: 'Stop-charge alarm',
      lowFloor: 'Low warning',
      statusCharging: 'Charging',
      statusDischarging: 'On Battery',
      statusFull: 'Fully Charged',
      statusLimitReached: 'Limit Reached — Unplug',
      statusLowBattery: 'Low Battery — Plug In',
      telemetryHeading: 'Live Battery Telemetry',
      metricState: 'Power State',
      metricTimeToLimit: 'Est. Time to Limit',
      metricTimeRemaining: 'Battery Runtime',
      metricChargeSpeed: 'Charge Rate',
      metricStressZone: 'Cell Stress Zone',
      metricWakeLock: 'Screen Keep-Awake',
      wakeLockActive: 'Active',
      wakeLockOff: 'Off',
      wakeLockUnsupported: 'Not supported',
      calculating: 'Calculating',
      reached: 'Target reached',
      unplugged: 'Not charging',
      sourceHardware: 'Live Device Battery',
      sourceSimulator: 'Interactive Simulator',
      hardwareUnavailableNote:
        'This browser restricts the Web Battery API, so Interactive Simulator mode is active. Open VoltGuard in Android Chrome for live hardware battery monitoring.',
      simulatorTitle: 'Test Alarm & Charging Simulator',
      simulatorDesc:
        'Test your 90% ringtone, voice prompt, and 20% low warning right now without waiting for your phone to charge.',
      enableSimulator: 'Switch to Simulator',
      useLiveBattery: 'Use Live Battery',
      simBatteryLevel: 'Simulated Charge Level',
      simChargerConnected: 'Charger Connection',
      simPlugIn: 'Plug In Charger',
      simUnplug: 'Unplug Charger',
      simFastCharge: 'Auto-Charge (+2%/s)',
      simStopFastCharge: 'Stop Auto-Charge',
      simTest90Now: 'Jump to Limit',
      simTest20Now: 'Test Low Alert',
      noRootCardTitle: 'Why Alarm-Based Protection Works Without Root',
      noRootCardBody:
        'Android blocks non-rooted apps from physically cutting USB power. Keeping your phone on VoltGuard with Screen Keep-Awake (or installing the exported Kotlin Foreground Service APK) alerts you immediately at 90% so you avoid high-voltage cell degradation.',
    },
    stress: {
      lowLabel: 'Deep Discharge Zone',
      lowDesc: 'Below 20% accelerates anode wear. Plug in soon.',
      optimalLabel: 'Optimal Longevity Zone',
      optimalDesc: '20%–80% keeps lithium-ion voltage stress minimal.',
      safeCapLabel: 'Safe Cap Window',
      safeCapDesc: '81%–90% gives strong daily runtime with low cell wear.',
      highStressLabel: 'High-Voltage Stress',
      highStressDesc: 'Charging above 90% raises cell voltage and heat wear.',
    },
    health: {
      title: 'Battery Health & Longevity',
      subtitle: 'Lithium-ion wear modeling based on your stop-charge target and logged charging habits.',
      scoreLabel: 'Estimated Habit Score',
      wearSavedLabel: 'Wear Reduced vs 100%',
      wearSavedUnit: 'per charge',
      lifespanBonusLabel: 'Projected Cycle Life',
      cyclesAtLimitLabel: 'Est. Cycles at Target',
      curveTitle: 'Charge Limit vs. Battery Cycle Life',
      curveSubtitle: 'Empirical lithium-ion stress curve — tap or hover points to inspect wear at each stop percentage.',
      curveHoverHint: 'Select a stop percentage to compare wear impact.',
      curveChargeTo: 'Stop Charge At',
      curveEstCycles: 'Estimated Full Cycles',
      curveWearPerCharge: 'Relative Wear / Charge',
      curveVoltageStress: 'Peak Cell Voltage',
      historyTitle: 'Charging Session History',
      historySubtitle: 'Automatically records sessions when you unplug after charging (stored offline on device).',
      logSnapshot: 'Log Current Session',
      clearHistory: 'Clear Log',
      emptyHistoryTitle: 'No charging sessions recorded yet',
      emptyHistoryBody:
        'Complete a charging session (or unplug in Simulator mode) to log start/end charge and track wear savings over time.',
      sessionOptimal: 'Stopped on target',
      sessionOvercharged: 'Exceeded limit',
      sessionPartial: 'Partial top-up',
      wearDelta: 'wear eq.',
      careTitle: 'Practical Battery Care Rules',
      careTips: [
        {
          title: 'Follow the 20% to 90% Window',
          body: 'The final 10% from 90% to 100% holds your lithium cell at peak ~4.35V–4.45V, causing nearly double the chemical wear per percentage point.',
        },
        {
          title: 'Heat Is Worse Than Charge Cycles',
          body: 'Avoid heavy gaming or thick phone cases while fast charging. Temperatures above 40°C degrade battery capacity far faster than normal daily charging.',
        },
        {
          title: 'Avoid Overnight 100% Trickle Hold',
          body: 'Leaving a phone at 100% all night keeps it at maximum voltage for hours. Use VoltGuard before bed or top up in the morning to 85%–90%.',
        },
        {
          title: 'Need Background Screen-Off Monitoring?',
          body: 'Use the Android APK tab to export VoltGuard’s zero-root Kotlin Foreground Service project, which also reads real hardware temperature (°C) and voltage (mV).',
        },
      ],
    },
    alerts: {
      title: 'Alarm Studio & Protection Rules',
      subtitle: 'Customize your stop-charge threshold, low battery reminder, offline ringtone, and voice alert.',
      thresholdsHeading: 'Charge Limit Thresholds',
      maxLimitTitle: 'Stop-Charge Alarm Limit',
      maxLimitDesc: 'Ring loud alarm and send notification as soon as charging reaches this level.',
      lowLimitTitle: 'Low Battery Warning Limit',
      lowLimitDesc: 'Alert you to plug in before deep discharge damages cell chemistry.',
      enableLowAlert: 'Enable Low Battery Alert',
      soundHeading: 'Offline Alarm Ringtone',
      toneLabels: {
        pulse: {
          name: 'Pulse Chime',
          desc: 'Crisp dual-tone emerald chime with clear melodic cadence.',
        },
        siren: {
          name: 'Urgent Siren',
          desc: 'High-visibility rising sweep designed to wake you across the room.',
        },
        bell: {
          name: 'Temple Bell',
          desc: 'Resonant harmonic bell tone that cuts through ambient noise gently.',
        },
        radar: {
          name: 'Radar Beep',
          desc: 'Sharp tactical triple-ping alert inspired by instrument panels.',
        },
      },
      preview: 'Preview',
      stopPreview: 'Stop',
      volumeLabel: 'Alarm Master Volume',
      voiceVibrationHeading: 'Voice, Haptics & Screen Guard',
      voiceTitle: 'Spoken Voice Announcement',
      voiceDesc: 'Announces the battery level and unplug instruction in your selected language.',
      testVoice: 'Test Voice',
      vibrationTitle: 'Vibration Pattern (Android)',
      vibrationDesc: 'Pulses haptic vibration alongside audio when charge limit is reached.',
      wakeLockTitle: 'Screen Keep-Awake While Charging',
      wakeLockDesc: 'Uses Screen Wake Lock API so Android Chrome keeps monitoring without sleeping.',
      notificationsTitle: 'System Notifications',
      notificationsGranted: 'Permission granted — system alerts enabled.',
      notificationsDenied: 'Blocked in browser settings — allow notifications for this site.',
      notificationsDefault: 'Not enabled yet — tap to allow system notifications.',
      enableNotifications: 'Allow Notifications',
      testFullAlarm: 'Trigger Test Alarm Now',
    },
    apk: {
      title: '100% Offline Android APK Project',
      subtitle:
        'Download the complete, zero-root, zero-internet Android Studio project (.zip) with automatic APK build workflow — zero data leaks by design.',
      whyNativeTitle: 'Zero-Internet, Zero-Root Native Android APK',
      whyNativeBody:
        'This web browser environment cannot compile binary .apk files directly because Android SDK/Gradle are not installed here. Instead, VoltGuard generates the complete 11-file offline Android project (.zip) ready to compile into a signed APK on your PC (Android Studio) or directly from your phone using the included free GitHub Actions build file.',
      privacyAuditTitle: 'Zero Data Leak Security Audit (Verified in AndroidManifest.xml)',
      privacyGuarantees: [
        {
          label: 'No INTERNET Permission',
          detail: 'Android OS blocks all Wi-Fi and mobile data traffic from this APK at the system level.',
        },
        {
          label: 'No Cloud Backup (allowBackup=false)',
          detail: 'Your charge limits and preferences stay strictly on your device storage.',
        },
        {
          label: 'Zero Tracking, Ads, or Analytics',
          detail: 'No third-party SDKs, no network libraries, no account login, and no root access.',
        },
        {
          label: '100% On-Device Hardware Monitoring',
          detail: 'Reads local battery %, temperature (°C), voltage (mV), and offline voice alerts only.',
        },
      ],
      syncedLimitNote: 'Synced with your active limits:',
      copyFile: 'Copy Code',
      copied: 'Copied',
      downloadFile: 'Download File',
      downloadAll: 'Download Complete Android Project (.zip)',
      showAllFiles: 'Show All 11 Project Files',
      showCoreFiles: 'Show Core Files',
      stepsTitle: 'Two Ways to Generate Your Offline .apk File',
      steps: [
        {
          title: 'Direct APK Download on GitHub Releases (No PC Needed)',
          body: 'Push this app to GitHub (or upload the extracted .zip files including .github/workflows/build-apk.yml). Wait ~2 minutes for GitHub Actions to finish, then open the Releases tab and tap VoltGuard-Offline-NoRoot.apk to download and install directly on Android.',
        },
        {
          title: 'PC Method (Android Studio — 1 Click Open)',
          body: 'Extract the downloaded .zip folder, open Android Studio → Open → select the folder. All Gradle, Kotlin, Manifest, and icon files are already structured properly.',
        },
        {
          title: 'Compile & Install APK Without Root',
          body: 'In Android Studio click Build → Build Bundle(s) / APK(s) → Build APK(s), then copy app/build/outputs/apk/debug/app-debug.apk to your phone and install it.',
        },
        {
          title: 'Set Battery Unrestricted for Screen-Off Alarm',
          body: 'Open VoltGuard on Android, allow Notifications, and set App Battery Usage to Unrestricted so Android keeps your 90% alarm guard active even when the screen is locked.',
        },
      ],
    },
    alarm: {
      maxTitle: 'Charge Limit Reached — Unplug Charger',
      maxBody: 'Your battery has reached your protection target. Turn off the switch or unplug your cable now to protect battery health.',
      lowTitle: 'Low Battery Warning — Plug In Soon',
      lowBody: 'Battery has dropped to your low warning floor. Connect your charger to avoid deep-discharge wear.',
      stopButton: 'Stop Alarm & Acknowledge',
      snoozeButton: 'Snooze (+2%)',
      unplugHint: 'Unplugging the charger automatically stops this alarm and logs your charging session.',
      voiceMax: (limit: number) =>
        `Attention. Your battery has reached ${limit} percent. Please turn off charging and unplug your charger to protect battery health.`,
      voiceLow: (level: number) =>
        `Low battery alert. Battery is at ${level} percent. Please connect your charger soon.`,
      notifMaxTitle: (level: number) => `VoltGuard: Battery at ${level}% — Unplug Now`,
      notifMaxBody: (limit: number) => `Your ${limit}% charge limit has been reached. Turn off charging to protect battery health.`,
      notifLowTitle: (level: number) => `VoltGuard: Low Battery (${level}%)`,
      notifLowBody: (limit: number) => `Battery dropped to ${limit}%. Plug in soon to avoid deep-discharge wear.`,
    },
    dock: {
      title: 'OLED Night Charging Dock',
      exit: 'Exit Night Dock',
      guardOn: '90% Guard Active',
      guardOff: 'Guard Paused',
      stopAt: 'Alarm at',
      wakeLockOn: 'Screen Wake Lock Active',
      tapToWake: 'Pure black OLED mode saves AMOLED power while monitoring charge.',
    },
  },
  hinglish: {
    nav: {
      monitor: 'Monitor',
      health: 'Health',
      alerts: 'Alarm',
      apk: 'Android APK',
    },
    header: {
      installApp: 'App Install Karein',
      installIOS: 'Home Par Jodein',
      nightDock: 'Night Dock',
      noRootNote: 'Bina root battery monitor',
      offlineBanner: 'Offline mode chal raha hai — Alarm aur battery guard bina internet bhi kaam karega.',
    },
    monitor: {
      title: 'Battery Charge Guard',
      subtitle: 'Bina root access ke live battery monitor karein aur 90% hote hi tez alarm ring paayein.',
      guardArmed: 'Guard Chalu Hai',
      guardStandby: 'Guard Band Hai',
      activateGuard: 'Charge Guard Chalu Karein',
      disarmGuard: 'Charge Guard Rokein',
      audioReady: 'Alarm sound taiyaar hai',
      tapToUnlockAudio: 'Alarm ring aur notification chalu karne ke liye Activate dabayein',
      openNightDock: 'OLED Night Dock',
      quickPresets: 'Quick Limit Choose Karein',
      targetStopLimit: 'Charging band karne ki limit',
      lowFloor: 'Low battery warning',
      statusCharging: 'Charging Chal Rahi Hai',
      statusDischarging: 'Battery Par Chal Raha Hai',
      statusFull: 'Full Charge Ho Gaya',
      statusLimitReached: 'Limit Poori — Charger Hata Dein',
      statusLowBattery: 'Battery Kam Hai — Charge Lagayein',
      telemetryHeading: 'Live Battery Jaankari',
      metricState: 'Charging Status',
      metricTimeToLimit: 'Limit Tak Samay',
      metricTimeRemaining: 'Battery Backup',
      metricChargeSpeed: 'Charge Speed',
      metricStressZone: 'Battery Stress Zone',
      metricWakeLock: 'Screen On Guard',
      wakeLockActive: 'Chalu Hai',
      wakeLockOff: 'Band Hai',
      wakeLockUnsupported: 'Supported nahi',
      calculating: 'Ginti ho rahi hai',
      reached: 'Limit poori hui',
      unplugged: 'Charger nahi laga',
      sourceHardware: 'Asli Phone Battery',
      sourceSimulator: 'Test Simulator Mode',
      hardwareUnavailableNote:
        'Yeh browser live Battery API block karta hai, isliye Test Simulator chalu hai. Asli phone battery monitor karne ke liye Android Chrome mein open karein.',
      simulatorTitle: 'Alarm Test & Charging Simulator',
      simulatorDesc:
        'Charging ka intezaar kiye bina abhi 90% ringtone, Hinglish voice alert aur 20% warning test karein.',
      enableSimulator: 'Simulator Chalu Karein',
      useLiveBattery: 'Live Battery Dekhein',
      simBatteryLevel: 'Test Battery Percentage',
      simChargerConnected: 'Charger Status',
      simPlugIn: 'Charger Lagayein',
      simUnplug: 'Charger Hatayein',
      simFastCharge: 'Fast Charge (+2%/s)',
      simStopFastCharge: 'Auto-Charge Rokein',
      simTest90Now: 'Seedha Limit Par',
      simTest20Now: '20% Test Karein',
      noRootCardTitle: 'Bina Root Ke Battery 90% Se Upar Jaane Se Kaise Bachegi?',
      noRootCardBody:
        'Android bina root ke kisi bhi app ko USB power physically kaatne nahi deta. VoltGuard aapki battery live check karta hai aur 90% hote hi loud ring + voice alert deta hai taaki aap turant switch off kar sakein.',
    },
    stress: {
      lowLabel: 'Kam Battery Zone',
      lowDesc: '20% se neeche jaane par battery cell jaldi weak hoti hai.',
      optimalLabel: 'Best Health Zone',
      optimalDesc: '20%–80% ke beech battery par sabse kam load padta hai.',
      safeCapLabel: 'Safe Charge Limit',
      safeCapDesc: '81%–90% par achha backup milta hai aur health bhi safe rehti hai.',
      highStressLabel: 'Overcharge Stress Zone',
      highStressDesc: '90% se upar charge karne par voltage aur heat wear badhta hai.',
    },
    health: {
      title: 'Battery Health aur Life',
      subtitle: 'Aapki 90% limit aur charging history ke hisaab se lithium-ion battery ki sehat ka andaaza.',
      scoreLabel: 'Charging Habit Score',
      wearSavedLabel: '100% Ke Mukable Kam Wear',
      wearSavedUnit: 'har charge par',
      lifespanBonusLabel: 'Andaazan Cycle Life',
      cyclesAtLimitLabel: 'Limit Par Total Cycles',
      curveTitle: 'Charge Limit vs. Battery Life Graph',
      curveSubtitle: 'Har stop percentage par battery par kitna stress padta hai — dekhne ke liye point par tap karein.',
      curveHoverHint: 'Kisi bhi percentage point par tap ya hover karein.',
      curveChargeTo: 'Charging Rokein',
      curveEstCycles: 'Estimated Charge Cycles',
      curveWearPerCharge: 'Har Charge Par Wear',
      curveVoltageStress: 'Peak Cell Voltage',
      historyTitle: 'Charging Session History',
      historySubtitle: 'Jab bhi aap charger hatate hain, session aapke phone mein offline save ho jaata hai.',
      logSnapshot: 'Abhi Session Save Karein',
      clearHistory: 'History Saaf Karein',
      emptyHistoryTitle: 'Abhi koi charging session save nahi hai',
      emptyHistoryBody:
        'Charger laga kar unplug karein (ya Simulator mein test karein) taaki aapki charging history aur wear bachhat yahan record ho.',
      sessionOptimal: 'Limit par roka',
      sessionOvercharged: 'Limit se upar gaya',
      sessionPartial: 'Thoda charge kiya',
      wearDelta: 'wear eq.',
      careTitle: 'Battery Health Bachane Ke Aasaan Niyam',
      careTips: [
        {
          title: '20% se 90% Ka Golden Rule Apnayein',
          body: '90% se 100% ke aakhiri 10% mein battery maximum voltage par rehti hai, jisse normal charge ke mukable lagbhag dugna nuksaan hota hai.',
        },
        {
          title: 'Phone Garam Hone Se Bachayein',
          body: 'Fast charging ke waqt heavy gaming na karein aur mota cover hata dein. 40°C se zyada garmi battery capacity sabse tez ghatati hai.',
        },
        {
          title: 'Raat Bhar 100% Par Chhodne Se Bachein',
          body: 'Poori raat charger laga rakhne se phone ghanton tak full voltage stress mein rehta hai. Sone se pehle ya subah 85%–90% tak charge karein.',
        },
        {
          title: 'Screen Band Hone Par Bhi Alarm Chahiye?',
          body: 'Android APK tab se VoltGuard ka bina-root Kotlin code download karein — usme background Foreground Service, real temperature (°C) aur voltage (mV) bhi milta hai.',
        },
      ],
    },
    alerts: {
      title: 'Alarm Ringtone aur Settings',
      subtitle: 'Apni charge limit, low battery warning, ringtone aawaz, aur Hinglish voice alert set karein.',
      thresholdsHeading: 'Charge Limit Settings',
      maxLimitTitle: 'Charging Band Karne Ki Limit',
      maxLimitDesc: 'Battery is percentage par pahunchte hi loud ringtone aur notification bajega.',
      lowLimitTitle: 'Low Battery Warning Limit',
      lowLimitDesc: 'Battery is level par aate hi charger lagane ka reminder milega.',
      enableLowAlert: 'Low Battery Alert Chalu Rakhein',
      soundHeading: 'Offline Alarm Ringtone Chunein',
      toneLabels: {
        pulse: {
          name: 'Pulse Chime',
          desc: 'Saaf aur tez dual-tone chime jo aasaani se sunai deta hai.',
        },
        siren: {
          name: 'Urgent Siren',
          desc: 'Tez rising siren aawaz taaki doosre kamre se bhi sunai de.',
        },
        bell: {
          name: 'Temple Bell',
          desc: 'Goonjti hui ghanti ki aawaz jo kaan ko chubhe bina alert kare.',
        },
        radar: {
          name: 'Radar Beep',
          desc: 'Sharp triple-beep instrument alarm tone.',
        },
      },
      preview: 'Sun Kar Dekhein',
      stopPreview: 'Rokein',
      volumeLabel: 'Alarm Aawaz (Volume)',
      voiceVibrationHeading: 'Voice Alert, Vibration aur Screen Guard',
      voiceTitle: 'Bolne Wala Voice Alert',
      voiceDesc: 'Battery limit poori hone par Hinglish mein bol kar batayega ki charger hata dein.',
      testVoice: 'Voice Test Karein',
      vibrationTitle: 'Phone Vibration (Android)',
      vibrationDesc: 'Ringtone ke saath phone vibrate bhi hoga.',
      wakeLockTitle: 'Charging Ke Waqt Screen Awake Rakhein',
      wakeLockDesc: 'Screen Wake Lock se Android Chrome sota nahi hai aur 90% par turant alarm bajata hai.',
      notificationsTitle: 'System Notification Permission',
      notificationsGranted: 'Permission mil chuki hai — notification aayenge.',
      notificationsDenied: 'Browser mein blocked hai — site settings se allow karein.',
      notificationsDefault: 'Abhi on nahi hai — notification allow karne ke liye tap karein.',
      enableNotifications: 'Notification Allow Karein',
      testFullAlarm: 'Abhi Full Alarm Test Karein',
    },
    apk: {
      title: '100% Offline Android APK Project',
      subtitle:
        'Bina root aur bina internet permission wala poora Android Studio project (.zip) download karein — 100% local aur zero data leak.',
      whyNativeTitle: 'Zero-Internet, Bina-Root Asli Android APK',
      whyNativeBody:
        'Is web browser environment mein Android SDK/Gradle install nahi hota, isliye binary .apk yahan direct compile nahi ho sakta. Lekin aap neeche se 1-click mein poora 11-file offline Android project (.zip) download karke PC par Android Studio se ya bina PC ke seedha apne phone se GitHub Actions ke zariye 2 minute mein .apk bana sakte hain.',
      privacyAuditTitle: 'Zero Data Leak Security Check (AndroidManifest.xml Verified)',
      privacyGuarantees: [
        {
          label: 'INTERNET Permission Bilkul Nahi Hai',
          detail: 'Android OS khud is APK ko Wi-Fi ya mobile data use karne se rokta hai — data leak hona naamumkin hai.',
        },
        {
          label: 'Cloud Backup Band Hai (allowBackup=false)',
          detail: 'Aapki settings aur limit sirf aapke phone ke local storage mein rehti hain.',
        },
        {
          label: 'Zero Ads, Zero Tracking, Bina Root',
          detail: 'Koi analytics SDK, login, camera, location, contacts ya root access nahi maanga jaata.',
        },
        {
          label: '100% Phone Ke Andar Offline Kaam',
          detail: 'Local battery %, temperature (°C), voltage (mV), alarm ringtone aur offline voice alert sab device par chalta hai.',
        },
      ],
      syncedLimitNote: 'Aapki current limit project mein set hai:',
      copyFile: 'Code Copy Karein',
      copied: 'Copy Ho Gaya',
      downloadFile: 'File Download Karein',
      downloadAll: 'Poora Android Project Download Karein (.zip)',
      showAllFiles: 'Saari 11 Project Files Dekhein',
      showCoreFiles: 'Main Files Dekhein',
      stepsTitle: 'Apna Offline .apk Banane Ke 2 Aasaan Tareeke',
      steps: [
        {
          title: 'GitHub Releases Se Direct .apk Download Karein (Bina PC)',
          body: 'Is project ko GitHub par push karein (ya upar se .zip download karke .github/workflows/build-apk.yml samet GitHub repo mein upload karein). 2 minute mein GitHub Actions build poora karega, fir Releases tab mein seedhe VoltGuard-Offline-NoRoot.apk par tap karke phone mein install karein.',
        },
        {
          title: 'PC Par Android Studio Se Banayein (1-Click Open)',
          body: 'Downloaded .zip folder ko unzip karein, Android Studio kholein → Open par click karke folder chunein. Saari Gradle, Kotlin aur Manifest files pehle se set hain.',
        },
        {
          title: 'APK Compile Karein aur Phone Mein Install Karein',
          body: 'Android Studio mein Build → Build Bundle(s) / APK(s) → Build APK(s) dabayein, fir app/build/outputs/apk/debug/app-debug.apk phone mein install karein.',
        },
        {
          title: 'Screen-Off Alarm Ke Liye Unrestricted Battery On Karein',
          body: 'Phone mein VoltGuard khol kar Notification allow karein aur App Battery Usage ko Unrestricted kar dein taaki screen band hone par bhi 90% alarm zaroor baje.',
        },
      ],
    },
    alarm: {
      maxTitle: 'Charge Limit Poori Hui — Charger Hata Dein',
      maxBody: 'Aapki battery set limit par pahunch gayi hai. Battery health bachane ke liye abhi switch off karein ya charger nikaal dein.',
      lowTitle: 'Battery Kam Ho Gayi — Charger Lagayein',
      lowBody: 'Battery aapki low warning limit par aa gayi hai. Deep discharge se bachne ke liye jald charge lagayein.',
      stopButton: 'Alarm Band Karein',
      snoozeButton: 'Snooze (+2%)',
      unplugHint: 'Charger nikaalte hi yeh alarm apne aap band ho jayega aur session history mein save ho jayega.',
      voiceMax: (limit: number) =>
        `Dhyaan dijiye. Aapki battery ${limit} percent ho gayi hai. Battery health bachane ke liye kripya charger band kar dein.`,
      voiceLow: (level: number) =>
        `Low battery alert. Battery ${level} percent bachi hai. Kripya charger laga lein.`,
      notifMaxTitle: (level: number) => `VoltGuard: Battery ${level}% — Charger Band Karein`,
      notifMaxBody: (limit: number) => `Aapki ${limit}% charge limit poori ho gayi hai. Battery health ke liye charger hata dein.`,
      notifLowTitle: (level: number) => `VoltGuard: Battery Kam Hai (${level}%)`,
      notifLowBody: (limit: number) => `Battery ${limit}% par aa gayi hai. Jald charger lagayein.`,
    },
    dock: {
      title: 'OLED Night Charging Dock',
      exit: 'Night Dock Band Karein',
      guardOn: 'Charge Guard Chalu Hai',
      guardOff: 'Guard Band Hai',
      stopAt: 'Alarm limit',
      wakeLockOn: 'Screen Awake Guard Chalu Hai',
      tapToWake: 'Pure black OLED mode battery bachata hai jab phone charge par laga ho.',
    },
  },
};
