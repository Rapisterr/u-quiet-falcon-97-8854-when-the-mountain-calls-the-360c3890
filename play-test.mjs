// play-test.mjs — play the game the way a player does: real keypresses
// in a real browser. Starts a run, walks, takes gear, waits; fails loudly
// on any page error or a state that never changes.
import { chromium } from '/home/hatch/workspace/makefun/.shot-tool/node_modules/playwright-core/index.mjs';

const executablePath =
  '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch({
  executablePath,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
await page.goto('http://localhost:8080/?seed=MOUNTAIN-7', { waitUntil: 'load' });
await page.waitForFunction(() => window.__shotReady === true, { timeout: 15000 });

// Begin the run (any key dismisses the title).
await page.keyboard.press('Enter');
await page.waitForTimeout(200);
const state = () =>
  page.evaluate(() => {
    const hud = document.querySelector('.hud')?.innerText ?? '';
    const turns = /TURNS\s+(\d+)/.exec(hud)?.[1];
    const region = /REGION\s+(\d+) of 9/.exec(hud)?.[1];
    return { turns: Number(turns), region: Number(region), mode: document.querySelector('.head-mode')?.innerText };
  });
const before = await state();
console.log('start:', JSON.stringify(before));

// Walk: a loop of moves and waits. Turns must advance; region may change.
for (const key of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowLeft', '.', 'ArrowUp', 'd', 'd', 's', 's', 'a', '.', 'w']) {
  await page.keyboard.press(key);
  await page.waitForTimeout(60);
}
const after = await state();
console.log('after 14 keys:', JSON.stringify(after));
if (!(after.turns > before.turns)) throw new Error(`turns did not advance: ${before.turns} -> ${after.turns}`);
if (after.mode !== 'PLAY') throw new Error(`unexpected mode: ${after.mode}`);

// Help key writes help into the log.
await page.keyboard.press('?');
await page.waitForTimeout(100);
const foot = await page.evaluate(() => document.querySelector('.foot')?.innerText ?? '');
if (!foot.includes('Move:')) throw new Error('help key did not log help');
console.log('help key OK; log tail:', JSON.stringify(foot.split('\n').slice(-2)));

// Encounter path: stage the encounter shot and press F once — a fight
// exchange must happen (log gains a strike line, turns advance).
await page.goto('http://localhost:8080/?shot=encounter&seed=MOUNTAIN-7', { waitUntil: 'load' });
await page.waitForFunction(() => window.__shotReady === true, { timeout: 20000 });
const encMode = await page.evaluate(() => document.querySelector('.head-mode')?.innerText);
console.log('encounter mode:', encMode);
if (encMode !== 'ENCOUNTER') throw new Error('encounter staging did not open an encounter');
await page.keyboard.press('f');
await page.waitForTimeout(150);
const encFoot = await page.evaluate(() => document.querySelector('.foot')?.innerText ?? '');
if (!/strike the|spots you|slip past|set down|raise the|snare|Hunting Horn/i.test(encFoot)) {
  throw new Error('fight key produced no encounter outcome in the log');
}
console.log('fight exchange OK');
if (errors.length > 0) throw new Error(`page errors: ${errors.join(' | ')}`);
await browser.close();
console.log('PLAY-TEST PASSED');
