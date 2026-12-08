# Running Little Deen on Replit

This repository contains the Expo/React Native application. To open its web
version in the Replit preview, run:

```bash
npm ci
BROWSER=none npm run web -- --port 5000 --host lan
```

The Replit web preview uses port 5000. The same Expo project can also be opened
on a device with `npm start`, or launched for a specific native platform with
`npm run android` or `npm run ios` when the required device or simulator is
available.

The README describes a Java/Spring Boot API and PostgreSQL database, but those
services are not included in this repository yet. No backend credentials are
currently required to run the existing Expo app.
