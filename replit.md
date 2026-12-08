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

## Web route smoke test

Before reviewing web preview changes, run `npm run test:web-smoke`. It starts
its own temporary Expo web server and checks server rendering and browser
hydration on both `/` and `/explore`. See the README for browser setup details.

The README describes a Java/Spring Boot API and PostgreSQL database, but those
services are not included in this repository yet. No backend credentials are
currently required to run the existing Expo app.
