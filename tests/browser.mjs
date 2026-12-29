import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const errors = [];
page.on("pageerror", error => errors.push(error.message));
await page.addInitScript(() => {
  window.canvasDraws = 0;
  const original = WebGL2RenderingContext.prototype.drawElements;
  WebGL2RenderingContext.prototype.drawElements = function (...args) {
    const result = original.apply(this, args);
    if (!this.getParameter(this.FRAMEBUFFER_BINDING)) {
      window.canvasDraws++;
      if (window.sampleNextFrame) {
        const width = this.drawingBufferWidth, height = this.drawingBufferHeight;
        const pixels = new Uint8Array(width * height * 4);
        this.readPixels(0, 0, width, height, this.RGBA, this.UNSIGNED_BYTE, pixels);
        let left = width, right = 0, bottom = height, top = 0, opaque = 0, transparent = 0;
        for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
          const alpha = pixels[(y * width + x) * 4 + 3];
          if (!alpha) transparent++;
          if (alpha > 200) {
            opaque++;
            left = Math.min(left, x); right = Math.max(right, x);
            bottom = Math.min(bottom, y); top = Math.max(top, y);
          }
        }
        window.canvasSample = { width, height, left, right, bottom, top, opaque, transparent };
        window.sampleNextFrame = false;
      }
    }
    return result;
  };
});
const origin = process.env.TEST_URL || "http://127.0.0.1:4317";
try {
  await page.goto(origin);
  assert.equal(await page.locator("h1").textContent(), "Branding");
  await page.getByRole("link", { name: "Explore 130public" }).click();
  await page.waitForSelector(".masthead[data-ready=true]");
  assert.equal(new URL(page.url()).pathname, "/explorations/130public/");
  assert.equal(await page.locator('nav[aria-label="Explorations"] a[aria-current=page]').textContent(), "130public");
  assert.equal(await page.locator(".masthead canvas").getAttribute("aria-label"), "Live 130public three-dimensional wordmark");
  const pause = page.getByRole("button", { name: "Pause masthead motion", exact: true });
  await pause.focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.getByRole("button", { name: "Resume masthead motion" }).getAttribute("aria-pressed"), "true");
  const pausedDraws = await page.evaluate(() => window.canvasDraws);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => window.canvasDraws), pausedDraws, "Paused canvas must stop drawing");
  await page.getByRole("button", { name: "Resume masthead motion" }).click();
  const stage = await page.locator(".masthead").boundingBox();
  await page.mouse.move(stage.x + stage.width * .9, stage.y + stage.height * .2);
  await page.evaluate(() => { window.sampleNextFrame = true; });
  await page.waitForFunction(() => window.canvasSample?.opaque > 0);
  const sample = await page.evaluate(() => window.canvasSample);
  assert.ok(sample.transparent > sample.width * sample.height * .5, "Canvas must retain transparent composition");
  assert.ok(sample.left > 0 && sample.right < sample.width - 1 && sample.bottom > 0 && sample.top < sample.height - 1, "Wordmark must not clip");
  await page.getByLabel("Mode", { exact: true }).selectOption("light");
  assert.equal(await page.locator("html").getAttribute("data-mode"), "light");
  assert.match(await page.locator(".masthead").getAttribute("data-colors"), /^#1a1a1a,/);
  await page.getByLabel("Palette", { exact: true }).selectOption("blue-purple");
  assert.match(await page.locator(".masthead").getAttribute("data-colors"), /^#19162b,/);
  await page.getByLabel("Mode", { exact: true }).selectOption("dark");
  assert.match(await page.locator(".masthead").getAttribute("data-colors"), /^#f2efff,/);
  const style = await page.locator(".masthead").evaluate(element => getComputedStyle(element).backgroundColor);
  assert.equal(style, "rgba(0, 0, 0, 0)");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await page.getByRole("button", { name: "Resume masthead motion" }).getAttribute("aria-pressed"), "true");
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Overflow at ${width}px`);
    const canvas = await page.locator(".masthead canvas").boundingBox();
    assert.ok(canvas.width > 0 && canvas.height > 0);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 300 });
  await page.waitForTimeout(300);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForFunction(() => document.querySelector(".masthead").getBoundingClientRect().bottom < 0);
  await page.waitForTimeout(600);
  const offscreenDraws = await page.evaluate(() => window.canvasDraws);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => window.canvasDraws), offscreenDraws, "Offscreen canvas must stop drawing");
  await page.locator(".masthead").scrollIntoViewIfNeeded();
  await page.waitForFunction(count => window.canvasDraws > count, offscreenDraws);
  await page.getByRole("button", { name: "Pause masthead motion", exact: true }).click();
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.getByLabel("Palette", { exact: true }).selectOption("grayscale");
  await page.getByLabel("Mode", { exact: true }).selectOption("dark");
  if (process.env.SCREENSHOT_DIR) {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/branding-desktop.png`, fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/branding-mobile.png`, fullPage: true });
  }
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  assert.equal(await page.locator("h1").textContent(), "Branding");
  assert.deepEqual(errors, []);
  console.log("Navigation, keyboard pause, four themes, transparent unclipped rendering, pointer input, reduced motion, offscreen lifecycle and responsive checks passed");
} finally {
  await browser.close();
}
