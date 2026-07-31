import * as rosu from "rosu-pp-js";
import {
  analyze,
  computeAimSpeed,
  computeStamina,
  computeTech,
  computeReading,
  computeOverall,
  round2,
} from "./public/rating-math.js";
import { parseHitObjects, parseTimingPoints } from "./public/osu-parser.js";

export async function computeRatings(osuFileText, modsNumber) {
  const map = new rosu.Beatmap(osuFileText);
  try {
    const difficulty = new rosu.Difficulty({ mods: modsNumber });
    const attrs = difficulty.calculate(map);

    const beatmapAttrs = new rosu.BeatmapAttributesBuilder({
      map,
      mods: modsNumber,
    }).build();

    const radius = 54.4 - 4.48 * beatmapAttrs.cs;
    const objects = parseHitObjects(osuFileText);
    const timingPoints = parseTimingPoints(osuFileText);
    const analysis = analyze(objects, radius, timingPoints, beatmapAttrs.clockRate);

    const { aim, speed } = computeAimSpeed(analysis, objects, radius, beatmapAttrs.ar);
    const tech = computeTech(analysis, objects, radius);
    const stamina = computeStamina(analysis, objects, tech, beatmapAttrs.clockRate);
    const reading = computeReading(beatmapAttrs.ar, modsNumber);

    const ratings = {
      ksr: round2(computeOverall({ aim, speed, stamina, tech })),
      aim: round2(aim),
      speed: round2(speed),
      stamina: round2(stamina),
      reading: round2(reading),
      tech: round2(tech),
      flashlight: round2(attrs.flashlight ?? 0),
      cs: round2(beatmapAttrs.cs),
      ar: round2(beatmapAttrs.ar),
      od: round2(beatmapAttrs.od),
    };

    beatmapAttrs.free();
    attrs.free();
    difficulty.free();

    return ratings;
  } finally {
    map.free();
  }
}
