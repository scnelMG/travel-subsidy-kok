import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";

import { getApplicationFlow } from "../src/data/applicationFlow.ts";
import { rankRecommendedCourses } from "../src/data/recommendation.ts";
import {
  readSavedCourseIds,
  serializeSavedCourses,
} from "../src/data/savedCourses.ts";
import { createShareCard } from "../src/data/sharePolicy.ts";

const catalog = JSON.parse(fs.readFileSync("src/data/catalog.json", "utf8"));

test("v2 recommendation exposes explainable score breakdown", () => {
  const ranked = rankRecommendedCourses(catalog, {
    companionType: "solo",
    mobility: "public_transport",
    tasteTagIds: ["quiet-healing", "walkable"],
    stayRequired: false,
    benefitPreference: "coupon",
    departureAvailability: "this_weekend",
  });

  const first = ranked[0];

  assert.ok(first.scoreBreakdown.length >= 6);
  assert.equal(
    first.scoreBreakdown.reduce((sum, part) => sum + part.score, 0),
    first.score,
  );
  assert.ok(first.scoreBreakdown.some(part => part.label === "지원금 적합도"));
  assert.ok(first.scoreBreakdown.some(part => part.label === "출발 가능성"));
});

test("v2 application flow exposes source context without false Toss apply", () => {
  const subsidy = {
    ...catalog.subsidies.find(item => item.id === "digital-tourcard"),
    applicationMode: "toss_apply",
    partnershipConfirmed: false,
  };

  const flow = getApplicationFlow(subsidy);

  assert.equal(flow.canApplyInToss, false);
  assert.notEqual(flow.primaryActionLabel, "토스에서 신청하기");
  assert.equal(flow.officialLinkLabel, "공식 신청 페이지");
  assert.ok(flow.sourceSummary.includes("마지막 확인"));
});

test("v2 share card includes course context and stays inside miniapp route", () => {
  const course = catalog.courses.find(item => item.id === "gangjin-solo-healing-day");
  const region = catalog.regions.find(item => item.id === course.regionId);
  assert.ok(course);
  assert.ok(region);

  const share = createShareCard(course, region);

  assert.equal(share.requiresExternalInstall, false);
  assert.equal(share.usesOwnedWebLanding, false);
  assert.doesNotMatch(share.route, /^https?:\/\//);
  assert.ok(share.benefitContext.length > 0);
  assert.ok(share.personaHook.length > 0);
});

test("v2 saved course storage ignores invalid ids and stores only course metadata", () => {
  const serialized = serializeSavedCourses([
    { courseId: "gangjin-solo-healing-day", savedAt: "2026-07-09T01:50:00.000Z" },
  ]);

  assert.deepEqual(readSavedCourseIds(serialized, catalog), ["gangjin-solo-healing-day"]);
  assert.deepEqual(readSavedCourseIds("[\"missing-course\"]", catalog), []);
  assert.deepEqual(readSavedCourseIds("{\"residentNumber\":\"secret\"}", catalog), []);
});

test("v2 policy copy avoids guaranteed payment, install prompts, and external share landing", () => {
  const source = readSourceFiles(path.join(process.cwd(), "src")).join("\n");

  assert.doesNotMatch(source, /무조건|확정 지급|현금 지급 확정/);
  assert.doesNotMatch(source, /앱 설치|마켓으로 이동|App Store|Google Play/);
  assert.doesNotMatch(source, /usesOwnedWebLanding:\s*true/);
});

function readSourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return readSourceFiles(fullPath);
    }
    return entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")
      ? [fs.readFileSync(fullPath, "utf8")]
      : [];
  });
}
