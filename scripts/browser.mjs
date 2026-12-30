import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 935 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.warn(m.text().slice(0, 145));
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto("http://127.0.0.1:" + (process.env.PORT || 3100));
  await page.getByText("Local demo", { exact: true }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator(".etch .planned").count(), 70);
  await page.screenshot({ path: ".local/desktop.png" });
  await button("How it works").click();
  await button("Got it").click();
  await button("Preview donation").click();
  await button("Run demo donation").click();
  await page.getByText("Donation verified").waitFor();
  await button("Test duplicate receipt").click();
  await page.getByText("Replay rejected · total unchanged").waitFor();
  await page.reload();
  await page.getByText("Donation verified").waitFor();
  await page.getByText("Goal reached").waitFor();
  assert.equal(await page.locator(".etch .credited").count(), 70);
  await page.screenshot({ path: ".local/receipt.png" });
  await button("Back to campaign").click();
  await page.setViewportSize({ width: 390, height: 850 });
  await button("Privacy").click();
  await page.getByText("What stays private").waitFor();
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: ".local/mobile.png", fullPage: true });
  assert.deepEqual(errors, []);
  console.log(
    "PASS: modal, donation, receipt, replay rejection, refresh, goal, mobile width and privacy tab",
  );
} finally {
  await browser.close();
}
