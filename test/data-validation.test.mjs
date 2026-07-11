import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { test } from "node:test";

import { getSubsidyEligibilityDisplay } from "../src/data/subsidyEligibility.ts";

const catalog = JSON.parse(fs.readFileSync("src/data/catalog.json", "utf8"));

function runValidate(args) {
  return execFileSync(process.execPath, ["scripts/validate-data.mjs", ...args], {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function runValidateExpectFailure(args) {
  assert.throws(() => runValidate(args));
}

function runValidateFailure(args) {
  try {
    runValidate(args);
  } catch (error) {
    assert.ok(error instanceof Error);
    return `${error.stdout ?? ""}${error.stderr ?? ""}`;
  }
  assert.fail("expected validation to fail");
}

test("subsidy schema and freshness pass", () => {
  const output = runValidate(["--subsidies", "--freshness", "--max-age-days", "7"]);
  assert.match(output, /data validation ok/);
});

test("courses have valid references and minimum seed count", () => {
  const output = runValidate(["--courses", "--min-courses", "12"]);
  assert.match(output, /data validation ok/);
});

test("invalid course references fail validation", () => {
  runValidateExpectFailure(["--courses", "--fixture", "invalid-course-ref"]);
});

test("social curation forbids copied media fields", () => {
  const output = runValidate([
    "--social-curation",
    "--forbid",
    "imageUrl,copiedCaption,mediaCopy",
  ]);
  assert.match(output, /data validation ok/);
  runValidateExpectFailure([
    "--social-curation",
    "--forbid",
    "imageUrl,copiedCaption,mediaCopy",
    "--fixture",
    "invalid-social-copy",
  ]);
});

test("missing lastCheckedAt fails required freshness validation", () => {
  runValidateExpectFailure([
    "--subsidies",
    "--freshness",
    "--max-age-days",
    "7",
    "--fixture",
    "missing-lastCheckedAt",
  ]);
});

test("source links require official https URLs and freshness metadata", () => {
  const output = runValidateFailure([
    "--source-links",
    "--fixture",
    "missing-sourceLink-lastCheckedAt",
  ]);
  assert.match(output, /source link tour50 lastCheckedAt is required/);
});

test("stale source link dates fail freshness validation", () => {
  const output = runValidateFailure([
    "--freshness",
    "--max-age-days",
    "7",
    "--fixture",
    "stale-source",
  ]);
  assert.match(output, /source link tour50 lastCheckedAt is older than 7 days/);
});

test("source link URLs must use https", () => {
  const output = runValidateFailure([
    "--source-links",
    "--fixture",
    "non-https-source-url",
  ]);
  assert.match(output, /source link tour50 url must be https/);
});

test("subsidy official URLs must be covered by sourceLinks", () => {
  const output = runValidateFailure([
    "--source-links",
    "--fixture",
    "missing-official-url-source",
  ]);
  assert.match(output, /half-price-gangjin officialUrl must be listed in sourceLinks/);
});

test("source links must be used by official URLs or source references", () => {
  const output = runValidateFailure([
    "--source-links",
    "--fixture",
    "unused-sourceLink",
  ]);
  assert.match(output, /source link unused-official must be used by an officialUrl or sourceLinks reference/);
});

test("source link references must point to existing sourceLinks", () => {
  const output = runValidateFailure([
    "--source-links",
    "--fixture",
    "missing-sourceLink-reference",
  ]);
  assert.match(output, /gangjin references missing sourceLink missing-source/);
});

test("unconfirmed Toss direct application claims fail validation", () => {
  const output = runValidateFailure([
    "--subsidies",
    "--fixture",
    "unconfirmed-toss-apply",
  ]);
  assert.match(output, /cannot use toss_apply without partnershipConfirmed/);
});

test("support cutoff wording requires a concrete date or official recheck", () => {
  const output = runValidateFailure([
    "--subsidies",
    "--fixture",
    "vague-cutoff",
  ]);
  assert.match(output, /cutoff wording needs a concrete date or official recheck/);
});

test("catalog copy cannot claim unofficial automatic application", () => {
  const output = runValidateFailure([
    "--subsidies",
    "--fixture",
    "misleading-auto-apply-copy",
  ]);
  assert.match(output, /cannot claim automatic application/);
});

test("subsidy eligibility marks uncertain official-link benefits", () => {
  const subsidy = catalog.subsidies.find(item => item.id === "half-price-wando");
  assert.ok(subsidy);

  const display = getSubsidyEligibilityDisplay(subsidy);

  assert.equal(display.statusLabel, "조건 확인 필요");
  assert.equal(display.canApplyInToss, false);
  assert.equal(display.nextActionLabel, "공식 페이지에서 조건 확인");
  assert.match(display.reason, /신청마감|재확인|조건/);
});
