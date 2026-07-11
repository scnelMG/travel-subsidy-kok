import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

const appShellSource = fs.readFileSync("src/AppShell.tsx", "utf8");
const appShellCss = fs.readFileSync("src/styles/app-shell.css", "utf8");

test("Given fixed bottom mobile CTAs When AppShell renders TDS buttons Then every CTA is constrained to the bar width", () => {
  const ctaBarBody = appShellSource.match(/<div className="cta-bar">([\s\S]*?)<\/div>/)?.[1] ?? "";
  const buttonCount = ctaBarBody.match(/<Button\b/g)?.length ?? 0;
  const scopedButtonCount = ctaBarBody.match(/className="app-cta"/g)?.length ?? 0;
  const appCtaRule = appShellCss.match(/\.app-cta\s*{([\s\S]*?)}/)?.[1] ?? "";
  const appCtaOverlayRule = appShellCss.match(/\.app-cta\s*>\s*div:not\(:first-child\)\s*{([\s\S]*?)}/)?.[1] ?? "";

  assert.equal(buttonCount, 3);
  assert.equal(scopedButtonCount, 3);
  assert.match(appCtaRule, /max-width:\s*100%/);
  assert.match(appCtaOverlayRule, /transform:\s*none\s*!important/);
  assert.match(appCtaOverlayRule, /width:\s*100%\s*!important/);
  assert.match(appCtaOverlayRule, /max-width:\s*100%\s*!important/);
});
