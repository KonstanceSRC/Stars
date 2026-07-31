export function parseHitObjects(osuText) {
  const lines = osuText.split(/\r?\n/);
  let inHitObjects = false;
  const objects = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("[")) {
      inHitObjects = line === "[HitObjects]";
      continue;
    }
    if (!inHitObjects) continue;

    const parts = line.split(",");
    if (parts.length < 4) continue;

    const type = parseInt(parts[3], 10);
    if (Number.isNaN(type) || type & 8) continue;

    const x = parseFloat(parts[0]);
    const y = parseFloat(parts[1]);
    const time = parseFloat(parts[2]);
    if (Number.isNaN(x) || Number.isNaN(y) || Number.isNaN(time)) continue;

    objects.push({ x, y, time });
  }

  objects.sort((a, b) => a.time - b.time);
  return objects;
}

export function parseTimingPoints(osuText) {
  const lines = osuText.split(/\r?\n/);
  let inTimingPoints = false;
  const points = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("[")) {
      inTimingPoints = line === "[TimingPoints]";
      continue;
    }
    if (!inTimingPoints) continue;

    const parts = line.split(",");
    if (parts.length < 2) continue;

    const time = parseFloat(parts[0]);
    const beatLength = parseFloat(parts[1]);
    if (Number.isNaN(time) || Number.isNaN(beatLength)) continue;
    const uninherited = parts.length >= 7 ? parts[6] === "1" : beatLength > 0;

    points.push({ time, beatLength, uninherited });
  }

  points.sort((a, b) => a.time - b.time);
  return points;
}
