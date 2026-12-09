---
name: Metro cache ignores app config env values
description: Why web bundles can show stale Google sign-in configuration after env changes.
---
Values that app.config.js derives from env vars (e.g. Google client IDs → `extra`) are inlined into the web bundle, but Metro's transform cache does not key on them. A server started with different env values can poison the shared `/tmp/metro-cache`, and the dev workflow then serves the stale config.

**Why:** the web smoke test (which blanks the Google IDs) made the dev preview show "not configured" even though the IDs were set.

**How to apply:** the smoke test isolates its cache via its own TMPDIR. After changing those env vars, clear `/tmp/metro-cache` (or start with `--clear`) before restarting the workflow.
