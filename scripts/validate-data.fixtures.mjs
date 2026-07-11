const fixtureHandlers = {
  "invalid-course-ref": catalog => catalog.courses[0].placeIds.push("missing-place"),
  "invalid-social-copy": catalog => { catalog.socialCuration[0].imageUrl = "https://example.com/copied.jpg"; catalog.socialCuration[0].copiedCaption = "copied caption"; },
  "missing-lastCheckedAt": catalog => delete catalog.subsidies[0].lastCheckedAt,
  "missing-sourceLink-lastCheckedAt": catalog => delete catalog.sourceLinks[0].lastCheckedAt,
  "non-https-source-url": catalog => { catalog.sourceLinks[0].url = catalog.sourceLinks[0].url.replace("https://", "http://"); },
  "missing-official-url-source": catalog => { catalog.sourceLinks = catalog.sourceLinks.filter(sourceLink => sourceLink.id !== "tour50"); },
  "unused-sourceLink": catalog => { catalog.sourceLinks.push({ id: "unused-official", label: "Unused official source", url: "https://example.com/unused-official", lastCheckedAt: catalog.generatedAt }); },
  "missing-sourceLink-reference": catalog => catalog.regions[0].sourceLinks.push("missing-source"),
  "unconfirmed-toss-apply": catalog => { catalog.subsidies[0].applicationMode = "toss_apply"; catalog.subsidies[0].partnershipConfirmed = false; },
  "vague-cutoff": catalog => { const subsidy = catalog.subsidies.find(item => item.id === "half-price-wando"); subsidy.applicationTiming = "신청마감 예정"; subsidy.eligibilityRules = ["신청마감 예정으로만 표시됨"]; },
  "misleading-auto-apply-copy": catalog => catalog.subsidies[0].eligibilityRules.push("토스에서 자동 신청됩니다"),
  "stale-source": catalog => { catalog.sourceLinks[0].lastCheckedAt = "2026-06-01"; },
};

export function withFixture(catalog, args) {
  const fixtureIndex = args.indexOf("--fixture");
  if (fixtureIndex === -1) return catalog;
  const cloned = structuredClone(catalog);
  const fixtureHandler = fixtureHandlers[args[fixtureIndex + 1]];
  if (fixtureHandler !== undefined) { fixtureHandler(cloned); return cloned; }
  throw new Error(`Unknown fixture: ${args[fixtureIndex + 1]}`);
}
