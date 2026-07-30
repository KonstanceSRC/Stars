import init, {
  Beatmap,
  Difficulty,
  BeatmapAttributesBuilder,
} from "./vendor/rosu_pp_js.js";
import {
  computeStamina,
  computeTech,
  computePrecision,
  computeSpeed,
  round2,
} from "./rating-math.js";
import { parseHitObjects } from "./osu-parser.js";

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

    const ratings = {
      stars: round2(attrs.stars),
      aim: round2(attrs.aim ?? 0),
      speed: round2(computeSpeed(attrs.speed ?? 0)),
      stamina: round2(
        computeStamina(attrs.aim ?? 0, attrs.speed ?? 0, objects, beatmapAttrs.clockRate)
      ),
      precision: round2(
        computePrecision(radius, beatmapAttrs.odGreatHitWindow)
      ),
      tech: round2(
        computeTech(objects, radius, attrs.stars ?? 0, beatmapAttrs.clockRate)
      ),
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
