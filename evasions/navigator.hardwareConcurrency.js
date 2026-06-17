// Evasion: pin navigator.hardwareConcurrency to a realistic desktop value.
module.exports = function (value) {
  try {
    Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', {
      get: () => value,
      configurable: true,
      enumerable: true,
    });
  } catch (e) {}
};
