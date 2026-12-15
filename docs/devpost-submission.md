# Devpost submission — Shade

Everything to paste, in order: links, each form field, video, gallery, and the upload checklist.

## Links

| What | Where |
| --- | --- |
| Live demo | <https://shade-s5p9up-preview.freebuff.site> |
| Code (GitHub) | <https://github.com/ashtonfang1/genhacks> |
| Film file (2:50, 1080p60, 54 MB) | `docs/demo.mp4` — upload to YouTube or Vimeo, embedding on |
| Film on GitHub | <https://github.com/ashtonfang1/genhacks/blob/main/docs/demo.mp4> |
| Download pack (56 MB, everything in one zip) | <https://github.com/ashtonfang1/genhacks/raw/main/docs/shade-devpost-files.zip> |
| Zip for Devpost's Upload a File field (under 35 MB) | `docs/shade-devpost-upload.zip` |
| Poster / video thumbnail | `docs/demo-poster.png` |
| Track | Healthcare & Environmental |

The live demo runs on Freebuff Sites at the preview address above. That address is public and is the link to use. The reserved production address `https://shade-s5p9up.freebuff.site` is not published.

## Form fields

**Project name:** Shade

**Tagline (one line):** A heat plan, not a heat warning.

**Track:** Healthcare & Environmental

### Inspiration

Heat is the deadliest weather hazard in many countries, and the people who face it cannot stay home: construction crews, farm workers, kitchen staff, delivery riders, school sports teams. What they get is a warning: a number, a colour, a headline. Nobody tells them when to work, when to rest, or how much water to bring. Most heat tools are built for safety officers with a WBGT meter, not for the person holding the clipboard at 6 a.m. We wanted to answer the only question a foreman has on a hot morning: what can we actually do today?

### What it does

Shade turns an hourly weather forecast into a work plan for hot work. It estimates the real heat load (WBGT) for every hour from temperature, humidity, sun and wind, applies the published ACGIH screening limit for the job, and solves a time-weighted average for the work share that keeps each hour under the limit, assuming rest happens in shade. The result is a shift on the clock: 3 h 20 min on the clock, 4 h 40 min in shade, 6 breaks starting at 10:35, each with its minutes and its water.

Five pages share one job:

- **Plan** — the verdict, the shift card, the heat curve, the timeline, every break time, the hourly table, and the print and share tools.
- **Conditions** — the whole day on one curve, and the best start times. It tests every half-hour start and finds the window with the most time on the clock: 5 h 10 min from 06:00, 1 h 50 min more than the 08:00 start.
- **Job** — five inputs: workload, sun, shift, crew, and acclimatisation. Four people means 10.0 L of water; the Guide and the print card add “Bring 1 × 18 L jug.” Not acclimatised drops the limit from 28.0 °C to 25.0 °C, and the plan gets stricter.
- **Guide** — water, rest, the two heat emergencies, and the first ten minutes of a heat-stroke response.
- **Method** — the formulas, the ACGIH limits, a glossary (“Words used here”), and the sources.

**Ask Shade** answers in plain words and edits the plan live ("How many breaks?", "I am not acclimatised"). Every answer is calculated, not generated. The plan prints on one A4 page, becomes a short crew message, and fits in a share link. No account, no API key, no backend.

### How we built it

React 18, TypeScript and Vite: five pages on a small hash router, custom SVG charts that work with a mouse, a finger and the keyboard. WBGT uses the Ono & Tonouchi (2014) regression in sun and the standard 0.7 / 0.3 wet-bulb form in shade, with the Stull (2011) wet-bulb fit. Limits come from the ACGIH screening criteria. The plan solves the work share hour by hour, rounds down to 5-minute steps so it never overstates safe work, and turns it into clock blocks, break water, crew totals and 18 L jugs.

Ask Shade parses a small set of intents and edits the same job state. Live forecast and place search use Open-Meteo, free and keyless; two real archive days are bundled so the demo works offline. 51 unit tests cover the formulas, the limits table, plan invariants, clock blocks, water, crew totals, units, share links, the crew message, routing and saved settings. The app is a static site hosted on Freebuff Sites.

The 2:50 film is built with our own pipeline: an HTML motion stage rendered frame by frame at 60 fps, the real app captured with Chrome's screencast at slow speed so 60 fps playback is smooth, an original score written in numpy, and a local Kokoro voice.

### Challenges we ran into

- Turning a single threshold number into a schedule that is honest. We solve the time-weighted average for each hour, assume rest in shade, round down to 5 minutes, and say "stop" when even the shade is over the limit instead of inventing a break.
- Getting a real heat load without a WBGT meter: choosing published formulas for sun and shade, and showing the work on the Method page.
- Keeping the screen and the print card the same thing: one design language, a field docket with warm paper, safety orange, a shift tape and a hatched over-limit zone.
- Making the film look and sound right at 1920 × 1080 and 60 fps without a screen recorder: a deterministic motion stage, lossless capture of the app, and a score ducked under the voice.

### Accomplishments that we're proud of

- A real day, solved in front of you: Toronto, 23 June 2025, 36 °C peak gives 3 h 20 on the clock, 4 h 40 in shade, six timed breaks with water, 2.5 L per person.
- It finds a better window: same shift, cooler hours, 5 h 10 on the clock from 06:00, almost two extra hours of work.
- It is honest when there is no safe work: the stop branch says 0 min on the clock, even in shade.
- A crew can use the output without the app: one printed page for the wall, a short message for the phone, a link that reopens the job.
- 51 unit tests, no backend, no accounts, no API keys, and a 2:50 film inside the 3-minute limit.

### What we learned

- A warning is not an instruction. People do not need another number; they need the next hour on the clock, the next break, and the water to bring.
- The best heat advice is about time and shade. Resting somewhere cooler buys back minutes of work.
- "Stop" is a valid plan. Saying when no split can make an hour safe builds more trust than always giving a number.
- A tool for a job site has to look like the job site. A docket that prints well beats a dark dashboard.

### What's next for Shade

- Accept a WBGT meter or a local sensor reading and blend it with the forecast.
- One job with several crews, start times and locations, with alerts.
- Link each limit to the local regulation, not only ACGIH.
- Translations (Spanish, French, Punjabi, Tagalog) and larger print.
- A phone-first offline mode for crews with weak signal at the site.

### Built With

reactjs, typescript, vite, vitest, html5, css3, svg, lucide-react, open-meteo, freebuff-sites, kokoro, ffmpeg, playwright

### Try it out (for judges)

Open the live demo: <https://shade-s5p9up-preview.freebuff.site>. It opens on a real heat-wave day (Toronto, 23 June 2025, 35.6 °C), so it works with no network. Do these steps in order.

1. **Plan** — read the verdict: 3 h 20 on the clock, 4 h 40 in shade, 6 breaks, 2.5 L per person. Scroll for the timeline, every break with water, and the hourly table.
2. **Conditions** — the heat curve, the coolest hours, and the ranked start times: 06:00 gives 5 h 10 on the clock (+1 h 50).
3. **Ask Shade** — open it from the header. Tap "How many breaks?": the answer says you get 6 breaks, 25 to 55 minutes each, starting at 10:35. Tap "I am not acclimatised": the answer explains the stricter limit, and the plan resets to 0 min on the clock.
4. **Job** — press **Reset** to return to the default day, then press + under Crew three times: water becomes 10.0 L for four people. (The Guide page and the print card add "Bring 1 × 18 L jug.") Switch **Acclimatised** off: the limit drops from 28.0 °C to 25.0 °C and the plan becomes stop work, 0 min on the clock.
5. **Print** — press **Reset** on Job to return to the default day. On **Plan**, press **Print the shift card** for the one-page A4 output, or copy the crew message.
6. **Stop branch** — on Job choose **Phoenix**, **Heavy**, **not acclimatised**, shift 12:00–16:00: the plan shows 0 min on the clock, 4 h stopped, limit 24.0 °C.
7. **Units and phone** — switch **°C / °F** in the header; make the window narrow for the phone layout with the bottom tab bar.
8. **Live forecast** — on **Job**, press **Live**: the badge changes to LIVE FORECAST and the plan uses today's weather for Toronto. Search for any other city to load its forecast (Open-Meteo, free, no key).

## Additional info (for judges and organizers)

This part of the Devpost form asks two things. Both are optional.

- **Upload a File (limit 35 MB)** — an extra file for judges. The full pack `docs/shade-devpost-files.zip` is 56 MB, so it does not fit here. Upload `docs/shade-devpost-upload.zip` instead (under 35 MB): it holds a 720p copy of the film, the ten gallery images, the shift-card PDF, the docs and the film scripts, plus `START-HERE.txt` with the links. If you leave this empty, judges can still open the live demo and the video link.
- **Sponsor / Special Prizes** — the prize categories you want to be considered for. Select **Healthcare & Environmental track winner** only. Do not select the other tracks: the rules say to pick one track, and Shade fits Healthcare & Environmental. Do not select **Best Use of Deployxa**: Shade is not deployed on Deployxa.

## Video

Upload `docs/demo.mp4` (2 min 50 s, 1920 × 1080, 60 fps, 54 MB) to YouTube or Vimeo. Turn embedding on. Use `docs/demo-poster.png` as the thumbnail. Paste the link into **Video demo link**. The film is inside the 3-minute limit of the rules.

## Gallery

Ten images, in this order. They are in `docs/shade-devpost-files.zip` under `gallery/`. Drag all ten into Devpost → Project details → Image gallery.

1. `01-plan.png` — Plan page: the verdict and the shift card
2. `02-conditions.png` — Conditions page: the heat curve and the best start times
3. `03-shift-card.png` — The printed one-page shift card
4. `04-stop-branch.png` — Stop day: even the shade is over the limit
5. `05-job.png` — Job page: the five inputs
6. `06-guide.png` — Guide page: water, rest and heat emergencies
7. `07-method.png` — Method page: formulas, limits and sources
8. `08-mobile.png` — Phone layout
9. `09-film-poster.png` — Film poster (also use it as the video thumbnail)
10. `10-film-scenes.png` — The ten scenes of the film

## Checklist, start to finish

1. Upload `docs/demo.mp4` to YouTube or Vimeo with embedding on and `docs/demo-poster.png` as the thumbnail. Copy the watch link.
2. Download `docs/shade-devpost-files.zip` and unzip it. Everything below is inside.
3. On Devpost, press **Join hackathon**, then **Submit project**. Track: **Healthcare & Environmental**.
4. Paste the project name, the tagline and every field from this file.
5. Add links: live demo, GitHub repo, and the video link.
6. Add the Built With tags.
7. Upload the ten gallery images in order (from `gallery/` in the full pack).
8. In **Additional info**: upload `docs/shade-devpost-upload.zip` under **Upload a File**, and select **Healthcare & Environmental track winner** under **Sponsor / Special Prizes**.
9. Add every teammate on Devpost (only you if solo).
10. Press Preview, check every link opens, then Submit.
11. Deadline: **26 December 2026, 5:00 PM ET**.
