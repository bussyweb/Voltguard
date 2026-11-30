# VoltGuard — 100% Offline, No-Root Android APK

## Direct APK Download via GitHub Releases
When this repository is pushed to GitHub:
1. GitHub Actions (`.github/workflows/build-apk.yml`) runs automatically in ~2 minutes.
2. Open your repository's **Releases** page on GitHub.
3. Tap **`VoltGuard-Offline-NoRoot.apk`** to download the direct `.apk` file onto your Android phone and install it.

## 100% Offline & Zero Data Leak Guarantee
- **No `INTERNET` permission** in `AndroidManifest.xml` — Android OS blocks all network traffic.
- **`android:allowBackup="false"`** — preferences never leave your phone.
- **No Root Required** — uses standard Android `ACTION_BATTERY_CHANGED` + Foreground Service.
