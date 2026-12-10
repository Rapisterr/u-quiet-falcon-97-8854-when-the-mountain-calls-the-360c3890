// take-shots.mjs — take this entry's screenshots: open game/ in headless
// Chrome at 1280x720, wait for the staged scene to paint
// (window.__shotReady), save a JPEG. Usage: node take-shots.mjs <port>
// — reads shots.json from this directory. The server (node serve.ts)
// must already be running on that port.
import { chromium } from '/home/hatch/workspace/makefun/.shot-tool/node_modules/playwright-core/index.mjs';
import { readFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ENTRY = resolve(dirname(fileURLToPath(import.meta.url)));
const port = process.argv[2] ?? '8080';
const shots = JSON.parse(readFileSync(join(ENTRY, 'shots.json'), 'utf8'));
const executablePath =
  '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';

mkdirSync(join(ENTRY, 'screenshots'), { recursive: true });
const browser = await chromium.launch({
  executablePath,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
});
for (const shot of shots) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (message) => {
    if (message.type() === 'error') console.log('CONSOLE ERROR:', message.text());
  });
  page.on('pageerror', (error) => console.log('PAGE ERROR:', String(error)));
  const url = `http://localhost:${port}/${shot.query}`;
  await page.goto(url, { waitUntil: 'load' });
  try {
    await page.waitForFunction(() => window.__shotReady === true, { timeout: 20000 });
  } catch {
    console.log(`${shot.name}: __shotReady never set — saving what is there`);
  }
  await page.waitForTimeout(300);
  const out = join(ENTRY, 'screenshots', shot.name);
  await page.screenshot({ path: out, type: 'jpeg', quality: 82 });
  console.log(`${shot.name}: saved -> ${out}`);
  await page.close();
}
await browser.close();
console.log('done');
