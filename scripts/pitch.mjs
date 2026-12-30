import { chromium } from "playwright-core";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
const captures = JSON.parse(fs.readFileSync(".local/slides.json"));
const order = [0, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 11];
const steps = order.map((i) => captures[i]);
// Cut only at silence. Each group matches one slide.
const regions = [
  [[2.75, 8.97]],
  [[8.97, 18]],
  [[0.17, 8.94]],
  [[8.94, 13.31]],
  [[0.19, 8.84]],
  [[11.79, 18]],
  [
    [0.16, 3.21],
    [4.88, 8.91],
  ],
  [
    [8.91, 11.86],
    [13.74, 18],
  ],
  [[1.72, 8.86]],
  [[8.86, 18]],
  [[0.16, 8.97]],
  [[8.97, 15.31]],
];
const audio = [],
  lengths = [];
for (const i of order) {
  const segments = regions[i];
  let duration = 0;
  for (const [a, b] of segments) {
    const n = audio.length;
    audio.push(
      "[" +
        Math.floor(i / 2) +
        ":a]atrim=start=" +
        a +
        ":end=" +
        b +
        ",asetpts=PTS-STARTPTS,afade=t=in:d=0.018,afade=t=out:st=" +
        (b - a - 0.025) +
        ":d=0.02[v" +
        n +
        "]",
    );
    duration += b - a;
  }
  lengths.push(duration);
}
const total = lengths.reduce((x, y) => x + y, 0);
execFileSync("ffmpeg", [
  "-loglevel",
  "error",
  "-y",
  ...Array.from({ length: 6 }, (_, i) => [
    "-i",
    ".local/voice/part" + i + ".wav",
  ]).flat(),
  "-filter_complex",
  audio.join(";") +
    ";" +
    audio.map((_, n) => "[v" + n + "]").join("") +
    "concat=n=" +
    audio.length +
    ":v=0:a=1,loudnorm=I=-16:TP=-1.5:LRA=8,apad=pad_dur=1[out]",
  "-map",
  "[out]",
  "-ar",
  "48000",
  ".local/narration.wav",
]);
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
      '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="../docs/main.css"><style>body{color:white;background:#28251e;padding:58px 60px;height:1080px}header{display:flex;gap:18px;align-items:center;background:none;border:0;font:700 40px DM}span{color:#eee8d5;margin-left:auto;font-size:28px}section{display:flex;align-items:center;gap:55px;height:900px}section img{border:1px solid #c6c2b3;flex:none;width:1270px;border-radius:3px}h1{font-size:58px;text-wrap:wrap}p{font-size:34px;color:#f7f6ee;margin-top:34px;line-height:1.45}b{font-size:24px;letter-spacing:3px;display:block;color:#ff8957;margin-bottom:24px}aside{height:8px;background:#ff8957}</style><header><img width="54" src="../docs/icon.svg">ShieldGrant<span>BNB Privacy Hackathon &nbsp; / &nbsp; Shielded Labs × NoirWallet</span></header><section><div><b>' +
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
    if (
      await p.evaluate(
        () =>
          document.body.scrollWidth > 1920 || document.body.scrollHeight > 1080,
      )
    )
      throw Error("Overflow");
    await p.screenshot({ path: ".local/f" + num + ".png" });
    list += "file f" + num + ".png\nduration " + lengths[i] + "\n";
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
  "-i",
  ".local/narration.wav",
  "-t",
  String(total),
  "-c:a",
  "aac",
  "-b:a",
  "160k",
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
