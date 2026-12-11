import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('ERR', e.message));
page.on('console', (m) => {
  if (m.type() === 'error') console.log('CONSOLE', m.text());
});

await page.goto('http://127.0.0.1:8080/index.html');
await page.waitForTimeout(400);
await page.keyboard.down('Space');
await page.waitForTimeout(1000);
await page.keyboard.up('Space');
for (let i = 0; i < 16; i++) {
  await page.waitForTimeout(400);
  console.log(
    i,
    await page.evaluate(() => {
      const s = window.__collateral.state();
      return [
        s.phase,
        s.ball.x.toFixed(1),
        s.ball.y.toFixed(1),
        s.ball.speed.toFixed(0),
        s.ball.held,
        s.ball.inPlay,
        s.scoreCents,
        s.active,
      ];
    }),
  );
}
await page.screenshot({ path: 'tools/smoke-play.png' });
await browser.close();
