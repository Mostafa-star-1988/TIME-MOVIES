# TIME MOVIES — Android Release APK Build Guide

The project is wrapped with **Capacitor** (`com.timemovies.app`) and includes the generated Gradle project in `android/`.

## Prerequisites (Local Machine / CI Runner)
- JDK 17+ (`java -version`)
- Android SDK (API 35) & Command-Line Tools (`ANDROID_HOME` set)
- Node.js 22+

## 1. Sync Web Assets to Android
```bash
npm install
npm run android:sync
```

## 2. Create a Release Signing Keystore
```bash
keytool -genkey -v \
  -keystore time-movies-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias timemovies
```

## 3. Configure Release Signing
Copy `android/keystore.properties.example` to `android/keystore.properties` (already ignored by `.gitignore`) and fill in your keystore path and passwords, or set environment variables:
- `ANDROID_KEYSTORE_PATH`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

## 4. Build & Verify the Signed Release APK
```bash
cd android
./gradlew assembleRelease
# Signed APK output: android/app/build/outputs/apk/release/app-release.apk
```

Verify the signature:
```bash
apksigner verify --verbose android/app/build/outputs/apk/release/app-release.apk
```

## 5. Google Sign-In on Native Android WebView
Web popup OAuth (`signInWithPopup`) works in Chrome/mobile browsers, whereas inside a packaged Capacitor Android WebView you should:
1. Register Android app `com.timemovies.app` and your release keystore SHA-1 / SHA-256 fingerprints in Firebase Console.
2. Install `@capacitor-firebase/authentication` and place `google-services.json` in `android/app/google-services.json` (the Gradle hook in `android/app/build.gradle` automatically applies `com.google.gms.google-services` once present).
