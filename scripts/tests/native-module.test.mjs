// Tests for loading optional native packages (expo-speech, expo-audio) without crashing.
// Run with: npm run test:logic. These run in Node; they check the loading rules, not a device.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createOptionalModule } from '../../src/services/audio/native-module-loader.ts';

test('a build without the native module never requires the package', () => {
  let loads = 0;
  let checks = 0;
  const speech = createOptionalModule({
    isWeb: false,
    hasNativeModule: () => {
      checks += 1;
      return false;
    },
    load: () => {
      loads += 1;
      throw new Error("Cannot find native module 'ExpoSpeech'");
    },
  });
  assert.equal(speech.get(), null);
  assert.equal(speech.get(), null);
  assert.equal(speech.get(), null);
  assert.equal(loads, 0, 'the package that would throw is never required');
  assert.equal(checks, 1, 'the missing module is checked once, never retried');
  assert.equal(speech.missingReason, 'not-in-build');
});

test('a build with the native module loads the package once', () => {
  let loads = 0;
  const module = { speak() {} };
  const speech = createOptionalModule({
    isWeb: false,
    hasNativeModule: () => true,
    load: () => {
      loads += 1;
      return module;
    },
    isUsable: (m) => typeof m.speak === 'function',
  });
  assert.equal(speech.get(), module);
  assert.equal(speech.get(), module);
  assert.equal(loads, 1);
  assert.equal(speech.missingReason, null);
});

test('on web there is no native module to check: the package is loaded directly', () => {
  let checked = false;
  const speech = createOptionalModule({
    isWeb: true,
    hasNativeModule: () => {
      checked = true;
      return false;
    },
    load: () => ({ speak() {} }),
  });
  assert.ok(speech.get());
  assert.equal(checked, false);
});

test('a package that throws, returns nothing or is unusable becomes "not available", never a crash', () => {
  const throwing = createOptionalModule({ isWeb: false, hasNativeModule: () => true, load: () => { throw new Error('boom'); } });
  assert.equal(throwing.get(), null);
  assert.equal(throwing.missingReason, 'failed-to-load');
  // Metro returns undefined after reporting a module error.
  const empty = createOptionalModule({ isWeb: false, hasNativeModule: () => true, load: () => undefined });
  assert.equal(empty.get(), null);
  const unusable = createOptionalModule({
    isWeb: false,
    hasNativeModule: () => true,
    load: () => ({}),
    isUsable: (m) => typeof m.speak === 'function',
  });
  assert.equal(unusable.get(), null);
  const checkThrows = createOptionalModule({ isWeb: false, hasNativeModule: () => { throw new Error('x'); }, load: () => ({}) });
  assert.equal(checkThrows.get(), null);
  assert.equal(checkThrows.missingReason, 'not-in-build');
});
