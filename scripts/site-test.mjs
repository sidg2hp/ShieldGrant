import { chromium } from "playwright-core";
import fs from "node:fs";
import http from "node:http";
import assert from "node:assert/strict";
const server = http.createServer((req, res) => {
  const name = req.url === "/" ? "index.html" : req.url.slice(1);
  if (
    !/^[\w.-]+$/.test(name) ||
    !fs.statSync("docs/" + name, { throwIfNoEntry: false })?.isFile()
  )
    return res.writeHead(404).end();
  res.setHeader(
    "Content-Type",
    {
      js: "application/javascript",
      css: "text/css",
      html: "text/html",
      svg: "image/svg+xml",
      woff2: "font/woff2",
    }[name.split(".").pop()] || "application/octet-stream",
  );
  fs.createReadStream("docs/" + name).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
fs.mkdirSync(".local", { recursive: true });
let browser, p;
const slides = [];
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "msedge" },
  );
  p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => console.error(e.message));
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const see = (s, t = 10000) => p.getByText(s).first().waitFor({ timeout: t });
  async function shot(title, cap) {
    if (!process.env.PITCH) return;
    await p.waitForTimeout(400);
    const path = "step" + slides.length + ".jpg";
    await p.screenshot({ path: ".local/" + path, quality: 95 });
    slides.push({ path, title, cap });
  }
  await p.goto(
    process.env.SITE_URL || "http://127.0.0.1:" + server.address().port,
  );
  await see("Preview donation");
  await see("Release plan");
  await p.evaluate(() => document.fonts.ready);
  await see("Your preview covers 40%");
  assert.equal(await p.locator(".etch .planned").count(), 28);
  assert.equal(
    await p.locator(".entry b").evaluate((el) => el.offsetHeight < 35),
    true,
  );
  await p.screenshot({ path: ".local/site.jpg", quality: 96 });
  if (process.env.PITCH && !process.env.SITE_URL) {
    const card = await browser.newPage({
      viewport: { width: 1200, height: 630 },
    });
    const art = await p.locator(".story .etch").evaluate((el) => el.outerHTML);
    const css = new URL("main.css", p.url()).href;
    const icon = new URL("icon.svg", p.url()).href;
    await card.goto(p.url());
    await card.setContent(
      '<!doctype html><link rel="stylesheet" href="' +
        css +
        '"><style>body{padding:60px 68px}.brand{justify-content:start;font-size:38px}.brand img{width:48px}h1{font-size:67px;margin:50px 0 28px}.etch{position:absolute;right:0;top:196px;width:510px;height:220px}p{font-size:28px}footer{width:100%;font-size:22px;color:var(--mint);margin-top:60px}</style><div class="brand"><img src="' +
        icon +
        '">ShieldGrant</div><h1>Give in ZEC.<br>Fund open source.</h1>' +
        art +
        "<p>Maintainers receive USDT on BNB Smart Chain.</p><footer>Shielded Zcash &nbsp; / &nbsp; NEAR Intents &nbsp; / &nbsp; Sponsor matching</footer>",
    );
    await card.evaluate(() => document.fonts.ready);
    await card.screenshot({ path: ".local/shieldgrant.png" });
    await card.close();
  }
  assert((await p.locator(".etch").boundingBox()).width > 320);
  await p.setViewportSize({ width: 375, height: 812 });
  const cta = await p
    .getByRole("button", { name: "Preview donation" })
    .boundingBox();
  assert(cta.y + cta.height <= 812, "Preview button below fold");
  await p.screenshot({ path: ".local/small.jpg" });
  await p.setViewportSize({ width: 1440, height: 900 });
  await shot(
    "The USDT arrived. The ZEC hash didn’t.",
    "Can a sponsor verify the payment without asking the donor to reveal a wallet?",
  );
  await click("0.005");
  await p.getByText("Share this demo amount").click();
  await p.getByText("Preview GitHub badge").click();
  const badge = p.getByAltText("Try the ShieldGrant ZEC demo");
  await badge.evaluate((i) => i.decode());
  assert.equal(await badge.evaluate((i) => i.naturalWidth), 222);
  assert.equal(
    await p.getByLabel("Badge Markdown").inputValue(),
    "[![Try the ShieldGrant ZEC demo](https://sidg2hp.github.io/ShieldGrant/badge.svg)](https://sidg2hp.github.io/ShieldGrant/#demo=500000)",
  );
  await p.getByText("Preview GitHub badge").click();
  await click("Create QR");
  await see("Save QR");
  assert(
    await p.locator("img[alt*=QR]").evaluate((i) => i.naturalWidth === 480),
  );
  const link = await p.getByLabel("Demo link").inputValue();
  assert.equal(link, "https://sidg2hp.github.io/ShieldGrant/#demo=500000");
  const tab = await browser.newPage();
  await tab.goto(p.url().split("#")[0] + new URL(link).hash);
  assert.equal(await tab.locator("#amount").inputValue(), "0.005");
  assert.equal(await tab.locator("dialog[open]").count(), 0);
  await tab.close();
  await click("Full goal");
  await see("Your preview covers 100%");
  assert.equal(await p.locator(".etch .planned").count(), 70);
  await click("Privacy");
  await see("Public observers");
  await p.mouse.wheel(0, 420);
  await shot(
    "Who sees what?",
    "A shielded balance conceals the funding address. Public amounts and timing can still link payments.",
  );
  await p.evaluate(() => scrollTo(0, 0));
  await click("Sponsor desk");
  await shot(
    "A grant for recovery tools",
    "The sponsor approves the terms up front. Our v1.1 toolkit lets maintainers replay a missing transaction ID offline.",
  );
  const sample = await browser.newPage({
    viewport: { width: 360, height: 780 },
  });
  await sample.goto(p.url().split("#")[0] + "#desk");
  await sample.getByText("Run a multi-project round").click();
  await sample.getByText("Approve sample guide").click();
  await sample.getByText("Fund round 1").click();
  await sample
    .getByText("2 releases · 10 tUSD approved", { exact: false })
    .first()
    .waitFor();
  assert(
    await sample.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await sample.close();
  await click("New campaign");
  for (const [key, value] of Object.entries({
    name: "Wallet recovery",
    author: "Privacy tools",
    desc: "Publish a recovery guide and test fixtures for new users.",
  }))
    await p.fill("[name=" + key + "]", value);
  await click("Submit for review");
  await p
    .getByText("Wallet recovery")
    .locator("../..")
    .getByText("Approve & fund")
    .click();
  await see("Preview donation");
  await click("Sponsor desk");
  await p
    .getByRole("heading", { name: "ShieldGrant", exact: true })
    .locator("../..")
    .getByText("View campaign")
    .click();
  await click("0.005");
  await click("Preview donation");
  await shot(
    "Try it without a wallet",
    "This simulated donation credits four USDT. The Solidity contract needs ten to unlock the bonus.",
  );
  await click("Run demo donation");
  await see("Donation credited");
  assert.equal(await p.locator(".etch .credited").count(), 28);
  await shot(
    "Below the goal",
    "An EIP-712 signature binds the amount, campaign and payment ID. The five test credits stay in escrow.",
  );
  await click("Fill the remaining 6 USDT");
  assert.equal(await p.locator("#amount").inputValue(), "0.0075");
  await click("Finish");
  await shot(
    "Close the gap",
    "A second simulated payment adds the remaining six USDT. The browser runs the actual contract bytecode.",
  );
  await click("Preview donation");
  await click("Run demo donation");
  await see("Escrow paid");
  assert.equal(await p.locator(".etch .credited").count(), 70);
  await shot(
    "One automatic payout",
    "The contract accepts the second receipt, crosses the goal and pays the maintainer five test credits.",
  );
  await click("Try duplicate receipt");
  await see("Replay rejected");
  await shot(
    "Try to count it twice",
    "Resubmitting the same signed payment triggers a contract revert. The bonus balance stays unchanged.",
  );
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    click("Save receipt"),
  ]);
  const file = JSON.parse(fs.readFileSync(await dl.path()));
  const upload = () =>
    p.locator("[type=file]").setInputFiles({
      name: "receipt.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(file)),
    });
  await upload();
  await see("Valid signature");
  file.data.message.amount = "100";
  await upload();
  await see("Receipt rejected");
  await shot(
    "Check a modified receipt",
    "Download the receipt and change its amount. The local checker rejects the altered file.",
  );
  await click("Close");
  await p.getByText("Credit history (2)").click();
  const [csv] = await Promise.all([
    p.waitForEvent("download"),
    click("Export CSV"),
  ]);
  assert.equal(
    fs.readFileSync(await csv.path(), "utf8").split("\r\n")[2],
    "2,750000,6,10,5",
  );
  await click("Sponsor desk");
  await see("5 tUSD reserved");
  await see("5 tUSD paid");
  await click("Hide sponsor details");
  assert.equal(await p.getByText("Wallet recovery").count(), 0);
  assert.equal(await p.getByText("5 tUSD paid").count(), 0);
  await click("Show sponsor details");
  await click("Settlement proof");
  assert.equal(await p.locator(".intro .etch text").textContent(), "PILOT");
  await shot(
    "The real pilot",
    "Self-funded mainnet pilot · 0.0015 ZEC from NoirWallet via NEAR Intents delivered 1.166633 USDT to our BSC wallet.",
  );
  await p.locator("summary").first().click();
  if (process.env.PITCH) {
    await click("Third confirmation");
    await see("Recovered at block 101");
    await p
      .locator(".rehearsal")
      .first()
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
  }
  await shot(
    "The missing hash",
    "The pilot needed help. Our worker recovered the hash in replay. Try three confirmations or a duplicate in the scanner.",
  );
  await p.context().setOffline(true);
  await click("Check saved signature offline");
  await see("Signature matches the saved signer");
  assert.equal(await p.locator(".intro .etch text").textContent(), "PILOT");
  await p.context().setOffline(false);
  await click("Verify on BSC");
  await see(
    /Verified at block|Public RPC unavailable|Evidence mismatch/,
    30000,
  );
  console.log(await p.locator("[aria-live]").innerText());
  await p
    .locator("[aria-live]")
    .evaluate((e) => e.scrollIntoView({ block: "center" }));
  await shot(
    "Verify it yourself",
    "BSC testnet · Five test credits paid once. Check both builds and download the evidence at sidg2hp.github.io/ShieldGrant/#proof",
  );
  if (slides.length)
    fs.writeFileSync(".local/slides.json", JSON.stringify(slides));
  if (process.env.REQUIRE_RPC) {
    await see("Verified at block");
    await see("Both deployment inputs match the builds");
    const [pack] = await Promise.all([
      p.waitForEvent("download"),
      click("Download evidence"),
    ]);
    await pack.saveAs(".local/check-pilot.json");
    assert.equal(
      JSON.parse(fs.readFileSync(".local/check-pilot.json")).chainId,
      97,
    );
    assert.equal(
      await p.locator(".intro .etch text").textContent(),
      "VERIFIED",
    );
    await p.getByText("Compare a transfer privately").click();
    const field = p.locator("input[name=tx]");
    await p.context().setOffline(true);
    await field.fill("0x" + "1".repeat(64));
    await click("Compare locally");
    await see("No match among");
    if (process.env.PRIVATE_CHECK) {
      const hash = fs
        .readFileSync(".local/pilot-evidence.md", "utf8")
        .match(/https:\/\/bscscan.com\/tx\/(0x[0-9a-fA-F]{64})/)[1];
      await field.fill(hash);
      await click("Compare locally");
      await see("Payment ID matches BSC log");
      console.log("PASS private pilot payment ID while offline");
    }
    await p.context().setOffline(false);
  }
  await p.getByText("Check Noir Wallet availability").click();
  await click("Detect Noir");
  await see("Noir unavailable here");
  if (process.env.REQUIRE_RPC) {
    const endpoint = "https://1click.chaindefuser.com/v0/quote";
    const response = p.waitForResponse(endpoint, { timeout: 30000 });
    await click("Check NEAR estimate");
    const res = await response;
    const req = res.request().postDataJSON();
    assert.equal(req.dry, true);
    assert.equal(req.amount, "150000");
    assert.equal(req.confidentiality, "public");
    await see("1Click signature verified");
    const data = await res.json();
    data.quote.amountOut = "9999999999999999999";
    await p.route(endpoint, (route) => route.fulfill({ json: data }));
    await click("Check NEAR estimate");
    await see("Unable to verify a fresh estimate", 20000);
    await p.unroute(endpoint);
    console.log(
      "PASS live signed dry estimate and rejection of tampered response",
    );
  }
  await p.context().setOffline(true);
  await click("Verify both estimates");
  await see("Both amount signatures verified");
  for (const [label, result] of [
    ["Two confirmations", "Wait for another block"],
    ["Third confirmation", "rejected the duplicate receipt"],
    ["Duplicate output", "Two matching outputs"],
    ["Changed block", "Retry the scan"],
  ]) {
    await click(label);
    await see(result);
  }
  await p.context().setOffline(false);
  console.log(
    "PASS offline scanner, QR landing, redacted desk and escrow statement",
  );
  for (const width of [320, 375, 768, 920, 1120]) {
    await p.setViewportSize({ width, height: 812 });
    for (const name of ["Settlement proof", "Sponsor desk", "Campaign"]) {
      await click(name);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name,
      );
    }
  }
  await click("Reset local campaign");
  await see("Preview donation");
  await click("Sponsor desk");
  await p.getByText("Run a multi-project round").click();
  await p.getByLabel("Round budget").fill("9");
  await see("Over budget by 1");
  assert(await p.getByRole("button", { name: "Fund round 1" }).isDisabled());
  await p.getByLabel("Round budget").fill("10");
  await click("Fund round 1");
  await see("2 releases · 10 tUSD approved");
  await click("Fund round 2");
  await see("Round 2 · 2 releases");
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log("PASS over-budget rejection and two multi-project rounds");
  await click("Campaign");
  await see("Preview donation");
  console.log("PASS sponsor, partial, match, replay, receipt checks, mobile");
} catch (e) {
  console.log((await p?.locator("body").innerText())?.slice(-650));
  throw e;
} finally {
  await browser?.close();
  server.close();
}
