"use strict";

importScripts("./20-scoring.js", "./43-target-scan-core.js");

// A worker owns one capture at a time. Pixel buffers are borrowed only
// for the duration of a frame or an independent single-photo analysis.
let session = null;

function readImage({ width, height, buffer }) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 ||
      Object.prototype.toString.call(buffer) !== "[object ArrayBuffer]" ||
      buffer.byteLength !== width*height*4) {
    throw new TypeError("Invalid RGBA frame");
  }
  return { width, height, data:new Uint8Array(buffer) };
}

function activeSession() {
  if (!session) throw new Error("Scan session not initialized");
  return session;
}

self.onmessage = event => {
  const message = event.data || {};
  const { id, cmd, opts, meta } = message;
  try {
    let result;
    switch (cmd) {
      case "init":
        session = TargetScan.createMultiViewSession(opts);
        break;

      case "frame":
        result = activeSession().addFrame(readImage(message),meta);
        break;

      case "finalize":
        result = activeSession().finalize();
        break;

      case "reset":
        activeSession().reset();
        break;

      case "analyze":
        result = TargetScan.analyzeImage(readImage(message),opts);
        break;

      default:
        throw new Error("Unknown scan command");
    }
    if (result === undefined) self.postMessage({ id, ok:true });
    else self.postMessage({ id, ok:true, result });
  } catch (err) {
    self.postMessage({ id, ok:false, error:String(err) });
  }
};
