// Evasion: spoof navigator.deviceMemory.
// sannysoft CHR_MEMORY fails when deviceMemory === 0 on a recent Chrome.
// Headless reports 0, so we report a realistic non-zero value.
module.exports = function (value) {
  try {
    Object.defineProperty(Navigator.prototype, 'deviceMemory', {
      get: () => value,
      configurable: true,
      enumerable: true,
    });
  } catch (e) {}
};
