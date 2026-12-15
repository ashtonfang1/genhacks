# Shade

**A heat plan, not a heat warning.**

Shade turns an hourly weather forecast into a work/rest plan for people who work in the heat — outdoor crews, warehouse staff, groundskeepers, coaches, and student athletes.

Most heat tools tell you a number or a colour. Shade tells you **when to work, when to stop, how much water to bring for the crew, and what to tell everyone** — then gives you a one-page card to print or a message to send.

**Live demo:** <https://shade-s5p9up-preview.freebuff.site> — open it in any browser. No install, no account.

![The Shade Plan page: a 3 h 20 min heat plan for an 8-hour shift in a Toronto heat wave](docs/screenshot.png)

---

## The problem

Heat is the deadliest weather hazard in many countries, and the people most exposed are people who cannot choose to stay home: construction crews, farm workers, kitchen staff, delivery riders, and school sports teams.

The advice they get is usually a warning, not an instruction. "Heat advisory, feels like 41 °C." That does not answer the only question a supervisor has at 6 a.m.: *what can we actually do today?*

Existing workplace tools are built for safety officers with a WBGT meter. They are not built for the person holding the clipboard.

## What Shade does

1. **Estimates the real heat load.** It computes wet-bulb globe temperature (WBGT) for every hour from air temperature, humidity, solar radiation and wind — not just air temperature.
2. **Applies a published limit.** It uses the ACGIH heat-stress screening criteria for the workload (light, moderate, heavy) and acclimatisation, and shows the exact limit for the job.
3. **Builds the shift.** It solves a time-weighted average for the work share that keeps each hour at or under the limit, assuming rest happens in shade or a cool room. The result is rounded down to 5-minute steps, so it can go on a whiteboard without ever overstating safe work.
4. **Turns the split into clock times.** The Plan page shows a timeline and the exact break times: *10:35–11:00, 25 minutes in shade, 250 ml*. No arithmetic for the foreman.
5. **Sizes the water for the crew.** Enter the number of people and Shade gives water per person, total litres and 18-litre jugs.
6. **Finds a better window.** It tests every half-hour start and offers the one with the most time on the clock.
7. **Prints and shares.** A one-page shift card (print or PDF), a short crew message for a text or radio call, and a link that reopens the same job on another phone.
8. **Answers questions and edits the plan.** The built-in planner assistant takes "start at 6am", "how many breaks?", "how much water?" or "I am not acclimatised" and recomputes the plan under you. Every answer is calculated, not generated.

## The app

Five pages, one shared job:

- **Plan** — the verdict, the shift card, the heat curve, the shift timeline, every break time, the hourly detail and the share tools.
- **Conditions** — the full heat curve, the coolest two hours, the shade bonus, the best start times and a table of every hour.
- **Job** — place search, live or sample day, job presets, crew size, work type, sun exposure, shift hours and acclimatisation.
- **Guide** — water, rest, acclimatisation, the two heat emergencies, the first ten minutes of a heat-stroke response, higher-risk workers and the post-shift checks.
- **Method** — the formulas, the ACGIH limits, a glossary, seven common questions and the sources.

The job is saved in this browser and is the same on every page. Change it on **Job**; the assistant opens from any page and edits that job. A **°C / °F** switch in the header changes every temperature, including the chart axis.

Visually, Shade is a **site docket**, not a dashboard: warm paper, black rules, safety orange, a job strip on every page, a printed shift tape and a hatched over-limit zone. The screen and the print card share one language.

![The Conditions page: the heat curve, the coolest hours, the best start times and an hourly table](docs/screenshot-conditions.png)

### Take it to site

- **Print the shift card** gives one A4 page for a normal 8-hour shift, with the job, the numbers, the shift timeline, every break, the hourly split, water for the crew, the first ten minutes of a heat-stroke response, higher-risk workers, the after-shift checks and the pre-shift checks. It prints from any page. `docs/shift-card.pdf` is a real example. Use "Save as PDF" in the print dialog for a file.
- **Copy the crew message** gives a short plain-text brief that fits in a text message or a radio call.
- **Copy the job link** puts the settings in the URL. It opens the same job on another phone and fetches the live forecast again, so the link is honest about what it carries.

[Open the printed one-page shift card (PDF)](docs/shift-card.pdf)

![The one-page shift card](docs/print-preview.png)

### When there is no safe work

If even the shade is over the limit, Shade does not invent a break. It says stop, gives the hours, and tells the crew to move the job or use a cooled room.

![The stop-day plan: 0 min on the clock, 4 h stopped, even shade over the limit](docs/screenshot-stop.png)

## Try the demo

Open the live demo: <https://shade-s5p9up-preview.freebuff.site>. It opens on a **real heat-wave day** (Toronto, 23 June 2025, 35.6 °C) so the product works with no network. Go to **Job** and press **Live** to load today's forecast for any city, or switch to the Phoenix sample for dry extreme heat. Or run it on your machine (see [Run it](#run-it)).

- Drag or tap the heat curve to inspect any hour.
- Read the break times and the timeline on **Plan**.
- Change the crew size on **Job**: water totals and jugs update at once.
- Switch **°C / °F** in the header.
- Press **Print the shift card** on **Plan**, or open the crew message and copy it.
- Press **Ask Shade** in the header and ask "how many breaks?".
- Press **Move the start** on **Plan**, or pick another window on **Conditions**.
- Switch to **Phoenix**, **Heavy**, **not acclimatised**, 12:00–16:00 to see the stop branch.
- Open the [3-minute narrated film](docs/demo.mp4). It is 2:50 long at 1920 × 1080 and 60 fps: designed motion cards, real app motion, a new voiceover and an original score. The [poster](docs/demo-poster.png) is the thumbnail, and the [voiceover script and timings](docs/demo-vo.md) are in the docs.

![The demo film title card: Shade, a heat plan, not a heat warning](docs/demo-poster.png)

A phone gets the same pages with a bottom tab bar. The layout is tested at 1440 px and 390 px.

## How the numbers are made

**Outdoor WBGT** (in direct sun):

```
WBGT = Ono & Tonouchi (2014) regression on T, RH, global solar radiation, wind
```

This is the method behind Japan's national heat-index service. It is fitted to years of globe-temperature observations and only valid up to about 900 W/m² of solar radiation, so solar input is clamped there.

**Shaded / indoor WBGT** (standard form, no solar load):

```
WBGT = 0.7 · T_wet + 0.3 · T_air
```

with wet-bulb temperature from the Stull (2011) fit.

**Your limit** comes from the ACGIH screening criteria (WBGT °C, by workload and acclimatisation). For acclimatised moderate work that is 28.0 °C; the app shows the screening row for the selected job.

**The work share** is solved, not looked up:

```
f · WBGT_work + (1 − f) · WBGT_shade ≤ limit
```

Resting somewhere cooler than the work is what buys back minutes. If even the rest spot is over the limit, the plan says stop work, because no split can make that hour safe.

Heat index (NWS Rothfusz) is computed too, for people who think in "feels like".

The app shows its work on the **Method** page, including the limits table, the time-weighted average, a glossary and the sources.

## Stack

- **React 18 + TypeScript + Vite** — five pages with a small hash router, no backend, no accounts, no API keys.
- **Custom SVG charts** — no chart library; the curve is drawn to the container width and works with a mouse, a finger and the keyboard.
- **Field-docket design** — Anton and IBM Plex on warm paper, a black job strip, numbered break rows, a printed shift tape and a hatched heat chart. No dark dashboard, no stock cards.
- **Lucide icons** — one small icon set across the new controls and actions.
- **Saved job** — place, hours, workload, acclimatisation, crew and units live in this browser. Nothing is uploaded.
- **Share links** — the job is encoded in the URL with `btoa`, so a link needs no server or account.
- **Print styles** — a dedicated `@media print` sheet, not a screenshot of the app.
- **Vitest** — **51 unit tests** for the heat formulas, the limits table, plan invariants, clock blocks, break water, crew totals, units, share links, the crew message, routing and saved settings.
- **Open-Meteo** — free hourly forecast and place search, with no key. Two real archive days are bundled so the demo works offline.
- **Static hosting** — `npm run build` writes `dist/`, served by a one-line worker on Freebuff Sites (`site/`).

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # 51 tests
npm run build    # typecheck + production build
```

Regenerate the bundled sample days (needs network):

```bash
node scripts/fetch-samples.mjs
```

## Limits, honestly

- This is a **screening tool**, not a measurement and not medical advice.
- WBGT is estimated from weather data at a grid cell, not measured on your site. Treat it as ±1 °C and measure on site when the decision is close.
- The plan assumes workers are hydrated, healthy, and wearing normal work clothing. It is not a substitute for a trained safety officer, a heat-illness response plan, or medical care.
- The ACGIH values are screening criteria, not a prescription of legal work/rest periods. Local rules differ.
- A shared link carries the job settings, not the forecast. A live plan is fetched again on the other device, so its numbers can change.
- The crew size changes water and jugs only. It does not model different people's fitness, medication or clothing.

## Sources

- CCOHS, *Hot Environments — Assessment and Control Measures*, Table 1 (ACGIH screening criteria).
- ACGIH, *TLVs and BEIs* — heat stress.
- Stull, R. (2011), *Wet-Bulb Temperature from Relative Humidity and Air Temperature*, J. Appl. Meteor. Climatol. 50, 2267–2269.
- Ono, M. & Tonouchi, M. (2014), *WBGT estimation from standard weather data*, J. Japan Soc. Hydrol. Water Resour.
- NIOSH (2016), *Criteria for a Recommended Standard: Occupational Exposure to Heat and Hot Environments*; CDC/NIOSH heat-stress recommendations.
- ISO 7243, *Ergonomics of the thermal environment — Assessment of heat stress using the WBGT index*.
- Open-Meteo, *Historical Weather API* and *Forecast API*.

## Built for

**GenHacks 2026** — track: Healthcare & Environmental. See [docs/hackathon.md](docs/hackathon.md) for the submission brief and [docs/demo-script.md](docs/demo-script.md) for the shot list. The 2:50 narrated film (1920 × 1080, 60 fps) is in [docs/demo.mp4](docs/demo.mp4), with a [poster](docs/demo-poster.png). Live demo: <https://shade-s5p9up-preview.freebuff.site>. Every Devpost field is ready to paste in [docs/devpost-submission.md](docs/devpost-submission.md).
