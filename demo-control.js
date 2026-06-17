// Demo: drive the page with the full Playwright API under a stealth context.
// Fills the login form, toggles a checkbox, reads values back — proves element
// control (click / fill / read) works exactly like playwright-cli, just in code.
const { chromium } = require('playwright');
const { launchStealthContext } = require('./extra.js');

(async () => {
  const { browser, context } = await launchStealthContext(chromium);
  const page = await context.newPage();

  await page.goto('http://huaying-dev1.aijoy.tech/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  // The page has two login forms (account + phone), so scope to the visible one.
  const userInput = page.locator('input[placeholder="请输入用户名"]:visible');
  const passInput = page.locator('input[placeholder="请输入密码"]:visible');

  // --- fill the form (fill) ---
  await userInput.fill('zxadmin');
  await passInput.fill('zxadmin');

  // --- read values back to prove the fills landed (read) ---
  const user = await userInput.inputValue();
  const pass = await passInput.inputValue();

  // --- click an element: the "记住我" checkbox (click) ---
  const remember = page.locator('.el-checkbox:visible').first();
  let rememberBefore = null, rememberAfter = null;
  if (await remember.count()) {
    rememberBefore = (await remember.getAttribute('class')).includes('is-checked');
    await remember.click();
    rememberAfter = (await remember.getAttribute('class')).includes('is-checked');
  }

  // --- query the page (evaluate) ---
  const buttons = await page.locator('button').allInnerTexts();
  const title = await page.title();

  console.log(JSON.stringify({
    title,
    filledUsername: user,
    filledPassword: pass,
    rememberBefore,
    rememberAfter,
    buttonsOnPage: buttons.map((b) => b.replace(/\s+/g, '')).filter(Boolean),
  }, null, 2));

  // screenshot proof via CDP (avoids the fonts.ready hang)
  try {
    const fs = require('fs');
    const client = await context.newCDPSession(page);
    const { data } = await client.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('demo-control.png', Buffer.from(data, 'base64'));
  } catch (e) {}

  await browser.close();
})().catch((e) => { console.error('ERROR', e); process.exit(1); });
