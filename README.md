# Project 40 — Nitin ka app

Business (orders, karigar, diary, kaam) + Personal (habits, check-in, exercises, diary, projects, progress) — ek hi app mein.

## APK download
Har push par GitHub apne aap nayi APK banata hai:
**https://github.com/nitinkatta/Dairy/releases/latest/download/Project40.apk**

Naya version purane ke upar install hota hai — data safe rehta hai (phir bhi Settings → Backup kabhi-kabhi bana lena).

## App icon badalna
`icon/icon.png` ko kisi bhi square photo (1024×1024 best) se replace karo aur commit karo. Nayi APK naye icon ke saath ban jayegi.

## Developer notes
- Vite + Preact web app (`src/`), Capacitor 8 Android shell (`android/`)
- `npm run build && npx cap sync android` then build with Gradle
- Reminders: `@capacitor/local-notifications` (exact alarms, re-scheduled on every change)
