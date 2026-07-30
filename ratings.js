import * as rosu from "rosu-pp-js";
import {
  computeStamina,
  computeTech,
  computePrecision,
  computeSpeed,
  round2,
} from "./public/rating-math.js";
import { parseHitObjects } from "./public/osu-parser.js";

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
