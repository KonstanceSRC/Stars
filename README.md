# S.T.A.R.S. (Star Rating Totally Ain't Right, Sorry)

An overlay for tosu! that shows in real-time the difficulty of maps on a per-skillset basis in lieu of the standard osu! star rating system. 

Rather than depend on an arbitrary number, **S.T.A.R.S.** analyzes `.osu` beatmaps directly and produces a live, visual radar graph that displays the specific skills needed for the beatmap.

---

## Features

- **Real-Time Map Parsing:** Automatically fetches and processes raw `.osu` file data the instant a song is selected.
- **Skillset Breakdown:** Separates difficulty into distinct metrics:
  - **Snap Aim:** Evaluates high-distance spatial jumps over short time intervals.
  - **Flow Aim:** Measures smooth, continuous circular motion across streams and sliders.
  - **Tapping Speed:** Tracks sustained high-BPM stream density and intervals.
  - **Precision & Reading:** Accounts for small Circle Size (CS), high Object Density, and extreme Approach Rates (AR).
- **Visual Radar Chart:** Clean, customizable Chart.js radar chart designed for stream overlays or game HUDs.
- **tosu! WebSocket Integration:** Subscribes to memory updates to react instantly to song choices and active modifiers.

---

## Technical Stack

- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **Visualization:** Chart.js (Radar Chart Engine)
- **Data Pipeline:** WebSocket API & HTTP endpoint integration with `tosu!`

---

## License

Distributed under the MIT License. See `LICENSE` for more information.
