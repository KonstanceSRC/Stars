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
