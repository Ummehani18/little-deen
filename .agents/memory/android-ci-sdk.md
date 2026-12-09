---
name: Android CI SDK package names
description: Gotchas for the GitHub Actions Android debug build (setup-android, sdkmanager package names).
---
- android-actions/setup-android@v3 defaults to installing the removed `tools` package and fails; always pass `packages: platform-tools`.
- From API 37 the SDK platform package carries a minor version: `platforms;android-37.0`, not `platforms;android-37`.

**Why:** both broke the GitHub Android build after the project moved to React Native 0.88 (compileSdk 37).

**How to apply:** when bumping React Native/compileSdk, check the exact package path in Google's repository2-3.xml before editing the workflow's sdkmanager line.
