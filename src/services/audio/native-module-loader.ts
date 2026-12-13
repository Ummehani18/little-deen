/**
 * Loads an optional Expo package that has native code, without ever crashing the app.
 *
 * Why this exists: a `require()` made while the app is running (not while another module is
 * being set up) is guarded by Metro. If the package throws while loading, for example
 * "Cannot find native module 'ExpoSpeech'" because the installed app was built before the
 * package was added, Metro reports a fatal error (the red screen) and the surrounding
 * try/catch never sees it. So the package must not be required at all unless its native module
 * is present.
 *
 * Plain logic with no imports, so it can be tested in Node.
 */
export type OptionalModuleOptions<T> = {
  /** On web the JavaScript implementation is used, so there is no native module to check. */
  isWeb: boolean;
  /** True when the app binary contains the native module. Must not throw. */
  hasNativeModule: () => boolean;
  /** Loads the package. Only called when the native module exists (or on web). */
  load: () => T | null | undefined;
  /** Checks that the loaded package looks usable. */
  isUsable?: (module: T) => boolean;
};

export type OptionalModule<T> = {
  /** The package, or null when it is not part of this app build. Decided once. */
  get(): T | null;
  /** Why it is missing, for diagnostics. */
  readonly missingReason: 'not-in-build' | 'failed-to-load' | null;
};

export function createOptionalModule<T>({
  isWeb,
  hasNativeModule,
  load,
  isUsable = (module) => module != null,
}: OptionalModuleOptions<T>): OptionalModule<T> {
  let decided = false;
  let value: T | null = null;
  let reason: OptionalModule<T>['missingReason'] = null;

  return {
    get() {
      if (decided) return value;
      decided = true;
      let present = isWeb;
      if (!isWeb) {
        try {
          present = hasNativeModule();
        } catch {
          present = false;
        }
      }
      if (!present) {
        reason = 'not-in-build';
        return null;
      }
      try {
        const loaded = load();
        if (loaded != null && isUsable(loaded)) value = loaded;
        else reason = 'failed-to-load';
      } catch {
        reason = 'failed-to-load';
      }
      return value;
    },
    get missingReason() {
      return reason;
    },
  };
}
