import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

import {
  createSavedCourseRecord,
  createSavedCourseRepository,
  readSavedCourseIds,
  serializeSavedCourses,
} from "../src/data/savedCourses.ts";
import { createPlatformFirstStorage } from "../src/platform/storage.ts";

const catalog = JSON.parse(fs.readFileSync("src/data/catalog.json", "utf8"));
const storageKey = "travel-subsidy-kok.savedCourses.v2";

test("Given restricted browser storage When App bootstraps Then saved courses start empty before repository hydrate", () => {
  const appSource = fs.readFileSync("src/App.tsx", "utf8");

  assert.equal(appSource.includes("window.localStorage.getItem"), false);
  assert.equal(appSource.includes("readSavedCourseIds"), false);
  assert.match(appSource, /useState<readonly string\[\]>\(\[\]\)/);
});

test("saved course serialization stays as course metadata records", () => {
  const serialized = serializeSavedCourses([
    { courseId: "gangjin-solo-healing-day", savedAt: "2026-07-09T01:50:00.000Z" },
  ]);

  assert.equal(
    serialized,
    '[{"courseId":"gangjin-solo-healing-day","savedAt":"2026-07-09T01:50:00.000Z"}]',
  );
  assert.deepEqual(readSavedCourseIds(serialized, catalog), ["gangjin-solo-healing-day"]);
});

test("platform storage prefers injected native storage and never touches browser fallback", async () => {
  const calls = [];
  const nativeStorage = {
    async getItem(key) {
      calls.push(["native.getItem", key]);
      return "native";
    },
    async setItem(key, value) {
      calls.push(["native.setItem", key, value]);
    },
    async removeItem(key) {
      calls.push(["native.removeItem", key]);
    },
    async clearItems() {
      calls.push(["native.clearItems"]);
    },
  };
  const browserStorage = createMemoryLocalStorage(calls);

  const storage = createPlatformFirstStorage({
    nativeStorage,
    browserStorage,
  });

  assert.equal(await storage.getItem("saved"), "native");
  await storage.setItem("saved", "value");
  await storage.removeItem("saved");

  assert.deepEqual(calls, [
    ["native.getItem", "saved"],
    ["native.setItem", "saved", "value"],
    ["native.removeItem", "saved"],
  ]);
});

test("platform storage uses localStorage-compatible fallback when native storage is unavailable", async () => {
  const calls = [];
  const storage = createPlatformFirstStorage({
    nativeStorage: undefined,
    browserStorage: createMemoryLocalStorage(calls),
  });

  assert.equal(await storage.getItem("saved"), null);
  await storage.setItem("saved", "value");
  assert.equal(await storage.getItem("saved"), "value");
  await storage.removeItem("saved");
  assert.equal(await storage.getItem("saved"), null);

  assert.deepEqual(calls, [
    ["browser.getItem", "saved"],
    ["browser.setItem", "saved", "value"],
    ["browser.getItem", "saved"],
    ["browser.removeItem", "saved"],
    ["browser.getItem", "saved"],
  ]);
});

test("platform storage falls back when native storage does not settle", async () => {
  const calls = [];
  const nativeStorage = {
    getItem() {
      calls.push(["native.getItem"]);
      return new Promise(() => undefined);
    },
    setItem() {
      calls.push(["native.setItem"]);
      return new Promise(() => undefined);
    },
    removeItem() {
      calls.push(["native.removeItem"]);
      return new Promise(() => undefined);
    },
    clearItems() {
      calls.push(["native.clearItems"]);
      return new Promise(() => undefined);
    },
  };
  const storage = createPlatformFirstStorage({
    nativeStorage,
    browserStorage: createMemoryLocalStorage(calls),
    nativeTimeoutMs: 1,
  });

  await storage.setItem("saved", "value");

  assert.equal(await storage.getItem("saved"), "value");
  assert.deepEqual(calls, [
    ["native.setItem"],
    ["browser.setItem", "saved", "value"],
    ["native.getItem"],
    ["browser.getItem", "saved"],
  ]);
});

test("platform storage falls back when native storage method lookup throws", async () => {
  const calls = [];
  const nativeStorage = {
    setItem() {
      throw new Error("native set unavailable");
    },
    removeItem() {
      throw new Error("native remove unavailable");
    },
    clearItems() {
      throw new Error("native clear unavailable");
    },
  };
  Object.defineProperty(nativeStorage, "getItem", {
    get() {
      throw new Error("native get unavailable");
    },
  });
  const storage = createPlatformFirstStorage({
    nativeStorage,
    browserStorage: createMemoryLocalStorage(calls),
  });

  await storage.setItem("saved", "value");

  assert.equal(await storage.getItem("saved"), "value");
  assert.deepEqual(calls, [
    ["browser.setItem", "saved", "value"],
    ["browser.getItem", "saved"],
  ]);
});

test("platform storage falls back when native storage call throws", async () => {
  const calls = [];
  const nativeStorage = {
    getItem() {
      throw new Error("native get unavailable");
    },
    setItem() {
      throw new Error("native set unavailable");
    },
    removeItem() {
      throw new Error("native remove unavailable");
    },
    clearItems() {
      throw new Error("native clear unavailable");
    },
  };
  const storage = createPlatformFirstStorage({
    nativeStorage,
    browserStorage: createMemoryLocalStorage(calls),
  });

  await storage.setItem("saved", "value");

  assert.equal(await storage.getItem("saved"), "value");
  assert.deepEqual(calls, [
    ["browser.setItem", "saved", "value"],
    ["browser.getItem", "saved"],
  ]);
});

test("platform storage uses safe fallback when browser localStorage getter throws", async () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    get() {
      return {
        get localStorage() {
          throw new Error("localStorage unavailable");
        },
      };
    },
  });
  const storage = createPlatformFirstStorage({ nativeStorage: undefined });

  try {
    assert.equal(await storage.getItem("saved"), null);
    await storage.setItem("saved", "value");
    await storage.removeItem("saved");
    await storage.clearItems();
  } finally {
    restoreGlobalWindow(originalWindow);
  }
});

test("platform storage uses safe fallback when browser storage call throws", async () => {
  const browserStorage = {
    getItem() {
      throw new Error("browser get unavailable");
    },
    setItem() {
      throw new Error("browser set unavailable");
    },
    removeItem() {
      throw new Error("browser remove unavailable");
    },
    clear() {
      throw new Error("browser clear unavailable");
    },
  };
  const storage = createPlatformFirstStorage({
    nativeStorage: undefined,
    browserStorage,
  });

  assert.equal(await storage.getItem("saved"), null);
  await storage.setItem("saved", "value");
  await storage.removeItem("saved");
  await storage.clearItems();
});

test("saved course repository lists, saves, revisits, removes, and ignores corrupt storage", async () => {
  const store = new Map([
    [storageKey, "[{\"courseId\":\"missing-course\",\"savedAt\":\"2026-07-09T01:50:00.000Z\"}"],
  ]);
  const repository = createSavedCourseRepository({
    catalog,
    storage: createMapStorage(store),
    storageKey,
    createRecord: courseId => ({
      ...createSavedCourseRecord(courseId),
      savedAt: "2026-07-09T02:00:00.000Z",
    }),
  });

  assert.deepEqual(await repository.list(), []);

  await repository.save("gangjin-solo-healing-day");
  await repository.save("haenam-end-land");

  const saved = await repository.list();
  assert.deepEqual(saved.map(course => course.id), [
    "gangjin-solo-healing-day",
    "haenam-end-land",
  ]);
  assert.equal(await repository.get("haenam-end-land"), saved[1]);

  await repository.remove("gangjin-solo-healing-day");
  assert.deepEqual((await repository.list()).map(course => course.id), ["haenam-end-land"]);

  store.set(storageKey, "{not-json");
  assert.deepEqual(await repository.list(), []);
});

test("saved course repository serializes concurrent save and remove mutations in call order", async () => {
  const store = new Map([
    [
      storageKey,
      serializeSavedCourses([
        { courseId: "gangjin-solo-healing-day", savedAt: "2026-07-09T01:50:00.000Z" },
      ]),
    ],
  ]);
  const repository = createSavedCourseRepository({
    catalog,
    storage: createAsyncMapStorage(store),
    storageKey,
    createRecord: courseId => ({
      ...createSavedCourseRecord(courseId),
      savedAt: "2026-07-09T02:00:00.000Z",
    }),
  });

  await Promise.all([
    repository.save("haenam-end-land"),
    repository.remove("gangjin-solo-healing-day"),
  ]);

  assert.deepEqual((await repository.list()).map(course => course.id), ["haenam-end-land"]);
});

function createMapStorage(store) {
  return {
    async getItem(key) {
      return store.get(key) ?? null;
    },
    async setItem(key, value) {
      store.set(key, value);
    },
    async removeItem(key) {
      store.delete(key);
    },
    async clearItems() {
      store.clear();
    },
  };
}

function createAsyncMapStorage(store) {
  return {
    async getItem(key) {
      await Promise.resolve();
      return store.get(key) ?? null;
    },
    async setItem(key, value) {
      await Promise.resolve();
      store.set(key, value);
    },
    async removeItem(key) {
      await Promise.resolve();
      store.delete(key);
    },
    async clearItems() {
      await Promise.resolve();
      store.clear();
    },
  };
}

function restoreGlobalWindow(originalWindow) {
  if (originalWindow === undefined) {
    delete globalThis.window;
    return;
  }

  Object.defineProperty(globalThis, "window", originalWindow);
}

function createMemoryLocalStorage(calls) {
  const store = new Map();

  return {
    getItem(key) {
      calls.push(["browser.getItem", key]);
      return store.get(key) ?? null;
    },
    setItem(key, value) {
      calls.push(["browser.setItem", key, value]);
      store.set(key, value);
    },
    removeItem(key) {
      calls.push(["browser.removeItem", key]);
      store.delete(key);
    },
    clear() {
      calls.push(["browser.clear"]);
      store.clear();
    },
  };
}
