import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const siteRoot = path.join(projectRoot, "docs");
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8"
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
    const filePath = path.resolve(siteRoot, relativePath);
    if (filePath !== siteRoot && !filePath.startsWith(siteRoot + path.sep)) {
      response.writeHead(403).end("Forbidden");
      return;
    }
    const body = await readFile(filePath);
    response.writeHead(200, { "content-type": mimeTypes[path.extname(filePath)] || "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404).end("Not found");
  }
});

let browser;
try {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(4173, "127.0.0.1", resolve);
  });
  browser = await chromium.launch({ headless: true });

  const desktop = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await desktop.goto("http://127.0.0.1:4173/");
  await desktop.locator('[data-page="about"]').click();
  assert.equal(await desktop.locator("h1").textContent(), "About Software Factory");
  assert.equal(await desktop.locator("#app-version").textContent(), "1.0.11");
  assert.equal(await desktop.locator("#app-version").getAttribute("data-version"), "1.0.11");
  assert.equal(await desktop.locator(".version-row").count(), 3);
  await desktop.locator('[data-page="home"]').click();
  assert.equal(await desktop.locator("h1").textContent(), "Welcome to Software Factory");

  await desktop.locator('[data-page="calculator"]').click();
  assert.equal(await desktop.locator(".advanced-panel h2").textContent(), "Advanced");
  const display = desktop.locator("#display");
  await desktop.locator('[data-digit="9"]').click();
  await desktop.locator('[data-action="sqrt"]').click();
  assert.equal(await display.textContent(), "3", "Advanced square root must calculate the square root");
  assert.equal(await desktop.locator(".history-recall").count(), 1, "square-root calculation must be saved in history");
  await desktop.locator('[data-action="clear"]').click();
  await desktop.locator("#clear-history").click();
  for (const digit of ["1", "2", "3"]) await desktop.locator('[data-digit="' + digit + '"]').click();
  assert.equal(await display.textContent(), "123");

  // Regression: pointerup must still reach the display after leaving its bounds.
  const bounds = await display.boundingBox();
  assert.ok(bounds, "calculator display must be visible");
  const y = bounds.y + bounds.height / 2;
  await desktop.mouse.move(bounds.x + 55, y);
  await desktop.mouse.down();
  await desktop.mouse.move(bounds.x - 5, y, { steps: 6 });
  await desktop.mouse.up();
  assert.equal(await display.textContent(), "12", "left swipe ending outside the display must delete one digit");

  await desktop.mouse.move(bounds.x + 55, y);
  await desktop.mouse.down();
  await desktop.mouse.move(bounds.x + 55, y + 65, { steps: 5 });
  await desktop.mouse.up();
  assert.equal(await display.textContent(), "12", "vertical gesture must not delete a digit");

  await desktop.locator('[data-action="clear"]').click();
  await desktop.locator('[data-digit="2"]').click();
  await desktop.locator('[data-operator="+"]').click();
  await desktop.locator('[data-digit="3"]').click();
  await desktop.locator('[data-action="equals"]').click();
  assert.equal(await display.textContent(), "5");
  assert.equal(await desktop.locator(".history-recall").count(), 1);
  await desktop.reload();
  await desktop.locator('[data-page="calculator"]').click();
  assert.equal(await desktop.locator(".history-recall").count(), 1, "history must survive a full page reload");

  // Real touch input on a mobile Chromium context, ending outside the display.
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });
  await mobile.goto("http://127.0.0.1:4173/");
  await mobile.locator('[data-page="calculator"]').click();
  const mobileDisplay = mobile.locator("#display");
  for (const digit of ["4", "5", "6"]) await mobile.locator('[data-digit="' + digit + '"]').click();
  const mobileBounds = await mobileDisplay.boundingBox();
  assert.ok(mobileBounds, "mobile calculator display must be visible");
  const touchY = mobileBounds.y + mobileBounds.height / 2;
  const touchXStart = mobileBounds.x + 55;
  const touchXEnd = mobileBounds.x - 5;
  assert.ok(touchXEnd >= 0, "mobile swipe end must remain in the viewport");
  const cdp = await mobile.context().newCDPSession(mobile);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: touchXStart, y: touchY, id: 1 }]
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: touchXEnd, y: touchY, id: 1 }]
  });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  assert.equal(await mobileDisplay.textContent(), "45", "touch swipe ending outside the display must delete one digit");

  console.log("PASS: About/version navigation, desktop swipe, pointer capture, vertical gesture, history persistence, and mobile touch swipe.");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}