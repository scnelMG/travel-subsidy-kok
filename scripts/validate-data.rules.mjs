const allowedPaymentMethods = new Set(["cash", "local_voucher", "coupon", "point", "onsite_discount"]);
const allowedApplicationModes = new Set(["toss_apply", "toss_prepare", "official_link", "info_only"]);
const allowedStatuses = new Set(["\uc2e0\uccad\uc811\uc218\uc911", "\uc870\uac74 \ud655\uc778 \ud544\uc694"]);
const allowedStaleBehaviors = new Set(["downgrade_after_7_days", "exclude_after_14_days", "info_only_allowed"]);
const requiredSubsidyFields = ["id", "name", "type", "benefitAmountText", "paymentMethod", "eligibilityRules", "applicationTiming", "proofRequired", "officialUrl", "lastCheckedAt", "statusLabel", "sourceOwner", "staleBehavior", "applicationMode"];
const requiredSourceLinkFields = ["id", "label", "url", "lastCheckedAt"];
const allowedSocialFields = new Set(["sourceUrl", "creatorHandle", "observedTags", "vibeTags", "copyrightNote", "usedAs"]);
const misleadingApplicationPatterns = [/\uc790\ub3d9\s*\uc2e0\uccad/, /\uc790\ub3d9\uc73c\ub85c\s*\uc2e0\uccad/, /\ud1a0\uc2a4\uc5d0\uc11c\s*(?:\ubc14\ub85c\s*)?\uc2e0\uccad/];

function assert(condition, message) { if (!condition) throw new Error(message); }
function parseDate(value, fieldName) { assert(typeof value === "string" && value.length > 0, `${fieldName} is required`); const time = Date.parse(`${value}T00:00:00+09:00`); assert(Number.isFinite(time), `${fieldName} must be a date string`); return time; }
function daysBetween(startTime, endTime) { return Math.floor((endTime - startTime) / 86_400_000); }

export function validateSourceLinks(catalog) {
  assert(Array.isArray(catalog.sourceLinks), "sourceLinks must be an array");
  const sourceLinkIds = new Set(); const sourceLinkIdsByUrl = new Map(); const referencedSourceLinkIds = new Set();
  for (const sourceLink of catalog.sourceLinks) {
    for (const field of requiredSourceLinkFields) assert(field in sourceLink, `source link ${sourceLink.id ?? "(unknown)"} ${field} is required`);
    assert(!sourceLinkIds.has(sourceLink.id), `source link ${sourceLink.id} is duplicated`); assert(!sourceLinkIdsByUrl.has(sourceLink.url), `source link ${sourceLink.id} url is duplicated`);
    sourceLinkIds.add(sourceLink.id); sourceLinkIdsByUrl.set(sourceLink.url, sourceLink.id); assert(/^https:\/\//.test(sourceLink.url), `source link ${sourceLink.id} url must be https`); parseDate(sourceLink.lastCheckedAt, `source link ${sourceLink.id} lastCheckedAt`);
  }
  for (const subsidy of catalog.subsidies) { const sourceLinkId = sourceLinkIdsByUrl.get(subsidy.officialUrl); assert(sourceLinkId !== undefined, `${subsidy.id} officialUrl must be listed in sourceLinks`); referencedSourceLinkIds.add(sourceLinkId); }
  for (const collection of [catalog.regions, catalog.places, catalog.courses]) for (const item of collection) { assert(Array.isArray(item.sourceLinks) && item.sourceLinks.length > 0, `${item.id} needs sourceLinks`); for (const sourceLinkId of item.sourceLinks) { assert(sourceLinkIds.has(sourceLinkId), `${item.id} references missing sourceLink ${sourceLinkId}`); referencedSourceLinkIds.add(sourceLinkId); } }
  for (const sourceLinkId of sourceLinkIds) assert(referencedSourceLinkIds.has(sourceLinkId), `source link ${sourceLinkId} must be used by an officialUrl or sourceLinks reference`);
}

export function validateSubsidyPolicyCopy(subsidy) {
  const policyText = [subsidy.name, subsidy.benefitAmountText, subsidy.applicationTiming, ...subsidy.eligibilityRules].join(" ");
  for (const pattern of misleadingApplicationPatterns) assert(!pattern.test(policyText), `${subsidy.id} cannot claim automatic application`);
  if (subsidy.statusLabel === "\uc870\uac74 \ud655\uc778 \ud544\uc694" && /\ub9c8\uac10/.test(policyText)) assert(/\d{4}\s*\ub144\s*\d{1,2}\s*\uc6d4\s*\d{1,2}\s*\uc77c/.test(policyText) || /\uacf5\uc2dd.*\ud655\uc778/.test(policyText), `${subsidy.id} cutoff wording needs a concrete date or official recheck`);
}

export function validateSubsidies(catalog) {
  assert(Array.isArray(catalog.subsidies), "subsidies must be an array"); assert(catalog.subsidies.length >= 6, "at least six subsidy records are required");
  for (const subsidy of catalog.subsidies) {
    for (const field of requiredSubsidyFields) assert(field in subsidy, `subsidy ${subsidy.id ?? "(unknown)"} missing ${field}`);
    assert(allowedPaymentMethods.has(subsidy.paymentMethod), `${subsidy.id} has invalid paymentMethod`); assert(allowedApplicationModes.has(subsidy.applicationMode), `${subsidy.id} has invalid applicationMode`); assert(allowedStatuses.has(subsidy.statusLabel), `${subsidy.id} has invalid statusLabel`); assert(allowedStaleBehaviors.has(subsidy.staleBehavior), `${subsidy.id} has invalid staleBehavior`); assert(Array.isArray(subsidy.eligibilityRules) && subsidy.eligibilityRules.length > 0, `${subsidy.id} needs eligibilityRules`); assert(/^https:\/\//.test(subsidy.officialUrl), `${subsidy.id} officialUrl must be https`); parseDate(subsidy.lastCheckedAt, `${subsidy.id}.lastCheckedAt`); assert(subsidy.applicationMode !== "toss_apply" || subsidy.partnershipConfirmed === true, `${subsidy.id} cannot use toss_apply without partnershipConfirmed`); validateSubsidyPolicyCopy(subsidy);
  }
}

export function validateCourses(catalog, minimum) {
  assert(Array.isArray(catalog.courses), "courses must be an array"); assert(catalog.courses.length >= minimum, `at least ${minimum} courses are required`);
  const regionIds = new Set(catalog.regions.map(region => region.id)); const placeIds = new Set(catalog.places.map(place => place.id)); const subsidyIds = new Set(catalog.subsidies.map(subsidy => subsidy.id)); const tasteTagIds = new Set(catalog.tasteTags.map(tag => tag.id));
  for (const course of catalog.courses) { assert(regionIds.has(course.regionId), `${course.id} references missing regionId ${course.regionId}`); assert(Array.isArray(course.placeIds) && course.placeIds.length > 0, `${course.id} needs placeIds`); assert(Array.isArray(course.subsidyIds) && course.subsidyIds.length > 0, `${course.id} needs subsidyIds`); assert(Array.isArray(course.tasteTagIds) && course.tasteTagIds.length > 0, `${course.id} needs tasteTagIds`); for (const placeId of course.placeIds) assert(placeIds.has(placeId), `${course.id} references missing placeId ${placeId}`); for (const subsidyId of course.subsidyIds) assert(subsidyIds.has(subsidyId), `${course.id} references missing subsidyId ${subsidyId}`); for (const tasteTagId of course.tasteTagIds) assert(tasteTagIds.has(tasteTagId), `${course.id} references missing tasteTagId ${tasteTagId}`); }
}

export function validateSocialCuration(catalog, forbidden) {
  for (const item of catalog.socialCuration) { for (const field of Object.keys(item)) assert(allowedSocialFields.has(field), `social curation has forbidden field ${field}`); for (const field of forbidden) assert(!(field in item), `social curation includes forbidden field ${field}`); assert(/^https:\/\//.test(item.sourceUrl), `${item.creatorHandle} sourceUrl must be https`); assert(item.copyrightNote.includes("\uc800\uc7a5\ud558\uc9c0 \uc54a\uace0"), `${item.creatorHandle} needs copyright note`); }
}

export function validateFreshness(catalog, maxAgeDays, allowStaleInfoOnly) {
  const today = Date.parse(`${catalog.generatedAt}T00:00:00+09:00`); assert(Number.isFinite(today), "generatedAt must be valid");
  for (const subsidy of catalog.subsidies) { if (allowStaleInfoOnly && subsidy.applicationMode === "info_only") continue; const checkedAt = parseDate(subsidy.lastCheckedAt, `${subsidy.id}.lastCheckedAt`); assert(daysBetween(checkedAt, today) <= maxAgeDays, `${subsidy.id} lastCheckedAt is older than ${maxAgeDays} days`); }
  for (const sourceLink of catalog.sourceLinks) { const checkedAt = parseDate(sourceLink.lastCheckedAt, `source link ${sourceLink.id} lastCheckedAt`); assert(daysBetween(checkedAt, today) <= maxAgeDays, `source link ${sourceLink.id} lastCheckedAt is older than ${maxAgeDays} days`); }
}
