import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

import { getApplicationFlow } from "../src/data/applicationFlow.ts";
import { rankRecommendedCourses } from "../src/data/recommendation.ts";
import { createShareCard } from "../src/data/sharePolicy.ts";

const catalog = JSON.parse(fs.readFileSync("src/data/catalog.json", "utf8"));

test("recommendation ranks youth solo walkable courses with readable reasons", () => {
  const ranked = rankRecommendedCourses(catalog, {
    companionType: "solo",
    mobility: "public_transport",
    tasteTagIds: ["quiet-healing", "walkable"],
    stayRequired: false,
  });

  assert.equal(ranked[0].course.id, "gangjin-solo-healing-day");
  assert.ok(ranked[0].score >= 80);
  assert.ok(ranked[0].reasons.some(reason => reason.includes("지원")));
  assert.ok(ranked[0].reasons.some(reason => reason.includes("혼자")));
});

test("recommendation changes when friends want photo courses", () => {
  const ranked = rankRecommendedCourses(catalog, {
    companionType: "friends",
    mobility: "car_recommended",
    tasteTagIds: ["photo-vibe", "summer-water"],
    stayRequired: false,
  });

  assert.ok(["yeonggwang-coast-drive", "wando-port-island"].includes(ranked[0].course.id));
  assert.ok(ranked[0].reasons.some(reason => reason.includes("취향")));
});

test("recommendation excludes closed benefits from availability", () => {
  const closedCatalog = structuredClone(catalog);
  for (const subsidy of closedCatalog.subsidies) {
    subsidy.statusLabel = "마감 또는 대상 아님";
  }

  const ranked = rankRecommendedCourses(closedCatalog, {
    companionType: "solo",
    mobility: "public_transport",
    tasteTagIds: ["quiet-healing"],
    stayRequired: false,
  });

  assert.equal(ranked.length, 0);
});

test("application flow requires checklist before official link", () => {
  const subsidy = catalog.subsidies.find(item => item.id === "half-price-wando");
  assert.ok(subsidy);

  const flow = getApplicationFlow(subsidy);

  assert.equal(flow.mode, "official_link");
  assert.equal(flow.canApplyInToss, false);
  assert.equal(flow.requiresChecklist, true);
  assert.equal(flow.primaryActionLabel, "체크리스트 완료 후 공식 페이지 열기");
});

test("application flow never enables toss apply without partnership", () => {
  const subsidy = {
    ...catalog.subsidies.find(item => item.id === "digital-tourcard"),
    applicationMode: "toss_apply",
    partnershipConfirmed: false,
  };

  const flow = getApplicationFlow(subsidy);

  assert.equal(flow.canApplyInToss, false);
  assert.equal(flow.primaryActionLabel, "신청 전 준비 확인");
});

test("share card opens app route without external install or owned landing", () => {
  const course = catalog.courses.find(item => item.id === "haenam-end-land");
  const region = catalog.regions.find(item => item.id === course.regionId);
  assert.ok(course);
  assert.ok(region);

  const share = createShareCard(course, region);

  assert.equal(share.route, "/saved/haenam-end-land");
  assert.equal(share.requiresExternalInstall, false);
  assert.equal(share.usesOwnedWebLanding, false);
  assert.match(share.title, /숙박|1박 2일|지원금/);
});
