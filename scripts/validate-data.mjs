import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import { withFixture } from "./validate-data.fixtures.mjs";
import {
  validateCourses,
  validateFreshness,
  validateSocialCuration,
  validateSourceLinks,
  validateSubsidies,
} from "./validate-data.rules.mjs";

const root = process.cwd();
const catalogPath = path.join(root, "src", "data", "catalog.json");
const args = process.argv.slice(2);

function readCatalog() {
  return JSON.parse(fs.readFileSync(catalogPath, "utf8"));
}

function getOptionValue(name, fallback) {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1];
}

function hasFlag(name) {
  return args.includes(name);
}

function main() {
  const catalog = withFixture(readCatalog(), args);
  const options = {
    allowStaleInfoOnly: hasFlag("--allow-stale-info-only"),
    forbiddenSocialFields: getOptionValue("--forbid", "").split(",").map(value => value.trim()).filter(Boolean),
    maxAgeDays: Number.parseInt(getOptionValue("--max-age-days", "7"), 10),
    minimumCourses: Number.parseInt(getOptionValue("--min-courses", "12"), 10),
  };

  if (hasFlag("--subsidies") || hasFlag("--require-last-checked") || args.length === 0) validateSubsidies(catalog);
  if (hasFlag("--source-links") || hasFlag("--freshness") || args.length === 0) validateSourceLinks(catalog);
  if (hasFlag("--courses") || args.length === 0) validateCourses(catalog, options.minimumCourses);
  if (hasFlag("--social-curation") || args.length === 0) validateSocialCuration(catalog, options.forbiddenSocialFields);
  if (hasFlag("--freshness") || hasFlag("--require-last-checked")) validateFreshness(catalog, options.maxAgeDays, options.allowStaleInfoOnly);
  console.log("data validation ok");
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
