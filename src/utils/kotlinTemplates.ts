import {Language} from '../types/battery';

export interface KotlinFileTemplate {
  id:
    | 'service'
    | 'activity'
    | 'manifest'
    | 'appGradle'
    | 'rootGradle'
    | 'settingsGradle'
    | 'gradleProps'
    | 'stringsXml'
    | 'iconXml'
    | 'ghWorkflow'
    | 'readme';
  filename: string;
  relativePath: string;
  language: string;
  featured: boolean;
  content: string;
}

export function buildKotlinProjectFiles(
  maxLimit: number,
  lowLimit: number,
  defaultLanguage: Language = 'en'
): KotlinFileTemplate[] {
  const isHinglish = defaultLanguage === 'hinglish';

  const serviceCode = `package com.voltguard.battery

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioAttributes
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.BatteryManager
import android.os.Build
import android.os.IBinder
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.speech.tts.TextToSpeech
import androidx.core.app.NotificationCompat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.util.Locale

data class NativeBatterySnapshot(
    val level: Int = 0,
    val isCharging: Boolean = false,
    val temperatureC: Float = 0f,
    val voltageMv: Int = 0,
    val healthLabel: String = "Good",
    val alarmActive: Boolean = false,
    val serviceRunning: Boolean = false
)

/**
 * 100% Offline, Zero-Root, Zero-Internet Foreground Service.
 * Listens to Android OS ACTION_BATTERY_CHANGED even when the screen is off
 * and triggers system alarm audio, vibration, and offline voice alert at ${maxLimit}%.
 */
class BatteryGuardService : Service(), TextToSpeech.OnInitListener {

    companion object {
        const val ACTION_START = "com.voltguard.battery.START"
        const val ACTION_STOP_ALARM = "com.voltguard.battery.STOP_ALARM"
        const val ACTION_STOP_SERVICE = "com.voltguard.battery.STOP_SERVICE"
        const val EXTRA_MAX_LIMIT = "extra_max_limit"
        const val EXTRA_LOW_LIMIT = "extra_low_limit"
        const val EXTRA_VOICE_ENABLED = "extra_voice_enabled"
        const val EXTRA_HINGLISH = "extra_hinglish"

        private const val MONITOR_CHANNEL_ID = "voltguard_monitor"
        private const val ALARM_CHANNEL_ID = "voltguard_alarm"
        private const val MONITOR_NOTIF_ID = 1001
        private const val ALARM_NOTIF_ID = 1002

        private val _snapshot = MutableStateFlow(NativeBatterySnapshot())
        val snapshot = _snapshot.asStateFlow()
    }

    private var maxLimit: Int = ${maxLimit}
    private var lowLimit: Int = ${lowLimit}
    private var voiceEnabled: Boolean = true
    private var useHinglish: Boolean = ${isHinglish ? 'true' : 'false'}
    private var alarmRinging = false
    private var alarmAcknowledgedForCharge = false
    private var lowAlertSent = false
    private var activeRingtone: Ringtone? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false

    private val batteryReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            val rawLevel = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
            val scale = intent.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
            val level = if (rawLevel >= 0 && scale > 0) (rawLevel * 100) / scale else 0

            val status = intent.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
            val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
                status == BatteryManager.BATTERY_STATUS_FULL

            // Real hardware sensors available locally on Android without root
            val tempTenths = intent.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0)
            val temperatureC = tempTenths / 10f
            val voltageMv = intent.getIntExtra(BatteryManager.EXTRA_VOLTAGE, 0)
            val healthCode = intent.getIntExtra(BatteryManager.EXTRA_HEALTH, BatteryManager.BATTERY_HEALTH_GOOD)

            val healthLabel = when (healthCode) {
                BatteryManager.BATTERY_HEALTH_GOOD -> "Good"
                BatteryManager.BATTERY_HEALTH_OVERHEAT -> "Overheat"
                BatteryManager.BATTERY_HEALTH_DEAD -> "Degraded"
                BatteryManager.BATTERY_HEALTH_OVER_VOLTAGE -> "Over Voltage"
                BatteryManager.BATTERY_HEALTH_COLD -> "Cold"
                else -> "Unknown"
            }

            if (!isCharging) {
                alarmAcknowledgedForCharge = false
                if (alarmRinging) stopAlarmSound()
            } else {
                lowAlertSent = false
            }

            // Trigger max charge limit alarm (default ${maxLimit}%)
            if (isCharging && level >= maxLimit && !alarmAcknowledgedForCharge && !alarmRinging) {
                triggerChargeLimitAlarm(level)
            }

            // Trigger low battery warning (default ${lowLimit}%)
            if (!isCharging && level <= lowLimit && !lowAlertSent) {
                lowAlertSent = true
                postLowBatteryNotification(level)
            }

            _snapshot.value = NativeBatterySnapshot(
                level = level,
                isCharging = isCharging,
                temperatureC = temperatureC,
                voltageMv = voltageMv,
                healthLabel = healthLabel,
                alarmActive = alarmRinging,
                serviceRunning = true
            )

            updateMonitorNotification(level, isCharging, temperatureC)
        }
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannels()
        tts = TextToSpeech(this, this)
        registerReceiver(batteryReceiver, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            tts?.language = if (useHinglish) Locale("en", "IN") else Locale.US
            ttsReady = true
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP_ALARM -> {
                alarmAcknowledgedForCharge = true
                stopAlarmSound()
                _snapshot.value = _snapshot.value.copy(alarmActive = false)
            }
            ACTION_STOP_SERVICE -> {
                stopAlarmSound()
                _snapshot.value = _snapshot.value.copy(serviceRunning = false, alarmActive = false)
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
                return START_NOT_STICKY
            }
            else -> {
                maxLimit = intent?.getIntExtra(EXTRA_MAX_LIMIT, maxLimit) ?: maxLimit
                lowLimit = intent?.getIntExtra(EXTRA_LOW_LIMIT, lowLimit) ?: lowLimit
                voiceEnabled = intent?.getBooleanExtra(EXTRA_VOICE_ENABLED, voiceEnabled) ?: voiceEnabled
                useHinglish = intent?.getBooleanExtra(EXTRA_HINGLISH, useHinglish) ?: useHinglish
                if (ttsReady) {
                    tts?.language = if (useHinglish) Locale("en", "IN") else Locale.US
                }
                startForeground(
                    MONITOR_NOTIF_ID,
                    buildMonitorNotification(_snapshot.value.level, _snapshot.value.isCharging, _snapshot.value.temperatureC)
                )
                _snapshot.value = _snapshot.value.copy(serviceRunning = true)
            }
        }
        return START_STICKY
    }

    private fun triggerChargeLimitAlarm(level: Int) {
        alarmRinging = true
        val alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)

        activeRingtone = RingtoneManager.getRingtone(applicationContext, alarmUri)?.apply {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                isLooping = true
            }
            audioAttributes = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
            play()
        }

        val vibrator = getVibrator()
        vibrator.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 400, 200, 400), 0))

        if (voiceEnabled && ttsReady) {
            val spoken = if (useHinglish) {
                "Dhyaan dijiye. Battery $level percent ho gayi hai. Kripya charger band kar dein."
            } else {
                "Attention. Battery has reached $level percent. Please unplug your charger."
            }
            tts?.speak(spoken, TextToSpeech.QUEUE_FLUSH, null, "voltguard_max")
        }

        val stopIntent = Intent(this, BatteryGuardService::class.java).apply {
            action = ACTION_STOP_ALARM
        }
        val stopPending = PendingIntent.getService(
            this, 0, stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val title = if (useHinglish) "Battery $level% — Charger Band Karein" else "Battery reached $level% — Unplug Charger"
        val body = if (useHinglish) {
            "$maxLimit% charge limit poori ho gayi hai. Battery health ke liye charger hata dein."
        } else {
            "Your $maxLimit% limit is complete. Turn off charging to protect battery health."
        }

        val alarmNotif = NotificationCompat.Builder(this, ALARM_CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_charging)
            .setContentTitle(title)
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setOngoing(true)
            .addAction(android.R.drawable.ic_media_pause, if (useHinglish) "Alarm Band Karein" else "Stop Alarm", stopPending)
            .build()

        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(ALARM_NOTIF_ID, alarmNotif)
    }

    private fun postLowBatteryNotification(level: Int) {
        val title = if (useHinglish) "Battery Kam Hai ($level%)" else "Low Battery ($level%) — Plug In Soon"
        val body = if (useHinglish) {
            "Battery $lowLimit% par aa gayi hai. Jald charger lagayein."
        } else {
            "Battery reached your $lowLimit% floor. Connect charger to reduce wear."
        }
        val notif = NotificationCompat.Builder(this, ALARM_CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_low_battery)
            .setContentTitle(title)
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .build()
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(ALARM_NOTIF_ID + 1, notif)
    }

    private fun stopAlarmSound() {
        alarmRinging = false
        activeRingtone?.stop()
        activeRingtone = null
        tts?.stop()
        getVibrator().cancel()
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.cancel(ALARM_NOTIF_ID)
    }

    private fun getVibrator(): Vibrator {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
        }
    }

    private fun buildMonitorNotification(level: Int, charging: Boolean, tempC: Float): Notification {
        val state = if (charging) "Charging" else "On Battery"
        return NotificationCompat.Builder(this, MONITOR_CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_charging)
            .setContentTitle("VoltGuard Offline · $level% ($state)")
            .setContentText("Alarm at $maxLimit% · Temp: \${"%.1f".format(tempC)}°C")
            .setOngoing(true)
            .setSilent(true)
            .build()
    }

    private fun updateMonitorNotification(level: Int, charging: Boolean, tempC: Float) {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(MONITOR_NOTIF_ID, buildMonitorNotification(level, charging, tempC))
    }

    private fun createNotificationChannels() {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val monitorChannel = NotificationChannel(
            MONITOR_CHANNEL_ID, "Battery Guard Monitor", NotificationManager.IMPORTANCE_LOW
        )
        val alarmChannel = NotificationChannel(
            ALARM_CHANNEL_ID, "Charge Limit Alarm", NotificationManager.IMPORTANCE_HIGH
        )
        nm.createNotificationChannel(monitorChannel)
        nm.createNotificationChannel(alarmChannel)
    }

    override fun onDestroy() {
        stopAlarmSound()
        tts?.shutdown()
        unregisterReceiver(batteryReceiver)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
`;

  const activityCode = `package com.voltguard.battery

import android.Manifest
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(
                colorScheme = darkColorScheme(
                    background = Color(0xFF05070A),
                    surface = Color(0xFF0D1117),
                    primary = Color(0xFF10B981)
                )
            ) {
                VoltGuardScreen()
            }
        }
    }
}

@Composable
fun VoltGuardScreen() {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("voltguard_local_prefs", Context.MODE_PRIVATE) }
    val snapshot by BatteryGuardService.snapshot.collectAsState()

    var maxLimit by remember { mutableFloatStateOf(prefs.getInt("max_limit", ${maxLimit}).toFloat()) }
    var lowLimit by remember { mutableFloatStateOf(prefs.getInt("low_limit", ${lowLimit}).toFloat()) }
    var voiceEnabled by remember { mutableStateOf(prefs.getBoolean("voice_enabled", true)) }
    var useHinglish by remember { mutableStateOf(prefs.getBoolean("use_hinglish", ${isHinglish ? 'true' : 'false'})) }

    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { /* Local notification permission result */ }

    LaunchedEffect(Unit) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    fun persistAndStartService() {
        prefs.edit()
            .putInt("max_limit", maxLimit.toInt())
            .putInt("low_limit", lowLimit.toInt())
            .putBoolean("voice_enabled", voiceEnabled)
            .putBoolean("use_hinglish", useHinglish)
            .apply()

        val intent = Intent(context, BatteryGuardService::class.java).apply {
            action = BatteryGuardService.ACTION_START
            putExtra(BatteryGuardService.EXTRA_MAX_LIMIT, maxLimit.toInt())
            putExtra(BatteryGuardService.EXTRA_LOW_LIMIT, lowLimit.toInt())
            putExtra(BatteryGuardService.EXTRA_VOICE_ENABLED, voiceEnabled)
            putExtra(BatteryGuardService.EXTRA_HINGLISH, useHinglish)
        }
        context.startForegroundService(intent)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF05070A))
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text("VoltGuard", fontSize = 26.sp, fontWeight = FontWeight.Bold, color = Color.White)
                Text(
                    if (useHinglish) "100% Offline · Bina Root · No Internet" else "100% Offline · No Root · Zero Internet",
                    fontSize = 12.sp,
                    color = Color(0xFF94A3B8)
                )
            }
            OutlinedButton(onClick = { useHinglish = !useHinglish }) {
                Text(if (useHinglish) "English" else "Hinglish", color = Color(0xFF34D399))
            }
        }

        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = Color(0xFF0D1117))
        ) {
            Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "\${snapshot.level}%",
                    fontSize = 56.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (snapshot.level >= maxLimit.toInt() && snapshot.isCharging) Color(0xFFF43F5E) else Color(0xFF10B981)
                )
                Text(
                    text = if (snapshot.isCharging) {
                        if (useHinglish) "Charging Chalu · Alarm \${maxLimit.toInt()}% par" else "Charging · Alarm at \${maxLimit.toInt()}%"
                    } else {
                        if (useHinglish) "Battery Par · Low Warning \${lowLimit.toInt()}%" else "On Battery · Low Alert at \${lowLimit.toInt()}%"
                    },
                    color = Color(0xFFE2E8F0)
                )
                Spacer(Modifier.height(6.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Temp: \${"%.1f".format(snapshot.temperatureC)}°C", color = Color(0xFF94A3B8), fontSize = 13.sp)
                    Text("Voltage: \${snapshot.voltageMv} mV", color = Color(0xFF94A3B8), fontSize = 13.sp)
                    Text("Health: \${snapshot.healthLabel}", color = Color(0xFF34D399), fontSize = 13.sp)
                }
            }
        }

        Text(
            if (useHinglish) "Charging Band Karne Ki Limit: \${maxLimit.toInt()}%" else "Stop-Charge Alarm Limit: \${maxLimit.toInt()}%",
            color = Color.White,
            fontWeight = FontWeight.Medium
        )
        Slider(value = maxLimit, onValueChange = { maxLimit = it }, valueRange = 60f..98f)

        Text(
            if (useHinglish) "Low Battery Warning: \${lowLimit.toInt()}%" else "Low Battery Warning: \${lowLimit.toInt()}%",
            color = Color.White,
            fontWeight = FontWeight.Medium
        )
        Slider(value = lowLimit, onValueChange = { lowLimit = it }, valueRange = 10f..35f)

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                if (useHinglish) "Offline Voice Alert (Bolne Wala Alarm)" else "Offline Voice Alert",
                color = Color(0xFFE2E8F0),
                fontSize = 14.sp
            )
            Switch(checked = voiceEnabled, onCheckedChange = { voiceEnabled = it })
        }

        Button(
            onClick = { persistAndStartService() },
            modifier = Modifier.fillMaxWidth().height(52.dp),
            shape = RoundedCornerShape(14.dp)
        ) {
            Text(
                if (snapshot.serviceRunning) {
                    if (useHinglish) "Guard Settings Update Karein" else "Update Background Guard"
                } else {
                    if (useHinglish) "Background Charge Guard Chalu Karein" else "Start Background Guard"
                },
                fontWeight = FontWeight.SemiBold
            )
        }

        if (snapshot.serviceRunning) {
            OutlinedButton(
                onClick = {
                    val stopIntent = Intent(context, BatteryGuardService::class.java).apply {
                        action = BatteryGuardService.ACTION_STOP_SERVICE
                    }
                    context.startService(stopIntent)
                },
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text(if (useHinglish) "Background Guard Band Karein" else "Stop Background Guard", color = Color(0xFF94A3B8))
            }
        }

        if (snapshot.alarmActive) {
            Button(
                onClick = {
                    val stopIntent = Intent(context, BatteryGuardService::class.java).apply {
                        action = BatteryGuardService.ACTION_STOP_ALARM
                    }
                    context.startService(stopIntent)
                },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFF43F5E)),
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text(
                    if (useHinglish) "Alarm Band Karein" else "Stop Ringing Alarm",
                    color = Color.White,
                    fontWeight = FontWeight.Bold
                )
            }
        }
    }
}
`;

  const manifestCode = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!--
      100% OFFLINE & ZERO DATA LEAK GUARANTEE:
      - NO android.permission.INTERNET (OS blocks all network access)
      - NO android.permission.ACCESS_NETWORK_STATE
      - NO storage, location, camera, or contacts permissions
      - NO root access required
      - android:allowBackup="false" prevents cloud backup uploads
    -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <application
        android:allowBackup="false"
        android:icon="@drawable/ic_voltguard"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".BatteryGuardService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="Monitors battery level locally offline and rings a charge limit alarm." />
        </service>

    </application>
</manifest>
`;

  const appGradleCode = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.voltguard.battery"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.voltguard.battery"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2024.12.01"))
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}
`;

  const rootGradleCode = `plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
}
`;

  const settingsGradleCode = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "VoltGuard"
include(":app")
`;

  const gradlePropsCode = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`;

  const stringsXmlCode = `<resources>
    <string name="app_name">VoltGuard</string>
</resources>
`;

  const iconXmlCode = `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#05070A"
        android:pathData="M0,0h108v108h-108z" />
    <path
        android:strokeColor="#10B981"
        android:strokeWidth="6"
        android:pathData="M54,20 A34,34 0 1,1 26,34" />
    <path
        android:fillColor="#34D399"
        android:pathData="M58,31 L39,57 L53,57 L50,77 L69,51 L55,51 Z" />
</vector>
`;

  const ghWorkflowCode = `name: Build VoltGuard Offline APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          java-version: '17'
          distribution: 'temurin'

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.9'

      - name: Compile Debug APK (No Root, Zero Internet Permission)
        run: gradle assembleDebug

      - name: Upload VoltGuard APK
        uses: actions/upload-artifact@v4
        with:
          name: VoltGuard-Offline-APK
          path: app/build/outputs/apk/debug/app-debug.apk
`;

  const readmeCode = `# VoltGuard — 100% Offline, No-Root Android Battery Guard APK

## Privacy & Security Guarantee
- **NO \`INTERNET\` permission**: Android OS physically blocks this APK from making any network connection. Zero telemetry, zero analytics, zero data leaks.
- **\`allowBackup="false"\`**: Local settings never leave your phone.
- **No Root Required**: Uses standard Android \`ACTION_BATTERY_CHANGED\` + Foreground Service.

## Option 1: Build APK Without a PC (Using GitHub Actions on Your Phone)
1. Unzip this folder and upload all files (including \`.github/workflows/build-apk.yml\`) to a new free GitHub repository.
2. Open the **Actions** tab in your GitHub repo.
3. Wait ~2 minutes for **Build VoltGuard Offline APK** to finish.
4. Download **VoltGuard-Offline-APK** (\`app-debug.apk\`) directly to your Android phone and install it.

## Option 2: Build APK in Android Studio (Windows / Mac / Linux)
1. Unzip this folder.
2. Open Android Studio -> **Open** -> select the unzipped \`VoltGuard\` folder.
3. Wait for Gradle sync to complete.
4. Click **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
5. Copy \`app/build/outputs/apk/debug/app-debug.apk\` to your Android phone and install it.
`;

  return [
    {
      id: 'service',
      filename: 'BatteryGuardService.kt',
      relativePath: 'app/src/main/java/com/voltguard/battery/BatteryGuardService.kt',
      language: 'kotlin',
      featured: true,
      content: serviceCode,
    },
    {
      id: 'activity',
      filename: 'MainActivity.kt',
      relativePath: 'app/src/main/java/com/voltguard/battery/MainActivity.kt',
      language: 'kotlin',
      featured: true,
      content: activityCode,
    },
    {
      id: 'manifest',
      filename: 'AndroidManifest.xml',
      relativePath: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      featured: true,
      content: manifestCode,
    },
    {
      id: 'appGradle',
      filename: 'app/build.gradle.kts',
      relativePath: 'app/build.gradle.kts',
      language: 'kotlin',
      featured: true,
      content: appGradleCode,
    },
    {
      id: 'ghWorkflow',
      filename: 'build-apk.yml',
      relativePath: '.github/workflows/build-apk.yml',
      language: 'yaml',
      featured: true,
      content: ghWorkflowCode,
    },
    {
      id: 'rootGradle',
      filename: 'build.gradle.kts',
      relativePath: 'build.gradle.kts',
      language: 'kotlin',
      featured: false,
      content: rootGradleCode,
    },
    {
      id: 'settingsGradle',
      filename: 'settings.gradle.kts',
      relativePath: 'settings.gradle.kts',
      language: 'kotlin',
      featured: false,
      content: settingsGradleCode,
    },
    {
      id: 'gradleProps',
      filename: 'gradle.properties',
      relativePath: 'gradle.properties',
      language: 'properties',
      featured: false,
      content: gradlePropsCode,
    },
    {
      id: 'stringsXml',
      filename: 'strings.xml',
      relativePath: 'app/src/main/res/values/strings.xml',
      language: 'xml',
      featured: false,
      content: stringsXmlCode,
    },
    {
      id: 'iconXml',
      filename: 'ic_voltguard.xml',
      relativePath: 'app/src/main/res/drawable/ic_voltguard.xml',
      language: 'xml',
      featured: false,
      content: iconXmlCode,
    },
    {
      id: 'readme',
      filename: 'README.md',
      relativePath: 'README.md',
      language: 'markdown',
      featured: false,
      content: readmeCode,
    },
  ];
}
