# REPLIK Android (native)

This is the native Android application built with Kotlin and Jetpack Compose. It does not embed the website or use a WebView.

## Build
Open this `android-native` directory in Android Studio, or run:

```bash
gradle :app:assembleDebug
```

The app uses the existing REPLIK API:
- Login and chat: `https://madar-jmy5.onrender.com/api`
- Email registration/verification: `https://madar-railway-production-04ec2fc5.up.railway.app/api`

The current native scope includes the animated entry screen, native login/register/verification, token persistence, and native chat. Other workspace tools can be added as native screens in later iterations.
