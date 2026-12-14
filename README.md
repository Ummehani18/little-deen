# 🌙 Little Deen

### Turning Screen Time into Deen Time

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**Little Deen** is an interactive Islamic learning application designed for children aged 3–12. It transforms passive screen time into meaningful learning experiences through engaging, age-appropriate Islamic education.

The goal is to create a welcoming digital space where children can explore the Quran, learn daily Azkar, discover Islamic knowledge and develop good manners.

## 🚀 Try Little Deen

| Platform | Link |
|---|---|
| 🌐 Live Web App | https://little-deen.expo.app |
| 📱 Android APK | [Download Little Deen](https://expo.dev/accounts/hdevbuilds/projects/little-deen/builds/705cc51f-ddf9-4535-ace0-fe440504a206) |
| 💻 Source Code | https://github.com/Ummehani18/little-deen |

**Getting started:** Open the application and select **Try Demo** to explore without signing in. Create a child profile and start exploring the learning experience.

For Android, download the APK using the link above and install it on your device. Android may ask you to allow installation from your browser.

## ✨ Our Vision

To transform passive screen time into purposeful learning by making Islamic education accessible, engaging and meaningful for children.

## 🎯 Features

- 📖 **Story Garden** – A welcoming space for exploring Islamic stories and lessons.
- 📚 **Quran Learning** – Explore Juz Amma, Surah text, Arabic verses and Saheeh International translations, with authentic Quran recitation.
- 🤲 **Daily Azkar** – Learn morning, evening and before-sleep supplications through interactive counters and audio.
- 🧠 **Islamic Activities & Quizzes** – Interactive experiences that encourage children to explore Islamic knowledge.
- 🌱 **Adab Adventures** – Discover good manners and Islamic character.
- ⭐ **Learning Journey** – Track learning progress and celebrate achievements.
- 👨‍👩‍👧 **Parent Dashboard** – Manage child profiles, learning preferences and progress.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Application | React Native, Expo SDK 58 |
| Language | TypeScript |
| Navigation | Expo Router |
| Web support | React Native Web |
| Authentication | Google Sign-In with react-native-nitro-auth |
| Local storage | AsyncStorage |
| Quran API | Cloudflare Workers |
| Quran content | Quran Foundation API |
| Android builds | Expo Application Services (EAS) |
| Testing | Vitest, Playwright, ESLint, TypeScript |

## 🌿 Our Principles

- Authentic and carefully reviewed Islamic content.
- Age-appropriate learning experiences.
- Child safety and parental involvement.
- Privacy-conscious design.
- Meaningful learning rather than excessive screen time.
- Respectful presentation of Islamic teachings.

## 📱 Project Status

**Core Learning Experience and Parent Space**

### Implemented

- Storybook Garden design system and responsive application interface.
- Parent Google sign-in integration and separate demo mode.
- Child profile creation, editing, deletion and profile switching.
- Local profile persistence and parent/child route protection.
- Interactive Quran learning with Surah data and authentic recitation.
- Daily Azkar categories with interactive counters and audio.
- Islamic learning activities and quizzes.
- Achievements and learning progress.
- Parent dashboard and learning preferences.
- Deployed web application and production Android APK.

### Current Limitations

- Child profiles and learning data are stored locally and are not cloud-synchronised.
- Google Sign-In should be tested independently on each platform. Demo mode is available without signing in.
- The application is not currently distributed through Google Play or the Apple App Store.

## 🌐 Quran API

Little Deen uses a Cloudflare Worker to retrieve Quran content, including Arabic Surah text and the Saheeh International translation.

**Production API:**

`https://little-deen-quran-api.ummehani01072002.workers.dev`

The application uses the following environment variable:

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_QURAN_API_BASE_URL` | Quran API base URL |

If the variable is not configured, the application uses the production Worker URL.

Quran Foundation API credentials are kept on the server side and must never be exposed in the mobile application or public environment variables.

## 🧪 Checks

Run the following commands before submitting changes:

```bash
npx tsc --noEmit
npm run lint
npx vitest run
```

For web smoke tests:

```bash
npx playwright install chromium
npm run test:web-smoke
npm run test:web-export
```

## 🤝 Contributions

Ideas, suggestions, feedback and contributions are welcome as Little Deen continues to grow.

## 📜 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.

The MIT License applies to the project code owned by the contributors. Third-party content, Quran resources, audio recordings, fonts, illustrations and other external assets remain subject to their respective licenses and usage terms.

---

**Little Deen — Small steps towards a meaningful Deen journey.** 🌙
