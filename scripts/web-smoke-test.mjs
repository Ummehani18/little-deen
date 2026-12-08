import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const production = process.argv.includes('--production');
const routes = [
  { path: '/', content: ['little deen', 'Story Garden'] },
  { path: '/explore', content: ['Explore', 'Expo documentation'] },
];
const exploreSections = [
  { title: 'File-based routing', content: 'This app has two screens:' },
  { title: 'Android, iOS, and web support', content: 'You can open this project on Android, iOS, and the web.' },
  { title: 'Images', content: 'For static images, you can use the' },
  { title: 'Light and dark mode components', content: 'This template has light and dark mode support.' },
  { title: 'Animations', content: 'This template includes an example of an animated component.' },
];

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

function isHydrationWarning(message) {
  return /hydration|hydrat|did not match|doesn't match|server html|server-rendered html/i.test(
    message,
  );
}

function isLocalAssetRequest(request) {
  return ['font', 'image', 'media', 'script', 'stylesheet'].includes(
    request.resourceType(),
  );
}

async function checkRoute(browser, baseUrl, route) {
  const url = new URL(route.path, baseUrl).toString();
  const serverResponse = await fetch(url);
  if (!serverResponse.ok) {
    throw new Error(`${route.path}: server returned HTTP ${serverResponse.status}`);
  }

  const serverHtml = await serverResponse.text();
  for (const expectedText of route.content) {
    if (!serverHtml.toLowerCase().includes(expectedText.toLowerCase())) {
      throw new Error(`${route.path}: server-rendered HTML is missing "${expectedText}"`);
    }
  }

  const context = await browser.newContext();
  const page = await context.newPage();
  const problems = [];
  const localOrigin = new URL(baseUrl).origin;

  page.on('console', (message) => {
    if (message.type() === 'warning' && isHydrationWarning(message.text())) {
      problems.push(`hydration warning: ${message.text()}`);
    }
    if (message.type() === 'error' && isHydrationWarning(message.text())) {
      problems.push(`hydration error: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => problems.push(`uncaught browser exception: ${error.message}`));
  page.on('requestfailed', (request) => {
    if (
      new URL(request.url()).origin === localOrigin &&
      isLocalAssetRequest(request)
    ) {
      problems.push(`local asset request failed: ${request.url()} (${request.failure()?.errorText})`);
    }
  });
  page.on('response', (response) => {
    const request = response.request();
    if (
      new URL(response.url()).origin === localOrigin &&
      isLocalAssetRequest(request) &&
      response.status() >= 400
    ) {
      problems.push(`local asset returned HTTP ${response.status()}: ${response.url()}`);
    }
  });

  try {
    const response = await page.goto(url, { waitUntil: 'load', timeout: 90_000 });
    if (!response?.ok()) {
      throw new Error(`${route.path}: browser navigation returned HTTP ${response?.status()}`);
    }

    const bodyText = (await page.locator('body').innerText()).toLowerCase();
    for (const expectedText of route.content) {
      if (!bodyText.includes(expectedText.toLowerCase())) {
        problems.push(`${route.path}: hydrated page is missing "${expectedText}"`);
      }
    }

    if (route.path === '/explore') {
      // Expo renders server HTML before the web app is hydrated and interactive.
      await delay(1_000);

      for (const section of exploreSections) {
        const heading = page.getByText(section.title, { exact: true });
        const content = page.getByText(section.content, { exact: false });

        await heading.waitFor({ state: 'visible' });
        if (await content.count() !== 0) {
          throw new Error(`/explore: "${section.title}" content should start hidden`);
        }

        await heading.click();
        await content.waitFor({ state: 'visible' });

        await heading.click();
        await content.waitFor({ state: 'detached' });
      }

      if (problems.length > 0) {
        throw new Error(`/explore failed during section interactions:\n- ${problems.join('\n- ')}`);
      }
    }

    // Let deferred route chunks and post-hydration effects report failures.
    await delay(1_000);
    if (problems.length > 0) {
      throw new Error(`${route.path} failed:\n- ${problems.join('\n- ')}`);
    }

    console.log(`PASS ${route.path}: server HTML and hydrated page contain expected content`);
  } finally {
    await context.close();
  }
}

async function checkHomeAtPhoneWidth(browser, baseUrl) {
  const viewportWidth = 390;
  const context = await browser.newContext({
    viewport: { width: viewportWidth, height: 844 },
  });
  const page = await context.newPage();

  try {
    const response = await page.goto(new URL('/', baseUrl).toString(), {
      waitUntil: 'load',
      timeout: 90_000,
    });
    if (!response?.ok()) {
      throw new Error(`Home phone viewport: browser navigation returned HTTP ${response?.status()}`);
    }

    await page.getByTestId('home-page').waitFor();
    const documentWidth = await page.evaluate(() =>
      Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    );
    if (documentWidth > viewportWidth + 1) {
      throw new Error(
        `Home phone viewport: page has horizontal overflow (${documentWidth}px > ${viewportWidth}px)`,
      );
    }

    async function assertInsideViewport(testId, description) {
      const element = page.getByTestId(testId);
      const bounds = await element.boundingBox();
      if (!bounds) throw new Error(`Home phone viewport: ${description} is not visible`);
      if (bounds.x < -1 || bounds.x + bounds.width > viewportWidth + 1) {
        throw new Error(
          `Home phone viewport: ${description} extends beyond the page width ` +
            `(${bounds.x}px to ${bounds.x + bounds.width}px)`,
        );
      }
    }

    async function assertTextFits(testId, description, parentTestId) {
      const text = page.getByTestId(testId);
      const textBounds = await text.boundingBox();
      const parentBounds = await page.getByTestId(parentTestId).boundingBox();
      const content = await text.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const rects = [...range.getClientRects()].map(({ left, right, top, bottom }) => ({
          left,
          right,
          top,
          bottom,
        }));
        return {
          text: element.textContent?.trim() ?? '',
          clientWidth: element.clientWidth,
          clientHeight: element.clientHeight,
          scrollWidth: element.scrollWidth,
          scrollHeight: element.scrollHeight,
          rects,
        };
      });

      if (!content.text || !textBounds || !parentBounds || content.rects.length === 0) {
        throw new Error(`Home phone viewport: ${description} is missing or has no visible text`);
      }
      if (
        content.scrollWidth > content.clientWidth + 1 ||
        content.scrollHeight > content.clientHeight + 1
      ) {
        throw new Error(`Home phone viewport: ${description} overflows its text box`);
      }
      for (const rect of content.rects) {
        if (
          rect.left < textBounds.x - 4 ||
          rect.right > textBounds.x + textBounds.width + 4 ||
          rect.top < textBounds.y - 2 ||
          rect.bottom > textBounds.y + textBounds.height + 2 ||
          rect.left < parentBounds.x - 1 ||
          rect.right > parentBounds.x + parentBounds.width + 1 ||
          rect.top < parentBounds.y - 1 ||
          rect.bottom > parentBounds.y + parentBounds.height + 1
        ) {
          throw new Error(
            `Home phone viewport: ${description} is clipped by its container ` +
              `(text ${JSON.stringify(textBounds)}, parent ${JSON.stringify(parentBounds)}, ` +
              `range ${JSON.stringify(rect)})`,
          );
        }
      }
    }

    await assertInsideViewport('home-page', 'Home content');
    await assertInsideViewport('home-hero', 'hero');
    await assertInsideViewport('home-lesson-grid', 'lesson cards');
    await assertInsideViewport('home-parent-note', 'parent note');

    const cards = page.locator('[data-testid^="home-lesson-card-"]');
    if ((await cards.count()) !== 4) {
      throw new Error('Home phone viewport: expected all four lesson cards');
    }
    for (const card of await cards.all()) {
      const testId = await card.getAttribute('data-testid');
      await assertInsideViewport(testId, `lesson card ${testId}`);
      const lessonId = testId.replace('home-lesson-card-', '');
      await assertTextFits(`home-lesson-title-${lessonId}`, `${lessonId} title`, testId);
      await assertTextFits(`home-lesson-subtitle-${lessonId}`, `${lessonId} subtitle`, testId);
    }

    await assertTextFits('home-hero-title', 'hero title', 'home-hero');
    await assertTextFits('home-hero-body', 'hero description', 'home-hero');
    await assertTextFits('home-parent-title', 'parent note title', 'home-parent-note');
    await assertTextFits('home-parent-body', 'parent note description', 'home-parent-note');

    console.log(
      `PASS / at ${viewportWidth}px: hero, all lesson cards, and parent note fit without clipping`,
    );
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
  : [
      cliPath,
      'start',
      '--web',
      '--host',
      'localhost',
      '--port',
      String(port),
    ];
const server = spawn(process.execPath, serverArgs, {
  env: { ...process.env, BROWSER: 'none', CI: '1' },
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
  browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ['--no-sandbox'],
  });

  for (const route of routes) {
    await checkRoute(browser, baseUrl, route);
  }
  await checkHomeAtPhoneWidth(browser, baseUrl);
} catch (error) {
  console.error(error);
  if (serverOutput) {
    console.error(`\nExpo ${production ? 'production server' : 'web server'} output:\n${serverOutput}`);
  }
  process.exitCode = 1;
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
