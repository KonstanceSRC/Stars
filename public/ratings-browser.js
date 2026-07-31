import init, {
  Beatmap,
  Difficulty,
  BeatmapAttributesBuilder,
} from "./vendor/rosu_pp_js.js";
import {
  analyze,
  computeAimSpeed,
  computeStamina,
  computeTech,
  computeReading,
  computeOverall,
  round2,
} from "./rating-math.js";
import { parseHitObjects, parseTimingPoints } from "./osu-parser.js";

let ready = null;

export function initRatings() {
  if (!ready) {
    ready = init({
      module_or_path: new URL("./vendor/rosu_pp_js_bg.wasm", import.meta.url),
    });
  }
  return ready;
}

export function computeRatings(osuFileText, modsNumber) {
  const map = new Beatmap(osuFileText);
  try {
    const difficulty = new Difficulty({ mods: modsNumber });
    const attrs = difficulty.calculate(map);

    const beatmapAttrs = new BeatmapAttributesBuilder({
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
