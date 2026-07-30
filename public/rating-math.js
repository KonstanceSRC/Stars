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

export function computeStamina(aim, speed, objects, clockRate = 1) {
  if (objects.length < 3) return 0;

  const restThresholdMs = 1500;
  const span = (objects[objects.length - 1].time - objects[0].time) / clockRate;
  if (span <= 0) return 0;

  let restTime = 0;
  for (let i = 1; i < objects.length; i++) {
    const dt = (objects[i].time - objects[i - 1].time) / clockRate;
    if (dt > restThresholdMs) restTime += dt;
  }

  const restRatio = Math.min(1, restTime / span);
  const combinedSkill = Math.hypot(aim, speed);
  return combinedSkill * (1 - restRatio);
}

export function computeTech(objects, radius, stars, clockRate = 1) {
  if (objects.length < 4) return 0;

  const angles = [];
  for (let i = 1; i < objects.length - 1; i++) {
    const prev = objects[i - 1], cur = objects[i], next = objects[i + 1];
    const d1x = cur.x - prev.x, d1y = cur.y - prev.y;
    const d2x = next.x - cur.x, d2y = next.y - cur.y;
    const dist1 = Math.hypot(d1x, d1y);
    const dist2 = Math.hypot(d2x, d2y);
    if (dist1 < radius || dist2 < radius) continue;

    let diff = Math.abs(Math.atan2(d2y, d2x) - Math.atan2(d1y, d1x));
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    angles.push(diff);
  }

  const restThresholdMs = 1500;
  const gaps = [];
  for (let i = 1; i < objects.length; i++) {
    const dt = (objects[i].time - objects[i - 1].time) / clockRate;
    if (dt > 0 && dt < restThresholdMs) gaps.push(dt);
  }

  if (angles.length < 2 && gaps.length < 2) return 0;

  const angleSignal = angles.length >= 2 ? stdev(angles) / Math.PI : 0;
  const rhythmSignal =
    gaps.length >= 2 && mean(gaps) > 0
      ? Math.min(1, stdev(gaps) / mean(gaps))
      : 0;

  return 0.6 * stars * Math.min(1, angleSignal * 1.6 + rhythmSignal * 0.6);
}

export function computeSpeed(speed) {
  return speed * 1.3;
}

export function computePrecision(radius, greatHitWindowMs) {
  const baseRadiusAtCs4 = 36.48;
  const baseWindowAtOd8 = 31.5;
  if (!radius || !greatHitWindowMs) return 0;
  const radiusFactor = baseRadiusAtCs4 / radius;
  const windowFactor = baseWindowAtOd8 / greatHitWindowMs;
  return 5 * radiusFactor * windowFactor;
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}
