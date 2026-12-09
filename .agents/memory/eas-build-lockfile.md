---
name: EAS builds and Replit lockfile URLs
description: Why EAS cloud builds fail at npm ci here and how to keep the lockfile buildable.
---
Replit's npm config writes `http://package-firewall.replit.internal/npm/...` into package-lock.json `resolved` URLs. EAS cloud builders cannot reach that host, so `npm ci` dies with the unhelpful "npm error Exit handler never called!" in the Install dependencies phase.

**Why:** two EAS Android builds failed this way before the cause was found; it looked like a transient npm bug but was not.

**How to apply:** after any `npm install` / `npx expo install`, run
`sed -i 's#http://package-firewall.replit.internal/npm/#https://registry.npmjs.org/#g' package-lock.json`
before `eas build`. Also: EAS archive fails on Replit's `.cache/` unless `.easignore` excludes it (an `.easignore` replaces `.gitignore` for EAS, so it must include gitignore rules). EAS build logs download brotli-compressed.
