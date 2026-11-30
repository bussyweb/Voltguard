package com.voltguard.battery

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
import androidx.core.content.ContextCompat
import java.util.Locale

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

    var maxLimit by remember { mutableFloatStateOf(prefs.getInt("max_limit", 90).toFloat()) }
    var lowLimit by remember { mutableFloatStateOf(prefs.getInt("low_limit", 20).toFloat()) }
    var voiceEnabled by remember { mutableStateOf(prefs.getBoolean("voice_enabled", true)) }
    var useHinglish by remember { mutableStateOf(prefs.getBoolean("use_hinglish", true)) }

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
        ContextCompat.startForegroundService(context, intent)
    }

    val tempFormatted = String.format(Locale.US, "%.1f", snapshot.temperatureC)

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
                    "${snapshot.level}%",
                    fontSize = 56.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (snapshot.level >= maxLimit.toInt() && snapshot.isCharging) Color(0xFFF43F5E) else Color(0xFF10B981)
                )
                Text(
                    text = if (snapshot.isCharging) {
                        if (useHinglish) "Charging Chalu · Alarm ${maxLimit.toInt()}% par" else "Charging · Alarm at ${maxLimit.toInt()}%"
                    } else {
                        if (useHinglish) "Battery Par · Low Warning ${lowLimit.toInt()}%" else "On Battery · Low Alert at ${lowLimit.toInt()}%"
                    },
                    color = Color(0xFFE2E8F0)
                )
                Spacer(Modifier.height(6.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Temp: ${tempFormatted}°C", color = Color(0xFF94A3B8), fontSize = 13.sp)
                    Text("Voltage: ${snapshot.voltageMv} mV", color = Color(0xFF94A3B8), fontSize = 13.sp)
                    Text("Health: ${snapshot.healthLabel}", color = Color(0xFF34D399), fontSize = 13.sp)
                }
            }
        }

        Text(
            if (useHinglish) "Charging Band Karne Ki Limit: ${maxLimit.toInt()}%" else "Stop-Charge Alarm Limit: ${maxLimit.toInt()}%",
            color = Color.White,
            fontWeight = FontWeight.Medium
        )
        Slider(value = maxLimit, onValueChange = { maxLimit = it }, valueRange = 60f..98f)

        Text(
            "Low Battery Warning: ${lowLimit.toInt()}%",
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
