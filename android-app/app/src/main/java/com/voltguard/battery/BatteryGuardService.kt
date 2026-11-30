package com.voltguard.battery

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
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
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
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
 * and triggers system alarm audio, vibration, and offline voice alert at 90% (configurable).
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

    private var maxLimit: Int = 90
    private var lowLimit: Int = 20
    private var voiceEnabled: Boolean = true
    private var useHinglish: Boolean = true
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

            if (isCharging && level >= maxLimit && !alarmAcknowledgedForCharge && !alarmRinging) {
                triggerChargeLimitAlarm(level)
            }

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
        ContextCompat.registerReceiver(
            this,
            batteryReceiver,
            IntentFilter(Intent.ACTION_BATTERY_CHANGED),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            tts?.language = Locale.forLanguageTag(if (useHinglish) "en-IN" else "en-US")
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
                ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
                stopSelf()
                return START_NOT_STICKY
            }
            else -> {
                maxLimit = intent?.getIntExtra(EXTRA_MAX_LIMIT, maxLimit) ?: maxLimit
                lowLimit = intent?.getIntExtra(EXTRA_LOW_LIMIT, lowLimit) ?: lowLimit
                voiceEnabled = intent?.getBooleanExtra(EXTRA_VOICE_ENABLED, voiceEnabled) ?: voiceEnabled
                useHinglish = intent?.getBooleanExtra(EXTRA_HINGLISH, useHinglish) ?: useHinglish
                if (ttsReady) {
                    tts?.language = Locale.forLanguageTag(if (useHinglish) "en-IN" else "en-US")
                }

                val notif = buildMonitorNotification(
                    _snapshot.value.level,
                    _snapshot.value.isCharging,
                    _snapshot.value.temperatureC
                )
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    startForeground(
                        MONITOR_NOTIF_ID,
                        notif,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
                    )
                } else {
                    startForeground(MONITOR_NOTIF_ID, notif)
                }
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

        getVibrator().vibrate(VibrationEffect.createWaveform(longArrayOf(0, 400, 200, 400), 0))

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
            this,
            0,
            stopIntent,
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
            .addAction(
                android.R.drawable.ic_media_pause,
                if (useHinglish) "Alarm Band Karein" else "Stop Alarm",
                stopPending
            )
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
        val tempText = String.format(Locale.US, "%.1f", tempC)
        return NotificationCompat.Builder(this, MONITOR_CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_charging)
            .setContentTitle("VoltGuard Offline · $level% ($state)")
            .setContentText("Alarm at $maxLimit% · Temp: ${tempText}°C")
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
            MONITOR_CHANNEL_ID,
            "Battery Guard Monitor",
            NotificationManager.IMPORTANCE_LOW
        )
        val alarmChannel = NotificationChannel(
            ALARM_CHANNEL_ID,
            "Charge Limit Alarm",
            NotificationManager.IMPORTANCE_HIGH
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
