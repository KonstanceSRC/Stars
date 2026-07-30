import { readFile, readdir } from "node:fs/promises";
import { computeRatings } from "../ratings.js";

const dir = new URL(".", import.meta.url).pathname;
const files = (await readdir(dir)).filter((f) => f.endsWith(".osu")).sort();

const rows = [];
for (const f of files) {
  const text = await readFile(dir + f, "utf8");
  const r = await computeRatings(text, 0);
  rows.push({ file: f, ...r });
}

const cols = ["file", "stars", "aim", "speed", "stamina", "precision", "tech"];
const widths = cols.map((c) =>
  Math.max(c.length, ...rows.map((r) => String(r[c]).length))
);

const line = (vals) =>
  vals.map((v, i) => String(v).padEnd(widths[i])).join(" | ");

console.log(line(cols));
console.log(widths.map((w) => "-".repeat(w)).join("-|-"));
for (const r of rows) {
  console.log(line(cols.map((c) => r[c])));
}
