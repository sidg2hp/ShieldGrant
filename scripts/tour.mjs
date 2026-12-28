import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
const size = { width: 1440, height: 1040 };
const page = await browser.newPage({
  viewport: size,
  recordVideo: { dir: ".local", size },
});
page.setDefaultTimeout(15000);
try {
  await page.goto("http://127.0.0.1:" + (process.env.PORT || 3100));
  await page.getByText("Local demo", { exact: true }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(
    await page.locator("[role=progressbar]").getAttribute("aria-valuenow"),
    "0",
  );
  const caption = async (text) => {
    await page.evaluate((t) => {
      let box = document.getElementById("demo-caption");
      if (!box) {
        box = document.createElement("div");
        box.id = "demo-caption";
        box.style.cssText =
          "position:fixed;bottom:0;left:0;width:100%;height:92px;background:#1d1835;color:white;font:600 24px Manrope Variable,sans-serif;display:grid;place-items:center;z-index:10";
        document.body.appendChild(box);
      }
      box.textContent = t;
    }, text);
  };
  const pause = (ms) => page.waitForTimeout(ms);
  const press = async (name) => {
    const b = page.getByRole("button", { name, exact: true });
    await b.hover();
    await pause(350);
    await b.click();
  };
  await caption(
    "ShieldGrant  /  Local prototype with simulated ZEC and a real local contract",
  );
  await pause(3600);
  await caption(
    "A sponsor pledges 5 test credits if Veil Wallet reaches its $10 release goal.",
  );
  await pause(4400);
  await press("Privacy");
  await caption(
    "The public page hides donor details. Swap amounts and timing can still be linked.",
  );
  await pause(4700);
  await press("0.005");
  await press("Preview donation");
  await caption(
    "Preview the first donation at the demo rate. No wallet or funds are used.",
  );
  await pause(3800);
  await press("Run demo donation");
  await page.getByText("Donation verified").waitFor();
  await caption(
    "The local verifier signs a $4 receipt. The sponsor bonus stays locked.",
  );
  await pause(4500);
  await press("Back to campaign");
  await page.locator("#amount").fill("0.0075");
  await press("Preview donation");
  await caption("A second supporter contributes the remaining $6.");
  await pause(3200);
  await press("Run demo donation");
  await page.getByText("Goal reached").waitFor();
  await caption("The contract credits $10 in total and pays the bonus once.");
  await pause(4400);
  await press("Test duplicate receipt");
  await page.getByText("Replay rejected · total unchanged").waitFor();
  await caption(
    "Reusing the signed receipt fails. Neither the funding total nor the bonus changes.",
  );
  await pause(4500);
  await press("Verification");
  await caption(
    "Live ZEC settlement and the public BSC testnet payout still need verification.",
  );
  await pause(4100);
} finally {
  await page.close();
  await page.video().saveAs(".local/tour.webm");
  await browser.close();
}
