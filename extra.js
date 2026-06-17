// Minimal, dependency-free "playwright-extra + stealth" replacement.
// Bundles a clean launch config and a set of init-script evasions that make
// headless Chromium pass bot.sannysoft.com. All evasion code lives locally
// under ./evasions so nothing is pulled from npm at runtime.

const path = require('path');

// A clean desktop Chrome UA (no "Headless"). Major version matches the
// installed Chromium engine so navigator.userAgent stays internally consistent.
const CLEAN_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36';

// Ordered list of [evasion module, argument] pairs.
const EVASIONS = [
  ['navigator.webdriver', undefined],
  ['navigator.deviceMemory', 8],
  ['navigator.hardwareConcurrency', 8],
  [
    'webgl.vendor',
    {
      // Real value reported by headless is "Google Inc. (Google)"; keep the
      // vendor, only replace the SwiftShader renderer with a real GPU string.
      vendor: 'Google Inc. (Google)',
      renderer: 'ANGLE (Intel, Intel(R) UHD Graphics 630, OpenGL 4.6)',
    },
  ],
];

// Launch options that opt into the *new* headless Chromium (channel:'chromium'),
// which already exposes window.chrome, plugins, permissions, etc.
const launchOptions = {
  headless: true,
  channel: 'chromium',
  args: [
    '--no-sandbox',
    '--disable-blink-features=AutomationControlled',
    '--disable-dev-shm-usage',
  ],
};

// Context options that fix the userAgent / locale tells in one shot.
const contextOptions = {
  userAgent: CLEAN_UA,
  locale: 'en-US',
  viewport: { width: 1280, height: 800 },
};

// Apply every evasion to a freshly created context (before pages navigate).
async function applyStealth(context) {
  for (const [name, arg] of EVASIONS) {
    const fn = require(path.join(__dirname, 'evasions', name + '.js'));
    await context.addInitScript(fn, arg);
  }
}

// Convenience: launch + new stealth context in one call.
async function launchStealthContext(chromium, overrides = {}) {
  const browser = await chromium.launch({ ...launchOptions, ...(overrides.launch || {}) });
  const context = await browser.newContext({ ...contextOptions, ...(overrides.context || {}) });
  await applyStealth(context);
  return { browser, context };
}

module.exports = {
  CLEAN_UA,
  EVASIONS,
  launchOptions,
  contextOptions,
  applyStealth,
  launchStealthContext,
};
