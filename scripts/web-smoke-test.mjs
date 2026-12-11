import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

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
  } finally {
    await context.close();
  }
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

async function checkParentAndChildJourney(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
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

    await page.getByRole('button', { name: 'Open Ami, age 6 profile' }).click();
    await expectPath(page, '/home');
    await expectText(page, 'Assalamu alaikum, Ami!');
    await page.getByTestId('home-page').waitFor({ state: 'visible' });
    if ((await page.locator('[data-testid^="home-lesson-card-"]').count()) !== 4) {
      throw new Error('Child home: the four existing Phase One garden teasers were not preserved.');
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
    await checkHomeHeaderAndMenu(page, 'Demo account');
    await openProfileMenuItem(page, 'Switch profile');
    await expectPath(page, '/switch-profile');
    if ((await page.getByRole('button', { name: /Edit/ }).count()) !== 0) {
      throw new Error('Child profile switcher: parent edit controls appeared in the child space.');
    }
    await page.getByRole('button', { name: 'Switch to Yusuf, age 9 profile' }).click();
    await expectPath(page, '/home');
    await expectText(page, 'Assalamu alaikum, Yusuf!');
    await openProfileMenuItem(page, 'Switch profile');
    await expectPath(page, '/switch-profile');
    await page.getByRole('button', { name: 'Switch to Ami, age 6 profile' }).click();
    await expectPath(page, '/home');
    await expectText(page, 'Assalamu alaikum, Ami!');
    const storyCard = page.getByTestId('home-lesson-card-stories');
    await storyCard.focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('home-lesson-note-stories').waitFor({ state: 'visible' });
    if ((await storyCard.getAttribute('aria-expanded')) !== 'true') {
      throw new Error('Story Garden preview: keyboard activation did not expose expanded state.');
    }
    await page.keyboard.press('Space');
    await page.getByTestId('home-lesson-note-stories').waitFor({ state: 'detached' });

    await page.getByText('Explore', { exact: true }).click();
    await expectPath(page, '/explore');
    await expectText(page, 'A garden of discoveries');
    if ((await page.getByTestId('explore-category-story-garden').count()) !== 1) {
      throw new Error('Explore route: the planned Story Garden category is missing.');
    }
    const parentInfo = page.getByRole('button', { name: 'Parents manage child profiles' });
    await parentInfo.focus();
    await page.keyboard.press('Space');
    await expectText(page, 'Child profiles use a display name, age, and decorative avatar');
    if ((await parentInfo.getAttribute('aria-expanded')) !== 'true') {
      throw new Error('Explore accordion: keyboard activation did not expose expanded state.');
    }
    await page.keyboard.press('Space');
    await page.getByText('Child profiles use a display name, age, and decorative avatar', {
      exact: false,
    }).waitFor({ state: 'detached' });

    await page.getByText('Home', { exact: true }).click();
    await expectPath(page, '/home');
    await page.reload({ waitUntil: 'load' });
    await expectPath(page, '/home');
    await expectText(page, 'Assalamu alaikum, Ami!');
    console.log('PASS profiles and restoration: multiple profiles, edits, child separation, and reload work');

    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(new URL('/home', baseUrl).toString(), { waitUntil: 'load', timeout: 90_000 });
    await expectPath(page, '/home');
    await page.getByTestId('home-lesson-grid').waitFor({ state: 'visible' });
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
      'home-lesson-grid',
      'home-parent-note',
      'home-lesson-card-stories',
      'home-lesson-card-quran',
    ]) {
      const bounds = await page.getByTestId(testId).boundingBox();
      if (!bounds || bounds.x < -1 || bounds.x + bounds.width > 321) {
        throw new Error(`Home at 320px: ${testId} is outside the viewport.`);
      }
    }
    for (const testId of [
      'home-hero-title',
      'home-hero-body',
      'home-lesson-title-stories',
      'home-lesson-subtitle-stories',
      'home-lesson-title-quran',
      'home-lesson-subtitle-quran',
      'home-parent-title',
      'home-parent-body',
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

    await openProfileMenuItem(page, 'Switch profile');
    await expectPath(page, '/switch-profile');
    await page.getByRole('button', { name: 'End demo child session' }).click();
    await expectPath(page, '/auth');
    await page.getByRole('button', { name: 'Try demo mode' }).click();
    await expectPath(page, '/profiles');
    await page.getByRole('button', { name: 'Edit Yusuf profile' }).click();
    await expectPath(page, /^\/profiles\/.+/);
    await page.getByRole('button', { name: 'Delete profile' }).click();
    await expectText(page, 'Delete Yusuf’s profile?');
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
  const build = spawn(
    process.execPath,
    [cliPath, 'export', '--platform', 'web', '--output-dir', 'dist'],
    {
      env: {
        ...process.env,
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
