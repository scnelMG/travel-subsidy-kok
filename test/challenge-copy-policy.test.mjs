import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

import { resolveOfficialUrlAction } from "../src/platform/externalUrl.ts";

const appShellSource = fs.readFileSync("src/AppShell.tsx", "utf8");
const appScreensSource = fs.readFileSync("src/AppScreens.tsx", "utf8");
const userFacingSource = [appShellSource, appScreensSource].join("\n");
const freshSourceLinks = [
  {
    id: "tour50",
    label: "대한민국 반값여행",
    url: "https://korean.visitkorea.or.kr/dgtourcard/tour50.do",
    lastCheckedAt: "2026-07-11",
  },
];

test("Given the first mobile view When reading challenge copy Then exact purpose and one primary action are present", () => {
  assert.match(appShellSource, /여름 휴가 지원금 여행 코스 추천/);
  assert.match(appShellSource, /내 여행 조건 고르기/);
});

test("Given official application copy When resolving and rendering labels Then it never claims Toss directly applies", () => {
  const action = resolveOfficialUrlAction({
    officialUrl: freshSourceLinks[0].url,
    sourceLinks: freshSourceLinks,
    statusLabel: "신청접수중",
    now: new Date("2026-07-11T00:00:00+09:00"),
  });

  assert.equal(action.kind, "supported");
  assert.equal(action.label, "공식 페이지에서 신청해요");
  assert.doesNotMatch(userFacingSource, /토스(?:에서)?\s*(?:바로\s*)?신청|Toss(?:\s+direct)?\s+apply/i);
});

test("Given challenge policy copy When scanning app copy Then guaranteed-payment phrases are absent", () => {
  const prohibitedPhrases = [
    /무조건/,
    /확정\s*지급/,
    /지급\s*보장/,
    /자동\s*(?:신청|지급)/,
    /현금\s*지급\s*확정/,
  ];

  for (const phrase of prohibitedPhrases) {
    assert.doesNotMatch(userFacingSource, phrase);
  }
});
