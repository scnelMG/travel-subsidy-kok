import assert from "node:assert/strict";
import { test } from "node:test";

import {
  getStepNavigation,
  isAppStep,
  resetWindowScroll,
  resolveBackStep,
} from "../src/platform/navigation.ts";

test("navigation maps each app step to a title and expected back target", () => {
  assert.deepEqual(getStepNavigation("home", []), {
    step: "home",
    title: "여름 여행 지원금",
    canGoBack: false,
    backStep: undefined,
  });

  assert.deepEqual(getStepNavigation("detail", ["home", "results"]), {
    step: "detail",
    title: "코스 상세",
    canGoBack: true,
    backStep: "results",
  });

  assert.deepEqual(getStepNavigation("checklist", ["home", "results", "detail"]), {
    step: "checklist",
    title: "신청 전 체크리스트",
    canGoBack: true,
    backStep: "detail",
  });

  assert.deepEqual(getStepNavigation("saved", ["home", "results", "detail", "checklist"]), {
    step: "saved",
    title: "저장한 코스",
    canGoBack: true,
    backStep: "checklist",
  });
});

test("navigation falls back safely when browser back has no useful history", () => {
  assert.equal(resolveBackStep("home", ["results"]), undefined);
  assert.equal(resolveBackStep("results", []), "home");
  assert.equal(resolveBackStep("detail", []), "results");
  assert.equal(resolveBackStep("checklist", []), "detail");
  assert.equal(resolveBackStep("saved", []), "results");
});

test("navigation guards unsupported step values", () => {
  assert.equal(isAppStep("saved"), true);
  assert.equal(isAppStep("unknown"), false);
  assert.equal(isAppStep(undefined), false);
});

test("navigation resets browser scroll and is safe without a window", () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const calls = [];

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      scrollTo(left, top) {
        calls.push({ left, top });
      },
    },
  });

  try {
    resetWindowScroll();
    assert.deepEqual(calls, [{ left: 0, top: 0 }]);

    delete globalThis.window;
    assert.doesNotThrow(() => resetWindowScroll());
  } finally {
    if (originalWindow === undefined) {
      delete globalThis.window;
    } else {
      Object.defineProperty(globalThis, "window", originalWindow);
    }
  }
});
