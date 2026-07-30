import { writeFileSync } from "node:fs";

const HEADER = (title, od, cs, ar = 9) => `osu file format v14

[General]
AudioFilename: audio.mp3
Mode: 0

[Metadata]
Title:${title}
Artist:Synthetic
Creator:tuning
Version:${title}

[Difficulty]
HPDrainRate:5
CircleSize:${cs}
OverallDifficulty:${od}
ApproachRate:${ar}
SliderMultiplier:1.4
SliderTickRate:1

[TimingPoints]
0,250,4,2,1,60,1,0

[HitObjects]
`;

function circle(x, y, t) {
  return `${Math.round(x)},${Math.round(y)},${Math.round(t)},1,0,0:0:0:0:\n`;
}

function zigzag(n, spacing, cx = 256, cy = 192) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const angle = (i % 2 === 0 ? 1 : -1) * 0.6;
    const dx = Math.cos(angle) * spacing * ((i % 4 < 2) ? 1 : -1);
    const dy = Math.sin(angle) * spacing;
    pts.push([
      Math.max(20, Math.min(492, cx + dx * (i % 3 === 0 ? 1 : 0.5))),
      Math.max(20, Math.min(364, cy + dy)),
    ]);
  }
  return pts;
}

function buildStream({ n, gapMs, spacing, startT = 1000 }) {
  const pts = zigzag(n, spacing);
  let out = "";
  let t = startT;
  for (const [x, y] of pts) {
    out += circle(x, y, t);
    t += gapMs;
  }
  return out;
}

function buildJumps({ n, gapMs, spacing, startT = 1000 }) {
  let out = "";
  let t = startT;
  let side = 0;
  for (let i = 0; i < n; i++) {
    const x = side ? 256 + spacing / 2 : 256 - spacing / 2;
    const y = 192 + (i % 2 === 0 ? -spacing / 3 : spacing / 3);
    out += circle(
      Math.max(20, Math.min(492, x)),
      Math.max(20, Math.min(364, y)),
      t
    );
    t += gapMs;
    side = 1 - side;
  }
  return out;
}

function buildLine({ n, gaps, spacing, startT = 1000 }) {
  let out = "";
  let t = startT;
  let x = 100;
  for (let i = 0; i < n; i++) {
    out += circle(x, 192, t);
    x += spacing;
    if (x > 480) x = 100;
    t += gaps[i % gaps.length];
  }
  return out;
}

{
  const n = 240;
  const body = buildStream({ n, gapMs: 83, spacing: 22 });
  writeFileSync(
    "sustained_stream.osu",
    HEADER("sustained_stream", 8, 4) + body
  );
}

{
  let body = "";
  let t = 1000;
  for (let rep = 0; rep < 4; rep++) {
    body += buildStream({ n: 8, gapMs: 83, spacing: 22, startT: t });
    t += 8 * 83 + 4000;
  }
  writeFileSync("short_burst.osu", HEADER("short_burst", 8, 4) + body);
}

{
  const n = 100;
  const body = buildJumps({ n, gapMs: 350, spacing: 380 });
  writeFileSync("pure_jumps.osu", HEADER("pure_jumps", 8, 4) + body);
}

{
  let body = "";
  let t = 1000;
  for (let rep = 0; rep < 6; rep++) {
    body += buildJumps({ n: 16, gapMs: 350, spacing: 380, startT: t });
    t += 16 * 350;
    body += buildStream({ n: 16, gapMs: 83, spacing: 22, startT: t });
    t += 16 * 83;
  }
  writeFileSync("alternating_tech.osu", HEADER("alternating_tech", 8, 4) + body);
}

{
  const n = 192;
  const body = buildStream({ n, gapMs: 150, spacing: 90 });
  writeFileSync("flat_consistent.osu", HEADER("flat_consistent", 8, 4) + body);
}

{
  const n = 150;
  const pattern = buildStream({ n, gapMs: 200, spacing: 100 });
  writeFileSync("precision_low_od_cs.osu", HEADER("precision_low", 3, 3) + pattern);
  writeFileSync("precision_high_od_cs.osu", HEADER("precision_high", 9, 5.5) + pattern);
}

{
  const n = 200;
  const gaps = [83, 83, 166, 83, 125, 83, 250, 83, 62, 100];
  const body = buildLine({ n, gaps, spacing: 20 });
  writeFileSync("irregular_rhythm.osu", HEADER("irregular_rhythm", 8, 4) + body);
}

{
  const n = 200;
  const avgGap = [83, 83, 166, 83, 125, 83, 250, 83, 62, 100].reduce((a, b) => a + b) / 10;
  const body = buildLine({ n, gaps: [avgGap], spacing: 20 });
  writeFileSync("regular_rhythm.osu", HEADER("regular_rhythm", 8, 4) + body);
}

console.log("generated fixtures");
