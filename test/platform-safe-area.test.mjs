import assert from "node:assert/strict";
import { test } from "node:test";

import { installSafeAreaInsetsConstantHandler } from "../src/platform/safeArea.ts";

test("Given local Chromium lacks the Toss safe-area constant When installing platform fallbacks Then getSafeAreaInsets returns zero insets", () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {},
  });

  try {
    installSafeAreaInsetsConstantHandler();

    assert.deepEqual(globalThis.window.__CONSTANT_HANDLER_MAP.getSafeAreaInsets(), {
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
    });
  } finally {
    restoreGlobalWindow(originalWindow);
  }
});

test("Given native Toss already provides safe-area constants When installing platform fallbacks Then the native handler is preserved", () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const nativeHandler = () => ({ top: 12, bottom: 34, left: 0, right: 0 });

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      __CONSTANT_HANDLER_MAP: {
        getSafeAreaInsets: nativeHandler,
      },
    },
  });

  try {
    installSafeAreaInsetsConstantHandler();

    assert.equal(globalThis.window.__CONSTANT_HANDLER_MAP.getSafeAreaInsets, nativeHandler);
  } finally {
    restoreGlobalWindow(originalWindow);
  }
});

function restoreGlobalWindow(originalWindow) {
  if (originalWindow === undefined) {
    delete globalThis.window;
    return;
  }

  Object.defineProperty(globalThis, "window", originalWindow);
}
