import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push('ERR ' + e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('CONSOLE ' + m.text());
});

await page.goto('http://127.0.0.1:8080/index.html');
await page.waitForTimeout(300);
await page.keyboard.down('Space');
await page.waitForTimeout(1000);
await page.keyboard.up('Space');

const start = Date.now();
let flip = 0;
while (Date.now() - start < 62000) {
  const s = await page.evaluate(() => window.__collateral.state());
  if (s.phase === 'play' && s.ball.held) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(140);
    continue;
  }
  const key = flip % 2 ? 'ArrowRight' : 'ArrowLeft';
  await page.keyboard.down(key);
  await page.waitForTimeout(110);
  await page.keyboard.up(key);
  flip++;
  await page.waitForTimeout(130);
}
console.log('pre-redeem', JSON.stringify(await page.evaluate(() => {
  const s = window.__collateral.state();
  return { score: s.scoreCents, active: s.active, obj: s.objects[s.active] };
})));
await page.keyboard.press('a');
await page.waitForTimeout(700);
console.log('post-redeem', JSON.stringify(await page.evaluate(() => {
  const s = window.__collateral.state();
  return { score: s.scoreCents, active: s.active, statuses: s.objects.map((o) => o.status), last: s.lastEvent };
})));
await page.keyboard.press('g');
await page.waitForTimeout(600);
await page.screenshot({ path: 'tools/receipt.png' });
const rec = await page.evaluate(() => window.__collateral.state().receipt);
console.log('receipt', JSON.stringify(rec, null, 1));
console.log('errors', errors);
await browser.close();
