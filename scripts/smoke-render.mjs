import fs from "node:fs/promises";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";

const bundledNodeModules =
  "C:\\Users\\SSAFY\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\node\\node_modules";
const requireBundled = createRequire(
  path.join(
    bundledNodeModules,
    ".pnpm",
    "playwright-core@1.61.1",
    "node_modules",
    "playwright-core",
    "package.json",
  ),
);
const { chromium } = requireBundled("playwright-core");

const args = process.argv.slice(2);
const root = process.cwd();
const webRoot = await resolveWebRoot(root);
const evidenceRoot = path.resolve(root, "..", ".omo", "evidence");
const singleScreenshotPath = path.join(
  evidenceRoot,
  "v3-task-0-subsidy-flow.png",
);
const allScreens = args.includes("--all-screens");
const viewports = parseViewports(getOptionValue("--viewports", "390x844"));

const contentTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".png", "image/png"],
]);

const server = http.createServer(async (request, response) => {
  const requestPath = request.url === "/" ? "/index.html" : request.url ?? "/index.html";
  const filePath = path.join(webRoot, decodeURIComponent(requestPath.split("?")[0]));

  if (!filePath.startsWith(webRoot)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  try {
    const body = await fs.readFile(filePath);
    response.writeHead(200, {
      "content-type": contentTypes.get(path.extname(filePath)) ?? "application/octet-stream",
    });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end("Not found");
  }
});

await new Promise(resolve => {
  server.listen(0, "127.0.0.1", resolve);
});

const browser = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
});

try {
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Smoke server failed to bind");
  }

  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport });
    await page.goto(`http://127.0.0.1:${address.port}/`);
    await page.waitForLoadState("networkidle");
    await resetSmokeState(page);

    if (allScreens) {
      await captureAllScreens(page, viewport);
    } else {
      await drivePrimaryFlow(page);
      await fs.mkdir(path.dirname(singleScreenshotPath), { recursive: true });
      await page.screenshot({ path: singleScreenshotPath, fullPage: true });
      await assertVisibleText(page);
    }
    await page.close();
  }
} finally {
  await browser.close();
  await new Promise((resolve, reject) => {
    server.close(error => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

const summaryPath = path.join(evidenceRoot, "v3-task-0-smoke-render-summary.txt");
await fs.writeFile(
  summaryPath,
  `render smoke ok: ${viewports.map(viewport => `${viewport.width}x${viewport.height}`).join(", ")}\nserved: ${path.relative(root, webRoot)}\ncleanup: browser closed; smoke server closed\n`,
);

console.log(`render smoke ok: ${summaryPath}`);

async function drivePrimaryFlow(page) {
  await page.getByText("내 지원금 여행지 찾기").click();
  await page.getByText("추천 결과 보기").click();
  await page.getByText("코스 상세 보기").first().click();
  await page.getByText("코스 저장").click();
  await page.getByText("신청 전 체크하기").click();
  await page.getByText("체크리스트 완료 후 공식 페이지 열기").click();
}

async function captureAllScreens(page, viewport) {
  const dir = path.join(evidenceRoot, "v3-task-0-mobile-qa", `${viewport.width}x${viewport.height}`);
  await fs.mkdir(dir, { recursive: true });

  await page.screenshot({ path: path.join(dir, "01-home.png"), fullPage: true });
  await page.getByText("내 지원금 여행지 찾기").click();
  await page.screenshot({ path: path.join(dir, "02-input.png"), fullPage: true });
  await page.getByText("추천 결과 보기").click();
  await page.screenshot({ path: path.join(dir, "03-results.png"), fullPage: true });
  const resultsText = await page.locator("body").innerText();
  if (!resultsText.includes("지원금 적합도")) {
    throw new Error("Missing score breakdown on results screen");
  }
  await page.getByText("코스 상세 보기").first().click();
  await page.screenshot({ path: path.join(dir, "04-detail.png"), fullPage: true });
  await page.getByText("코스 저장").click();
  await page.getByText("신청 전 체크하기").click();
  await page.screenshot({ path: path.join(dir, "05-checklist.png"), fullPage: true });
  await page.getByText("체크리스트 완료 후 공식 페이지 열기").click();
  await page.screenshot({ path: path.join(dir, "06-saved-share.png"), fullPage: true });
  await assertVisibleText(page);
  await page.reload();
  await page.waitForLoadState("networkidle");
  const savedText = await page.locator("body").innerText();
  if (!savedText.includes("1개 저장")) {
    throw new Error("Saved count did not persist after reload");
  }
}

async function resetSmokeState(page) {
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await page.waitForLoadState("networkidle");
}

async function assertVisibleText(page) {
  const text = await page.locator("body").innerText();
  const checks = [
    "지원금 받을 수 있는 여름 여행지 찾기",
    "저장함과 공유 카드",
    "공유 준비",
    "지원금 코스",
    "지원금은 자동 지급 대상이 아니며",
  ];
  const missing = checks.filter(item => !text.includes(item));

  if (missing.length > 0) {
    throw new Error(`Missing visible text: ${missing.join(", ")}`);
  }
}

function getOptionValue(name, fallback) {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1];
}

async function resolveWebRoot(projectRoot) {
  const candidates = [
    path.join(projectRoot, "dist"),
    path.join(projectRoot, "dist", "web"),
  ];

  for (const candidate of candidates) {
    try {
      await fs.access(path.join(candidate, "index.html"));
      return candidate;
    } catch {
      // Try the next build output layout.
    }
  }

  throw new Error("Missing built index.html in dist or dist/web. Run a production build first.");
}

function parseViewports(value) {
  return value.split(",").map(item => {
    const [width, height] = item.split("x").map(Number);
    if (!Number.isFinite(width) || !Number.isFinite(height)) {
      throw new Error(`Invalid viewport: ${item}`);
    }
    return { width, height };
  });
}
