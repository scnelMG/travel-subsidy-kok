import { Storage } from "@apps-in-toss/web-framework";

export type AppStorage = {
  readonly getItem: (key: string) => Promise<string | null>;
  readonly setItem: (key: string, value: string) => Promise<void>;
  readonly removeItem: (key: string) => Promise<void>;
  readonly clearItems: () => Promise<void>;
};

export type BrowserStorage = {
  readonly getItem: (key: string) => string | null;
  readonly setItem: (key: string, value: string) => void;
  readonly removeItem: (key: string) => void;
  readonly clear: () => void;
};

type PlatformFirstStorageOptions = {
  readonly nativeStorage?: AppStorage;
  readonly browserStorage?: BrowserStorage;
  readonly nativeTimeoutMs?: number;
};

type NativeResult<Result> =
  | { readonly kind: "success"; readonly value: Result }
  | { readonly kind: "failed" };

const DEFAULT_NATIVE_TIMEOUT_MS = 250;

export function createPlatformFirstStorage(
  options: PlatformFirstStorageOptions = {},
): AppStorage {
  const browserStorage = "browserStorage" in options ? options.browserStorage : getBrowserStorage();
  const nativeStorage =
    "nativeStorage" in options
      ? options.nativeStorage
      : Storage;
  const nativeTimeoutMs = options.nativeTimeoutMs ?? DEFAULT_NATIVE_TIMEOUT_MS;

  return {
    async getItem(key) {
      return runNativeFirst(
        nativeStorage,
        browserStorage,
        native => native.getItem(key),
        browser => browser.getItem(key),
        null,
        nativeTimeoutMs,
      );
    },
    async setItem(key, value) {
      await runNativeFirst(
        nativeStorage,
        browserStorage,
        native => native.setItem(key, value),
        browser => browser.setItem(key, value),
        undefined,
        nativeTimeoutMs,
      );
    },
    async removeItem(key) {
      await runNativeFirst(
        nativeStorage,
        browserStorage,
        native => native.removeItem(key),
        browser => browser.removeItem(key),
        undefined,
        nativeTimeoutMs,
      );
    },
    async clearItems() {
      await runNativeFirst(
        nativeStorage,
        browserStorage,
        native => native.clearItems(),
        browser => browser.clear(),
        undefined,
        nativeTimeoutMs,
      );
    },
  };
}

function getBrowserStorage(): BrowserStorage | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

async function runNativeFirst<Result>(
  nativeStorage: AppStorage | undefined,
  browserStorage: BrowserStorage | undefined,
  runNative: (storage: AppStorage) => Promise<Result>,
  runBrowser: (storage: BrowserStorage) => Result,
  fallback: Result,
  nativeTimeoutMs: number,
): Promise<Result> {
  if (nativeStorage !== undefined) {
    const nativeResult = await runWithTimeout(() => runNative(nativeStorage), nativeTimeoutMs);
    if (nativeResult.kind === "success") {
      return nativeResult.value;
    }
  }

  if (browserStorage === undefined) {
    return fallback;
  }

  try {
    return runBrowser(browserStorage);
  } catch {
    return fallback;
  }
}

async function runWithTimeout<Result>(
  operation: () => Promise<Result>,
  timeoutMs: number,
): Promise<NativeResult<Result>> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    const pendingOperation = operation();
    const timeout = new Promise<NativeResult<Result>>(resolve => {
      timeoutId = setTimeout(() => resolve({ kind: "failed" }), timeoutMs);
    });

    return await Promise.race([
      pendingOperation.then(value => ({ kind: "success", value }) satisfies NativeResult<Result>),
      timeout,
    ]);
  } catch {
    return { kind: "failed" };
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}
