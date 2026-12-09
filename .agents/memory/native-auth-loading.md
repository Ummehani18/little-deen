---
name: Native auth module must load lazily
description: Rule for importing react-native-nitro-auth safely across Expo Go, dev builds and web.
---
Never import `react-native-nitro-auth` (or its `official-buttons`) statically from shared code. Its native entry initializes NitroModules at import time, which crashes Expo Go and any client without the native module — the whole app fails at `_layout`.

**Why:** an Android client without the native module crashed at startup with "Failed to get NitroModules". The library's browser build is fine on web (its `browser` export never loads nitro-modules), so the reported "web crash" was really a native client.

**How to apply:** go through the platform adapters under the google-auth service folder; they lazy-load the library and report a clear unavailable reason instead.
