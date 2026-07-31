# osu! MSR Overlay

A little overlay that sits on your screen at song select and tells you what a map is actually going to throw at you, instead of just spitting out one star number and leaving you to guess.

![node](https://img.shields.io/badge/node-%3E%3D18-339933?style=flat-square&logo=node.js&logoColor=white)
![osu!](https://img.shields.io/badge/osu!-stable-ff66aa?style=flat-square&logo=osu&logoColor=white)
![tosu](https://img.shields.io/badge/requires-tosu-1e1e2e?style=flat-square)
![license](https://img.shields.io/badge/license-ISC-lightgrey?style=flat-square)

---

## What this actually is

You know how a 6.3★ map can mean fifty different things depending on the mapper? Could be a jump map, could be a stream map, could be some low AR reading nightmare that's technically "easy" on paper. Star rating flattens all of that into one number and calls it a day.

This overlay reads whatever map you're hovering over in osu! (through [tosu](https://tosu.app)) and breaks it down into five separate stats plus one overall number, so you can actually tell *why* a map is hard before you click into it.

Panel only shows up while you're sitting at song select. It disappears once you load into a map, so it's not in your way during actual gameplay.

## The stats, explained without the math

<details>
<summary><b>KSR</b> — the big number at the bottom</summary>

Stands for Kon Standard Rating. This is the overall difficulty number, but it's built from the five stats below, not from osu!'s star rating. Two maps can share the same star rating and end up with pretty different KSR depending on what they're actually made of.
</details>

<details>
<summary><img src="https://img.shields.io/badge/-AIM-ff6b8b?style=flat-square" height="18"> — jumps and spacing</summary>

How much your cursor has to fling around the screen, and how nasty the angles are. A map full of wide but predictable jumps rates lower here than a map with the same spacing but awkward, uncomfortable direction changes — because once you're used to reading spacing, distance stops being the hard part. Angle does.

Short one-off aim bursts (under about 3 seconds) don't count here — those get counted as speed instead, since they play more like a quick flick than a sustained aim section.
</details>

<details>
<summary><img src="https://img.shields.io/badge/-SPEED-4fc3f7?style=flat-square" height="18"> — how fast you have to click</summary>

Stream density, bpm, and how consistent the rhythm is. A plain, honest, wall-to-wall stream already scores well here on bpm and density alone. Irregular timing or jumpy bursts stacked into a fast section push it even higher.

Maps that are genuinely fast *and* stream-heavy get bumped above their aim rating on purpose — but a map just having a high bpm isn't enough by itself. Plenty of high bpm maps are still aim maps first.
</details>

<details>
<summary><img src="https://img.shields.io/badge/-STAMINA-ffb74f?style=flat-square" height="18"> — how much it wears you out</summary>

Either you've got a genuinely exhausting stream burst somewhere in the map, or it's a long map that keeps stacking tech on you without giving you a real break. Whichever of those two hits harder is what drives the number. A short, spicy burst with a long break after it won't rate as high here as something that just doesn't let up.
</details>

<details>
<summary><img src="https://img.shields.io/badge/-READING-81c784?style=flat-square" height="18"> — can you actually see the notes coming</summary>

This isn't about clicking accurately — CS and AR are already sitting right next to it on the panel, you can see that for yourself. This is about how much the map leans on low AR or EZ mod to make you struggle with recognizing patterns before they're on top of you, rather than leaning on your mechanics.
</details>

<details>
<summary><img src="https://img.shields.io/badge/-TECH-ba68f8?style=flat-square" height="18"> — the stuff that just feels wrong</summary>

Weird angle changes, inconsistent rhythm, bpm changes mid-map, and notes that don't quite line up with the music the way you'd expect ("ghost notes"). Basically anything that makes a section feel unintuitive even if it's not fast or far.
</details>

<details>
<summary>FL — only shows up when it matters</summary>

Flashlight rating, taken straight from the underlying difficulty calc. Only appears on the panel at all if the map or your mods actually have flashlight in play.
</details>

---

## Requirements

- osu! (stable) actually running
- [tosu](https://tosu.app) installed and running — this is what reads live game state and serves the map file to the overlay
- Node.js 18+ (only needed for the sanity-check test harness, not to run the overlay itself)
- OBS, or literally any browser window, if you want to look at it while you play

## Installation

<details open>
<summary><b>Option A — run it through tosu (recommended)</b></summary>

tosu can serve custom overlays directly, which is what this is built around by default.

1. Clone this repo (or just grab the `public/` folder).
2. Drop the `public/` folder into your tosu counters directory. Check your installed tosu version's docs for the exact path — it's usually somewhere under tosu's config/data folder.
3. Point an OBS Browser Source (or a regular browser tab) at the URL tosu gives that folder. It'll usually look something like `http://127.0.0.1:24050/<your-folder-name>/`.
4. Set the source width to around 360px, enable transparent background if you're using OBS, and you're done. Open osu!, sit at song select, watch the numbers show up.

</details>

<details>
<summary><b>Option B — run it as a plain static site</b></summary>

If you'd rather not deal with tosu's counters folder, you can host `public/` yourself with any static file server.

```bash
cd public
npx serve .
```

Because the page isn't being served from tosu's own address anymore, you need to tell it where tosu actually lives. Add `?tosuHost=127.0.0.1:24050` (or whatever host/port your tosu is running on) to the URL:

```
http://localhost:3000/?tosuHost=127.0.0.1:24050
```

</details>

<details>
<summary>Just want to see what it looks like without opening osu!?</summary>

Add `?demo` to the URL and it'll render with a fake beatmap so you can check sizing/position without needing tosu connected at all.

```
http://localhost:3000/?demo
```

</details>

## Testing the rating math on its own

There's a small set of synthetic beatmaps under `test-maps/` built specifically to poke at each stat (pure jump map, pure stream map, a burst-and-rest map, and so on). Useful if you're tweaking the formulas and want a quick sanity check without alt-tabbing into osu!.

```bash
npm install
node test-maps/run.mjs
```

Prints a table of KSR/aim/speed/stamina/reading/tech for every fixture in that folder.

## How it's laid out

```
public/
  index.html          the overlay page itself
  client.js            connects to tosu, decides when the panel is visible, renders the bars
  ratings-browser.js   glue between the wasm difficulty calc and the rating math, for the browser
  rating-math.js       all the actual aim/speed/stamina/reading/tech/KSR formulas
  osu-parser.js        pulls hit objects and timing points out of a raw .osu file
  vendor/               bundled rosu-pp wasm build
  style.css

ratings.js              same rating math, wired up for Node instead of the browser (used by the test harness)
test-maps/               synthetic .osu fixtures + the script that runs ratings.js against all of them
```

## A note on accuracy

These formulas are tuned by feel against a handful of maps, not derived from any official diffcalc research. If a rating looks off for a specific map, that's genuinely useful — it means something in the heuristics needs adjusting, not that you're reading it wrong.

## License

ISC
