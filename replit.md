# Running Little Deen on Replit

These notes only apply when the project runs on Replit. The app does not depend
on Replit; see the README for general setup.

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

### Connecting the installed Android development build

- The workflow log's QR code encodes
  `exp+little-deen://?__expo_url=https%3A%2F%2F59g9rre-hdevbuilds-5000.exp.direct`.
  Scan it with the phone's camera, or with "Scan QR code" inside the dev build.
- Or choose "Enter URL manually" in the dev build and type
  `https://59g9rre-hdevbuilds-5000.exp.direct`.
- Do not use the Expo Go QR code from Replit's preview panel. It uses the `exps://`
  scheme, which the development build rejects ("Expected URL scheme http or https").
- The tunnel subdomain stays the same across restarts because it comes from
  `.expo/settings.json` (`urlRandomness`). Do not delete that file.
- The `Web: http://localhost:5000` line in the log only works inside the
  container. Open the web app with the Replit preview / dev domain instead.

The same Expo project can also be launched for a specific native platform with
`npm run android` or `npm run ios` when the matching development build and
device or simulator are available.

## Web route smoke test

Before reviewing web preview changes, run `npm run test:web-smoke`. It starts
its own temporary Expo web server and checks server rendering and browser
hydration on both `/` and `/explore`. See the README for browser setup details.

The Java/Spring Boot API and PostgreSQL database mentioned in the README are
planned, not included. No backend credentials are required to run the app.
