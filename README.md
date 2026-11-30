# VoltGuard — 100% Offline, No-Root Android Battery Guard APK

## Privacy & Security Guarantee
- **NO `INTERNET` permission**: Android OS physically blocks this APK from making any network connection. Zero telemetry, zero analytics, zero data leaks.
- **`allowBackup="false"`**: Local settings never leave your phone.
- **No Root Required**: Uses standard Android `ACTION_BATTERY_CHANGED` + Foreground Service.

## Option 1: Build APK Without a PC (Using GitHub Actions on Your Phone)
1. Unzip this folder and upload all files (including `.github/workflows/build-apk.yml`) to a new free GitHub repository.
2. Open the **Actions** tab in your GitHub repo.
3. Wait ~2 minutes for **Build VoltGuard Offline APK** to finish.
4. Download **VoltGuard-Offline-APK** (`app-debug.apk`) directly to your Android phone and install it.

## Option 2: Build APK in Android Studio (Windows / Mac / Linux)
1. Unzip this folder.
2. Open Android Studio -> **Open** -> select the unzipped `VoltGuard` folder.
3. Wait for Gradle sync to complete.
4. Click **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
5. Copy `app/build/outputs/apk/debug/app-debug.apk` to your Android phone and install it.
