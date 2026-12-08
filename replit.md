# Running Little Deen on Replit

This repository contains the Expo/React Native application. Start the Expo
development server with the Replit web preview and a tunnel for the custom
development build:

```bash
npm ci
BROWSER=none npx expo start --dev-client --tunnel ngrok --web --port 5000
```

The Replit web preview uses port 5000. The development-build QR code and tunnel
URL appear in the workflow output. Install an EAS development build on Android
before scanning its QR code. Expo Go cannot load the native Google sign-in
module. The tunnel uses `@expo/ngrok` and requires an internet connection.

The same Expo project can also be launched for a specific native platform with
`npm run android` or `npm run ios` when the matching development build and
device or simulator are available.

## Web route smoke test

Before reviewing web preview changes, run `npm run test:web-smoke`. It starts
its own temporary Expo web server and checks server rendering and browser
hydration on both `/` and `/explore`. See the README for browser setup details.

The README describes a Java/Spring Boot API and PostgreSQL database, but those
services are not included in this repository yet. No backend credentials are
currently required to run the existing Expo app.
