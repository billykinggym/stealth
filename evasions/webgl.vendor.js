// Evasion: spoof the WebGL UNMASKED vendor/renderer.
// Headless uses SwiftShader (software), which sannysoft flags
// (renderer === 'Mesa OffScreen' || contains 'Swift'). Report a real GPU.
module.exports = function (cfg) {
  const VENDOR = cfg.vendor;     // gl.UNMASKED_VENDOR_WEBGL   === 37445
  const RENDERER = cfg.renderer; // gl.UNMASKED_RENDERER_WEBGL === 37446

  const patch = (proto) => {
    if (!proto || !proto.getParameter) return;
    const original = proto.getParameter;
    const override = function (param) {
      if (param === 37445) return VENDOR;
      if (param === 37446) return RENDERER;
      return original.apply(this, arguments);
    };
    // Keep .toString() looking native so the patch is not obvious.
    try {
      Object.defineProperty(override, 'toString', {
        value: original.toString.bind(original),
        configurable: true,
      });
    } catch (e) {}
    proto.getParameter = override;
  };

  patch(window.WebGLRenderingContext && WebGLRenderingContext.prototype);
  patch(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype);
};
