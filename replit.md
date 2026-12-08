# Running Little Deen on Replit

This repository contains the Expo/React Native application. To start the Expo
development server with the Replit web preview and a tunnel for Expo Go, run:

```bash
npm ci
BROWSER=none npx expo start --go --tunnel ngrok --web --port 5000
```

The Replit web preview uses port 5000. The Expo Go QR code and tunnel URL appear
in the workflow output. Keep the workflow running while connecting a phone, and
scan the QR code from Expo Go on Android. The tunnel uses `@expo/ngrok` and
requires an internet connection.

The same Expo project can also be launched for a specific native platform with
`npm run android` or `npm run ios` when the required device or simulator is
available.

## Current web preview note

The Home route renders, but its server-rendered HTML reports a React hydration
attribute mismatch in the browser. The workflow also logs an error from
`expo/build/async-require/fetchThenEvalJs.js` while bundling Home. The Explore
route loads without either message. The root layout now uses the existing
hydration-safe color-scheme hook, but the issue remains localized to the Home
route; available logs do not identify the exact differing attribute or
underlying exception. Do not disable server rendering or change the Expo Router
architecture just to hide these messages.

The README describes a Java/Spring Boot API and PostgreSQL database, but those
services are not included in this repository yet. No backend credentials are
currently required to run the existing Expo app.
