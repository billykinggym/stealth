// Launches headless Chromium with the local stealth evasions, visits
// bot.sannysoft.com, screenshots the result, and prints any failing checks.
//
// Run with playwright resolvable, e.g.:
//   NODE_PATH=/home/jhzx/.nvm/versions/node/v24.16.0/lib/node_modules/@playwright/cli/node_modules \
//   node stealth/run-sannysoft.js
const { chromium } = require('playwright');
const { launchStealthContext } = require('./extra.js');

(async () => {
  const { browser, context } = await launchStealthContext(chromium);
  // Block remote webfonts: sannysoft's fonts never settle headless and stall
  // Playwright's screenshot (it waits on document.fonts.ready). Detection logic
  // does not depend on them.
  await context.route(/\.(woff2?|ttf|otf|eot)(\?|$)/i, (r) => r.abort());

  const page = await context.newPage();

  await page.goto('https://bot.sannysoft.com/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4000); // let the async fingerprint scanner finish

  const results = await page.evaluate(() => {
    const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const out = [];
    document.querySelectorAll('table tr').forEach((tr) => {
      const tds = [...tr.querySelectorAll('td')];
      if (tds.length < 2) return;
      const cell = tds[1];
      const cls = cell.className || '';
      const bg = getComputedStyle(cell).backgroundColor;
      let status = '';
      if (/passed/.test(cls)) status = 'PASS';
      else if (/failed/.test(cls)) status = 'FAIL';
      else if (/^rgb\(244, 81, 89\)/.test(bg)) status = 'FAIL';
      else if (/^rgb\(200, 216, 109\)/.test(bg)) status = 'PASS';
      out.push({ name: norm(tds[0].innerText), val: norm(cell.innerText), status });
    });
    return out;
  });

  const graded = results.filter((r) => r.status);
  const failed = graded.filter((r) => r.status === 'FAIL');
  console.log(JSON.stringify({
    total: graded.length,
    passed: graded.length - failed.length,
    failed,
    all: results,
  }));

  // Screenshot via raw CDP — Playwright's page.screenshot() always awaits
  // document.fonts.ready, which never settles on this page in headless.
  try {
    const fs = require('fs');
    const client = await context.newCDPSession(page);
    const { data } = await client.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
    });
    fs.writeFileSync('sannysoft-stealth.png', Buffer.from(data, 'base64'));
  } catch (e) {
    console.error('screenshot skipped:', e.message.split('\n')[0]);
  }

  await browser.close();
})().catch((e) => {
  console.error('ERROR', e);
  process.exit(1);
});
