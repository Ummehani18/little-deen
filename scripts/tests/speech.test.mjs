// Tests for the text-to-speech logic, with a fake device engine. Run with: npm run test:logic
// These run in Node, not on a phone. They check the app's own logic only, not real device voices.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createSpeechController } from '../../src/services/audio/speech-controller.ts';
import { pickVoice, primarySubtag } from '../../src/services/audio/voice-selection.ts';

const VOICES = [
  { identifier: 'voice-en-1', language: 'en-GB', name: 'English one' },
  { identifier: 'voice-ar-1', language: 'ar_SA', name: 'Arabic one' },
  { identifier: 'voice-ar-2', language: 'ar-EG', name: 'Arabic two', quality: 'Enhanced' },
  { identifier: 'voice-fr-1', language: 'fr-FR', name: 'French' },
];

/** A fake engine. Utterances finish only when the test says so. */
function fakeEngine(voices = VOICES, options = {}) {
  const spoken = [];
  let current = null;
  const engine = {
    spoken,
    stops: 0,
    voicesCalls: 0,
    speak(text, callbacks) {
      if (options.throwOnSpeak) throw new Error('engine failed');
      current = { text, ...callbacks };
      spoken.push({ text, voice: callbacks.voice, language: callbacks.language });
    },
    stop() {
      engine.stops += 1;
      // Real engines report the stop late, after the app has moved on.
      const stopped = current;
      current = null;
      if (stopped) setTimeout(() => stopped.onStopped(), 0);
    },
    async getVoices() {
      engine.voicesCalls += 1;
      if (options.hangVoices) return new Promise(() => {});
      return voices;
    },
    finish() {
      const done = current;
      current = null;
      done?.onDone();
    },
    fail() {
      const failed = current;
      current = null;
      failed?.onError(new Error('synthesis failed'));
    },
  };
  return engine;
}

function controllerWith(engine, extra = {}) {
  return createSpeechController({
    getEngine: () => engine,
    unavailableReason: 'Speech is not in this build.',
    voiceTimeoutMs: 50,
    ...extra,
  });
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

test('voice discovery: Arabic and English voices are found from the device list', () => {
  assert.equal(primarySubtag('ar_SA'), 'ar');
  assert.equal(pickVoice(VOICES, 'ar')?.identifier, 'voice-ar-2', 'an enhanced Arabic voice is preferred');
  assert.equal(pickVoice(VOICES, 'en')?.identifier, 'voice-en-1');
  assert.equal(pickVoice(VOICES, 'transliteration')?.identifier, 'voice-en-1', 'transliteration uses an English voice');
});

test('voice ranking: the device locale first, then enhanced, never another language', () => {
  const voices = [
    { identifier: 'en-us-basic', language: 'en-US', name: 'US' },
    { identifier: 'en-gb-basic', language: 'en_GB', name: 'GB' },
    { identifier: 'en-au-enh', language: 'en-AU', name: 'AU', quality: 'Enhanced' },
    { identifier: 'ar-eg', language: 'ar-EG', name: 'Egypt' },
    { identifier: 'ar-sa', language: 'ar-SA', name: 'Saudi' },
  ];
  assert.equal(pickVoice(voices, 'en', { preferredLocales: ['en-GB'] })?.identifier, 'en-gb-basic', 'device locale wins');
  assert.equal(pickVoice(voices, 'en')?.identifier, 'en-au-enh', 'otherwise an enhanced voice');
  assert.equal(pickVoice(voices, 'ar', { preferredLocales: ['en-GB'] })?.identifier, 'ar-eg', 'an English preference is ignored for Arabic');
  assert.equal(pickVoice(voices, 'ar', { preferredLocales: ['ar-SA'] })?.identifier, 'ar-sa');
  assert.equal(pickVoice(voices.filter((v) => v.language.startsWith('en')), 'ar', { preferredLocales: ['ar-SA'] }), null);
});

test('missing voice: no other language is substituted', async () => {
  const onlyFrench = [VOICES[3]];
  assert.equal(pickVoice(onlyFrench, 'ar'), null);
  assert.equal(pickVoice(onlyFrench, 'en'), null);

  const engine = fakeEngine(onlyFrench);
  const speech = controllerWith(engine);
  const result = await speech.speak('مرحبا', 'ar', 'arabic');
  assert.equal(result.outcome, 'unavailable');
  assert.match(result.message, /No Arabic voice/);
  assert.equal(engine.spoken.length, 0, 'nothing is spoken with a French voice');
  assert.equal(speech.getState().messageOwner, 'arabic');
  const english = await speech.checkLanguageAvailability('en');
  assert.equal(english.available, false);
  assert.match(english.reason, /No English voice/);
});

test('no engine in this build: a clear reason, nothing spoken', async () => {
  const speech = createSpeechController({ getEngine: () => null, unavailableReason: 'Needs a new build.' });
  const result = await speech.speak('Hello', 'en');
  assert.deepEqual(result, { outcome: 'unavailable', message: 'Needs a new build.' });
  assert.deepEqual(await speech.getAvailableVoices(), []);
});

test('voices that never arrive (some browsers): the wait times out instead of hanging', async () => {
  const speech = controllerWith(fakeEngine(VOICES, { hangVoices: true }));
  const result = await speech.speak('Hello', 'en');
  assert.equal(result.outcome, 'unavailable');
});

test('read, finish and replay the same text with the matching voice', async () => {
  const engine = fakeEngine();
  const speech = controllerWith(engine);
  const first = speech.speak('Wash your hands', 'en', 'wudu');
  await tick();
  assert.equal(speech.getState().status, 'speaking');
  assert.deepEqual(engine.spoken[0], { text: 'Wash your hands', voice: 'voice-en-1', language: 'en-GB' });
  engine.finish();
  assert.equal((await first).outcome, 'done');
  assert.equal(speech.getState().status, 'idle');

  const replay = speech.speak('Wash your hands', 'en', 'wudu');
  await tick();
  engine.finish();
  assert.equal((await replay).outcome, 'done');
  assert.equal(engine.spoken.length, 2);
  assert.equal(engine.spoken[1].text, 'Wash your hands');
});

test('stop: the utterance ends, and its late stop callback does not disturb the next one', async () => {
  const engine = fakeEngine();
  const speech = controllerWith(engine);
  const first = speech.speak('One', 'en', 'a');
  await tick();
  speech.stop();
  assert.equal((await first).outcome, 'stopped');
  assert.equal(speech.getState().status, 'idle');
  assert.equal(engine.stops, 1);

  const second = speech.speak('Two', 'en', 'b');
  await tick(); // the late onStopped of "One" fires here and must be ignored
  assert.equal(speech.getState().status, 'speaking');
  assert.equal(speech.getState().owner, 'b');
  engine.finish();
  assert.equal((await second).outcome, 'done');
});

test('rapid repeated taps: only one utterance starts', async () => {
  const engine = fakeEngine();
  const speech = controllerWith(engine);
  const taps = [speech.speak('Quran', 'en', 'n'), speech.speak('Quran', 'en', 'n'), speech.speak('Quran', 'en', 'n')];
  await tick();
  const [, second, third] = await Promise.all([Promise.resolve('pending'), taps[1], taps[2]]);
  assert.equal(second.outcome, 'ignored');
  assert.equal(third.outcome, 'ignored');
  assert.equal(engine.spoken.length, 1);
  engine.finish();
  assert.equal((await taps[0]).outcome, 'done');
});

test('no overlap: starting new speech stops the current utterance first', async () => {
  const engine = fakeEngine();
  const speech = controllerWith(engine);
  const first = speech.speak('Title', 'en', 'title');
  await tick();
  const second = speech.speak('Meaning', 'en', 'meaning');
  assert.equal((await first).outcome, 'stopped');
  await tick();
  assert.equal(engine.stops, 1);
  assert.equal(speech.getState().owner, 'meaning');
  engine.finish();
  assert.equal((await second).outcome, 'done');
});

test('navigating away while the voice is still loading: nothing is spoken afterwards', async () => {
  let release;
  const engine = fakeEngine();
  engine.getVoices = () => new Promise((resolve) => (release = () => resolve(VOICES)));
  const speech = controllerWith(engine, { voiceTimeoutMs: 1000 });
  const pending = speech.speak('Hello', 'en', 'screen');
  assert.equal(speech.getState().status, 'starting');
  speech.stop(); // the screen closed
  release();
  assert.equal((await pending).outcome, 'stopped');
  assert.equal(engine.spoken.length, 0);
  assert.equal(speech.getState().status, 'idle');
});

test('speech errors: reported to the control that started it, then idle', async () => {
  const engine = fakeEngine();
  const speech = controllerWith(engine);
  const pending = speech.speak('Hello', 'en', 'meaning');
  await tick();
  engine.fail();
  const result = await pending;
  assert.equal(result.outcome, 'error');
  assert.equal(speech.getState().status, 'idle');
  assert.equal(speech.getState().messageOwner, 'meaning');

  const throwing = controllerWith(fakeEngine(VOICES, { throwOnSpeak: true }));
  assert.equal((await throwing.speak('Hello', 'en')).outcome, 'error');
  assert.equal(throwing.getState().status, 'idle');
});

test('mutual exclusion: speech stops recordings, and stopping for a recording ends speech', async () => {
  const engine = fakeEngine();
  let recordingStops = 0;
  const speech = controllerWith(engine, { stopOtherAudio: () => (recordingStops += 1) });

  const pending = speech.speak('Meaning', 'en');
  assert.equal(recordingStops, 1, 'a playing recording is stopped before speech starts');
  await tick();
  // A recording is about to start: audio-service calls speech.stop() first.
  speech.stop();
  assert.equal((await pending).outcome, 'stopped');
  assert.equal(engine.stops, 1);
  assert.equal(speech.getState().status, 'idle');
});

test('empty text is ignored and never reaches the engine', async () => {
  const engine = fakeEngine();
  const speech = controllerWith(engine);
  assert.equal((await speech.speak('   ', 'en')).outcome, 'ignored');
  assert.equal(engine.spoken.length, 0);
});

test('the chosen voice is the one passed to the engine, and a stale choice is ignored', async () => {
  const voices = [
    { identifier: 'en-a', language: 'en-GB', name: 'A' },
    { identifier: 'en-b', language: 'en-GB', name: 'B' },
    { identifier: 'ar-a', language: 'ar-SA', name: 'Arabic' },
  ];
  let chosen = { en: 'en-b' };
  const engine = fakeEngine(voices);
  const speech = controllerWith(engine, { preferredVoice: (language) => chosen[language] });

  const first = speech.speak('Hello', 'en');
  await tick();
  engine.finish();
  await first;
  assert.equal(engine.spoken.at(-1).voice, 'en-b', 'the parent choice is applied');

  chosen = { en: 'voice-removed-from-device' };
  const second = speech.speak('Hello', 'en');
  await tick();
  engine.finish();
  await second;
  assert.equal(engine.spoken.at(-1).voice, 'en-a', 'a voice that is gone falls back to automatic');

  chosen = { en: 'ar-a' };
  const third = speech.speak('Hello', 'en');
  await tick();
  engine.finish();
  await third;
  assert.equal(engine.spoken.at(-1).voice, 'en-a', 'a choice in another language is never used');

  const tryVoice = speech.speak('Hello', 'en', 'settings', { voiceIdentifier: 'en-b' });
  await tick();
  engine.finish();
  await tryVoice;
  assert.equal(engine.spoken.at(-1).voice, 'en-b', 'a one-off voice for "Try this voice"');
  assert.equal(engine.spoken.at(-1).language, 'en-GB', "the voice's own locale is passed too");
});

test('pause and resume only where the engine supports them; otherwise nothing pretends to pause', async () => {
  const plain = fakeEngine();
  const noPause = controllerWith(plain);
  const a = noPause.speak('Instructions', 'en', 'i');
  await tick();
  assert.equal(noPause.canPause(), false);
  assert.equal(noPause.pause(), false);
  assert.equal(noPause.getState().status, 'speaking', 'still speaking: no fake paused state');
  noPause.stop();
  assert.equal((await a).outcome, 'stopped');

  const pausing = fakeEngine();
  let paused = 0;
  let resumed = 0;
  pausing.pause = () => (paused += 1);
  pausing.resume = () => (resumed += 1);
  const withPause = controllerWith(pausing);
  const b = withPause.speak('Instructions', 'en', 'i');
  await tick();
  assert.equal(withPause.canPause(), true);
  assert.equal(withPause.pause(), true);
  assert.equal(withPause.getState().status, 'paused');
  assert.equal(withPause.resume(), true);
  assert.equal(withPause.getState().status, 'speaking');
  assert.deepEqual([paused, resumed], [1, 1]);
  pausing.finish();
  assert.equal((await b).outcome, 'done', 'completion is reported after resuming');
  assert.equal(withPause.getState().status, 'idle');
});
