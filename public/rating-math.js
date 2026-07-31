export function mean(arr) {
  if (arr.length === 0) return 0;
  let s = 0;
  for (const v of arr) s += v;
  return s / arr.length;
}

export function stdev(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  let s = 0;
  for (const v of arr) s += (v - m) ** 2;
  return Math.sqrt(s / arr.length);
}

const REST_THRESHOLD_MS = 1500;
const BURST_SECTION_MS = 3000;
const SNAP_DIVISORS = [1, 2, 3, 4, 6, 8];

export function buildBpmTimeline(timingPoints) {
  return timingPoints
    .filter((tp) => tp.uninherited && tp.beatLength > 0)
    .sort((a, b) => a.time - b.time);
}

function activeTimingPoint(timeline, time) {
  if (timeline.length === 0) return null;
  let tp = timeline[0];
  for (const t of timeline) {
    if (t.time > time) break;
    tp = t;
  }
  return tp;
}

export function bpmAt(timeline, time, clockRate = 1) {
  const tp = activeTimingPoint(timeline, time);
  return tp && tp.beatLength > 0 ? (60000 / tp.beatLength) * clockRate : 0;
}

// "Ghost notes" - objects that don't land cleanly on any common rhythmic
// subdivision of the active beat. 0 = perfectly snapped, up to 0.5 = maximally off-grid.
function snapOffsetRatio(time, timeline) {
  const tp = activeTimingPoint(timeline, time);
  if (!tp || tp.beatLength <= 0) return 0;
  let best = 0.5;
  for (const d of SNAP_DIVISORS) {
    const unit = tp.beatLength / d;
    if (unit <= 0) continue;
    const rel = (((time - tp.time) % unit) + unit) % unit;
    const offset = Math.min(rel, unit - rel) / unit;
    if (offset < best) best = offset;
  }
  return best;
}

function bpmChangeSignal(timeline) {
  if (timeline.length < 2) return 0;
  const bpms = timeline.map((tp) => 60000 / tp.beatLength);
  const m = mean(bpms);
  const variance = m > 0 ? stdev(bpms) / m : 0;
  const changeDensity = Math.min(1, (timeline.length - 1) / 8);
  return Math.min(1, variance * 1.5 + changeDensity * 0.5);
}

function angleAt(objects, i) {
  if (i < 1 || i >= objects.length - 1) return null;
  const prev = objects[i - 1], cur = objects[i], next = objects[i + 1];
  const d1x = cur.x - prev.x, d1y = cur.y - prev.y;
  const d2x = next.x - cur.x, d2y = next.y - cur.y;
  if (Math.hypot(d1x, d1y) === 0 || Math.hypot(d2x, d2y) === 0) return null;
  let diff = Math.abs(Math.atan2(d2y, d2x) - Math.atan2(d1y, d1x));
  if (diff > Math.PI) diff = 2 * Math.PI - diff;
  return diff;
}

// gaps[k] always corresponds to objects[k + 1] (no skipped indices), so
// callers can line up gaps with the object that ends each gap.
function classifyGaps(objects, radius, timeline, clockRate) {
  const gaps = [];
  for (let i = 1; i < objects.length; i++) {
    const prev = objects[i - 1];
    const cur = objects[i];
    const dt = Math.max(0, cur.time - prev.time) / clockRate;
    const dist = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    const bpm = bpmAt(timeline, cur.time, clockRate) || 120;
    // Catches any common fast subdivision (1/3 through 1/8) rather than
    // just 1/4 snap - real streams run at all of these depending on section.
    const halfBeatMs = 30000 / bpm;
    const isStreamTempo = dt > 0 && dt <= halfBeatMs * 1.1;
    const isJump = dist > radius * 3;
    const isSpacedStream = isStreamTempo && dist > radius * 2.2;
    gaps.push({ index: i, dt, dist, bpm, isStreamTempo, isJump, isSpacedStream, time: cur.time });
  }
  return gaps;
}

// Groups jump/spaced-stream gaps into sections separated by rest periods.
// Sections shorter than BURST_SECTION_MS are "bursts" (small aim flicks) -
// these read as speed elements, not sustained aim.
function buildAimSections(gaps) {
  const aimGaps = gaps.filter((g) => g.isJump || g.isSpacedStream);
  const sections = [];
  let current = [];

  for (const g of aimGaps) {
    if (current.length && g.time - current[current.length - 1].time > REST_THRESHOLD_MS) {
      sections.push(current);
      current = [];
    }
    current.push(g);
  }
  if (current.length) sections.push(current);

  return sections.map((sectionGaps) => {
    const duration = sectionGaps[sectionGaps.length - 1].time - sectionGaps[0].time;
    return { gaps: sectionGaps, duration, isBurst: duration < BURST_SECTION_MS };
  });
}

// Jump complexity favors direction/angle irregularity over raw distance -
// a tier player can predict a wide but comfortable jump, but an uncomfortable
// angle change is harder regardless of distance.
function jumpComplexityScore(objects, gap, radius) {
  const angle = angleAt(objects, gap.index);
  const angleFactor = angle == null ? 0.3 : angle / Math.PI;
  const distFactor = Math.min(1, gap.dist / (radius * 8));
  return 0.65 * angleFactor + 0.35 * distFactor;
}

export function analyze(objects, radius, timingPoints, clockRate = 1) {
  const timeline = buildBpmTimeline(timingPoints);
  const gaps = classifyGaps(objects, radius, timeline, clockRate);
  const sections = buildAimSections(gaps);
  return { gaps, sections, timeline };
}

export function computeAim(analysis, objects, radius, ar) {
  const sustained = analysis.sections.filter((s) => !s.isBurst).flatMap((s) => s.gaps);
  if (sustained.length === 0) return 0;

  const complexity = mean(sustained.map((g) => jumpComplexityScore(objects, g, radius)));
  const avgBpm = mean(sustained.map((g) => g.bpm));
  const noteRatio = sustained.length / objects.length;

  const bpmFactor = avgBpm / 180;
  const arFactor = ar / 9;
  const noteFactor = Math.min(1.3, 0.5 + noteRatio * 3);

  return bpmFactor * arFactor * noteFactor * (0.5 + complexity * 1.5) * 3.2;
}

export function computeSpeed(analysis, objects, radius, ar) {
  const { gaps, sections } = analysis;
  const burstGaps = sections.filter((s) => s.isBurst).flatMap((s) => s.gaps);
  const streamGaps = gaps.filter((g) => g.isStreamTempo);

  const seen = new Set();
  const pool = [];
  for (const g of [...streamGaps, ...burstGaps]) {
    if (seen.has(g)) continue;
    seen.add(g);
    pool.push(g);
  }
  const relevant = pool.length ? pool : gaps;
  if (relevant.length === 0) return 0;

  const dts = relevant.map((g) => g.dt).filter((dt) => dt > 0);
  const rhythmComplexity = dts.length >= 2 && mean(dts) > 0 ? Math.min(1, stdev(dts) / mean(dts)) : 0;
  const burstComplexity = burstGaps.length
    ? mean(burstGaps.map((g) => jumpComplexityScore(objects, g, radius)))
    : 0;
  const complexity = 0.6 * rhythmComplexity + 0.4 * burstComplexity;

  const avgBpm = mean(relevant.map((g) => g.bpm));
  const density = relevant.length / Math.max(1, objects.length);

  const bpmFactor = avgBpm / 180;
  const arFactor = ar / 9;
  // A wall-to-wall stream is already a top-tier speed workload on bpm/density
  // alone - complexity (irregular timing, burst jump patterns) is a bonus on
  // top, not the thing that determines whether a plain fast stream counts.
  const densityFactor = 0.6 + Math.min(1, density) * 1.0;
  const complexityBonus = 1 + complexity * 0.8;

  return bpmFactor * arFactor * densityFactor * complexityBonus * 2.6;
}

// High-bpm maps dominated by streams should read as speed over aim, but only
// when the map is actually stream-dense - pure/sparse jumps (even at high
// bpm, even frequent) stay aim, since jump distance alone is not a speed
// trait and not every high-bpm map is a speed map.
export function computeAimSpeed(analysis, objects, radius, ar) {
  const aim = computeAim(analysis, objects, radius, ar);
  let speed = computeSpeed(analysis, objects, radius, ar);

  const { gaps } = analysis;
  if (gaps.length > 0) {
    const avgBpm = mean(gaps.map((g) => g.bpm));
    const streamDensity = gaps.filter((g) => g.isStreamTempo).length / gaps.length;
    const isSpeedMap = avgBpm > 190 && streamDensity > 0.5;
    if (isSpeedMap && speed < aim) {
      speed = aim + 1 + Math.min(1, (avgBpm - 190) / 60);
    }
  }

  return { aim, speed };
}

export function computeTech(analysis, objects, radius) {
  if (objects.length < 4) return 0;
  const { gaps, timeline } = analysis;

  const angles = [];
  for (let k = 0; k < gaps.length; k++) {
    const angle = angleAt(objects, gaps[k].index);
    if (angle == null) continue;
    const distIn = gaps[k].dist;
    const distOut = gaps[k + 1] ? gaps[k + 1].dist : distIn;
    if (distIn < radius || distOut < radius) continue;
    angles.push(angle);
  }

  const rhythmGaps = gaps.filter((g) => g.dt > 0 && g.dt < REST_THRESHOLD_MS).map((g) => g.dt);
  if (angles.length < 2 && rhythmGaps.length < 2) return 0;

  const angleSignal = angles.length >= 2 ? stdev(angles) / Math.PI : 0;
  const rhythmSignal =
    rhythmGaps.length >= 2 && mean(rhythmGaps) > 0 ? Math.min(1, stdev(rhythmGaps) / mean(rhythmGaps)) : 0;
  const ghostSignal = Math.min(1, mean(objects.map((o) => snapOffsetRatio(o.time, timeline))) * 2);
  const bpmSignal = bpmChangeSignal(timeline);

  const bpmMagnitude = (mean(gaps.map((g) => g.bpm)) || 120) / 180;
  const complexity = Math.min(1.6, angleSignal * 1.1 + rhythmSignal * 0.5 + ghostSignal * 0.6 + bpmSignal * 0.4);

  return bpmMagnitude * complexity * 4.5;
}

// Stamina comes from either a sustained high-bpm stream burst, or a long map
// stacked with tech - not just raw map length or raw bpm on their own.
export function computeStamina(analysis, objects, tech, clockRate = 1) {
  if (objects.length < 3) return 0;
  const { gaps } = analysis;
  const span = (objects[objects.length - 1].time - objects[0].time) / clockRate;
  if (span <= 0) return 0;

  const windowMs = 2000;
  let maxCount = 1;
  let i = 0;
  for (let j = 0; j < objects.length; j++) {
    while ((objects[j].time - objects[i].time) / clockRate > windowMs) i++;
    const count = j - i + 1;
    if (count > maxCount) maxCount = count;
  }
  const maxKps = maxCount / (windowMs / 1000);
  const burstSignal = Math.min(1, maxKps / 8);

  let restTime = 0;
  for (const g of gaps) if (g.dt > REST_THRESHOLD_MS) restTime += g.dt;
  const restRatio = Math.min(1, restTime / span);

  const lengthMinutes = span / 60000;
  const lengthSignal = Math.min(1, lengthMinutes / 4);
  const techSignal = Math.min(1, tech / 6);
  const sustainedSignal = lengthSignal * (0.4 + techSignal * 0.6) * (1 - restRatio);

  return Math.max(burstSignal, sustainedSignal) * 6 + Math.min(burstSignal, sustainedSignal) * 2.5;
}

// Reading favors low-AR/EZ-mod maps where the challenge is recognizing
// patterns early rather than clicking accurately (that's already visible in
// the CS/AR readout next to it).
export function computeReading(ar, modsNumber = 0) {
  const EZ_BIT = 2;
  const isEZ = (modsNumber & EZ_BIT) !== 0;
  const readingFactor = Math.max(0, 9 - ar) / 9;
  return Math.min(10, readingFactor * 8 * (isEZ ? 1.4 : 1));
}

// Overall Kon Standard Rating - built from the custom skill set only,
// deliberately independent of rosu's star rating.
export function computeOverall({ aim = 0, speed = 0, stamina = 0, tech = 0 }) {
  const combined = Math.sqrt(aim ** 2 + speed ** 2 + stamina ** 2 + tech ** 2);
  return combined * 1.35;
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}
