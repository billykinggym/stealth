// Evasion: hide navigator.webdriver (it is `true` under automation).
// Injected before any page script runs.
module.exports = function () {
  // Redefine the getter so it reports false, and make it look native.
  try {
    Object.defineProperty(Navigator.prototype, 'webdriver', {
      get: () => false,
      configurable: true,
      enumerable: true,
    });
  } catch (e) {}
  // In case it was set as an own property on the instance.
  try { delete navigator.webdriver; } catch (e) {}
};
