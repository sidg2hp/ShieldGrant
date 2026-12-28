import { chromium } from "playwright-core";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
const steps = JSON.parse(fs.readFileSync(".local/slides.json"));
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "msedge" },
);
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  let list = "";
  for (const [i, s] of steps.entries()) {
    const num = String(i + 1).padStart(2, "0");
    fs.writeFileSync(
      ".local/frame.html",
      '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="../docs/main.css"><style>body{color:white;background:radial-gradient(ellipse at 80% 0%,#5332b3,transparent 70%),#161232;padding:58px 60px;height:1080px}header{display:flex;gap:18px;align-items:center;background:none;border:0;font:700 40px Space}span{color:#beb4ff;margin-left:auto;font-size:28px}section{display:flex;align-items:center;gap:55px;height:900px}section img{width:1270px;border-radius:22px}h1{font-size:64px}p{font-size:34px;color:#e5e1ff;margin-top:34px;line-height:1.45}b{font-size:24px;letter-spacing:3px;display:block;color:#bcb1ff;margin-bottom:24px}aside{height:8px;background:#9272ff}</style><header><img width="54" src="../docs/icon.svg">ShieldGrant<span>BNB Privacy Hackathon &nbsp; / &nbsp; Shielded Labs × NoirWallet</span></header><section><div><b>' +
        num +
        " / 12</b><h1>" +
        s.title +
        "</h1><p>" +
        s.cap +
        '</p></div><img src="' +
        s.path +
        '"></section><aside style="width:' +
        ((i + 1) / steps.length) * 100 +
        '%"></aside>',
    );
    await p.goto(pathToFileURL(".local/frame.html").href);
    await p.evaluate(() => document.fonts.ready);
    if (await p.evaluate(() => document.body.scrollWidth > 1920))
      throw Error("Overflow");
    await p.screenshot({ path: ".local/f" + num + ".png" });
    list += "file f" + num + ".png\nduration 8\n";
  }
  fs.writeFileSync(".local/frames.txt", list + "file f12.png\n");
} finally {
  await browser.close();
}
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-f",
  "concat",
  "-safe",
  "0",
  "-i",
  ".local/frames.txt",
  "-vf",
  "fps=12,format=yuv420p",
  "-c:v",
  "libx264",
  "-threads",
  "4",
  "-preset",
  "veryfast",
  "-crf",
  "17",
  "-movflags",
  "+faststart",
  "docs/pitch.mp4",
]);
