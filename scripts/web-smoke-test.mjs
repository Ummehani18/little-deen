import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const routes = [
  { path: '/', content: ['little deen', 'Story Garden'] },
  { path: '/explore', content: ['Explore', 'Expo documentation'] },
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

function isRouteBundleRequest(request) {
  return (
    request.resourceType() === 'script' ||
    /\.(?:bundle|js)(?:$|[?#])/i.test(request.url()) ||
    /\/_expo\/static\//i.test(request.url())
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
      isRouteBundleRequest(request)
    ) {
      problems.push(`route bundle request failed: ${request.url()} (${request.failure()?.errorText})`);
    }
  });
  page.on('response', (response) => {
    const request = response.request();
    if (
      new URL(response.url()).origin === localOrigin &&
      isRouteBundleRequest(request) &&
      response.status() >= 400
    ) {
      problems.push(`route bundle returned HTTP ${response.status()}: ${response.url()}`);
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

const port = Number(process.env.EXPO_SMOKE_PORT) || (await getAvailablePort());
const baseUrl = `http://127.0.0.1:${port}`;
let serverOutput = '';
const server = spawn(
  process.execPath,
  [
    'node_modules/expo/bin/cli',
    'start',
    '--web',
    '--host',
    'localhost',
    '--port',
    String(port),
    '--non-interactive',
  ],
  {
    env: { ...process.env, BROWSER: 'none' },
    stdio: ['ignore', 'pipe', 'pipe'],
  },
);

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
} catch (error) {
  console.error(error);
  if (serverOutput) console.error(`\nExpo output:\n${serverOutput}`);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
