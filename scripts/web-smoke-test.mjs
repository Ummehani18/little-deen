import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

import { JUZ_AMMA } from '../src/content/surahs.ts';

const production = process.argv.includes('--production');
const systemChromiumPaths = ['/repl/tools/bin/chromium', '/usr/bin/chromium'];
const executablePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
  systemChromiumPaths.find((path) => existsSync(path));

async function getAvailablePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  return port;
}

async function waitForServer(url, process, output) {
  const deadline = Date.now() + 90_000;
  let lastError;

  while (Date.now() < deadline) {
    if (process.exitCode !== null) {
      throw new Error(`Expo web server exited early.\n${output()}`);
    }
    try {
      const response = await fetch(url);
      if (response.ok) return;
      lastError = new Error(`Server returned HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await delay(500);
  }

  throw new Error(`Expo web server did not become ready: ${lastError}\n${output()}`);
}

// The app under test talks to this made-up address, and every request to it is answered by
// routeQuranApi below, so the test never depends on the real Worker or the network. The answers use
// obvious placeholder text, never real Quran text or translation.
const QURAN_SMOKE_API = 'https://quran-api.smoke.test';
const quranApi = { failVerses: 0, failAudio: 0, failAudioFile: 0, requests: [], audioFiles: [] };
// Placeholder recitation files are a short silent WAV, so the real browser audio player can load,
// play and finish them. They contain no recitation.
const QURAN_SMOKE_AUDIO = 'https://quran-audio.smoke.test';

function silentWav(seconds = 0.8, rate = 8000) {
  const samples = Math.round(seconds * rate);
  const wav = Buffer.alloc(44 + samples);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + samples, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples, 40);
  wav.fill(128, 44); // 8-bit silence
  return wav;
}

/** Counts real <audio> playback in the page, to prove that two recitations never overlap. */
function trackMediaPlayback() {
  const stats = { active: 0, max: 0, sources: [] };
  window.__ldMedia = stats;
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function trackedPlay(...args) {
    const element = this;
    if (!element.__ldTracked) {
      element.__ldTracked = true;
      element.addEventListener('playing', () => {
        if (element.__ldOn) return;
        element.__ldOn = true;
        stats.active += 1;
        stats.max = Math.max(stats.max, stats.active);
      });
      for (const event of ['pause', 'ended', 'emptied', 'error']) {
        element.addEventListener(event, () => {
          if (!element.__ldOn) return;
          element.__ldOn = false;
          stats.active -= 1;
        });
      }
    }
    stats.sources.push(element.currentSrc || element.src);
    return play.apply(this, args);
  };
}

async function routeQuranApi(context) {
  const wav = silentWav();
  // The reciter sample (Al-Ikhlas 1) is longer, so its playing state can be seen and stopped.
  const sampleWav = silentWav(5);
  await context.route(`${QURAN_SMOKE_AUDIO}/**`, async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    quranApi.audioFiles.push(pathname);
    if (quranApi.failAudioFile > 0) {
      quranApi.failAudioFile -= 1;
      await route.fulfill({ status: 404, headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }, body: 'missing' });
      return;
    }
    await route.fulfill({
      status: 200,
      headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'audio/wav', 'Accept-Ranges': 'none', 'Cache-Control': 'no-store' },
      body: pathname.endsWith('/112-1.wav') ? sampleWav : wav,
    });
  });
  await context.route(`${QURAN_SMOKE_API}/**`, async (route) => {
    const url = new URL(route.request().url());
    quranApi.requests.push(url.pathname + url.search);
    const headers = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
    const json = (status, body) => route.fulfill({ status, headers, body: JSON.stringify(body) });
    const attribution = { attribution: 'Quran data provided by Quran Foundation.' };
    if (url.pathname === '/api/quran/juz/30') {
      return json(200, {
        data: {
          juzNumber: 30,
          chapters: JUZ_AMMA.map((surah) => ({
            id: surah.number,
            revelationPlace: 'makkah',
            nameSimple: `API NAME ${surah.number}`,
            nameArabic: surah.arabicName,
            versesCount: surah.ayahCount,
            translatedName: { languageName: 'english', name: `API MEANING ${surah.number}` },
          })),
        },
        meta: attribution,
      });
    }
    if (url.pathname === '/api/quran/reciters') {
      return json(200, {
        data: {
          recitations: [
            { id: 7, reciterName: 'API RECITER SEVEN', style: null, translatedName: { name: 'API RECITER SEVEN', languageName: 'english' } },
            { id: 2, reciterName: 'API RECITER TWO', style: 'Murattal', translatedName: { name: 'API RECITER TWO', languageName: 'english' } },
          ],
          chapterReciters: [],
        },
        meta: attribution,
      });
    }
    const audioMatch = /^\/api\/quran\/verses\/(\d+)(?::|%3A)(\d+)\/audio$/i.exec(url.pathname);
    if (audioMatch) {
      if (quranApi.failAudio > 0) {
        quranApi.failAudio -= 1;
        return json(503, { error: { code: 'upstream_error', message: 'Simulated outage.' } });
      }
      const key = `${audioMatch[1]}:${audioMatch[2]}`;
      const reciter = url.searchParams.get('reciter') ?? '7';
      return json(200, {
        data: {
          verseKey: key,
          reciter: { id: Number(reciter) },
          audio: { verseKey: key, audioUrl: `${QURAN_SMOKE_AUDIO}/${reciter}/${audioMatch[1]}-${audioMatch[2]}.wav` },
        },
        meta: attribution,
      });
    }
    const match = /^\/api\/quran\/chapters\/(\d+)\/verses$/.exec(url.pathname);
    const surah = match ? JUZ_AMMA.find((entry) => entry.number === Number(match[1])) : undefined;
    if (!surah || url.searchParams.get('translations') !== '20') {
      return json(400, { error: { code: 'bad_request', message: 'Not part of the smoke fixture.' } });
    }
    if (quranApi.failVerses > 0) {
      quranApi.failVerses -= 1;
      return json(503, { error: { code: 'upstream_error', message: 'Simulated outage.' } });
    }
    const verses = Array.from({ length: surah.ayahCount }, (_, index) => {
      const key = `${surah.number}:${index + 1}`;
      return {
        verseNumber: index + 1,
        verseKey: key,
        textUthmani: `API ARABIC PLACEHOLDER ${key}`,
        // Ayah 2 has no Saheeh International entry, to check the missing-translation note.
        translations:
          index === 1
            ? [{ resourceId: 85, text: 'OTHER EDITION PLACEHOLDER' }]
            : [{ resourceId: 20, text: `API ENGLISH PLACEHOLDER ${key}<sup foot_note=1>1</sup>`, resourceName: 'Saheeh International' }],
      };
    });
    return json(200, {
      data: {
        chapterId: surah.number,
        verses,
        translationEditions: [{ id: 20, name: 'Saheeh International' }],
        missingTranslations: [{ verseKey: `${surah.number}:2`, translationId: 20 }],
      },
      pagination: { perPage: 50, currentPage: 1, nextPage: null, totalPages: 1, totalRecords: verses.length },
      meta: attribution,
    });
  });
}

function observeBrowserProblems(page, baseUrl) {
  const problems = [];
  const localOrigin = new URL(baseUrl).origin;
  page.on('console', (message) => {
    if (
      message.type() === 'error' ||
      (message.type() === 'warning' && /hydration|hydrat|did not match/i.test(message.text()))
    ) {
      problems.push(`browser console ${message.type()}: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => problems.push(`uncaught browser exception: ${error.message}`));
  page.on('requestfailed', (request) => {
    try {
      // ERR_ABORTED means the browser cancelled a request because the test navigated away.
      // A missing or broken asset still shows up as an HTTP error status below.
      if (request.failure()?.errorText === 'net::ERR_ABORTED') return;
      if (
        new URL(request.url()).origin === localOrigin &&
        ['font', 'image', 'media', 'script', 'stylesheet'].includes(request.resourceType())
      ) {
        problems.push(`local asset request failed: ${request.url()} (${request.failure()?.errorText})`);
      }
    } catch {
      // Non-URL browser requests are not local app assets.
    }
  });
  page.on('response', (response) => {
    try {
      const request = response.request();
      if (
        new URL(response.url()).origin === localOrigin &&
        ['font', 'image', 'media', 'script', 'stylesheet'].includes(request.resourceType()) &&
        response.status() >= 400
      ) {
        problems.push(`local asset returned HTTP ${response.status()}: ${response.url()}`);
      }
    } catch {
      // Ignore non-URL responses.
    }
  });
  return problems;
}

async function expectText(page, text) {
  try {
    await page.waitForFunction(
      (expected) => document.body.innerText.toLowerCase().includes(expected.toLowerCase()),
      text,
    { timeout: 25_000 },
    );
  } catch {
    const visibleText = (await page.locator('body').innerText()).slice(0, 1200);
    throw new Error(`Expected visible text "${text}" at ${page.url()}. Visible page text: ${visibleText}`);
  }
}

async function expectPath(page, pathname) {
  await page.waitForURL(
    (url) =>
      pathname instanceof RegExp ? pathname.test(url.pathname) : url.pathname === pathname,
    { timeout: 30_000 },
  );
}

async function assertNoProblems(problems, label) {
  await delay(500);
  if (problems.length > 0) {
    throw new Error(`${label} reported browser errors:\n- ${problems.join('\n- ')}`);
  }
}

async function checkFreshInstallRoute(browser, baseUrl) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const problems = observeBrowserProblems(page, baseUrl);

  try {
    const response = await page.goto(baseUrl, { waitUntil: 'load', timeout: 90_000 });
    if (!response?.ok()) {
      throw new Error(`Fresh install: browser navigation returned HTTP ${response?.status()}`);
    }
    await expectText(page, 'Bismillah');
    await expectPath(page, '/auth');
    await expectText(page, 'Profiles stay safely on this device.');
    console.log('PASS fresh install: splash opens first, then routes to parent authentication');
    await assertNoProblems(problems, 'Fresh install');
  } finally {
    await context.close();
  }
}

async function ageValue(page) {
  return Number((await page.getByTestId('age-value').innerText()).split('\n')[0]);
}

async function setAge(page, target) {
  while ((await ageValue(page)) < target) {
    await page.getByRole('button', { name: 'Increase age' }).click();
  }
  while ((await ageValue(page)) > target) {
    await page.getByRole('button', { name: 'Decrease age' }).click();
  }
}

async function checkAgeStepper(page) {
  if ((await ageValue(page)) !== 4) throw new Error('Age stepper: the default age was not 4.');
  if (!(await page.getByRole('button', { name: 'Decrease age' }).isDisabled())) {
    throw new Error('Age stepper: minus was enabled at age 4.');
  }
  await expectText(page, '4 years old');
  for (let i = 0; i < 8; i++) await page.getByRole('button', { name: 'Increase age' }).click();
  if ((await ageValue(page)) !== 12) throw new Error('Age stepper: the age went past 12.');
  if (!(await page.getByRole('button', { name: 'Increase age' }).isDisabled())) {
    throw new Error('Age stepper: plus was enabled at age 12.');
  }
  await setAge(page, 4);
}

/** The splash holds the finished tree for 2 seconds after the animation, then moves on. */
async function checkSplashTiming(browser, baseUrl, reducedMotion) {
  const context = await browser.newContext({ reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  try {
    await page.goto(baseUrl, { waitUntil: 'load', timeout: 90_000 });
    await page.getByTestId('splash-brand-tree').waitFor({ state: 'visible', timeout: 60_000 });
    const shown = Date.now();
    const earliest = reducedMotion ? 1_500 : 4_500;
    const latest = reducedMotion ? 5_000 : 9_000;
    await delay(earliest);
    if (new URL(page.url()).pathname !== '/') {
      throw new Error(`Splash: moved on after less than ${earliest}ms (reduced motion: ${reducedMotion}).`);
    }
    await expectPath(page, '/auth');
    const elapsed = Date.now() - shown;
    if (elapsed > latest + 5_000) {
      throw new Error(`Splash: took ${elapsed}ms to move on.`);
    }
    await expectText(page, 'Bismillah');
    if ((await page.getByText('Preparing your family').count()) > 0) {
      throw new Error('Splash: the old loading text is still present.');
    }
    if (!reducedMotion) {
      // Back on the splash once more: no large circle and no small dots behind the tree.
      await page.goto(baseUrl, { waitUntil: 'load', timeout: 90_000 });
      await page.getByTestId('splash-brand-tree').waitFor({ state: 'visible', timeout: 60_000 });
      const decor = await decorations(page);
      if (decor.dots.length || decor.suns.length) throw new Error(`Splash: background decorations remain ${JSON.stringify(decor)}.`);
      const tree = await page.getByTestId('splash-brand-tree').boundingBox();
      if (!tree || tree.width < 150) throw new Error('Splash: the logo tree is missing or shrunk.');
      if ((await page.getByText('Little Deen', { exact: true }).count()) === 0) throw new Error('Splash: the brand name is missing.');
    }
  } finally {
    await context.close();
  }
}

/**
 * Background decorations on the page: small dots (absolute circles up to 10 px) and the large
 * pale "sun" circle (160 px). Interactive elements and illustrations are not counted.
 */
async function decorations(page) {
  return page.evaluate(() => {
    const dots = [];
    const suns = [];
    for (const element of document.querySelectorAll('div')) {
      if (element.offsetParent === null && getComputedStyle(element).position !== 'fixed') continue;
      const style = getComputedStyle(element);
      if (style.position !== 'absolute' || element.childElementCount > 0) continue;
      const box = element.getBoundingClientRect();
      const round = parseFloat(style.borderTopLeftRadius) >= box.width / 2 - 0.5;
      const filled = style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundImage === 'none';
      if (!round || !filled || element.closest('[role="button"], [role="img"], [data-testid*="scene"], [data-testid*="tree"]')) continue;
      if (box.width <= 10 && box.height <= 10) dots.push(`${Math.round(box.width)}px ${style.backgroundColor}`);
      if (Math.abs(box.width - 160) < 1 && Math.abs(box.height - 160) < 1) suns.push(style.backgroundColor);
    }
    return { dots, suns };
  });
}

async function checkAuthFitsSmallScreen(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 320, height: 568 } });
  const page = await context.newPage();
  try {
    await page.goto(baseUrl, { waitUntil: 'load', timeout: 90_000 });
    await expectPath(page, '/auth');
    await expectText(page, 'Bismillah');
    const metrics = await page.evaluate(() => ({
      scrollHeight: Math.max(document.documentElement.scrollHeight, ...[...document.querySelectorAll('*')].map((el) => el.scrollHeight)),
      innerHeight: window.innerHeight,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    }));
    const scrollable = await page.evaluate(() => [...document.querySelectorAll('*')].some((el) => el.scrollHeight > el.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)));
    if (metrics.overflowX) throw new Error('Sign-in at 320px: horizontal overflow.');
    if (scrollable) throw new Error('Sign-in at 320x568: the content needs scrolling.');
    for (const name of ['Sign in with Google', 'Try demo mode']) {
      const box = await page.getByRole('button', { name }).boundingBox();
      if (!box || box.y < 0 || box.y + box.height > 568 || box.x < 0 || box.x + box.width > 320) {
        throw new Error(`Sign-in at 320x568: ${name} is clipped.`);
      }
    }
    console.log('PASS sign-in at 320x568: fits without scrolling or clipping');
  } finally {
    await context.close();
  }
}

async function openProfileMenuItem(page, name) {
  await page.getByRole('button', { name: /^Profile menu for / }).click();
  await page.getByRole('menuitem', { name }).click();
}

/** The Home header stays put while the page scrolls, and the profile menu works. */
async function checkHomeHeaderAndMenu(page, expectedAccount) {
  const header = page.getByTestId('home-header');
  const before = await header.boundingBox();
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('*')) {
      if (el.scrollHeight > el.clientHeight + 50 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) {
        el.scrollTop = 400;
      }
    }
  });
  await delay(400);
  const after = await header.boundingBox();
  if (!before || !after || Math.abs(before.y - after.y) > 1) {
    throw new Error('Child home: the header moved when the page scrolled.');
  }
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('*')) el.scrollTop = 0;
  });

  await page.getByRole('button', { name: /^Profile menu for / }).click();
  await page.getByTestId('profile-menu').waitFor({ state: 'visible' });
  await page.mouse.click(60, 700);
  await page.getByTestId('profile-menu').waitFor({ state: 'detached' });

  await openProfileMenuItem(page, 'View profile');
  const card = page.getByTestId('profile-card');
  await card.waitFor({ state: 'visible' });
  const cardText = await card.innerText();
  if (!cardText.includes(expectedAccount)) {
    throw new Error(`Profile card: expected "${expectedAccount}" but saw: ${cardText}`);
  }
  if (/token|@.*@/i.test(cardText)) throw new Error('Profile card: unexpected account details.');
  await page.getByRole('button', { name: 'Close profile' }).click();
  await card.waitFor({ state: 'detached' });
}
async function checkProtectedDeepLink(browser, baseUrl) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const problems = observeBrowserProblems(page, baseUrl);

  try {
    const response = await page.goto(new URL('/home', baseUrl).toString(), {
      waitUntil: 'load',
      timeout: 90_000,
    });
    if (!response?.ok()) {
      throw new Error(`Protected route: browser navigation returned HTTP ${response?.status()}`);
    }
    await expectText(page, 'Bismillah');
    await expectPath(page, '/auth');
    if ((await page.getByText('Assalamu alaikum').count()) > 0) {
      throw new Error('Protected route: child learning screen appeared without a parent session.');
    }
    await page.goto(new URL('/profiles/new', baseUrl).toString(), {
      waitUntil: 'load',
      timeout: 90_000,
    });
    await expectPath(page, '/auth');
    await expectText(page, 'Bismillah');
    console.log('PASS route guards: fresh visitors cannot open parent or child routes');
    await assertNoProblems(problems, 'Protected route');
  } finally {
    await context.close();
  }
}

async function datesTotal(page) {
  const text = await page.getByTestId('dates-total').innerText();
  return Number(text.replace(/[^0-9]/g, ''));
}

async function openTab(page, name) {
  // A hidden heading with the same text exists on some pages, so only visible matches count.
  const target = page.getByText(name, { exact: true }).locator('visible=true').first();
  try {
    await target.click({ timeout: 10_000 });
  } catch (error) {
    await page.screenshot({ path: path.join(os.tmpdir(), 'smoke-tab-failure.png') });
    const info = await page.evaluate(
      (label) =>
        [...document.querySelectorAll('*')]
          .filter((element) => element.children.length === 0 && element.textContent?.trim() === label)
          .map((element) => {
            const bounds = element.getBoundingClientRect();
            return `${element.tagName} ${Math.round(bounds.x)},${Math.round(bounds.y)} ${Math.round(bounds.width)}x${Math.round(bounds.height)} ${innerWidth}x${innerHeight}`;
          }),
      name,
    );
    throw new Error(`Could not click the "${name}" tab at ${page.url()}: ${JSON.stringify(info)}\n${error.message}`);
  }
}

async function enterPin(page, pin) {
  for (const digit of pin) await page.getByTestId(`pin-key-${digit}`).click();
}

async function gotoHome(page, baseUrl) {
  await page.goto(new URL('/home', baseUrl).toString(), { waitUntil: 'load', timeout: 90_000 });
  await expectPath(page, '/home');
  await page.getByTestId('home-page').waitFor({ state: 'visible' });
  // The start screen routes to Home after its short hold. Wait until that has settled.
  await delay(2500);
  await expectPath(page, '/home');
}

/**
 * A stand-in for the browser's speech engine, installed before the app loads. Headless Chromium
 * has no voices, so without this the app would (correctly) report that no voice is installed.
 * It records what the app asks to speak. The voice list can be changed through localStorage.
 */
function installFakeSpeech() {
  const log = [];
  const state = { log, cancels: 0, active: null };
  window.__speech = state;
  const tags = JSON.parse(localStorage.getItem('ld-fake-voices') ?? '["en-GB","ar-SA"]');
  const voices = tags.map((tag) => ({
    voiceURI: `fake-${tag}`,
    name: `Fake ${tag}`,
    lang: tag,
    default: false,
    localService: true,
  }));
  class FakeUtterance {
    constructor(text = '') {
      this.text = text;
    }
  }
  const synth = {
    speaking: false,
    paused: false,
    pending: false,
    onvoiceschanged: null,
    getVoices: () => voices,
    speak(utterance) {
      state.active = utterance;
      synth.speaking = true;
      log.push({ text: utterance.text, lang: utterance.lang, voice: utterance.voice?.voiceURI ?? null });
      setTimeout(() => utterance.onstart?.({}), 10);
      utterance.__timer = setTimeout(() => {
        if (state.active !== utterance) return;
        state.active = null;
        synth.speaking = false;
        utterance.onend?.({});
      }, 1500);
    },
    cancel() {
      state.cancels += 1;
      const utterance = state.active;
      state.active = null;
      synth.speaking = false;
      if (utterance) {
        clearTimeout(utterance.__timer);
        utterance.onerror?.({ error: 'interrupted' });
      }
    },
    pause() {},
    resume() {},
  };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, get: () => synth });
  window.SpeechSynthesisUtterance = FakeUtterance;
}

const speechLog = (page) => page.evaluate(() => ({ ...window.__speech, log: [...window.__speech.log] }));

function visibleTestId(page, testId) {
  return page.getByTestId(testId).locator('visible=true').first();
}

/** Read, Stop, Replay and rapid taps on one speech control. */
async function checkSpeechControl(page, testId, { includes, lang }) {
  const control = visibleTestId(page, testId);
  await control.waitFor({ state: 'visible' });
  const read = control.getByRole('button', { name: /^Read .* aloud$/ });
  const stopButton = control.getByRole('button', { name: /^Stop reading/ });
  const replay = control.getByRole('button', { name: /again$/ });

  const before = await speechLog(page);
  await read.click();
  await visibleTestId(page, `${testId}-status`).waitFor({ state: 'visible' });
  const afterRead = await speechLog(page);
  const spoken = afterRead.log.at(-1);
  if (afterRead.log.length !== before.log.length + 1 || !spoken.text.includes(includes)) {
    throw new Error(`Speech ${testId}: Read did not speak the expected text. Spoken: ${JSON.stringify(spoken)}`);
  }
  if (!spoken.lang?.toLowerCase().startsWith(lang) || !spoken.voice?.toLowerCase().includes(lang)) {
    throw new Error(`Speech ${testId}: expected a ${lang} voice, got ${JSON.stringify(spoken)}.`);
  }

  await stopButton.click();
  await visibleTestId(page, `${testId}-status`).waitFor({ state: 'detached' });
  const afterStop = await speechLog(page);
  if (afterStop.cancels <= afterRead.cancels || afterStop.active) {
    throw new Error(`Speech ${testId}: Stop did not end the utterance.`);
  }

  await replay.click();
  await visibleTestId(page, `${testId}-status`).waitFor({ state: 'visible' });
  const afterReplay = await speechLog(page);
  if (afterReplay.log.length !== afterStop.log.length + 1 || afterReplay.log.at(-1).text !== spoken.text) {
    throw new Error(`Speech ${testId}: Replay did not repeat the same text.`);
  }
  await stopButton.click();
  await visibleTestId(page, `${testId}-status`).waitFor({ state: 'detached' });

  // Three taps inside one task, before React can re-render the disabled button.
  const beforeTaps = (await speechLog(page)).log.length;
  await read.evaluate((button) => {
    button.click();
    button.click();
    button.click();
  });
  await visibleTestId(page, `${testId}-status`).waitFor({ state: 'visible' });
  await delay(300);
  const afterTaps = await speechLog(page);
  if (afterTaps.log.length !== beforeTaps + 1) {
    throw new Error(`Speech ${testId}: rapid taps started ${afterTaps.log.length - beforeTaps} utterances, expected 1.`);
  }
  await stopButton.click();
  await visibleTestId(page, `${testId}-status`).waitFor({ state: 'detached' });
}

/** A full-page screenshot at 320px wide, then back to the previous size. Layout only, not a test. */
async function narrowScreenshot(page, name, focusTestId) {
  const previous = page.viewportSize();
  const shots = path.join(os.tmpdir(), 'little-deen-shots');
  mkdirSync(shots, { recursive: true });
  await page.setViewportSize({ width: 320, height: 800 });
  await delay(400);
  if (focusTestId) await visibleTestId(page, focusTestId).scrollIntoViewIfNeeded();
  await noHorizontalOverflow(page, name);
  await page.screenshot({ path: path.join(shots, name), fullPage: true });
  await page.setViewportSize(previous);
  await delay(200);
}

/** The Instructions button's icon right now: play, pause or repeat. */
async function instructionsIcon(page) {
  const control = visibleTestId(page, 'tts-instructions');
  for (const icon of ['play', 'pause', 'repeat']) {
    if ((await control.getByTestId(`tts-instructions-icon-${icon}`).count()) > 0) return icon;
  }
  return 'none';
}

async function waitForIcon(page, icon, timeout = 6000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if ((await instructionsIcon(page)) === icon) return;
    await delay(100);
  }
  throw new Error(`Instructions: expected the ${icon} icon, saw ${await instructionsIcon(page)}.`);
}

/**
 * The single Instructions button: Play → Playing (pause bars) → Repeat, real states only.
 * Browsers do not pause speech reliably, so on web a tap while playing stops and returns to Play.
 */
async function checkInstructionsButton(page, instructions) {
  const button = visibleTestId(page, 'tts-instructions-button');
  await button.waitFor({ state: 'visible' });
  if ((await visibleTestId(page, 'tts-instructions').getByRole('button').count()) !== 1) {
    throw new Error('Instructions: there must be exactly one audio button.');
  }
  if (!(await button.innerText()).includes('Instructions')) throw new Error('Instructions: the button is not labelled.');
  await waitForIcon(page, 'play');

  // Play: it reads the instructions, and only the instructions.
  const before = await speechLog(page);
  await button.click();
  await waitForIcon(page, 'pause');
  if ((await button.getAttribute('aria-label')) !== 'Stop the instructions') {
    throw new Error('Instructions: on web a tap while playing should offer Stop, not a pretend pause.');
  }
  const started = await speechLog(page);
  if (started.log.length !== before.log.length + 1 || started.log.at(-1).text !== instructions) {
    throw new Error(`Instructions: expected only the instructions, heard ${JSON.stringify(started.log.slice(before.log.length))}`);
  }
  // Tapping while playing does not start another utterance: it stops.
  await button.click();
  await waitForIcon(page, 'play');
  const stopped = await speechLog(page);
  if (stopped.log.length !== started.log.length || stopped.active) throw new Error('Instructions: a tap while playing did not stop.');

  // Play to the end: the Repeat icon appears from the engine's own "done" event.
  await button.click();
  await waitForIcon(page, 'pause');
  await waitForIcon(page, 'repeat', 4000);
  if ((await button.getAttribute('aria-label')) !== 'Play the instructions again') throw new Error('Instructions: Repeat is not labelled.');
  const done = await speechLog(page);
  await button.click();
  await waitForIcon(page, 'pause');
  const again = await speechLog(page);
  if (again.log.length !== done.log.length + 1 || again.log.at(-1).text !== instructions) {
    throw new Error('Instructions: Repeat did not read the same instructions from the beginning.');
  }
  await button.click();
  await waitForIcon(page, 'play');
}

/** Taps an option and checks that only its label was spoken. */
async function tapSpeaks(page, testId, expected) {
  const before = await speechLog(page);
  await visibleTestId(page, testId).click();
  await page.waitForFunction((n) => window.__speech.log.length > n, before.log.length, { timeout: 5000 });
  const after = await speechLog(page);
  if (after.log.length !== before.log.length + 1 || after.log.at(-1).text !== expected) {
    throw new Error(`Speech: tapping ${testId} should say only "${expected}", it said ${JSON.stringify(after.log.slice(before.log.length))}`);
  }
  return { before, after };
}

/** Taps one item's speaker button and checks that only that item's words were spoken. */
async function hearOnly(page, buttonTestId, expected) {
  const before = await speechLog(page);
  await visibleTestId(page, buttonTestId).click();
  await page.waitForFunction((n) => window.__speech.log.length > n, before.log.length, { timeout: 5000 });
  const after = await speechLog(page);
  const spoken = after.log.at(-1);
  if (after.log.length !== before.log.length + 1 || spoken.text !== expected) {
    throw new Error(`Speech: tapping ${buttonTestId} should say only "${expected}", it said ${JSON.stringify(after.log.slice(before.log.length))}`);
  }
  if (!spoken.lang?.toLowerCase().startsWith('en')) throw new Error(`Speech: expected an English voice for "${expected}".`);
  return after;
}

/** Contextual item speech on one screen: one item at a time, Stop, Replay of that item only. */
async function checkItemSpeech(page, { bar, first, second }) {
  const a = await hearOnly(page, first.button, first.text);
  await visibleTestId(page, `${bar}-label`).waitFor({ state: 'visible' });
  if (!(await visibleTestId(page, `${bar}-label`).innerText()).includes(first.label)) {
    throw new Error('Speech: the bar does not show which item is being heard.');
  }
  // A second item stops the first one, then speaks only itself.
  const b = await hearOnly(page, second.button, second.text);
  if (b.cancels <= a.cancels) throw new Error('Speech: the second item did not stop the first.');
  if (b.active?.text !== second.text) throw new Error('Speech: the first item kept playing.');
  // Stop works at once.
  await visibleTestId(page, bar).getByRole('button', { name: 'Stop', exact: true }).click();
  await page.waitForFunction(() => window.__speech.active === null, null, { timeout: 2000 });
  // Replay repeats only the selected item.
  const beforeReplay = await speechLog(page);
  await visibleTestId(page, bar).getByRole('button', { name: `Hear ${second.label} again` }).click();
  await page.waitForFunction((n) => window.__speech.log.length > n, beforeReplay.log.length, { timeout: 5000 });
  const replayed = await speechLog(page);
  if (replayed.log.length !== beforeReplay.log.length + 1 || replayed.log.at(-1).text !== second.text) {
    throw new Error('Speech: Replay did not repeat only the selected item.');
  }
  // Rapid taps start one utterance.
  const beforeTaps = (await speechLog(page)).log.length;
  await visibleTestId(page, first.button).evaluate((button) => {
    button.click();
    button.click();
    button.click();
  });
  await delay(400);
  const taps = await speechLog(page);
  // The first tap may also stop the replay, but only one new utterance may start.
  if (taps.log.length !== beforeTaps + 1) throw new Error(`Speech: rapid taps started ${taps.log.length - beforeTaps} utterances.`);
  await visibleTestId(page, bar).getByRole('button', { name: 'Stop', exact: true }).click();
  await page.waitForFunction(() => window.__speech.active === null, null, { timeout: 2000 });
}

/** Sends one scripted result to the stand-in recogniser. */
async function recognise(page, result) {
  await page.evaluate((value) => {
    const session = window.__ldRecognition;
    if (session?.active) session.onResult(value);
  }, result);
  await delay(80);
}

/** Centre of an element in scene units (0 to 100 across), so page scrolling or layout shifts do not count as movement. */
async function sceneUnits(page, kind, testId) {
  const scene = await visibleTestId(page, `scene-${kind}`).boundingBox();
  const box = await visibleTestId(page, testId).boundingBox();
  const u = scene.width / 100;
  return { x: (box.x + box.width / 2 - scene.x) / u, y: (box.y + box.height / 2 - scene.y) / u };
}

async function moverCentre(page, kind) {
  return sceneUnits(page, kind, `${kind}-mover`);
}

async function sceneCount(page) {
  return Number((await visibleTestId(page, 'dhikr-count').innerText()).split('/')[0].trim());
}

/** Opens one Dhikr practice screen in-app. The category lists now show the JSON session screen,
 * so the fixture practice screens are reached by in-app navigation to their route. */
async function openAzkarItem(page, baseUrl, category, item) {
  await gotoHome(page, baseUrl);
  await page.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
  }, `/azkar/${category}/${item}`);
  await expectPath(page, `/azkar/${category}/${item}`);
}

/** The JSON-driven Daily Azkar session: counter, garden, per-dua counts, speech, widths. */
async function checkAzkarSession(page, baseUrl) {
  const original = page.viewportSize();
  const openSession = async (category = 'morning') => {
    await gotoHome(page, baseUrl);
    await page.getByTestId('home-card-azkar').click();
    await page.getByTestId(`azkar-category-${category}`).click();
    await visibleTestId(page, 'azkar-session').waitFor({ state: 'visible' });
  };
  const text = async (id) => (await visibleTestId(page, id).innerText()).trim();
  const birdX = async () => (await visibleTestId(page, 'garden-bird').boundingBox()).x;

  await openSession();
  if (!(await text('azkar-position')).includes('Dua 1 of 9')) throw new Error(`Azkar session: expected "Dua 1 of 9", saw "${await text('azkar-position')}".`);
  if (await page.getByText(/of 10/).locator('visible=true').count()) throw new Error('Azkar session: a false "of 10" is shown.');
  // Dua 1 is Quran text: shown with its reference. The device voice is never offered for any Arabic.
  await visibleTestId(page, 'dua-arabic').waitFor({ state: 'visible' });
  if (await page.locator('[data-testid^="tts-dua"]').count()) throw new Error('Azkar session: a device-voice control is still offered.');
  if (!(await text('dua-reference')).includes('2:255')) throw new Error('Azkar session: the Ayatul Kursi reference is missing.');
  // The English meaning is hidden until asked for, and is never read aloud.
  const toggle = visibleTestId(page, 'dua-translation-toggle');
  if (!(await toggle.innerText()).includes('Show translation')) throw new Error('Azkar session: the toggle should say "Show translation".');
  if (await page.getByTestId('dua-translation').locator('visible=true').count()) throw new Error('Azkar session: the translation is visible by default.');
  await toggle.click();
  await visibleTestId(page, 'dua-translation').waitFor({ state: 'visible' });
  if (!(await text('dua-translation')).includes('no god worthy of worship')) throw new Error('Azkar session: the translation did not appear.');
  if (!(await toggle.innerText()).includes('Hide translation')) throw new Error('Azkar session: the toggle should now say "Hide translation".');
  await toggle.click();
  await page.getByTestId('dua-translation').waitFor({ state: 'detached' });
  if (await page.getByText(/Read .* aloud|Replay|Repeat/).locator('visible=true').count()) throw new Error('Azkar session: the old Read / Replay controls remain.');

  // One Listen / Stop button plays the real recitation of Ayatul Kursi (2:255) and nothing else.
  const listen = visibleTestId(page, 'dua-listen');
  const label = async () => (await visibleTestId(page, 'dua-listen-label').innerText()).trim();
  const media = () => page.evaluate(() => ({ ...window.__ldMedia, sources: [...window.__ldMedia.sources] }));
  if ((await label()) !== 'Listen') throw new Error('Azkar session: the button should say "Listen".');
  const before = await media();
  await listen.click();
  if ((await label()) !== 'Stop') throw new Error('Azkar session: the button should say "Stop" after Listen.');
  await page.waitForFunction((n) => window.__ldMedia.sources.length > n, before.sources.length, { timeout: 8000 });
  const afterListen = await media();
  if (!afterListen.sources.at(-1).includes('/7/2-255.wav')) throw new Error(`Azkar session: wrong recitation requested: ${afterListen.sources.at(-1)}`);
  await page.waitForFunction(() => document.querySelector('[data-testid="dua-listen-label"]')?.textContent === 'Listen', null, { timeout: 8000 });
  // Listen again plays from the beginning.
  await listen.click();
  await page.waitForFunction((n) => window.__ldMedia.sources.length > n, afterListen.sources.length, { timeout: 8000 });
  await page.waitForFunction(() => document.querySelector('[data-testid="dua-listen-label"]')?.textContent === 'Listen', null, { timeout: 8000 });
  // Stop ends it at once.
  await listen.click();
  if ((await label()) !== 'Stop') throw new Error('Azkar session: the button should say "Stop" while loading or playing.');
  await listen.click();
  if ((await label()) !== 'Listen') throw new Error('Azkar session: Stop did not return the button to "Listen".');
  await page.waitForFunction(() => window.__ldMedia.active === 0, null, { timeout: 3000 });
  if ((await speechLog(page)).log.length !== 0) throw new Error('Azkar session: the device voice spoke. It must never be used here.');
  // Counting moves the bird toward the tree; each dua keeps its own count.
  const x0 = await birdX();
  const counter = visibleTestId(page, 'azkar-counter');
  for (let i = 0; i < 3; i++) await counter.click();
  if ((await text('azkar-count')) !== '3') throw new Error('Azkar session: three taps should count 3.');
  await delay(900);
  const x3 = await birdX();
  if (Math.abs(x3 - x0) < 4) throw new Error(`Azkar session: the bird did not move (${x0} -> ${x3}).`);

  // Switching dua stops the recitation.
  await listen.click();
  await page.waitForFunction(() => document.querySelector('[data-testid="dua-listen-label"]')?.textContent === 'Stop', null, { timeout: 3000 });
  await visibleTestId(page, 'azkar-next').click();
  await visibleTestId(page, 'dua-card').waitFor({ state: 'visible' });
  if (!(await text('azkar-position')).includes('Dua 2 of 9')) throw new Error('Azkar session: Next did not open Dua 2.');
  if ((await text('azkar-count')) !== '0') throw new Error('Azkar session: Dua 2 should start at 0.');
  await page.waitForFunction(() => window.__ldMedia.active === 0, null, { timeout: 3000 });
  if ((await media()).max > 1) throw new Error('Azkar session: two recitations overlapped.');
  // Dua 2 has no authentic recitation yet: a switched-off button and a clear note, no device voice.
  await visibleTestId(page, 'dua-listen-disabled').waitFor({ state: 'visible' });
  await visibleTestId(page, 'dua-listen-unavailable').waitFor({ state: 'visible' });
  if (await page.getByTestId('dua-listen').locator('visible=true').count()) throw new Error('Azkar session: Dua 2 offers a recitation it does not have.');
  await visibleTestId(page, 'dua-review-note').waitFor({ state: 'visible' });
  await counter.click();
  await page.getByRole('button', { name: 'Previous dua' }).locator('visible=true').click();
  if ((await text('azkar-count')) !== '3') throw new Error('Azkar session: Dua 1 lost its count.');
  await visibleTestId(page, 'azkar-next').click();
  if ((await text('azkar-count')) !== '1') throw new Error('Azkar session: Dua 2 lost its count.');

  // Reload keeps the count and the position.
  await delay(400);
  await openSession();
  if (!(await text('azkar-position')).includes('Dua 2 of 9') || (await text('azkar-count')) !== '1') {
    throw new Error('Azkar session: the count or position was not kept after reopening.');
  }

  // Reset asks first.
  await visibleTestId(page, 'azkar-reset').click();
  await visibleTestId(page, 'azkar-reset-confirm').waitFor({ state: 'visible' });
  if ((await text('azkar-count')) !== '1') throw new Error('Azkar session: the count changed before the reset was confirmed.');
  await page.getByRole('button', { name: 'Yes, reset the count' }).locator('visible=true').click();
  if ((await text('azkar-count')) !== '0') throw new Error('Azkar session: reset did not clear the count.');

  // Evening and Before Sleep are separate categories with their own counts.
  await openSession('evening');
  if (!(await text('azkar-position')).includes('Dua 1 of 9') || (await text('azkar-count')) !== '0') {
    throw new Error('Azkar session: Evening should start at Dua 1 with its own count.');
  }
  await openSession('before-sleeping');
  if (!(await text('azkar-position')).includes('Dua 1 of 8')) throw new Error('Azkar session: Before Sleep should have 8 duas.');
  if (await page.getByText(/entered the morning/).locator('visible=true').count()) throw new Error('Azkar session: the morning dua is still in Before Sleep.');

  // Finish state on the last dua.
  for (let i = 0; i < 9; i++) {
    if (await visibleTestId(page, 'azkar-finish').count()) break;
    await visibleTestId(page, 'azkar-next').click();
  }
  await visibleTestId(page, 'azkar-finish').click();
  await visibleTestId(page, 'azkar-finished').waitFor({ state: 'visible' });
  console.log('PASS Daily Azkar session: JSON duas, honest "of 9", hidden translation toggle, one Listen/Stop button with real recitation only, counter, bird moves, per-dua counts, reload, reset confirm, finish');

  for (const width of [320, 360, 390, 430, 768]) {
    await page.setViewportSize({ width, height: width >= 768 ? 1024 : 800 });
    await openSession();
    await visibleTestId(page, 'garden-scene').waitFor({ state: 'visible' });
    await noHorizontalOverflow(page, `Azkar session at ${width}px`);
    const ys = [];
    for (const id of ['garden-scene', 'azkar-counter', 'azkar-next', 'dua-card']) ys.push((await visibleTestId(page, id).boundingBox()).y);
    if (!(ys[0] < ys[1] && ys[1] < ys[2] && ys[2] < ys[3])) throw new Error(`Azkar session at ${width}px: expected garden, count, Next, then the dua; saw y = ${ys.join(', ')}.`);
    const listenButton = page.locator('[data-testid="dua-listen"], [data-testid="dua-listen-disabled"]').locator('visible=true').first();
    await listenButton.scrollIntoViewIfNeeded();
    if ((await listenButton.boundingBox()).width < 100) throw new Error(`Azkar session at ${width}px: the Listen button is too small.`);
    const box = await visibleTestId(page, 'azkar-counter').boundingBox();
    if (!box || box.x < 0 || box.x + box.width > width + 1) throw new Error(`Azkar session at ${width}px: the counter is cut off.`);
    if (width === 320) await narrowScreenshot(page, 'azkar-session-320.png');
  }
  // Only Ayatul Kursi was ever requested. Clear the tally so the Surah checks start from nothing.
  if (!quranApi.audioFiles.length || quranApi.audioFiles.some((file) => !file.endsWith('/2-255.wav'))) throw new Error(`Azkar session: unexpected recitation files ${JSON.stringify(quranApi.audioFiles)}`);
  quranApi.audioFiles.length = 0;
  await page.setViewportSize(original);
  console.log('PASS Daily Azkar session: no horizontal overflow at 320, 360, 390, 430 and 768 px');
}

/** Morning and Evening scenes driven only by accepted recognition events. */
async function checkRecognitionScenes(page, baseUrl) {
  await page.evaluate(() => localStorage.setItem('ld-fake-recognizer', '1'));
  const open = (category, item) => openAzkarItem(page, baseUrl, category, item);

  // Morning: the bird flies to the tree.
  await open('morning', 'test-dhikr');
  await visibleTestId(page, 'voice-panel').waitFor({ state: 'visible' });
  await visibleTestId(page, 'scene-tree').waitFor({ state: 'visible' });
  await delay(800);
  const treeCentre = await sceneUnits(page, 'morning-bird', 'scene-tree');
  const toTree = (p) => Math.hypot(p.x - treeCentre.x, p.y - treeCentre.y);
  const start = await moverCentre(page, 'morning-bird');
  // The microphone being on is not a repetition.
  await visibleTestId(page, 'voice-panel').getByRole('button', { name: 'Start listening' }).click();
  await visibleTestId(page, 'voice-mic-on').waitFor({ state: 'visible' });
  await delay(1200);
  const phrase = 'TEST ARABIC PLACEHOLDER';
  await recognise(page, { id: 'p1', transcript: phrase, isFinal: false, confidence: 0.99 });
  await visibleTestId(page, 'voice-state-processing').waitFor({ state: 'visible' });
  await recognise(page, { id: 'q1', transcript: '', isFinal: true, confidence: 0.9 });
  await recognise(page, { id: 'q2', transcript: 'hello there', isFinal: true, confidence: 0.95 });
  await recognise(page, { id: 'q3', transcript: phrase, isFinal: true, confidence: 0.3 });
  await visibleTestId(page, 'voice-state-retry').waitFor({ state: 'visible' });
  await delay(800);
  if ((await sceneCount(page)) !== 0) throw new Error('Recognition: silence, unrelated words or low confidence were counted.');
  const still = await moverCentre(page, 'morning-bird');
  if (Math.abs(still.x - start.x) > 0.2 || Math.abs(still.y - start.y) > 0.2) {
    throw new Error('Recognition: the bird moved without an accepted repetition.');
  }
  await recognise(page, { id: 'r1', transcript: phrase, isFinal: true, confidence: 0.92 });
  await visibleTestId(page, 'voice-state-accepted').waitFor({ state: 'visible' });
  await recognise(page, { id: 'r1', transcript: phrase, isFinal: true, confidence: 0.92 });
  await delay(900);
  if ((await sceneCount(page)) !== 1) throw new Error('Recognition: one result was counted more than once.');
  const one = await moverCentre(page, 'morning-bird');
  if (!(toTree(one) < toTree(start))) throw new Error('Recognition: the bird did not move towards the tree.');
  await recognise(page, { id: 'r2', transcript: phrase, isFinal: true, confidence: 0.92 });
  await delay(900);
  const two = await moverCentre(page, 'morning-bird');
  if ((await sceneCount(page)) !== 2 || !(toTree(two) < toTree(one))) throw new Error('Recognition: the second repetition did not move the bird closer.');
  await recognise(page, { id: 'r3', transcript: phrase, isFinal: true, confidence: 0.92 });
  await visibleTestId(page, 'scene-complete').waitFor({ state: 'visible' });
  await visibleTestId(page, 'dhikr-complete').waitFor({ state: 'visible' });
  if ((await page.getByTestId('voice-mic-on').locator('visible=true').count()) !== 0) {
    throw new Error('Recognition: the microphone stayed on after the count was complete.');
  }
  if (!(await visibleTestId(page, 'dhikr-count-method').innerText()).includes('Counted by voice')) {
    throw new Error('Recognition: voice counting is not labelled.');
  }
  await narrowScreenshot(page, 'azkar-morning-scene-320.png', 'scene-morning-bird');
  console.log('PASS Morning scene: only accepted, non-duplicate final results move the bird; it reaches the tree at the target');

  // Evening: the bicycle rides from left to right. Not completed here, so no Dates change.
  await open('evening', 'test-evening-dhikr');
  await visibleTestId(page, 'scene-evening-ride').waitFor({ state: 'visible' });
  await delay(800);
  await visibleTestId(page, 'voice-panel').getByRole('button', { name: 'Start listening' }).click();
  await visibleTestId(page, 'voice-mic-on').waitFor({ state: 'visible' });
  const ride = [await moverCentre(page, 'evening-ride')];
  const evening = 'TEST EVENING ARABIC PLACEHOLDER';
  for (const id of ['e1', 'e2']) {
    await recognise(page, { id, transcript: evening, isFinal: true, confidence: 0.9 });
    await recognise(page, { id, transcript: evening, isFinal: true, confidence: 0.9 });
    await delay(900);
    ride.push(await moverCentre(page, 'evening-ride'));
  }
  if ((await sceneCount(page)) !== 2) throw new Error('Recognition: the evening count is wrong.');
  if (!(ride[1].x > ride[0].x && ride[2].x > ride[1].x)) throw new Error('Evening scene: the bicycle did not move left to right.');
  if (Math.abs(ride[1].y - ride[0].y) > 0.2 || Math.abs(ride[2].y - ride[1].y) > 0.2) throw new Error('Evening scene: the bicycle left the road.');
  if (Math.abs(ride[2].x - ride[1].x - (ride[1].x - ride[0].x)) > 0.5) throw new Error('Evening scene: the steps are uneven.');
  await narrowScreenshot(page, 'azkar-evening-scene-320.png', 'scene-evening-ride');
  await visibleTestId(page, 'voice-panel').getByRole('button', { name: 'Stop listening' }).click();
  await page.waitForFunction(() => window.__ldRecognition?.active === false, null, { timeout: 2000 });
  console.log('PASS Evening scene: the bicycle moves left to right one equal step per accepted repetition');

  // After Salah is hidden from the list but kept, so it can be restored. Its screen still works
  // when opened directly, with its growing tree and old voice note: no scene, no listening.
  await gotoHome(page, baseUrl);
  await page.evaluate(() => {
    window.history.pushState({}, '', '/azkar/after-salah');
    window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
  });
  await expectPath(page, '/azkar/after-salah');
  await visibleTestId(page, 'azkar-item-test-after-dhikr').click();
  await visibleTestId(page, 'dhikr-voice').waitFor({ state: 'visible' });
  if ((await page.getByTestId('voice-panel').locator('visible=true').count()) !== 0 || (await page.locator('[data-testid^="scene-"]').locator('visible=true').count()) !== 0) {
    throw new Error('After Salah: it should be unchanged, with no scene or voice listening.');
  }
  console.log('PASS After Salah unchanged: growing tree, no recitation scene, no listening');
  await page.evaluate(() => localStorage.removeItem('ld-fake-recognizer'));
}

/** The three visible category cards: the right picture each, one size, even spacing, no overflow. */
async function checkAzkarCategoryCards(page, baseUrl) {
  const shots = path.join(os.tmpdir(), 'little-deen-shots');
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 800 });
    await gotoHome(page, baseUrl);
    await page.getByTestId('home-card-azkar').click();
    await expectPath(page, '/azkar');
    const sources = [];
    const boxes = [];
    for (const id of ['morning', 'evening', 'before-sleeping']) {
      const art = visibleTestId(page, `azkar-category-art-${id}`);
      await art.waitFor({ state: 'visible' });
      boxes.push(await art.boundingBox());
      const srcs = await art.locator('img').evaluateAll((imgs) => imgs.map((img) => img.currentSrc || img.src));
      if (!srcs.some((src) => src.includes(`azkar/${id}`) || src.includes(`azkar%2F${id}`))) {
        throw new Error(`Azkar cards at ${width}px: the ${id} card does not show its own picture (${srcs.join(', ')}).`);
      }
      sources.push(srcs.find((src) => !src.includes('evening-bird')));
      const loaded = await art.locator('img').evaluateAll((imgs) => imgs.every((img) => img.complete && img.naturalWidth > 0));
      if (!loaded) throw new Error(`Azkar cards at ${width}px: the ${id} picture did not load.`);
      // On web the picture is painted as a background image. It must be there and big enough.
      const painted = await art.evaluate((element, name) =>
        [...element.querySelectorAll('*')].some((node) => {
          const bounds = node.getBoundingClientRect();
          return getComputedStyle(node).backgroundImage.includes(name) && bounds.width > 40 && bounds.height > 40;
        }), `azkar/${id}`);
      if (!painted) throw new Error(`Azkar cards at ${width}px: the ${id} picture is not painted.`);
    }
    if (new Set(sources).size !== 3) throw new Error('Azkar cards: two categories share a picture.');
    // The three cards are evenly spaced.
    const cards = [];
    for (const id of ['morning', 'evening', 'before-sleeping']) cards.push(await visibleTestId(page, `azkar-category-${id}`).boundingBox());
    const gaps = [cards[1].y - (cards[0].y + cards[0].height), cards[2].y - (cards[1].y + cards[1].height)];
    if (Math.abs(gaps[0] - gaps[1]) > 1 || cards.some((card) => Math.abs(card.width - cards[0].width) > 1)) {
      throw new Error(`Azkar cards at ${width}px: uneven spacing or widths ${JSON.stringify(gaps)}.`);
    }
    if (boxes.some((box) => Math.abs(box.width - 72) > 1 || Math.abs(box.height - 72) > 1)) {
      throw new Error(`Azkar cards at ${width}px: the pictures are not all 72 × 72.`);
    }
    if ((await page.locator('img[src*="tasbeeh"]').locator('visible=true').count()) !== 0) {
      throw new Error('Azkar cards: the Tasbeeh picture is still used.');
    }
    await noHorizontalOverflow(page, `Azkar cards at ${width}px`);
    await page.screenshot({ path: path.join(shots, `azkar-categories-${width}.png`) });
  }
  // Navigation still works from a card.
  await page.getByTestId('azkar-category-evening').click();
  await expectPath(page, /^\/azkar\/evening/);
  console.log('PASS Azkar category cards at 320, 360, 390 and 430px: three distinct pictures, same size, even spacing, no overflow');
}

/** Missing voice on an activity, and choosing a voice in the Parent Dashboard. */
async function checkVoiceChoice(page, baseUrl) {
  // No English voice: the Instructions button says so and stays on Play.
  await page.evaluate(() => localStorage.setItem('ld-fake-voices', '["ar-SA"]'));
  await gotoHome(page, baseUrl);
  await page.getByTestId('home-card-learn').click();
  await page.getByTestId('learn-activity-match').click();
  await visibleTestId(page, 'tts-instructions-button').click();
  await visibleTestId(page, 'tts-instructions-message').waitFor({ state: 'visible' });
  if (!(await visibleTestId(page, 'tts-instructions-message').innerText()).includes('No English voice')) {
    throw new Error('Instructions: the missing English voice is not explained.');
  }
  await waitForIcon(page, 'play');
  if ((await speechLog(page)).log.length !== 0) throw new Error('Instructions: something was spoken with no English voice.');
  console.log('PASS missing voice: the Instructions button explains it and returns to Play');

  // Two English voices: the parent can choose one, and that voice is the one used.
  await page.evaluate(() => localStorage.setItem('ld-fake-voices', '["en-GB","en-US","ar-SA"]'));
  await gotoHome(page, baseUrl);
  await openTab(page, 'Parent Dashboard');
  await visibleTestId(page, 'parent-gate').waitFor({ state: 'visible' });
  await enterPin(page, '1234');
  // The voices are behind "Change your voice", in the same sheet the Surah screen opens.
  if ((await page.getByTestId('voice-settings').locator('visible=true').count()) !== 0) {
    throw new Error('Parent Dashboard: the voice list is shown before "Change your voice" is tapped.');
  }
  await page.getByRole('button', { name: 'Change your voice' }).locator('visible=true').first().click();
  await visibleTestId(page, 'voice-settings-sheet').waitFor({ state: 'visible' });
  await visibleTestId(page, 'reciter-settings').waitFor({ state: 'visible' });
  await visibleTestId(page, 'reciter-option-7').waitFor({ state: 'visible' });
  await visibleTestId(page, 'voice-settings').waitFor({ state: 'visible', timeout: 15000 }).catch(async (error) => {
    await page.screenshot({ path: path.join(os.tmpdir(), 'voice-settings-failure.png'), fullPage: true });
    throw new Error(`Voice settings did not appear at ${page.url()}. Page text: ${(await page.locator('body').innerText()).slice(0, 900)}\n${error.message}`);
  });
  const english = visibleTestId(page, 'voice-settings-en');
  await english.getByTestId('voice-option-en-auto').waitFor({ state: 'visible' });
  if ((await english.getByRole('radio').count()) !== 3) throw new Error('Voice settings: expected Automatic plus the two installed English voices.');
  if ((await visibleTestId(page, 'voice-settings-ar').getByRole('radio').count()) !== 2) {
    throw new Error('Voice settings: expected Automatic plus the one installed Arabic voice.');
  }
  // No garbled characters (for example a broken "·" between a voice's name and language).
  const sheetText = await visibleTestId(page, 'voice-settings-sheet').innerText();
  if (/Â|â€|Ã/.test(sheetText)) throw new Error('Voice settings: garbled characters are shown.');
  if (!sheetText.includes('Fake en-US · en-US')) throw new Error('Voice settings: voice names are not shown as "name · language".');
  // Choosing a voice reads a sample with it straight away: there is no separate Try button.
  if ((await page.getByRole('button', { name: /^Try the / }).count()) !== 0) throw new Error('Voice settings: the old Try buttons remain.');
  const lastVoice = async () => (await speechLog(page)).log.at(-1)?.voice;
  const beforeTry = (await speechLog(page)).log.length;
  await english.getByTestId('voice-option-en-fake-en-US').click();
  if ((await english.getByTestId('voice-option-en-fake-en-US').getAttribute('aria-checked')) !== 'true') {
    throw new Error('Voice settings: the chosen voice is not marked as selected.');
  }
  await page.waitForFunction((n) => window.__speech.log.length > n, beforeTry, { timeout: 5000 });
  if ((await lastVoice()) !== 'fake-en-US') throw new Error('Voice settings: tapping a voice did not read the sample with it.');
  // Tapping another voice replaces the first sample: the earlier one is cancelled.
  const cancelsBefore = (await speechLog(page)).cancels;
  await english.getByTestId('voice-option-en-fake-en-GB').click();
  await page.waitForFunction(() => window.__speech.log.at(-1)?.voice === 'fake-en-GB', null, { timeout: 5000 });
  if ((await speechLog(page)).cancels <= cancelsBefore) throw new Error('Voice settings: the previous sample was not stopped.');
  await english.getByTestId('voice-option-en-fake-en-US').click();
  await page.waitForFunction(() => window.__speech.log.at(-1)?.voice === 'fake-en-US', null, { timeout: 5000 });
  // The choice is applied to activity speech too.
  await gotoHome(page, baseUrl);
  await page.getByTestId('home-card-learn').click();
  await page.getByTestId('learn-activity-match').click();
  const beforeName = (await speechLog(page)).log.length;
  await visibleTestId(page, 'match-name-dates').click();
  await page.waitForFunction((n) => window.__speech.log.length > n, beforeName, { timeout: 5000 });
  if ((await speechLog(page)).log.at(-1).voice !== 'fake-en-US') throw new Error('Voice settings: the chosen voice was not used in Learn.');
  // Back to automatic, and the normal voice list.
  await gotoHome(page, baseUrl);
  await openTab(page, 'Parent Dashboard');
  await enterPin(page, '1234');
  await page.getByRole('button', { name: 'Change your voice' }).locator('visible=true').first().click();
  await visibleTestId(page, 'voice-settings-en').getByTestId('voice-option-en-auto').click();
  await visibleTestId(page, 'voice-settings-close').click();
  await visibleTestId(page, 'voice-settings-sheet').waitFor({ state: 'detached' }).catch(() => undefined);
  // No development notes in the Parent Dashboard.
  const dashboardText = await page.locator('body').innerText();
  for (const phrase of [/not been tested/i, /development build/i, /new version of the app/i, /text-to-speech settings/i, /expo/i, /native module/i]) {
    if (phrase.test(dashboardText)) throw new Error(`Parent Dashboard: developer wording is shown (${phrase}).`);
  }
  await page.evaluate(() => localStorage.removeItem('ld-fake-voices'));
  console.log('PASS voice choice: only installed voices are listed, the chosen voice is really used, Automatic restores the default');
}

/** Each Learn activity screen at one width: the Instructions button and options fit. */
async function checkActivityLayout(page, baseUrl, width) {
  const shots = path.join(os.tmpdir(), 'little-deen-shots');
  for (const id of ['match', 'wudu']) {
    await gotoHome(page, baseUrl);
    await page.getByTestId('home-card-learn').click();
    await page.getByTestId(`learn-activity-${id}`).click();
    const button = await visibleTestId(page, 'tts-instructions-button').boundingBox();
    if (!button || button.x < 0 || button.x + button.width > width + 1 || button.height < 44) {
      throw new Error(`${id} at ${width}px: the Instructions button does not fit. ${JSON.stringify(button)}`);
    }
    const first = await visibleTestId(page, id === 'match' ? 'match-name-dates' : 'wudu-card-0').boundingBox();
    if (!first || first.x + first.width > width + 1 || first.width < 100) throw new Error(`${id} at ${width}px: options are squeezed.`);
    await noHorizontalOverflow(page, `${id} at ${width}px`);
    await page.screenshot({ path: path.join(shots, `${id}-${width}.png`) });
  }
}

/** Nothing spoken so far may be a list of several options. */
async function expectNoListReading(page, options) {
  const { log } = await speechLog(page);
  for (const entry of log) {
    const found = options.filter((option) => entry.text.includes(option));
    if (found.length > 1) throw new Error(`Speech: one utterance read several options: "${entry.text}"`);
  }
}

async function expectGreetingAvatar(page, avatar) {
  const other = avatar === 'girl' ? 'boy' : 'girl';
  // The selected child's avatar is in the Home header. The greeting card no longer has one.
  await visibleTestId(page, `home-header-avatar-${avatar}`).waitFor({ state: 'visible' });
  if ((await page.getByTestId(`home-header-avatar-${other}`).locator('visible=true').count()) !== 0) {
    throw new Error(`Home header: the ${other} avatar is shown for a ${avatar} profile.`);
  }
  const hero = visibleTestId(page, 'home-hero');
  await hero.waitFor({ state: 'visible' });
  if ((await hero.locator('[data-testid^="home-hero-avatar"]').count()) !== 0) {
    throw new Error('Greeting card: an avatar is still shown inside the card.');
  }
  await visibleTestId(page, 'home-hero-salam-arabic').waitFor({ state: 'visible' });
  const heroText = await hero.innerText();
  for (const removed of ['YOUR LITTLE DEEN DAY', 'Small steps, beautiful beginnings', '\u0628\u0650\u0633\u0652\u0645\u0650', '\u2192']) {
    if (heroText.includes(removed)) throw new Error(`Greeting card: "${removed}" should have been removed.`);
  }
  // The garden banner is the card background, clipped to the card.
  const card = await hero.boundingBox();
  const banner = await visibleTestId(page, 'home-hero-background').boundingBox();
  if (!card || !banner || Math.abs(card.x - banner.x) > 2 || Math.abs(card.width - banner.width) > 2 || Math.abs(card.height - banner.height) > 2) {
    throw new Error(`Greeting card: the garden background does not fill the card. ${JSON.stringify({ card, banner })}`);
  }
  const loaded = await page.evaluate(() =>
    [...document.querySelectorAll('img')].some((img) => img.currentSrc.includes('home-garden-banner') && img.complete && img.naturalWidth > 0),
  );
  if (!loaded) throw new Error('Greeting card: the home-garden-banner image did not load.');
}

/** The first painted background colour behind a point, walking up from the element there. */
function backgroundAt(page, x, y) {
  return page.evaluate(
    ([px, py]) => {
      let element = document.elementFromPoint(px, py);
      while (element) {
        const colour = getComputedStyle(element).backgroundColor;
        if (colour && colour !== 'rgba(0, 0, 0, 0)' && colour !== 'transparent') return colour;
        element = element.parentElement;
      }
      return null;
    },
    [x, y],
  );
}

async function noHorizontalOverflow(page, label) {
  const width = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth));
  const viewport = page.viewportSize().width;
  if (width > viewport + 1) throw new Error(`${label}: horizontal overflow (${width}px > ${viewport}px).`);
}

/** Layout at the requested phone and tablet widths. Screenshots go to the temp folder. */
async function checkResponsiveLayouts(page, baseUrl) {
  const shots = path.join(os.tmpdir(), 'little-deen-shots');
  mkdirSync(shots, { recursive: true });
  for (const width of [320, 360, 390, 402, 430, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await gotoHome(page, baseUrl);
    await expectGreetingAvatar(page, 'girl');
    await noHorizontalOverflow(page, `Home at ${width}px`);
    const header = await visibleTestId(page, 'home-header').boundingBox();
    const hero = await visibleTestId(page, 'home-hero').boundingBox();
    if (!header || !hero || hero.y - (header.y + header.height) < 12) {
      throw new Error(`Home at ${width}px: the greeting card is too close to the header.`);
    }
    for (const name of ['Home', 'Achievements', 'Parent Dashboard']) {
      const tab = await page.getByText(name, { exact: true }).locator('visible=true').last().boundingBox();
      if (!tab || tab.x < 0 || tab.x + tab.width > width + 1 || tab.y + tab.height > 801) {
        throw new Error(`Bottom navigation at ${width}px: "${name}" is not fully visible.`);
      }
    }
    // The greeting text stays inside the card; the CTA is a full-size button.
    const heroBox = await visibleTestId(page, 'home-hero').boundingBox();
    const copyBox = await visibleTestId(page, 'home-hero-copy').boundingBox();
    const cta = await visibleTestId(page, 'home-hero').getByRole('button', { name: 'Start learning' }).boundingBox();
    if (!heroBox || !copyBox || copyBox.x + copyBox.width > heroBox.x + heroBox.width || copyBox.y + copyBox.height > heroBox.y + heroBox.height) {
      throw new Error(`Home at ${width}px: the greeting text spills out of the card.`);
    }
    if (!cta || cta.height < 48 || cta.width < 150 || cta.x + cta.width > heroBox.x + heroBox.width) {
      throw new Error(`Home at ${width}px: the Start learning button is too small or outside the card. ${JSON.stringify(cta)}`);
    }
    if ((await page.getByText('meaningful journey', { exact: false }).count()) !== 0) {
      throw new Error(`Home at ${width}px: the footer tagline is still shown.`);
    }
    // The three activity illustrations share one size.
    const arts = [];
    for (const id of ['learn', 'azkar', 'surah']) arts.push(await visibleTestId(page, `home-card-${id}-art`).boundingBox());
    if (arts.some((box) => !box || Math.abs(box.width - arts[0].width) > 1 || Math.abs(box.height - arts[0].height) > 1)) {
      throw new Error(`Home at ${width}px: the activity illustrations are not the same size.`);
    }
    const homeGreen = await backgroundAt(page, 4, heroBox.y + heroBox.height + 6);
    await page.screenshot({ path: path.join(shots, `home-${width}.png`) });
    await checkActivityLayout(page, baseUrl, width);
    await gotoHome(page, baseUrl);

    await openTab(page, 'Achievements');
    await expectPath(page, '/achievements');
    const dates = await visibleTestId(page, 'dates-card').boundingBox();
    const streak = await visibleTestId(page, 'streak-card').boundingBox();
    const level = await visibleTestId(page, 'level-card').boundingBox();
    if (!dates || !streak || !level) throw new Error(`Achievements at ${width}px: cards are missing.`);
    if (Math.abs(dates.y - streak.y) > 2 || Math.abs(dates.width - streak.width) > 2 || Math.abs(dates.height - streak.height) > 2) {
      throw new Error(`Achievements at ${width}px: the two cards are not side by side with equal size. ${JSON.stringify({ dates, streak })}`);
    }
    if (streak.x + streak.width > width + 1 || level.y < dates.y + dates.height) {
      throw new Error(`Achievements at ${width}px: the cards overflow or the progress tracker is not below them.`);
    }
    await noHorizontalOverflow(page, `Achievements at ${width}px`);
    const achievementsGreen = await backgroundAt(page, 4, level.y + 10);
    if (!homeGreen || achievementsGreen !== homeGreen) {
      throw new Error(`Achievements at ${width}px: background ${achievementsGreen} differs from Home ${homeGreen}.`);
    }
    for (const id of ['dates-card', 'streak-card']) {
      const surface = await visibleTestId(page, id).evaluate((element) => getComputedStyle(element).backgroundColor);
      if (surface !== 'rgb(255, 253, 247)') throw new Error(`Achievements: ${id} should use the cream surface, found ${surface}.`);
    }
    if ((await page.getByText('meaningful journey', { exact: false }).count()) !== 0) {
      throw new Error('Achievements: a footer tagline is shown.');
    }
    await page.screenshot({ path: path.join(shots, `achievements-${width}.png`), fullPage: true });

    await openTab(page, 'Parent Dashboard');
    await expectPath(page, '/parent-dashboard');
    await visibleTestId(page, 'parent-gate').waitFor({ state: 'visible' });
    const picture = await visibleTestId(page, 'parent-family-illustration').boundingBox();
    const gate = await visibleTestId(page, 'parent-gate').boundingBox();
    if (!picture || !gate) throw new Error(`Parent PIN at ${width}px: the illustration is missing.`);
    const ratio = picture.width / picture.height;
    if (Math.abs(ratio - 1.5) > 0.03 || picture.height > 0.25 * 800 + 1 || picture.x + picture.width > width + 1) {
      throw new Error(`Parent PIN at ${width}px: illustration size is off. ${JSON.stringify(picture)}`);
    }
    if (gate.y < picture.y + picture.height) {
      throw new Error(`Parent PIN at ${width}px: the illustration is not above the PIN card.`);
    }
    await noHorizontalOverflow(page, `Parent PIN at ${width}px`);
    const parentGreen = await backgroundAt(page, 4, gate.y + 10);
    if (parentGreen !== homeGreen) {
      throw new Error(`Parent Dashboard at ${width}px: background ${parentGreen} differs from Home ${homeGreen}.`);
    }
    if ((await page.getByText('meaningful journey', { exact: false }).count()) !== 0) {
      throw new Error('Parent Dashboard: a footer tagline is shown.');
    }
    await page.screenshot({ path: path.join(shots, `parent-pin-${width}.png`) });

    if (width === 390) {
      await enterPin(page, '1234');
      await visibleTestId(page, 'daily-report').waitFor({ state: 'visible' });
      const top = await visibleTestId(page, 'parent-family-illustration').boundingBox();
      const report = await visibleTestId(page, 'daily-report').boundingBox();
      if (!top || !report || report.y < top.y + top.height) {
        throw new Error('Parent Dashboard: the illustration is not at the beginning of the dashboard.');
      }
      if ((await page.locator('img[src*="parent-family-learning"]').count()) === 0) {
        throw new Error('Parent Dashboard: the shared family illustration file is not the one shown.');
      }
      await page.screenshot({ path: path.join(shots, 'parent-dashboard-390.png'), fullPage: true });
    }
  }
  console.log(`PASS responsive layouts at 320, 360, 390, 402, 430 and 768px (screenshots in ${shots})`);
}

/** Surah Learning against the routed Quran API: list, error and retry, verses, navigation, restore. */
async function checkQuranApiFlow(page, baseUrl, problems) {
  await gotoHome(page, baseUrl);
  await page.getByTestId('home-card-surah').click();
  await expectPath(page, /^\/surah/);
  await page.getByTestId('surah-card-78').waitFor({ state: 'visible' });
  if ((await page.locator('[data-testid^="surah-card-"]').count()) !== 37) {
    throw new Error('Surah Learning: expected 37 Juz Amma Surahs.');
  }
  await expectText(page, 'API NAME 78');
  if (!quranApi.requests.includes('/api/quran/juz/30')) throw new Error('Surah list: /api/quran/juz/30 was not requested.');
  console.log('PASS Surah list: 37 Surahs from GET /api/quran/juz/30');

  // The first verses request fails: an error with Try again, and nothing invented in its place.
  const problemsBefore = problems.length;
  quranApi.failVerses = 1;
  await page.getByTestId('surah-card-78').click();
  await page.getByTestId('surah-error').waitFor({ state: 'visible' });
  await expectText(page, 'The Quran service is busy right now');
  if ((await page.getByText('API ARABIC PLACEHOLDER').count()) !== 0) throw new Error('Surah: text shown after a failed request.');
  await page.getByRole('button', { name: 'Try loading the Surah again' }).click();
  await page.getByTestId('ayah-learning').waitFor({ state: 'visible' });
  // The browser logs the simulated 503 as a console error. It is expected here and nowhere else.
  problems.splice(problemsBefore, problems.length - problemsBefore, ...problems.slice(problemsBefore).filter((entry) => !/status of 503/.test(entry)));
  const versesRequests = quranApi.requests.filter((entry) => entry.startsWith('/api/quran/chapters/78/verses'));
  if (versesRequests.length !== 2 || versesRequests[1] !== '/api/quran/chapters/78/verses?translations=20&perPage=50') {
    throw new Error(`Surah: expected one failed and one retried verses request, saw ${JSON.stringify(versesRequests)}.`);
  }
  console.log('PASS Surah API failure: honest error, Try again loads the Surah');

  // Continuous reading: every ayah is a span inside one text block, not a card of its own.
  const reader = visibleTestId(page, 'surah-reader-text');
  await reader.waitFor({ state: 'visible' });
  const layout = await reader.evaluate((block) => {
    const spans = [...block.querySelectorAll('[data-testid^="ayah-"]')];
    return {
      count: spans.length,
      inline: spans.every((span) => getComputedStyle(span).display.startsWith('inline')),
      direction: getComputedStyle(block).direction,
      first: spans[0]?.innerText ?? '',
    };
  });
  if (layout.count !== 40 || !layout.inline) {
    throw new Error(`Surah reader: expected 40 inline ayahs in one block, saw ${JSON.stringify(layout)}.`);
  }
  if (layout.direction !== 'rtl') throw new Error(`Surah: Arabic text direction is ${layout.direction}, expected rtl.`);
  if (!layout.first.includes('API ARABIC PLACEHOLDER 78:1') || !layout.first.includes('\u06DD\u0661')) {
    throw new Error(`Surah reader: ayah 1 or its number marker is missing (${layout.first}).`);
  }
  if ((await page.locator('[data-testid^="ayah-"][data-testid$="-card"]').count()) !== 0) throw new Error('Surah: ayah cards remain.');

  // Colours: the Home screen mint behind the page, a bark-brown Surah card and practice button.
  const colours = await page.evaluate(() => {
    const visible = (id) => [...document.querySelectorAll(`[data-testid="${id}"]`)].find((el) => el.offsetParent !== null);
    const background = (element) => {
      for (let node = element; node; node = node.parentElement) {
        const colour = getComputedStyle(node).backgroundColor;
        if (colour && colour !== 'rgba(0, 0, 0, 0)' && colour !== 'transparent') return colour;
      }
      return null;
    };
    return {
      page: background(visible('surah-page')),
      card: getComputedStyle(visible('surah-info-card')).backgroundColor,
      cardText: getComputedStyle(visible('surah-info-arabic')).color,
      practise: getComputedStyle(visible('practise-ayah')).backgroundColor,
    };
  });
  const expected = { page: 'rgb(221, 243, 234)', card: 'rgb(107, 74, 46)', cardText: 'rgb(255, 253, 247)', practise: 'rgb(107, 74, 46)' };
  for (const [key, value] of Object.entries(expected)) {
    if (colours[key] !== value) throw new Error(`Surah colours: ${key} is ${colours[key]}, expected ${value}.`);
  }
  await expectText(page, 'Surah 78 · 40 ayahs');
  console.log('PASS Surah layout: one continuous right-to-left reading block with ayah markers, mint page, warm brown Surah card and buttons');
  await checkSurahViewModes(page);

  const translation = (await page.getByTestId('ayah-translation-1').innerText()).trim();
  if (translation !== 'API ENGLISH PLACEHOLDER 78:1') throw new Error(`Surah: unexpected translation text "${translation}".`);
  if ((await page.getByText('OTHER EDITION PLACEHOLDER').count()) !== 0) throw new Error('Surah: a translation other than ID 20 was shown.');
  const credit = await page.getByTestId('quran-attribution').innerText();
  if (!credit.includes('Quran Foundation') || !credit.includes('Saheeh International')) {
    throw new Error(`Surah: the attribution is missing (${credit}).`);
  }
  // No separate playback or text-to-speech buttons on the page.
  for (const name of ['Play', 'Replay', 'Repeat 3 times', 'Read', 'Stop']) {
    if ((await page.getByRole('button', { name, exact: true }).locator('visible=true').count()) !== 0) {
      throw new Error(`Surah: the old "${name}" button is still shown.`);
    }
  }
  if ((await page.locator('[data-testid^="tts-"]').locator('visible=true').count()) !== 0) throw new Error('Surah: text-to-speech controls remain.');
  if ((await page.getByTestId('recitation-bar').count()) !== 0) throw new Error('Surah: the player shows before anything plays.');

  await expectText(page, 'Ayah 1 of 40');
  await page.getByRole('button', { name: 'Next ayah' }).click();
  await page.getByTestId('ayah-translation-missing-2').waitFor({ state: 'visible' });
  console.log('PASS Surah verses: Saheeh International (ID 20) for the selected ayah, missing translation stated, attribution shown, no old controls');

  await page.getByRole('button', { name: 'Next ayah' }).click();
  await expectText(page, 'Ayah 3 of 40');
  await page.getByRole('button', { name: 'Previous ayah' }).click();
  await expectText(page, 'Ayah 2 of 40');
  await page.getByRole('button', { name: 'Next ayah' }).click();
  await expectText(page, 'Ayah 3 of 40');
  if (quranApi.audioFiles.length !== 0) throw new Error('Surah: moving between ayahs without listening played audio.');
  await delay(400); // the position is saved in the background
  const verseRequests = () => quranApi.requests.filter((entry) => entry.startsWith('/api/quran/chapters/78/verses')).length;
  // Back to the list and in again: same session, so no new request.
  await page.getByRole('button', { name: 'Back', exact: true }).locator('visible=true').first().click();
  await page.getByTestId('surah-list-page').locator('visible=true').waitFor({ state: 'visible' });
  await page.getByTestId('surah-card-78').locator('visible=true').click();
  await page.getByTestId('ayah-learning').locator('visible=true').waitFor({ state: 'visible' });
  await expectText(page, 'Ayah 3 of 40');
  if (verseRequests() !== 2) throw new Error(`Surah: reopening in the same session fetched the verses again (${verseRequests()} requests).`);
  // After a full reload the position comes back from saved progress.
  await gotoHome(page, baseUrl);
  await page.getByTestId('home-card-surah').click();
  await page.getByTestId('surah-card-78').click();
  await page.getByTestId('ayah-learning').waitFor({ state: 'visible' });
  await expectText(page, 'Ayah 3 of 40');
  await expectText(page, '0 of 40 ayahs practised');
  console.log('PASS Surah navigation: Previous and Next move between ayahs; ayah 3 is restored after Back (no new request) and after a reload, with no practice recorded');

  await checkRecitationPlayback(page, baseUrl, problems);
}

/**
 * Complete Surah (default) and Ayah Cards: order of the sections, the Arabic scrolling inside its
 * own area, the translation card outside it, the same ayah and data in both modes, and the layout
 * at phone and tablet widths.
 */
async function checkSurahViewModes(page) {
  const box = async (id) => (await visibleTestId(page, id).boundingBox()) ?? { y: NaN, height: 0, x: 0, width: 0 };
  const selected = async (id) => (await visibleTestId(page, id).getAttribute('aria-selected')) === 'true';
  if (!(await selected('mode-surah')) || (await selected('mode-cards'))) throw new Error('Modes: Complete Surah is not the default.');
  // Order: Surah card, mode switch, practice action, Surah content, translation card.
  const order = [];
  for (const id of ['surah-info-card', 'surah-view-modes', 'practise-ayah', 'surah-reader', 'selected-ayah']) order.push((await box(id)).y);
  if (!order.every((y, i) => i === 0 || y > order[i - 1])) throw new Error(`Modes: sections are out of order ${JSON.stringify(order)}.`);
  // The Arabic scrolls inside its own area, and the translation card is not inside it.
  const scroll = await page.evaluate(() => {
    const visible = (id) => [...document.querySelectorAll(`[data-testid="${id}"]`)].find((el) => el.offsetParent !== null);
    const area = visible('surah-reader-scroll');
    const translation = visible('selected-ayah');
    const before = area.scrollTop;
    area.scrollTop = area.scrollHeight;
    const scrolled = area.scrollTop > before;
    const last = visible('ayah-40').getBoundingClientRect();
    const areaBox = area.getBoundingClientRect();
    const lastInside = last.bottom <= areaBox.bottom + 1 && last.top >= areaBox.top - 1;
    area.scrollTop = 0;
    return {
      scrollable: area.scrollHeight > area.clientHeight + 20,
      scrolled,
      lastInside,
      translationOutside: !area.contains(translation),
      height: Math.round(areaBox.height),
    };
  });
  if (!scroll.scrollable || !scroll.scrolled || !scroll.lastInside || !scroll.translationOutside) {
    throw new Error(`Modes: Surah content does not scroll inside its own area ${JSON.stringify(scroll)}.`);
  }
  // Switching modes keeps the selected ayah and the Surah.
  await page.getByRole('button', { name: 'Next ayah' }).locator('visible=true').first().click();
  await expectText(page, 'Ayah 2 of 40');
  await visibleTestId(page, 'mode-cards').click();
  if (!(await selected('mode-cards')) || (await selected('mode-surah'))) throw new Error('Modes: Ayah Cards did not become selected.');
  await visibleTestId(page, 'ayah-cards').waitFor({ state: 'visible' });
  if ((await page.locator('[data-testid^="ayah-card-"]:not([data-testid$="-playing"])').locator('visible=true').count()) !== 40) {
    throw new Error('Modes: Ayah Cards does not show one card per ayah.');
  }
  if ((await page.getByTestId('surah-reader').locator('visible=true').count()) !== 0) throw new Error('Modes: both views are shown at once.');
  if ((await page.locator('[data-testid="ayah-cards"] [data-testid*="scroll"]').count()) !== 0) throw new Error('Modes: Ayah Cards has its own scroll area.');
  await expectText(page, 'Ayah 2 of 40');
  if ((await visibleTestId(page, 'ayah-card-2').getAttribute('aria-selected')) !== 'true' && !(await visibleTestId(page, 'ayah-card-2').evaluate((el) => el.getAttribute('aria-label').length > 0))) {
    throw new Error('Modes: the selected ayah card is not marked.');
  }
  if (!(await visibleTestId(page, 'ayah-card-1').innerText()).includes('API ARABIC PLACEHOLDER 78:1')) throw new Error('Modes: cards show different text.');
  // Selecting a card selects that ayah; the translation follows below the cards.
  await visibleTestId(page, 'ayah-card-4').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  if ((await box('selected-ayah')).y <= (await box('ayah-card-40')).y) throw new Error('Modes: the translation card is not below the cards.');
  const requestsBefore = quranApi.requests.length;
  await page.evaluate(() => [...document.querySelectorAll('[data-testid="mode-surah"]')].find((el) => el.offsetParent !== null).scrollIntoView());
  await visibleTestId(page, 'mode-surah').click();
  await expectText(page, 'Ayah 2 of 40');
  await visibleTestId(page, 'mode-cards').click();
  if (quranApi.requests.slice(requestsBefore).some((entry) => entry.includes('/verses?'))) throw new Error('Modes: switching fetched the Surah again.');
  console.log('PASS Surah view modes: Complete Surah by default, Arabic scrolls inside its area, translation card outside and below, Ayah Cards show the same 40 ayahs, switching keeps ayah 2 without a new request');

  // Phone and tablet widths, in both modes.
  const original = page.viewportSize();
  for (const width of [320, 360, 390, 430, 768]) {
    await page.setViewportSize({ width, height: width >= 768 ? 1024 : 740 });
    await delay(350);
    for (const mode of ['mode-cards', 'mode-surah']) {
      await visibleTestId(page, mode).click();
      await delay(250);
      await noHorizontalOverflow(page, `Surah ${mode} at ${width}px`);
      const sizes = await page.evaluate(() => {
        const visible = (id) => [...document.querySelectorAll(`[data-testid="${id}"]`)].find((el) => el.offsetParent !== null);
        const rect = (id) => visible(id)?.getBoundingClientRect();
        const left = rect('mode-surah');
        const right = rect('mode-cards');
        return {
          practise: rect('practise-ayah')?.height ?? 0,
          modes: Math.min(left.height, right.height),
          overlap: left.right > right.left + 0.5 && left.left < right.right - 0.5 && left.top < right.bottom && right.top < left.bottom,
          labelsFit: ['mode-surah', 'mode-cards'].every((id) => {
            const el = visible(id);
            const label = el.querySelector('div[dir], div') ?? el;
            return label.scrollWidth <= el.clientWidth + 1;
          }),
        };
      });
      if (sizes.practise < 44 || sizes.modes < 44 || sizes.overlap || !sizes.labelsFit) {
        throw new Error(`Surah at ${width}px (${mode}): touch targets or labels do not fit ${JSON.stringify(sizes)}.`);
      }
    }
    await narrowScreenshotAt(page, `surah-modes-${width}.png`);
  }
  await page.setViewportSize(original);
  await delay(300);
  await page.getByRole('button', { name: 'Previous ayah' }).locator('visible=true').first().click();
  await expectText(page, 'Ayah 1 of 40');
  console.log('PASS Surah view modes at 320, 360, 390, 430 and 768px: no overflow, mode buttons and practice button at least 44px, labels fit');
}

async function narrowScreenshotAt(page, name) {
  const shots = path.join(os.tmpdir(), 'little-deen-shots');
  mkdirSync(shots, { recursive: true });
  await visibleTestId(page, 'surah-info-card').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(shots, name) });
}

/** Clicks an ayah in the reading text on its first line box, the way a finger taps a word. */
async function tapAyahSpan(page, ayah) {
  const span = visibleTestId(page, `ayah-${ayah}`);
  await span.scrollIntoViewIfNeeded();
  const point = await span.evaluate((element) => {
    const box = element.getClientRects()[0];
    return { x: box.left + Math.min(24, box.width / 2), y: box.top + box.height / 2 };
  });
  await page.mouse.click(point.x, point.y);
}

const mediaStats = (page) => page.evaluate(() => ({ ...window.__ldMedia, sources: [...window.__ldMedia.sources] }));

async function expectRecitation(page, text) {
  await page
    .waitForFunction(
      (expected) => [...document.querySelectorAll('[data-testid="recitation-status"]')].some((el) => el.innerText.includes(expected)),
      text,
      { timeout: 15_000 },
    )
    .catch(async () => {
      const shown = await page.getByTestId('recitation-status').allInnerTexts().catch(() => []);
      throw new Error(`Recitation: expected "${text}", saw ${JSON.stringify(shown)}.`);
    });
}

/**
 * Real browser playback: the app's expo-audio player plays placeholder files from the routed API.
 * Tap to play, automatic next ayah, no overlap, pause and resume, reciter choice that persists,
 * and the player released when leaving. Listening never counts as practice.
 */
async function checkRecitationPlayback(page, baseUrl, problems) {
  const audioUrl = (reciter, ayah) => `/api/quran/verses/78%3A${ayah}/audio?reciter=${reciter}`;
  await tapAyahSpan(page, 5);
  await expectRecitation(page, 'ayah 5');
  if (!quranApi.requests.includes(audioUrl(7, 5))) throw new Error(`Recitation: ${audioUrl(7, 5)} was not requested.`);
  await expectRecitation(page, 'Listening to ayah 5');
  await expectText(page, 'Ayah 5 of 40');
  // The 0.8 second file ends and the next ayah follows by itself.
  await expectRecitation(page, 'Listening to ayah 6');
  await expectText(page, 'Ayah 6 of 40');
  // Tapping another ayah replaces the playing one.
  await tapAyahSpan(page, 10);
  await expectRecitation(page, 'Listening to ayah 10');
  let stats = await mediaStats(page);
  if (stats.max !== 1) throw new Error(`Recitation: ${stats.max} recordings played at the same time.`);
  if (!stats.sources.some((src) => src.endsWith('/7/78-5.wav')) || !stats.sources.some((src) => src.endsWith('/7/78-10.wav'))) {
    throw new Error(`Recitation: unexpected files played ${JSON.stringify(stats.sources)}.`);
  }
  // Tapping the playing ayah pauses it; the player can resume and repeat.
  await tapAyahSpan(page, 10);
  await expectRecitation(page, 'Paused on ayah 10');
  await visibleTestId(page, 'recitation-toggle').click();
  await expectRecitation(page, 'ayah 10');
  await visibleTestId(page, 'recitation-repeat').click();
  if ((await visibleTestId(page, 'recitation-repeat').getAttribute('aria-checked')) !== 'true') throw new Error('Recitation: repeat is not shown as on.');
  await delay(1600); // two lengths of the file: with repeat on it stays on ayah 10
  await expectRecitation(page, 'ayah 10');
  await visibleTestId(page, 'recitation-stop').click();
  await visibleTestId(page, 'recitation-bar').waitFor({ state: 'detached' }).catch(() => undefined);
  if ((await page.getByTestId('recitation-bar').locator('visible=true').count()) !== 0) throw new Error('Recitation: Stop left the player open.');
  stats = await mediaStats(page);
  if (stats.active !== 0 || stats.max !== 1) throw new Error(`Recitation: after Stop ${stats.active} recordings still play (max ${stats.max}).`);
  await expectText(page, '0 of 40 ayahs practised');
  console.log('PASS recitation (browser audio): tap plays the ayah, the next follows, another tap replaces it, pause/resume/repeat/stop, never two at once, listening is not practice');

  // The reciter is chosen in the settings sheet, saved, and used for the next ayah.
  await visibleTestId(page, 'surah-settings-button').click();
  await visibleTestId(page, 'voice-settings-sheet').waitFor({ state: 'visible' });
  await visibleTestId(page, 'reciter-option-7').waitFor({ state: 'visible' });
  if ((await visibleTestId(page, 'reciter-option-7').getAttribute('aria-checked')) !== 'true') throw new Error('Reciters: the default reciter is not selected.');
  const sampleUrl = (reciter) => `/api/quran/verses/112%3A1/audio?reciter=${reciter}`;
  const progressBefore = await visibleTestId(page, 'ayah-progress').innerText();
  // Tapping a reciter selects it and plays its short sample (Al-Ikhlas 1) at once.
  await visibleTestId(page, 'reciter-option-2').click();
  if ((await visibleTestId(page, 'reciter-option-2').getAttribute('aria-checked')) !== 'true') throw new Error('Reciters: the chosen reciter is not selected.');
  await visibleTestId(page, 'reciter-option-2-audio-playing').waitFor({ state: 'visible', timeout: 10_000 });
  if (!quranApi.requests.includes(sampleUrl(2))) throw new Error('Reciters: the sample was not requested from the Quran service.');
  if (!(await mediaStats(page)).sources.some((src) => src.endsWith('/2/112-1.wav'))) throw new Error('Reciters: the sample file did not play.');
  // Tapping another reciter stops the first sample and plays the new one.
  await visibleTestId(page, 'reciter-option-7').click();
  await visibleTestId(page, 'reciter-option-7-audio-playing').waitFor({ state: 'visible', timeout: 10_000 });
  await visibleTestId(page, 'reciter-option-2-audio-idle').waitFor({ state: 'visible' });
  await delay(300);
  let sampleStats = await mediaStats(page);
  if (sampleStats.active !== 1 || sampleStats.max !== 1) throw new Error(`Reciters: samples overlapped (${sampleStats.active} playing, max ${sampleStats.max}).`);
  // Tapping the playing reciter again stops its sample.
  await visibleTestId(page, 'reciter-option-7').click();
  await visibleTestId(page, 'reciter-option-7-audio-idle').waitFor({ state: 'visible' });
  if ((await mediaStats(page)).active !== 0) throw new Error('Reciters: tapping the playing reciter did not stop the sample.');
  // A sample that cannot be loaded says so, and a second tap tries again.
  // The address is already known here, so the recording file itself fails once.
  quranApi.failAudioFile = 1;
  const problemsBeforeSample = problems.length;
  await visibleTestId(page, 'reciter-option-2').click();
  await visibleTestId(page, 'reciter-sample-error-2').waitFor({ state: 'visible', timeout: 25_000 });
  if (!(await visibleTestId(page, 'reciter-sample-error-2').innerText()).includes('tap again')) throw new Error('Reciters: the sample error is not understandable.');
  await visibleTestId(page, 'reciter-option-2-audio-error').waitFor({ state: 'visible' });
  await visibleTestId(page, 'reciter-option-2').click();
  await visibleTestId(page, 'reciter-option-2-audio-playing').waitFor({ state: 'visible', timeout: 10_000 });
  if ((await page.getByTestId('reciter-sample-error-2').count()) !== 0) throw new Error('Reciters: the error stayed after a successful retry.');
  // The browser logs the simulated missing file. It is expected here and nowhere else.
  problems.splice(problemsBeforeSample, problems.length - problemsBeforeSample, ...problems.slice(problemsBeforeSample).filter((entry) => !/status of 404/.test(entry)));
  // Closing the sheet stops the sample (reciter 2's sample is still playing).
  await visibleTestId(page, 'voice-settings-close').click();
  await delay(400);
  sampleStats = await mediaStats(page);
  if (sampleStats.active !== 0) throw new Error('Reciters: the sample kept playing after the settings closed.');
  // Samples never touch the lesson: same ayah, same practice, nothing recorded.
  if ((await visibleTestId(page, 'ayah-progress').innerText()) !== progressBefore) throw new Error('Reciters: a sample changed the lesson.');
  await expectText(page, '0 of 40 ayahs practised');
  if ((await page.getByTestId('recitation-bar').locator('visible=true').count()) !== 0) throw new Error('Reciters: a sample opened the recitation player.');
  if ((await page.getByText(/translation audio|English translation voice/i).count()) !== 0) throw new Error('Reciters: a translation audio option is shown.');
  console.log('PASS reciter samples: tapping a reciter selects it and plays Al-Ikhlas 1, another tap replaces it, tapping again stops, a failed sample says so and retries, closing stops it, the lesson is untouched');
  await tapAyahSpan(page, 1);
  await expectRecitation(page, 'Listening to ayah 1');
  if (!quranApi.requests.includes(audioUrl(2, 1))) throw new Error('Reciters: the chosen reciter was not used.');
  // Leaving the screen stops the recitation and releases the player.
  await page.getByRole('button', { name: 'Back', exact: true }).locator('visible=true').first().click();
  await page.getByTestId('surah-list-page').locator('visible=true').waitFor({ state: 'visible' });
  await delay(300);
  stats = await mediaStats(page);
  if (stats.active !== 0) throw new Error('Recitation: audio kept playing after leaving the Surah.');
  // After a reload the choice is still there.
  await gotoHome(page, baseUrl);
  await page.getByTestId('home-card-surah').click();
  await page.getByTestId('surah-card-78').click();
  await visibleTestId(page, 'surah-settings-button').click();
  await visibleTestId(page, 'reciter-option-2').waitFor({ state: 'visible' });
  if ((await visibleTestId(page, 'reciter-option-2').getAttribute('aria-checked')) !== 'true') throw new Error('Reciters: the choice was lost after a reload.');
  await visibleTestId(page, 'reciter-option-7').click();
  await visibleTestId(page, 'voice-settings-close').click();
  console.log('PASS reciter choice: chosen in the gear settings, used for playback, kept after reload; leaving stops the audio');
}

async function checkMvpFlows(page, baseUrl, problems) {
  await page.addInitScript(installFakeSpeech);
  await gotoHome(page, baseUrl);
  // Bottom navigation.
  for (const name of ['Home', 'Achievements', 'Parent Dashboard']) {
    await page.getByText(name, { exact: true }).first().waitFor({ state: 'visible' });
  }

  // The welcome card's Start learning button is bark brown with ivory text, and still opens Learn.
  const start = visibleTestId(page, 'home-start-learning');
  const startLook = await start.evaluate((button) => ({
    background: getComputedStyle(button).backgroundColor,
    text: getComputedStyle(button.querySelector('div, span') ?? button).color,
    height: button.getBoundingClientRect().height,
  }));
  if (startLook.background !== 'rgb(107, 74, 46)' || startLook.text !== 'rgb(255, 253, 247)' || startLook.height < 48) {
    throw new Error(`Home: Start learning is not the brown button ${JSON.stringify(startLook)}.`);
  }
  const homeDecor = await decorations(page);
  if (homeDecor.dots.length || homeDecor.suns.length) throw new Error(`Home: background decorations remain ${JSON.stringify(homeDecor)}.`);
  await start.click();
  await expectPath(page, '/learn');
  await gotoHome(page, baseUrl);
  console.log('PASS Home: Start learning is bark brown with ivory text and opens Learn; no background dots');

  // Learn hub: exactly three activities.
  await page.getByTestId('home-card-learn').click();
  await expectPath(page, '/learn');
  for (const id of ['match', 'listen', 'wudu']) {
    await page.getByTestId(`learn-activity-${id}`).waitFor({ state: 'visible' });
  }
  if ((await page.locator('[data-testid^="learn-activity-"]').count()) !== 3) {
    throw new Error('Learn: expected exactly three activities.');
  }
  // The Learn landing screen is a clean activity list: no audio controls, nothing plays.
  const landing = page.getByTestId('learn-page').locator('visible=true').first();
  for (const id of ['tts-instructions', 'learn-speech', 'tts-learn-activities']) {
    if ((await landing.getByTestId(id).count()) !== 0) throw new Error(`Learn landing: "${id}" should not be there.`);
  }
  if ((await landing.locator('[data-testid^="speak-"]').count()) !== 0) throw new Error('Learn landing: speaker buttons should not be there.');
  if ((await landing.getByText('Last heard', { exact: false }).count()) !== 0) throw new Error('Learn landing: the Last heard panel is still there.');
  if ((await speechLog(page)).log.length !== 0) throw new Error('Learn landing: something was spoken without a tap.');
  for (const id of ['match', 'listen', 'wudu']) {
    if (!(await page.getByTestId(`learn-activity-${id}`).innerText()).length) throw new Error('Learn landing: an activity card lost its text.');
  }

  // Activity A: Match the Object.
  await page.getByTestId('learn-activity-match').click();
  await expectPath(page, '/learn/match');

  await visibleTestId(page, 'tts-instructions').waitFor({ state: 'visible' });
  await delay(800);
  if ((await speechLog(page)).log.length !== 0) throw new Error('Match: opening the activity spoke without a tap.');
  await narrowScreenshot(page, 'match-320.png');
  if ((await page.locator('[data-testid^="speak-name-"]').count()) !== 0) throw new Error('Match: per-name play buttons are still there.');
  if ((await page.getByTestId('match-speech').count()) !== 0) throw new Error('Match: the speech bar is still there.');
  await checkInstructionsButton(page, 'Tap a picture, then tap its name.');
  // Tapping a name says only that name, through the name's own tap. No picture is selected, so
  // this is not an answer: the score stays 0.
  await tapSpeaks(page, 'match-name-dates', 'Dates');
  const interrupted = await tapSpeaks(page, 'match-name-quran', 'Quran');
  if (interrupted.after.cancels <= interrupted.before.cancels || interrupted.after.active?.text !== 'Quran') {
    throw new Error('Match: the second name did not interrupt the first.');
  }
  // Rapid taps start one utterance and change nothing else.
  const beforeTaps = (await speechLog(page)).log.length;
  await visibleTestId(page, 'match-name-tasbeeh').evaluate((button) => {
    button.click();
    button.click();
    button.click();
  });
  await delay(400);
  if ((await speechLog(page)).log.length !== beforeTaps + 1) throw new Error('Match: rapid taps started several utterances.');
  if (!(await page.getByTestId('match-progress').innerText()).includes('0 of 6')) throw new Error('Match: tapping names changed the score.');
  await expectNoListReading(page, ['Quran', 'Prayer mat', 'Tasbeeh', 'Kaaba', 'Masjid an-Nabawi', 'Dates']);
  // Navigating away while speaking stops the speech.
  const leaving = await speechLog(page);
  await visibleTestId(page, 'match-name-kaaba').click();
  await page.waitForFunction((n) => window.__speech.log.length > n, leaving.log.length, { timeout: 5000 });
  await page.getByRole('button', { name: 'Back' }).locator('visible=true').first().click();
  await expectPath(page, '/learn');
  await delay(300);
  const left = await speechLog(page);
  if (left.cancels <= leaving.cancels || left.active) throw new Error('Speech: leaving the screen did not stop the speech.');
  console.log('PASS TTS on Match: silent landing, no autoplay, one Instructions button (Play, Playing, Repeat), tap a name to hear only it, rapid taps, leaving stops speech');
  await page.getByTestId('learn-activity-match').locator('visible=true').first().click();
  await expectPath(page, '/learn/match');
  // A wrong pair first: the Quran picture with the Dates name.
  await page.getByTestId('match-object-quran').click();
  await page.getByTestId('match-name-dates').click();
  await page.getByTestId('match-feedback').waitFor({ state: 'visible' });
  for (const id of ['quran', 'prayer-mat', 'tasbeeh', 'kaaba', 'masjid-nabawi', 'dates']) {
    await page.getByTestId(`match-object-${id}`).click();
    await page.getByTestId(`match-name-${id}`).click();
  }
  await page.getByTestId('match-summary').waitFor({ state: 'visible', timeout: 15_000 });
  await expectText(page, 'Dates');
  console.log('PASS Learn A: Match the Object finishes with a summary');
  await page.getByRole('button', { name: 'Back to Learn' }).click();
  await expectPath(page, '/learn');
  await page.getByTestId('learn-activity-wudu').waitFor({ state: 'visible' });

  // Activity C: Arrange Pictures in Order (Wudu). Cards are shuffled, then arranged by swapping.
  await page.getByTestId('learn-activity-wudu').click();
  await expectPath(page, '/learn/wudu');
  if ((await page.getByTestId('tts-wudu-cards').count()) !== 0) throw new Error('Wudu: the read-all-cards control is still there.');
  if ((await page.locator('[data-testid^="speak-wudu-"]').count()) !== 0) throw new Error('Wudu: per-picture play buttons are still there.');
  await checkInstructionsButton(page, 'Drag a picture onto another picture to swap them. Put the steps in the right order.');
  const orderBefore = await page.locator('[data-testid^="wudu-card-"]').evaluateAll((cards) => cards.map((card) => card.getAttribute('aria-label')));
  const firstTitle = orderBefore[0].replace(/^Position 1: /, '').split(',')[0];
  // Tapping a picture says only its label; tapping it again deselects it. Nothing moves.
  await tapSpeaks(page, 'wudu-card-0', firstTitle);
  if (!(await visibleTestId(page, 'wudu-card-0').getAttribute('aria-label')).includes('selected')) {
    throw new Error('Wudu: the tapped picture was not selected as before.');
  }
  await tapSpeaks(page, 'wudu-card-0', firstTitle);
  const orderAfter = await page.locator('[data-testid^="wudu-card-"]').evaluateAll((cards) => cards.map((card) => card.getAttribute('aria-label')));
  if (JSON.stringify(orderBefore) !== JSON.stringify(orderAfter)) throw new Error('Wudu: hearing a step moved a picture.');
  if ((await page.getByTestId('wudu-feedback').count()) !== 0) throw new Error('Wudu: hearing a step submitted an answer.');
  await expectNoListReading(page, ['Say Bismillah', 'Wash your hands', 'Rinse your mouth', 'Clean your nose', 'Wash your face', 'Wash your arms', 'Wipe your head', 'Wash your feet']);
  console.log('PASS TTS on Wudu: one Instructions button, tapping a picture says only its label, nothing moves or is submitted');
  const order = [
    'Say Bismillah',
    'Wash your hands',
    'Rinse your mouth',
    'Clean your nose',
    'Wash your face',
    'Wash your arms',
    'Wipe your head',
    'Wash your feet',
  ];
  const titleAt = async (position) => {
    const label = (await page.getByTestId(`wudu-card-${position}`).getAttribute('aria-label')) ?? '';
    const found = order.find((title) => label.includes(title));
    if (!found) throw new Error(`Wudu: could not read the card at ${position}: ${label}`);
    return found;
  };
  const titles = async () => {
    const list = [];
    for (let position = 0; position < order.length; position++) list.push(await titleAt(position));
    return list;
  };
  const onceEach = (list) => list.length === order.length && new Set(list).size === order.length && order.every((t) => list.includes(t));

  // A random start: never solved, and different between sessions.
  const starts = new Set();
  for (let visit = 0; visit < 3; visit++) {
    if (visit > 0) {
      // A new session: leave and open the activity again.
      await gotoHome(page, baseUrl);
      await page.getByTestId('home-card-learn').click();
      await page.getByTestId('learn-activity-wudu').click();
      await visibleTestId(page, 'wudu-card-0').waitFor({ state: 'visible' });
    }
    const start = await titles();
    if (!onceEach(start)) throw new Error(`Wudu: the start order is missing or repeats a picture ${JSON.stringify(start)}.`);
    if (start.every((title, i) => title === order[i])) throw new Error('Wudu: the activity started already solved.');
    starts.add(start.join('|'));
  }
  if (starts.size < 2) throw new Error('Wudu: the start order did not change between sessions.');

  // Drag: hold a picture, move it onto another, let go. The two swap.
  const centre = async (position) => {
    const box = await visibleTestId(page, `wudu-card-${position}`).boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const drag = async (from, to, { checkTarget = false } = {}) => {
    await visibleTestId(page, 'wudu-grid').evaluate((grid) => grid.scrollIntoView({ block: 'start' }));
    await delay(100);
    const a = await centre(from);
    const b = typeof to === 'number' ? await centre(to) : to;
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await delay(350); // longer than the 150 ms hold that picks a card up
    await page.mouse.move(a.x + 6, a.y + 6, { steps: 3 });
    await page.mouse.move(b.x, b.y, { steps: 14 });
    await delay(120);
    let targetColour = null;
    if (checkTarget && typeof to === 'number') {
      targetColour = await visibleTestId(page, `wudu-card-${to}`).evaluate((el) => getComputedStyle(el).borderTopStyle);
    }
    await page.mouse.up();
    await delay(250);
    return targetColour;
  };
  const before = await titles();
  const targetStyle = await drag(0, 3, { checkTarget: true });
  if (targetStyle !== 'dashed') throw new Error(`Wudu: the drop target is not highlighted while dragging (border ${targetStyle}).`);
  const afterDrag = await titles();
  if (afterDrag[0] !== before[3] || afterDrag[3] !== before[0] || afterDrag.some((t, i) => i !== 0 && i !== 3 && t !== before[i])) {
    throw new Error(`Wudu: the drop did not swap the two pictures ${JSON.stringify({ before, afterDrag })}.`);
  }
  if (!onceEach(afterDrag)) throw new Error('Wudu: a picture went missing or repeated after a drop.');
  const swappedColour = await visibleTestId(page, 'wudu-card-3').evaluate((el) => getComputedStyle(el).borderTopColor);
  if (swappedColour !== 'rgb(47, 179, 109)') throw new Error(`Wudu: no confirmation after the drop (border ${swappedColour}).`);
  // Dropping on empty space changes nothing.
  const grid = await visibleTestId(page, 'wudu-grid').boundingBox();
  await drag(1, { x: grid.x + grid.width / 2, y: grid.y + grid.height + 120 });
  if (JSON.stringify(await titles()) !== JSON.stringify(afterDrag)) throw new Error('Wudu: a drop outside the pictures moved something.');
  // A quick tap is still a tap (it reads the label), not a drag.
  console.log('PASS Arrange Pictures drag and drop: random start each session, hold and drag swaps two pictures, target highlighted, swap confirmed, every picture once, drop outside does nothing');

  // Complete the activity by dragging only.
  await page.getByRole('button', { name: 'Check Answer' }).click();
  await page.getByTestId('wudu-feedback').waitFor({ state: 'visible' });
  for (let position = 0; position < order.length; position++) {
    if ((await titleAt(position)) === order[position]) continue;
    for (let other = position + 1; other < order.length; other++) {
      if ((await titleAt(other)) === order[position]) {
        await drag(other, position);
        if ((await titleAt(position)) !== order[position]) throw new Error(`Wudu: dragging ${other} onto ${position} did not swap them.`);
        break;
      }
    }
  }
  if (!onceEach(await titles())) throw new Error('Wudu: pictures were lost or repeated while arranging.');
  await page.getByRole('button', { name: 'Check Answer' }).click();
  await page.getByTestId('wudu-summary').waitFor({ state: 'visible', timeout: 15_000 });
  console.log('PASS Learn C: Wudu pictures can be arranged by drag and drop, checked and completed');
  await page.getByRole('button', { name: 'Back to Learn' }).click();
  await expectPath(page, '/learn');
  await page.getByTestId('learn-activity-listen').click();
  await page.getByTestId('listen-unavailable').waitFor({ state: 'visible' });
  const comingSoon = await visibleTestId(page, 'listen-page').innerText();
  if (!comingSoon.includes('Coming Soon') || !comingSoon.includes('Fun lessons and interactive activities are on their way!')) throw new Error('Learn B: the Coming Soon message is missing.');
  if (/recording|text-to-speech|For the team|src\/|supplied|implementation/i.test(comingSoon)) throw new Error(`Learn B: technical wording is still shown: ${comingSoon}`);
  console.log('PASS Learn B: friendly Coming Soon screen only, no technical wording, nothing awarded');

  // Achievements: Dates (2 x 10), level, streak.
  await gotoHome(page, baseUrl);
  await openTab(page, 'Achievements');
  await expectPath(page, '/achievements');
  await expectText(page, 'Your Dates');
  await page.getByTestId('dates-total').waitFor({ state: 'visible' });
  if ((await datesTotal(page)) !== 20) {
    throw new Error(`Achievements: expected 20 Dates after two activities, saw ${await datesTotal(page)}.`);
  }
  await expectText(page, 'Growing Learner');
  const today = await page.evaluate(() => {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  });
  await page.getByTestId(`calendar-day-${today}`).click();
  await page.getByTestId('day-summary').waitFor({ state: 'visible' });
  await page.getByTestId(`calendar-sprout-${today}`).waitFor({ state: 'visible' });
  if ((await page.getByTestId(`calendar-day-${today}`).innerText()).includes('✓')) {
    throw new Error('Calendar: a completed day still shows a tick instead of the sprout.');
  }
  console.log('PASS Achievements: Dates, level and calendar day summary');

  // Daily Azkar: four categories, empty until content is supplied.
  await openTab(page, 'Home');
  await expectPath(page, '/home');
  await page.getByTestId('home-card-azkar').click();
  await expectPath(page, /^\/azkar/);
  for (const id of ['morning', 'evening', 'before-sleeping']) {
    await page.getByTestId(`azkar-category-${id}`).waitFor({ state: 'visible' });
  }
  const categoryTitles = await page.locator('[data-testid^="azkar-category-"]:not([data-testid*="-art"])').locator('visible=true').allInnerTexts();
  if (categoryTitles.length !== 3) throw new Error(`Daily Azkar: expected 3 categories, saw ${categoryTitles.length}.`);
  for (const [i, title] of ['Morning Azkar', 'Evening Azkar', 'Before Sleep'].entries()) {
    if (!categoryTitles[i]?.includes(title)) throw new Error(`Daily Azkar: category ${i + 1} should be "${title}", saw "${categoryTitles[i]}".`);
  }
  if ((await page.getByText(/After Salah/i).locator('visible=true').count()) !== 0) throw new Error('Daily Azkar: After Salah is still listed.');
  const azkarDecor = await decorations(page);
  if (azkarDecor.dots.length) throw new Error(`Daily Azkar: background dots remain ${JSON.stringify(azkarDecor.dots)}.`);
  console.log('PASS Daily Azkar: Morning, Evening and Before Sleep only (After Salah hidden, still restorable), no background dots');
  await checkAzkarSession(page, baseUrl);

  await checkQuranApiFlow(page, baseUrl, problems);

  // Parent Dashboard: PIN gate.
  await gotoHome(page, baseUrl);
  await openTab(page, 'Parent Dashboard');
  await expectPath(page, '/parent-dashboard');
  await page.getByTestId('parent-gate').waitFor({ state: 'visible' });
  await enterPin(page, '1234');
  await enterPin(page, '1234');
  await page.getByTestId('daily-report').waitFor({ state: 'visible' });
  await openTab(page, 'Home');
  await expectPath(page, '/home');
  await openTab(page, 'Parent Dashboard');
  await page.getByTestId('parent-gate').waitFor({ state: 'visible' });
  await enterPin(page, '0000');
  await page.getByTestId('parent-gate-error').waitFor({ state: 'visible' });
  await delay(400); // the keypad is briefly disabled while a PIN is being checked
  await enterPin(page, '1234');
  await page.getByTestId('daily-report').waitFor({ state: 'visible', timeout: 10_000 }).catch(async (error) => {
    const text = (await page.locator('body').innerText()).slice(0, 600);
    throw new Error(`Parent gate: the correct PIN did not unlock the dashboard at ${page.url()}. Page text: ${text}\n${error.message}`);
  });
  console.log('PASS Parent Dashboard: PIN is created, re-asked after leaving, wrong PIN rejected');

  // Forgot PIN: demo mode has no parent account to confirm, so nothing resets the PIN.
  await openTab(page, 'Home');
  await expectPath(page, '/home');
  await openTab(page, 'Parent Dashboard');
  await page.getByTestId('parent-gate').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Forgot the PIN?' }).click();
  await page.getByTestId('parent-gate-no-reset').waitFor({ state: 'visible' });
  if ((await page.getByRole('button', { name: /Confirm with Google|Reset/ }).count()) !== 0) {
    throw new Error('Parent gate: demo mode offered a PIN reset it cannot verify.');
  }
  if ((await page.getByTestId('daily-report').count()) !== 0) {
    throw new Error('Parent gate: the report was visible while the dashboard was locked.');
  }
  await page.getByRole('button', { name: 'Cancel' }).click();
  await enterPin(page, '1234');
  await page.getByTestId('daily-report').waitFor({ state: 'visible' });
  console.log('PASS Parent PIN: demo mode cannot reset a forgotten PIN, and the right PIN still unlocks');
  await checkVoiceChoice(page, baseUrl);

  // Test hooks: obviously fake content, development only, to exercise counting and ayah practice.
  await page.addInitScript(() => {
    const fakeAudio = 'fake-test-audio';
    // A scripted recogniser, switched on per test through localStorage. The test sends it results.
    const recognizer =
      localStorage.getItem('ld-fake-recognizer') === '1'
        ? {
            languages: ['ar-SA'],
            async start(callbacks) {
              window.__ldRecognition = { ...callbacks, active: true };
            },
            stop() {
              if (window.__ldRecognition) window.__ldRecognition.active = false;
            },
          }
        : undefined;
    globalThis.__LITTLE_DEEN_TEST__ = {
      recognizer,
      audio: true,
      // Long enough that speech can be started while a stand-in recitation is still playing.
      audioMs: 1500,
      azkar: {
        morning: [
          {
            id: 'test-dhikr',
            title: 'TEST ITEM (not real Azkar)',
            arabic: 'TEST ARABIC PLACEHOLDER',
            transliteration: 'test transliteration placeholder',
            meaning: 'test meaning placeholder',
            repetitions: 3,
            containsQuran: false,
            audio: null,
            source: 'test only',
          },
          {
            id: 'test-quran-dhikr',
            title: 'TEST QURAN ITEM (not real Azkar)',
            arabic: 'TEST QURANIC ARABIC PLACEHOLDER',
            transliteration: 'test quran transliteration placeholder',
            meaning: 'test quran meaning placeholder',
            repetitions: 1,
            containsQuran: true,
            audio: null,
            source: 'test only',
          },
        ],
        evening: [
          {
            id: 'test-evening-dhikr',
            title: 'TEST EVENING ITEM (not real Azkar)',
            arabic: 'TEST EVENING ARABIC PLACEHOLDER',
            transliteration: 'test evening transliteration placeholder',
            meaning: 'test evening meaning placeholder',
            repetitions: 3,
            containsQuran: false,
            audio: null,
            source: 'test only',
          },
        ],
        'after-salah': [
          {
            id: 'test-after-dhikr',
            title: 'TEST AFTER SALAH ITEM (not real Azkar)',
            arabic: 'TEST AFTER ARABIC PLACEHOLDER',
            transliteration: 'test after transliteration placeholder',
            meaning: 'test after meaning placeholder',
            repetitions: 3,
            containsQuran: false,
            audio: null,
            source: 'test only',
          },
        ],
      },
      quran: {
        text: {
          getSurahText: async (surah) => ({
            status: 'ready',
            data: Array.from({ length: 6 }, (_, index) => ({
              surah,
              ayah: index + 1,
              arabic: `TEST AYAH ${index + 1} (placeholder, not Quran)`,
            })),
          }),
        },
        translation: {
          getSurahTranslation: async (surah) => ({
            status: 'ready',
            data: Array.from({ length: 6 }, (_, index) => ({
              surah,
              ayah: index + 1,
              text: `TEST TRANSLATION ${index + 1} (placeholder, not a real translation)`,
              language: 'en',
            })),
          }),
        },
        recitation: {
          getSurahRecitation: async (surah) => ({
            status: 'ready',
            data: Array.from({ length: 6 }, (_, index) => ({ surah, ayah: index + 1, source: fakeAudio })),
          }),
        },
      },
    };
  });
  if (production) {
    // A production bundle must ignore the fake content even when a page tries to supply it.
    await gotoHome(page, baseUrl);
    await page.getByTestId('home-card-azkar').click();
    await page.getByTestId('azkar-category-morning').click();
    await page.getByTestId('azkar-session').waitFor({ state: 'visible' });
    if ((await page.getByText('TEST', { exact: true }).count()) !== 0 || (await page.getByText('TEST ITEM').count()) !== 0) {
      throw new Error('Production leak: test Azkar text appeared in the production bundle.');
    }
    await gotoHome(page, baseUrl);
    await page.getByTestId('home-card-surah').click();
    await page.getByTestId('surah-card-114').click();
    // The production bundle ignores the fake test content and uses the (routed) Quran API.
    await page.getByTestId('ayah-learning').waitFor({ state: 'visible' });
    await visibleTestId(page, 'ayah-1').waitFor({ state: 'visible' });
    if (!(await visibleTestId(page, 'ayah-1').innerText()).includes('API ARABIC PLACEHOLDER 114:1')) {
      throw new Error('Production: the Surah text from the Quran API is not shown.');
    }
    if ((await page.getByText('TEST AYAH').count()) !== 0 || (await page.getByTestId('test-content-banner').count()) !== 0) {
      throw new Error('Production leak: test Quran text appeared in the production bundle.');
    }
    console.log('PASS production: fake Azkar and Quran fixtures are ignored; Surah text comes from the Quran API');
    await assertNoProblems(problems, 'MVP flows (production)');
    await gotoHome(page, baseUrl);
    return;
  }
  await openAzkarItem(page, baseUrl, 'morning', 'test-dhikr');
  await page.getByTestId('test-content-banner').waitFor({ state: 'visible' });
  await narrowScreenshot(page, 'dhikr-320.png');
  const arabicControl = visibleTestId(page, 'tts-dhikr-arabic');
  if ((await visibleTestId(page, 'tts-dhikr-arabic-badge').innerText()).trim() !== 'System-generated speech') {
    throw new Error('Azkar: the Arabic speech is not labelled \"System-generated speech\".');
  }
  if (!(await visibleTestId(page, 'tts-dhikr-arabic-note').innerText()).includes('This is device-generated speech, not an authentic Quranic or Hadith recitation. Pronunciation and Tajweed are not verified.')) {
    throw new Error('Azkar: the Arabic speech disclaimer is missing.');
  }
  await checkSpeechControl(page, 'tts-dhikr-title', { includes: 'TEST ITEM', lang: 'en' });
  await checkSpeechControl(page, 'tts-dhikr-arabic', { includes: 'TEST ARABIC', lang: 'ar' });
  await checkSpeechControl(page, 'tts-dhikr-transliteration', { includes: 'test transliteration', lang: 'en' });
  await checkSpeechControl(page, 'tts-dhikr-meaning', { includes: 'test meaning', lang: 'en' });
  // Starting a second control stops the first: never two voices at once.
  await arabicControl.getByRole('button', { name: /^Read .* aloud$/ }).click();
  await visibleTestId(page, 'tts-dhikr-arabic-status').waitFor({ state: 'visible' });
  const overlapBefore = await speechLog(page);
  await visibleTestId(page, 'tts-dhikr-meaning').getByRole('button', { name: /^Read .* aloud$/ }).click();
  await visibleTestId(page, 'tts-dhikr-meaning-status').waitFor({ state: 'visible' });
  await visibleTestId(page, 'tts-dhikr-arabic-status').waitFor({ state: 'detached' });
  const overlapAfter = await speechLog(page);
  if (overlapAfter.cancels <= overlapBefore.cancels || !overlapAfter.active?.text.includes('test meaning')) {
    throw new Error('Speech: a second control started without stopping the first.');
  }
  await visibleTestId(page, 'tts-dhikr-meaning').getByRole('button', { name: /^Stop reading/ }).click();
  // A device with no Arabic voice: a clear message, and no English voice reading Arabic.
  await page.evaluate(() => localStorage.setItem('ld-fake-voices', '[\"en-GB\"]'));
  await openAzkarItem(page, baseUrl, 'morning', 'test-dhikr');
  const noArabicBefore = await speechLog(page);
  await visibleTestId(page, 'tts-dhikr-arabic').getByRole('button', { name: /^Read .* aloud$/ }).click();
  await visibleTestId(page, 'tts-dhikr-arabic-message').waitFor({ state: 'visible' });
  if (!(await visibleTestId(page, 'tts-dhikr-arabic-message').innerText()).includes('No Arabic voice is installed')) {
    throw new Error('Speech: the missing Arabic voice message is not shown.');
  }
  if ((await speechLog(page)).log.length !== noArabicBefore.log.length) {
    throw new Error('Speech: Arabic text was spoken with a voice of another language.');
  }
  await page.evaluate(() => localStorage.removeItem('ld-fake-voices'));
  await openAzkarItem(page, baseUrl, 'morning', 'test-dhikr');
  console.log('PASS TTS on Daily Azkar: label, disclaimer, four texts, no overlap, missing Arabic voice');

  // A Dhikr whose Arabic is Quran text: the device voice must never be offered for it.
  await openAzkarItem(page, baseUrl, 'morning', 'test-quran-dhikr');
  await visibleTestId(page, 'tts-dhikr-arabic-quran').waitFor({ state: 'visible' });
  if ((await page.getByTestId('tts-dhikr-arabic').locator('visible=true').count()) !== 0) {
    throw new Error('Speech: a Dhikr marked as Quran text offers device speech for its Arabic.');
  }
  await visibleTestId(page, 'tts-dhikr-meaning').waitFor({ state: 'visible' });
  if ((await speechLog(page)).log.some((entry) => entry.text.includes('QURANIC ARABIC'))) {
    throw new Error('Speech: Quranic Arabic from Azkar was sent to text to speech.');
  }
  console.log('PASS TTS on Daily Azkar: Arabic marked as Quran text is never offered to the device voice');
  await openAzkarItem(page, baseUrl, 'morning', 'test-dhikr');
  const counter = page.getByTestId('dhikr-count-button');
  await counter.click();
  await counter.click();
  await counter.click();
  await page.getByTestId('dhikr-complete').waitFor({ state: 'visible' });
  console.log('PASS Daily Azkar: counter reaches the target and shows completion (test content)');
  // With no recogniser the screen says so, and taps are labelled as taps.
  await visibleTestId(page, 'voice-unavailable').waitFor({ state: 'visible' });
  if (!(await visibleTestId(page, 'dhikr-count-method').innerText()).includes('Counted by tapping')) {
    throw new Error('Azkar: tap counting is not labelled as tapping.');
  }
  await visibleTestId(page, 'scene-complete').waitFor({ state: 'visible' });
  console.log('PASS Azkar manual fallback: recognition unavailable, taps counted and labelled, bird reaches the tree');
  await checkRecognitionScenes(page, baseUrl);

  await gotoHome(page, baseUrl);
  await page.getByTestId('home-card-surah').click();
  await page.getByTestId('surah-card-114').click();
  await page.getByTestId('ayah-learning').waitFor({ state: 'visible' });
  await page.getByTestId('test-content-banner').waitFor({ state: 'visible' });
  // The supplied stand-in recording plays on tap; the device voice is never used for the Surah.
  const speechBefore = (await speechLog(page)).log.length;
  await tapAyahSpan(page, 1);
  await expectRecitation(page, 'Listening to ayah 1');
  await tapAyahSpan(page, 3);
  await expectRecitation(page, 'Listening to ayah 3');
  await expectText(page, 'Ayah 3 of 6');
  await visibleTestId(page, 'recitation-toggle').click();
  await expectRecitation(page, 'Paused on ayah 3');
  await delay(1700); // longer than the 1.5 second stand-in: a paused ayah must not move on
  await expectRecitation(page, 'Paused on ayah 3');
  await visibleTestId(page, 'recitation-stop').click();
  if ((await speechLog(page)).log.length !== speechBefore) throw new Error('Speech: the Surah screen used text to speech.');
  if ((await page.locator('[data-testid^="tts-"]').locator('visible=true').count()) !== 0) {
    throw new Error('Surah: text-to-speech controls are shown.');
  }
  await narrowScreenshot(page, 'surah-reader-320.png', 'surah-reader');
  console.log('PASS Surah recitation (test content): tap to play, tap another to switch, pause holds, no text to speech');
  // The same interactions in Ayah Cards mode: tapping a card plays that ayah and marks it.
  await visibleTestId(page, 'mode-cards').click();
  await visibleTestId(page, 'ayah-card-3').click();
  await expectRecitation(page, 'Listening to ayah 3');
  await visibleTestId(page, 'ayah-card-3-playing').waitFor({ state: 'visible' });
  await visibleTestId(page, 'ayah-card-3').click();
  await expectRecitation(page, 'Paused on ayah 3');
  await visibleTestId(page, 'mode-surah').click();
  // Switching back keeps the paused recitation and the selected ayah.
  await expectRecitation(page, 'Paused on ayah 3');
  await expectText(page, 'Ayah 3 of 6');
  await visibleTestId(page, 'recitation-stop').click();
  console.log('PASS Ayah Cards (test content): tapping a card plays and pauses that ayah; switching modes keeps the recitation and selection');

  // "Read English meaning": the device voice reads only the English translation, with the chosen
  // English reading voice, and never at the same time as the recitation.
  await page.evaluate(() => {
    localStorage.setItem('ld-fake-voices', '["en-GB","en-US","ar-SA"]');
    localStorage.setItem('little-deen:voice-preferences:v1', JSON.stringify({ en: 'fake-en-US' }));
  });
  await gotoHome(page, baseUrl);
  await page.getByTestId('home-card-surah').click();
  await page.getByTestId('surah-card-114').click();
  await page.getByTestId('ayah-learning').waitFor({ state: 'visible' });
  await expectText(page, 'Ayah 3 of 6');
  if (!(await visibleTestId(page, 'meaning-speech-badge').innerText()).includes('Device voice')) {
    throw new Error('Meaning: the device voice is not labelled.');
  }
  if (!(await visibleTestId(page, 'recitation-hint').innerText()).includes('Quran reciter')) {
    throw new Error('Meaning: the recitation is not described as a Quran reciter.');
  }
  const beforeMeaning = (await speechLog(page)).log.length;
  await visibleTestId(page, 'meaning-speech-button').click();
  await page.waitForFunction((n) => window.__speech.log.length > n, beforeMeaning, { timeout: 5000 });
  const meaning = (await speechLog(page)).log.at(-1);
  if (meaning.text !== 'TEST TRANSLATION 3 (placeholder, not a real translation)' || !meaning.lang.startsWith('en') || meaning.voice !== 'fake-en-US') {
    throw new Error(`Meaning: expected the English translation with the chosen English voice, got ${JSON.stringify(meaning)}.`);
  }
  // Starting the recitation stops the meaning; starting the meaning stops the recitation.
  await tapAyahSpan(page, 3);
  await expectRecitation(page, 'Listening to ayah 3');
  if ((await speechLog(page)).active) throw new Error('Meaning: the device voice kept talking over the recitation.');
  await visibleTestId(page, 'meaning-speech-button').click();
  await page.waitForFunction(() => window.__speech.active !== null, null, { timeout: 5000 });
  await visibleTestId(page, 'recitation-bar').waitFor({ state: 'detached' }).catch(() => undefined);
  if ((await page.getByTestId('recitation-bar').locator('visible=true').count()) !== 0) {
    throw new Error('Meaning: the recitation kept playing under the device voice.');
  }
  await visibleTestId(page, 'meaning-speech-button').click(); // Stop reading
  if ((await speechLog(page)).log.slice(beforeMeaning).some((entry) => entry.text.includes('TEST AYAH') || !entry.lang.startsWith('en'))) {
    throw new Error('Meaning: something other than the English translation was spoken.');
  }
  await page.evaluate(() => {
    localStorage.removeItem('ld-fake-voices');
    localStorage.removeItem('little-deen:voice-preferences:v1');
  });
  console.log('PASS Read English meaning: English translation only, chosen English voice, labelled as device voice, never over the recitation');
  await gotoHome(page, baseUrl);
  await page.getByTestId('home-card-surah').click();
  await page.getByTestId('surah-card-114').click();
  await page.getByTestId('ayah-learning').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Previous ayah' }).click();
  await page.getByRole('button', { name: 'Previous ayah' }).click();
  await expectText(page, 'Ayah 1 of 6');
  for (let ayah = 1; ayah <= 6; ayah++) {
    await page.getByRole('button', { name: 'I practised this ayah' }).click();
    if (ayah < 6) await expectText(page, `Ayah ${ayah + 1} of 6`);
  }
  await page.getByTestId('surah-summary').waitFor({ state: 'visible', timeout: 15_000 });
  console.log('PASS Surah Learning: ayah-by-ayah practice completes a Surah (test content)');

  // Dates are 20 + 5 (Dhikr) + 15 (Surah) and never repeat on reload.
  await gotoHome(page, baseUrl);
  await openTab(page, 'Achievements');
  await page.getByTestId('dates-total').waitFor({ state: 'visible' });
  if ((await datesTotal(page)) !== 40) {
    throw new Error(`Persistence: expected 40 Dates, saw ${await datesTotal(page)}.`);
  }
  await page.reload({ waitUntil: 'load' });
  // A reload may restart on Home after the start screen. Either way the saved Dates must remain.
  await delay(3500);
  if (new URL(page.url()).pathname !== '/achievements') {
    await expectPath(page, '/home');
    await openTab(page, 'Achievements');
  }
  await page.getByTestId('dates-total').waitFor({ state: 'visible' });
  if ((await datesTotal(page)) !== 40) throw new Error('Persistence: Dates changed after reload.');
  console.log('PASS persistence: Dates survive reload and are not awarded twice');

  await assertNoProblems(problems, 'MVP flows');
  await gotoHome(page, baseUrl);
  await expectPath(page, '/home');
}

async function checkParentAndChildJourney(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await routeQuranApi(context);
  await context.addInitScript(trackMediaPlayback);
  const page = await context.newPage();
  const problems = observeBrowserProblems(page, baseUrl);

  try {
    await page.goto(baseUrl, { waitUntil: 'load', timeout: 90_000 });
    await expectPath(page, '/auth');

    await expectText(page, "Google sign-in isn't available yet. Try demo mode.");
    if (!(await page.getByRole('button', { name: 'Sign in with Google' }).isDisabled())) {
      throw new Error('Parent sign-in: Google was enabled without OAuth client IDs.');
    }
    const authText = await page.locator('body').innerText();
    if (/GOOGLE_|environment variable|Replit|\.env/.test(authText)) {
      throw new Error('Parent sign-in: technical setup details were shown to the user.');
    }

    await page.getByRole('button', { name: 'Try demo mode' }).click();
    await expectPath(page, '/profiles/new');
    await page.getByRole('button', { name: 'Save child profile' }).click();
    await expectText(page, 'Add a display name to continue.');

    await page.getByLabel('Display name').fill('Amina');
    await checkAgeStepper(page);
    await page.getByRole('button', { name: 'Save child profile' }).click();
    await expectText(page, 'Choose an avatar to continue.');
    await page.getByRole('radio', { name: 'Girl avatar' }).click();
    if ((await page.getByRole('radio', { name: 'Girl avatar' }).getAttribute('aria-checked')) !== 'true') {
      throw new Error('Profile form: the chosen avatar was not marked as selected.');
    }
    if ((await page.getByRole('radio', { name: 'Boy avatar' }).getAttribute('aria-checked')) !== 'false') {
      throw new Error('Profile form: the other avatar was also marked as selected.');
    }
    await setAge(page, 6);
    await page.getByRole('button', { name: 'Save child profile' }).click();
    await expectPath(page, '/profiles');
    await expectText(page, 'Amina');

    await page.getByRole('button', { name: 'Add a child profile' }).click();
    await expectPath(page, '/profiles/new');
    await page.getByLabel('Display name').fill('Yusuf');
    if ((await ageValue(page)) !== 4) {
      throw new Error('Profile form: the default age was not 4.');
    }
    await setAge(page, 9);
    await page.getByRole('radio', { name: 'Boy avatar' }).click();
    await page.getByRole('button', { name: 'Save child profile' }).click();
    await expectPath(page, '/profiles');
    await expectText(page, 'Amina');
    await expectText(page, 'Yusuf');

    await page.getByRole('button', { name: 'Edit Amina profile' }).click();
    await expectPath(page, /^\/profiles\/.+/);
    await page.getByLabel('Display name').fill('Ami');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expectPath(page, '/profiles');
    await expectText(page, 'Ami');

    if ((await page.getByText('Reset parent PIN').count()) !== 0) {
      throw new Error('Parent profiles: a Reset parent PIN action is reachable without verification.');
    }
    await page.getByRole('button', { name: 'Open Ami, age 6 profile' }).click();
    await expectPath(page, '/home');
    await expectText(page, 'Assalamu alaikum, Ami!');
    await page.getByTestId('home-page').waitFor({ state: 'visible' });
    if ((await page.locator('[data-testid^="home-card-"]:not([data-testid*="-title"]):not([data-testid*="-description"]):not([data-testid*="-status"]):not([data-testid$="-art"]):not([data-testid="home-card-list"])').count()) !== 3) {
      throw new Error('Child home: expected exactly three learning cards (Learn, Daily Azkar, Surah Learning).');
    }
    for (const id of ['learn', 'azkar', 'surah']) {
      await page.getByTestId(`home-card-${id}`).waitFor({ state: 'visible' });
    }
    if ((await page.getByText('Explore', { exact: true }).count()) !== 0) {
      throw new Error('Child home: the removed Explore option is still shown.');
    }
    if ((await page.locator('input').count()) !== 0) {
      throw new Error('Child home: parent email or password controls appeared in the child interface.');
    }
    await page.goto(new URL('/profiles', baseUrl).toString(), {
      waitUntil: 'load',
      timeout: 90_000,
    });
    await expectPath(page, '/home');
    await expectText(page, 'Assalamu alaikum, Ami!');
    await expectGreetingAvatar(page, 'girl');
    await checkHomeHeaderAndMenu(page, 'Demo account');
    await openProfileMenuItem(page, 'Switch profile');
    await expectPath(page, '/switch-profile');
    if ((await page.getByRole('button', { name: /Edit/ }).count()) !== 0) {
      throw new Error('Child profile switcher: parent edit controls appeared in the child space.');
    }
    await page.getByRole('button', { name: 'Switch to Yusuf, age 9 profile' }).click();
    await expectPath(page, '/home');
    await expectText(page, 'Assalamu alaikum, Yusuf!');
    await expectGreetingAvatar(page, 'boy');
    await narrowScreenshot(page, 'home-boy-320.png');
    await openProfileMenuItem(page, 'Switch profile');
    await expectPath(page, '/switch-profile');
    await page.getByRole('button', { name: 'Switch to Ami, age 6 profile' }).click();
    await expectPath(page, '/home');
    await expectText(page, 'Assalamu alaikum, Ami!');
    await expectGreetingAvatar(page, 'girl');
    console.log('PASS greeting card: the selected child avatar follows profile switches (girl, boy, girl)');
    await checkMvpFlows(page, baseUrl, problems);
    await page.reload({ waitUntil: 'load' });
    await expectPath(page, '/home');
    await expectText(page, 'Assalamu alaikum, Ami!');
    console.log('PASS profiles and restoration: multiple profiles, edits, child separation, and reload work');

    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(new URL('/home', baseUrl).toString(), { waitUntil: 'load', timeout: 90_000 });
    await expectPath(page, '/home');
    await page.getByTestId('home-card-list').waitFor({ state: 'visible' });
    // Let the start-up routing and layout settle before measuring.
    await delay(2500);
    await expectPath(page, '/home');
    await page.getByTestId('home-card-list').waitFor({ state: 'visible' });
    const documentWidth = await page.evaluate(() =>
      Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    );
    if (documentWidth > 321) {
      const offenders = await page.evaluate(() =>
        [...document.querySelectorAll('*')]
          .map((element) => {
            const bounds = element.getBoundingClientRect();
            return {
              tag: element.tagName,
              testId: element.getAttribute('data-testid'),
              text: element.textContent?.trim().slice(0, 45),
              left: Math.round(bounds.left),
              right: Math.round(bounds.right),
              width: Math.round(bounds.width),
            };
          })
          .filter((element) => element.left < -1 || element.right > innerWidth + 1)
          .slice(0, 12),
      );
      throw new Error(
        `Home at 320px: horizontal overflow (${documentWidth}px > 320px): ${JSON.stringify(offenders)}`,
      );
    }
    for (const testId of [
      'home-page',
      'home-hero',
      'home-card-list',
      'home-card-learn',
      'home-card-azkar',
      'home-card-surah',
    ]) {
      const bounds = await page.getByTestId(testId).boundingBox();
      if (!bounds || bounds.x < -1 || bounds.x + bounds.width > 321) {
        throw new Error(`Home at 320px: ${testId} is outside the viewport.`);
      }
    }
    for (const testId of [
      'home-hero-title',
      'home-hero-body',
      'home-card-learn-title',
      'home-card-azkar-title',
      'home-card-surah-title',
    ]) {
      const bounds = await page.getByTestId(testId).boundingBox();
      if (!bounds || bounds.x < -1 || bounds.x + bounds.width > 321) {
        throw new Error(`Home at 320px: ${testId} is outside the viewport.`);
      }
      const overflow = await page.getByTestId(testId).evaluate((element) => ({
        x: element.scrollWidth > element.clientWidth + 1,
        y: element.scrollHeight > element.clientHeight + 1,
      }));
      if (overflow.x || overflow.y) {
        throw new Error(`Home at 320px: ${testId} clips its text.`);
      }
    }
    console.log('PASS Home at 320px: all learning areas fit without horizontal clipping');
    await checkResponsiveLayouts(page, baseUrl);
    await checkAzkarCategoryCards(page, baseUrl);
    await page.setViewportSize({ width: 320, height: 800 });
    await gotoHome(page, baseUrl);

    await openProfileMenuItem(page, 'Switch profile');
    await expectPath(page, '/switch-profile');
    await page.getByRole('button', { name: 'End demo child session' }).click();
    await expectPath(page, '/auth');
    await page.getByRole('button', { name: 'Try demo mode' }).click();
    await expectPath(page, '/profiles');
    await page.getByRole('button', { name: 'Edit Yusuf profile' }).click();
    await expectPath(page, /^\/profiles\/.+/);
    await page.getByRole('button', { name: 'Delete profile' }).click();
    await expectText(page, 'Delete Yusuf\u2019s profile?');
    await page.getByRole('button', { name: 'Delete profile' }).last().click();
    await expectPath(page, '/profiles');
    await expectText(page, 'Ami');
    await page.waitForFunction(() => !document.body.innerText.includes('Yusuf'));
    await page.reload({ waitUntil: 'load' });
    await expectPath(page, '/profiles');
    await page.waitForFunction(() => !document.body.innerText.includes('Yusuf'));
    console.log('PASS profile management: deletion requires confirmation and persists locally');
    await assertNoProblems(problems, 'Parent and child journey');
  } finally {
    await context.close();
  }
}

const port = Number(process.env.EXPO_SMOKE_PORT) || (await getAvailablePort());
const baseUrl = `http://127.0.0.1:${port}`;
let serverOutput = '';
const cliPath = 'node_modules/expo/bin/cli';

async function runExport() {
  // Like the test server below: blank Google IDs and a cache of its own, because Metro's cache
  // does not track these values and a dev server may have filled it with the real IDs.
  // The test-hook flag is set on purpose: a production bundle must ignore it.
  const exportTmpDir = mkdtempSync(path.join(os.tmpdir(), 'little-deen-export-'));
  const build = spawn(
    process.execPath,
    [cliPath, 'export', '--platform', 'web', '--output-dir', 'dist', '--clear'],
    {
      env: {
        ...process.env,
        GOOGLE_WEB_CLIENT_ID: '',
        GOOGLE_IOS_CLIENT_ID: '',
        EXPO_PUBLIC_ENABLE_TEST_HOOKS: '1',
        EXPO_PUBLIC_QURAN_API_BASE_URL: QURAN_SMOKE_API,
        TMPDIR: exportTmpDir,
        TEMP: exportTmpDir,
        TMP: exportTmpDir,
        BROWSER: 'none',
        CI: '1',
        EXPO_NO_TELEMETRY: '1',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  let output = '';
  build.stdout.setEncoding('utf8').on('data', (chunk) => {
    output += chunk;
    process.stdout.write(chunk);
  });
  build.stderr.setEncoding('utf8').on('data', (chunk) => {
    output += chunk;
    process.stderr.write(chunk);
  });

  const exitCode = await new Promise((resolve, reject) => {
    build.once('error', reject);
    build.once('close', resolve);
  });
  rmSync(exportTmpDir, { recursive: true, force: true });
  if (exitCode !== 0) {
    throw new Error(`Expo production web export failed with exit code ${exitCode}.\n${output}`);
  }
}

if (production) {
  try {
    await runExport();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

const serverArgs = production
  ? [cliPath, 'serve', 'dist', '--port', String(port)]
  : [cliPath, 'start', '--web', '--host', 'localhost', '--port', String(port)];
// The smoke test checks the signed-out flow without contacting Google, so it
// runs with the Google client IDs blanked and expects the "isn't available" note.
// Metro's transform cache does not account for these values, so the test server
// gets its own temporary cache directory. This keeps the dev workflow's cache
// (which holds the real client IDs) separate from the test's blanked IDs.
const testTmpDir = mkdtempSync(path.join(os.tmpdir(), 'little-deen-smoke-'));
const testEnv = {
  ...process.env,
  GOOGLE_WEB_CLIENT_ID: '',
  GOOGLE_IOS_CLIENT_ID: '',
  // Switches on the fake-content test hooks. Only this test server ever sets it.
  EXPO_PUBLIC_ENABLE_TEST_HOOKS: '1',
  EXPO_PUBLIC_QURAN_API_BASE_URL: QURAN_SMOKE_API,
  TMPDIR: testTmpDir,
  // Windows ignores TMPDIR, so set the variables Node reads there as well. Without this the
  // test server would share Metro's cache with a dev server that has real client IDs.
  TEMP: testTmpDir,
  TMP: testTmpDir,
};
const server = spawn(process.execPath, serverArgs, {
  env: { ...testEnv, BROWSER: 'none', CI: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});

server.stdout.setEncoding('utf8').on('data', (chunk) => {
  serverOutput += chunk;
});
server.stderr.setEncoding('utf8').on('data', (chunk) => {
  serverOutput += chunk;
});

let browser;
try {
  await waitForServer(baseUrl, server, () => serverOutput);
  const serverResponse = await fetch(baseUrl);
  const serverHtml = await serverResponse.text();
  if (
    !serverResponse.ok ||
    !serverHtml.toLowerCase().includes('little deen') ||
    serverHtml.includes('Preparing your family')
  ) {
    throw new Error('Expo web server did not render the Little Deen entry screen.');
  }
  browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ['--no-sandbox'],
  });

  await checkFreshInstallRoute(browser, baseUrl);
  await checkSplashTiming(browser, baseUrl, false);
  console.log('PASS splash: finished tree is held for 2 seconds, then routing continues');
  await checkSplashTiming(browser, baseUrl, true);
  console.log('PASS splash (reduced motion): finished tree shown at once, same 2 second hold');
  await checkAuthFitsSmallScreen(browser, baseUrl);
  await checkProtectedDeepLink(browser, baseUrl);
  await checkParentAndChildJourney(browser, baseUrl);
} catch (error) {
  console.error(error);
  if (serverOutput) {
    console.error(`\nExpo ${production ? 'production server' : 'web server'} output:\n${serverOutput}`);
  }
  process.exitCode = 1;
} finally {
  await browser?.close();
  server.kill('SIGTERM');
  await delay(500);
  rmSync(testTmpDir, { recursive: true, force: true });
}
