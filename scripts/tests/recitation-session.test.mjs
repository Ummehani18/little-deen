// Tests for ayah-by-ayah recitation playback. Run with: npm run test:logic
// A fake player stands in for real audio. These check the rules, not sound on a device.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createRecitationSession } from '../../src/services/quran/recitation-session.ts';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A fake player: one recording at a time, finished or stopped by the test. */
function fakePlayer() {
  const log = [];
  let current = null;
  const player = {
    log,
    playing: () => current?.source ?? null,
    active: 0,
    maxActive: 0,
    play(source) {
      player.stop();
      log.push(`play ${source}`);
      player.active += 1;
      player.maxActive = Math.max(player.maxActive, player.active);
      return new Promise((resolve) => {
        current = { source, resolve };
      });
    },
    stop() {
      if (!current) return;
      const { resolve } = current;
      current = null;
      player.active -= 1;
      resolve('stopped');
    },
    finish() {
      const { resolve } = current;
      current = null;
      player.active -= 1;
      resolve('finished');
    },
    pause: () => (current ? (log.push('pause'), true) : false),
    resume: () => (current ? (log.push('resume'), true) : false),
  };
  return player;
}

function session(player, overrides = {}) {
  const advanced = [];
  const prefetched = [];
  const s = createRecitationSession({
    ayahs: [1, 2, 3],
    resolve: async (ayah) => ({ ok: true, source: `a${ayah}` }),
    play: player.play,
    stop: player.stop,
    pause: player.pause,
    resume: player.resume,
    onAdvance: (ayah) => advanced.push(ayah),
    prefetch: (ayah) => prefetched.push(ayah),
    ...overrides,
  });
  return { s, advanced, prefetched };
}

test('tapping an ayah plays it, then the Surah continues in order and stops at the end', async () => {
  const player = fakePlayer();
  const { s, advanced, prefetched } = session(player);
  s.tapAyah(1);
  await tick();
  assert.deepEqual(s.getState(), { status: 'playing', ayah: 1, repeat: false, message: null });
  assert.deepEqual(prefetched, [2]);
  player.finish();
  await tick();
  assert.equal(s.getState().ayah, 2);
  player.finish();
  await tick();
  player.finish();
  await tick();
  assert.deepEqual(advanced, [2, 3]);
  assert.deepEqual(player.log, ['play a1', 'play a2', 'play a3']);
  assert.equal(s.getState().status, 'idle');
});

test('tapping another ayah replaces the playing one: never two at once', async () => {
  const player = fakePlayer();
  const { s } = session(player);
  s.tapAyah(1);
  await tick();
  s.tapAyah(3);
  await tick();
  assert.equal(player.playing(), 'a3');
  assert.equal(player.maxActive, 1);
  assert.equal(s.getState().ayah, 3);
  // The stopped ayah 1 must not make playback jump on to ayah 2.
  await tick();
  assert.equal(s.getState().ayah, 3);
});

test('a slow answer for an ayah the child already left is ignored', async () => {
  const player = fakePlayer();
  let release;
  const { s } = session(player, {
    resolve: (ayah) =>
      ayah === 1 ? new Promise((resolve) => { release = () => resolve({ ok: true, source: 'a1' }); }) : Promise.resolve({ ok: true, source: `a${ayah}` }),
  });
  s.tapAyah(1);
  s.tapAyah(2);
  await tick();
  release();
  await tick();
  assert.deepEqual(player.log, ['play a2']);
  assert.equal(s.getState().ayah, 2);
});

test('tapping the playing ayah pauses it, tapping again resumes', async () => {
  const player = fakePlayer();
  const { s } = session(player);
  s.tapAyah(2);
  await tick();
  s.tapAyah(2);
  assert.equal(s.getState().status, 'paused');
  s.tapAyah(2);
  assert.equal(s.getState().status, 'playing');
  assert.deepEqual(player.log, ['play a2', 'pause', 'resume']);
});

test('repeat plays the same ayah again instead of moving on', async () => {
  const player = fakePlayer();
  const { s, advanced } = session(player);
  s.setRepeat(true);
  s.tapAyah(2);
  await tick();
  player.finish();
  await tick();
  assert.deepEqual(player.log, ['play a2', 'play a2']);
  assert.deepEqual(advanced, []);
});

test('a missing recording or a player error is shown, and Stop clears everything', async () => {
  const player = fakePlayer();
  const { s } = session(player, {
    resolve: async (ayah) => (ayah === 2 ? { ok: false, message: 'Not available.' } : { ok: true, source: `a${ayah}` }),
  });
  s.tapAyah(2);
  await tick();
  assert.deepEqual(s.getState(), { status: 'error', ayah: 2, repeat: false, message: 'Not available.' });

  const broken = createRecitationSession({
    ayahs: [1],
    resolve: async () => ({ ok: true, source: 'x' }),
    play: () => Promise.reject(new Error('decode failed')),
    stop() {},
    pause: () => false,
    resume: () => false,
  });
  await broken.playAyah(1);
  assert.equal(broken.getState().status, 'error');

  s.tapAyah(1);
  await tick();
  s.stop();
  assert.equal(player.playing(), null);
  assert.deepEqual(s.getState(), { status: 'idle', ayah: null, repeat: false, message: null });
});

test('the session never touches progress: it has no way to record practice', async () => {
  const player = fakePlayer();
  const calls = [];
  const deps = new Proxy(
    { ayahs: [1, 2], resolve: async () => ({ ok: true, source: 's' }), play: player.play, stop: player.stop, pause: player.pause, resume: player.resume },
    { get: (target, key) => (calls.push(String(key)), target[key]) },
  );
  const s = createRecitationSession(deps);
  s.tapAyah(1);
  await tick();
  player.finish();
  await tick();
  player.finish();
  await tick();
  const used = new Set(calls);
  for (const name of used) assert.ok(['ayahs', 'resolve', 'play', 'stop', 'pause', 'resume', 'onAdvance', 'prefetch'].includes(name), name);
});
