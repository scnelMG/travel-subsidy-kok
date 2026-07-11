import assert from "node:assert/strict";
import { test } from "node:test";

import {
  openOfficialUrl,
  resolveOfficialUrlAction,
} from "../src/platform/externalUrl.ts";

const freshSourceLinks = [
  {
    id: "tour50",
    label: "대한민국 반값여행",
    url: "https://korean.visitkorea.or.kr/dgtourcard/tour50.do",
    lastCheckedAt: "2026-07-08",
  },
];

test("Given a fresh eligible official HTTPS URL in sourceLinks When resolving official action Then it exposes 신청 CTA", () => {
  const action = resolveOfficialUrlAction({
    officialUrl: "https://korean.visitkorea.or.kr/dgtourcard/tour50.do",
    sourceLinks: freshSourceLinks,
    statusLabel: "신청접수중",
    now: new Date("2026-07-11T00:00:00+09:00"),
  });

  assert.deepEqual(action, {
    kind: "supported",
    label: "공식 페이지에서 신청해요",
    url: "https://korean.visitkorea.or.kr/dgtourcard/tour50.do",
  });
});

test("Given invalid or untrusted official URLs When resolving official action Then it withholds 신청 CTA", () => {
  const untrusted = resolveOfficialUrlAction({
    officialUrl: "https://example.com/apply",
    sourceLinks: freshSourceLinks,
    statusLabel: "신청접수중",
    now: new Date("2026-07-11T00:00:00+09:00"),
  });
  const nonHttps = resolveOfficialUrlAction({
    officialUrl: "http://korean.visitkorea.or.kr/dgtourcard/tour50.do",
    sourceLinks: freshSourceLinks,
    statusLabel: "신청접수중",
    now: new Date("2026-07-11T00:00:00+09:00"),
  });
  const stale = resolveOfficialUrlAction({
    officialUrl: "https://korean.visitkorea.or.kr/dgtourcard/tour50.do",
    sourceLinks: [{ ...freshSourceLinks[0], lastCheckedAt: "2026-07-01" }],
    statusLabel: "신청접수중",
    now: new Date("2026-07-11T00:00:00+09:00"),
  });
  const ineligible = resolveOfficialUrlAction({
    officialUrl: "https://korean.visitkorea.or.kr/dgtourcard/tour50.do",
    sourceLinks: freshSourceLinks,
    statusLabel: "조건 확인 필요",
    now: new Date("2026-07-11T00:00:00+09:00"),
  });

  assert.equal(untrusted.kind, "unavailable");
  assert.equal(nonHttps.kind, "unavailable");
  assert.equal(stale.kind, "unavailable");
  assert.equal(ineligible.kind, "unavailable");
  assert.equal(untrusted.label, "공식 안내를 먼저 확인해요");
  assert.match(untrusted.message, /공식 출처/);
});

test("Given native openURL succeeds When opening official URL Then browser fallback is not used", async () => {
  const calls = [];

  const result = await openOfficialUrl("https://korean.visitkorea.or.kr/dgtourcard/tour50.do", {
    openURL: async url => {
      calls.push(["openURL", url]);
    },
    browserWindow: {
      open: url => {
        calls.push(["window.open", url]);
        return {};
      },
    },
  });

  assert.deepEqual(result, { kind: "opened", channel: "toss" });
  assert.deepEqual(calls, [
    ["openURL", "https://korean.visitkorea.or.kr/dgtourcard/tour50.do"],
  ]);
});

test("Given native openURL rejects When browser opens popup Then it reports browser fallback success", async () => {
  const calls = [];

  const result = await openOfficialUrl("https://korean.visitkorea.or.kr/dgtourcard/tour50.do", {
    openURL: async url => {
      calls.push(["openURL", url]);
      throw new Error("native rejected");
    },
    browserWindow: {
      open: (url, target, features) => {
        calls.push(["window.open", url, target, features]);
        return {};
      },
    },
  });

  assert.deepEqual(result, { kind: "opened", channel: "browser" });
  assert.deepEqual(calls, [
    ["openURL", "https://korean.visitkorea.or.kr/dgtourcard/tour50.do"],
    [
      "window.open",
      "https://korean.visitkorea.or.kr/dgtourcard/tour50.do",
      "_blank",
      "noopener,noreferrer",
    ],
  ]);
});

test("Given native and browser opening fail When opening official URL Then it returns helpful Korean failure", async () => {
  const result = await openOfficialUrl("https://korean.visitkorea.or.kr/dgtourcard/tour50.do", {
    openURL: async () => {
      throw new Error("native rejected");
    },
    browserWindow: {
      open: () => null,
    },
  });

  assert.equal(result.kind, "failed");
  assert.equal(result.reason, "popup_blocked");
  assert.match(result.message, /공식 페이지를 열지 못했어요/);
});
