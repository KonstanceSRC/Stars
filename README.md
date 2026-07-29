# S.T.A.R.S. (Star Rating Totally Ain't Right, Sorry)

A real-time **tosu!** overlay that replaces osu! standard's single star rating with a detailed breakdown of map difficulty across specific skillsets. 

Instead of relying on one arbitrary number, **S.T.A.R.S.** parses raw `.osu` beatmap files on the fly and renders a live visual radar chart showing exactly what skills a map demands.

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
