import type { CSSProperties } from "react";

type SafeAreaInsets = {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
};

type ConstantHandlerMap = {
  getSafeAreaInsets?: () => SafeAreaInsets;
};

export type SafeAreaStyle = CSSProperties & {
  readonly "--app-safe-area-top": string;
  readonly "--app-safe-area-bottom": string;
  readonly "--app-cta-bottom-reserve": string;
};

declare global {
  interface Window {
    __CONSTANT_HANDLER_MAP?: ConstantHandlerMap;
  }
}

export function installSafeAreaInsetsConstantHandler(): void {
  if (typeof window === "undefined") {
    return;
  }

  const constantHandlers = window.__CONSTANT_HANDLER_MAP ?? {};
  if (constantHandlers.getSafeAreaInsets === undefined) {
    constantHandlers.getSafeAreaInsets = () => ({
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
    });
  }
  window.__CONSTANT_HANDLER_MAP = constantHandlers;
}

export function getSafeAreaStyle(): SafeAreaStyle {
  return {
    "--app-safe-area-top": "env(safe-area-inset-top, 0px)",
    "--app-safe-area-bottom": "env(safe-area-inset-bottom, 0px)",
    "--app-cta-bottom-reserve": "calc(88px + var(--app-safe-area-bottom))",
  };
}
