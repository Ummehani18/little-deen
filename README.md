# 🌙 Little Deen

### Turning Screen Time into Deen Time

**Little Deen** is an Islamic learning application for children, designed to make digital experiences more meaningful through engaging, age-appropriate Islamic education.

The goal is to create a welcoming digital space where children can learn about Islam, explore Islamic stories, understand daily duas, discover the Quran, and develop good manners.

## ✨ Our Vision

To transform passive screen time into purposeful learning by making Islamic education accessible, engaging, and meaningful for children.

## 🎯 What We're Building

- 📖 **Story Garden** – Explore Islamic stories and lessons.
- 📚 **Quran Corner** – Discover Quranic learning.
- 🤲 **Dua Garden** – Learn everyday duas and their meanings.
- 🧠 **Knowledge Quest** – Interactive Islamic quizzes.
- 🌱 **Adab Adventures** – Learn Islamic manners and good character.
- ⭐ **Learning Journey** – Encourage consistency through learning milestones.
- 👨‍👩‍👧 **Parent Corner** – Parent-managed profiles and learning experiences.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| App | Expo SDK 58, React Native 0.88, TypeScript |
| Navigation | Expo Router (file-based routes in `src/app/`) |
| Platforms | Android, iOS and web (React Native Web with server rendering) |
| Parent sign-in | Google Sign-In through `react-native-nitro-auth` (native module on Android/iOS, browser OAuth on web) |
| Local storage | `@react-native-async-storage/async-storage` |
| Builds | EAS Build (development profile, Android APK) |
| Tests | Playwright web smoke tests, ESLint, TypeScript |

Planned but **not implemented yet**: a Java 21 / Spring Boot REST API with PostgreSQL. `@supabase/supabase-js`, `@tanstack/react-query` and `zustand` are installed but not used by the app yet.

## 🌿 Our Principles

- Authentic and carefully reviewed Islamic content.
- Age-appropriate learning experiences.
- Child safety and parental involvement.
- Privacy-conscious design.
- Meaningful learning rather than excessive screen time.
- Respectful presentation of Islamic teachings.

## 🚧 Project Status

**Phase One — parent space, child profiles and the Storybook Garden interface**

### Implemented

- **Storybook Garden design** across the splash, sign-in, Home and Explore screens, with a shared design system in `src/components/design/`.
- **Parent sign-in with Google** on Android, iOS and web. Platform adapters live in `src/services/google-auth/`:
  - Android/iOS load the native `react-native-nitro-auth` module lazily, so Expo Go shows a clear message instead of crashing.
  - Web uses the library's browser OAuth popup, with `GOOGLE_WEB_CLIENT_ID` and the page origin as the redirect URI.
- **Demo parent mode**, kept separate from Google sign-in. It never simulates a Google account.
- **Child profile management**: add, edit and delete (with confirmation) profiles with a display name, age and avatar. Children switch profiles without seeing parent controls.
- **Local persistence and route protection**: profiles are saved on the device and kept separate per Google account. Parent and child routes redirect visitors without a session to sign-in.
- **Responsive layout** checked down to 320 px wide, plus keyboard and screen-reader support for the expandable Home and Explore cards.
- The four Phase One learning areas appear as previews only. Learning activities are not built yet.

### Known limitations

- **Google Sign-In is configured but not yet verified with a real account.** The web flow reaches Google's account screen, but no complete sign-in has been tested on web or Android.
- **Child profiles are stored locally only.** They are not cloud-synced or backed up, and they are lost if the app data is cleared.
- **The only server is the Little Deen Quran API** (a Cloudflare Worker) that supplies Surah text and the Saheeh International translation. Everything else works without a server.
- **The Android APK in use is an EAS development build**, which loads JavaScript from a running development server. There is no release or store build yet.
- Expo Go cannot run Google sign-in, because it lacks the native auth module. Use the development build.

## 🚀 Getting Started

Requirements: Node.js 22.13 or later (CI and Replit use Node 22; Expo SDK 58 and React Native 0.88 also support Node 24.3 and later) and npm. Install the Little Deen development build on Android to test native features.

```bash
npm ci
npm start            # Expo dev server in development-build mode
npm run web          # web only
```

Google sign-in reads these environment variables when the app config loads. They are OAuth client IDs, not secrets:

| Variable | Used for |
|---|---|
| `GOOGLE_WEB_CLIENT_ID` | Web sign-in and the Android server client ID |
| `GOOGLE_IOS_CLIENT_ID` | iOS sign-in |

Without them, the sign-in screen shows a "not configured" note, and demo mode still works. Metro caches the app config, so restart with `npx expo start --clear` after changing them.

### Quran content

Surah Learning loads the Juz Amma list, the Uthmani Arabic and the Saheeh International translation (resource ID 20) from the Little Deen Quran API:

| Variable | Default |
|---|---|
| `EXPO_PUBLIC_QURAN_API_BASE_URL` | `https://little-deen-quran-api.ummehani01072002.workers.dev` |

Leave it unset to use the production Worker. To use a Worker running on your computer (`wrangler dev`), set it to that address, for example `http://192.168.1.20:8787`; plain `http` is accepted only for local network addresses. See `.env.example`. Expo inlines `EXPO_PUBLIC_*` values into the JavaScript bundle, so restart with `--clear` after changing it.

The Worker holds the Quran Foundation client ID and secret. Never put them in this app, in `.env` files or in any `EXPO_PUBLIC_*` variable.

For the **web** app, the browser only accepts the Worker's answers if the page's origin is listed in the Worker's `ALLOWED_ORIGINS` setting (for example `http://localhost:8081` for local development). Android and iOS are not affected.

### Connecting the Android development build

1. Build or install the development build: `npx eas-cli@latest build --profile development --platform android`.
2. Start the dev server. From another network, add a tunnel: `npx expo start --dev-client --tunnel`.
3. In the Little Deen app (not Expo Go), scan the QR code from the terminal, or enter the `https://` server URL manually. The Expo Go QR code (`exp://` / `exps://`) does not work in the development build.

The EAS project settings are in `app.json` and `eas.json`. Signing credentials are managed by EAS and are not stored in this repository.

### Checks

```bash
npx tsc --noEmit
npm run lint
npx playwright install chromium   # first time only
npm run test:web-smoke            # dev server: routing, guards, profiles, 320 px layout
npm run test:web-export           # same checks against the production web export
```

The smoke test starts its own Expo web server with the Google client IDs blanked and a separate Metro cache. It fails on hydration warnings, uncaught browser errors or failed local assets. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use a locally installed Chromium.

`replit.md` holds optional notes for running the project on Replit. It is not needed anywhere else.

## 🤝 Contributions

Ideas, suggestions, feedback, and contributions are welcome as the project grows.

## 📜 License

License to be decided.

---

**Little Deen — Small steps towards a meaningful Deen journey.** 🌙
