---
name: React Native Web SSR style stability
description: A server/browser mismatch affecting horizontal margin class names during Expo web hydration.
---

When a React Native Web view is rendered on the server and hydrated in the browser, per-item horizontal margin classes can differ between the server and browser bundles. Prefer spacing with the row container's `gap` instead of physical or logical start/end margins in affected web layouts.

**Why:** This project reproduced hydration warnings where server classes used `marginLeft` or `marginInlineStart` while the client expected the other representation. Replacing those margins with parent `gap` removed the class mismatch.

**How to apply:** If a future Expo web route reports hydration mismatches in `className`, compare server and client class props and use container `gap` for horizontal spacing when the mismatch comes from margin conversion.
