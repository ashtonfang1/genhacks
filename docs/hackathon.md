# GenHacks 2026 — submission brief

Virtual, public, student hackathon. Short version of the official pages.

## Dates and eligibility

- Build window: **1 November – 26 December 2026, 5:00 PM Eastern**.
- Ages 13+, students only, all countries (usual Devpost exceptions).
- Solo or any team size.
- New projects only. Open-source libraries, APIs, templates and AI tools are allowed if listed on the project page.

## Track

**Healthcare & Environmental** — does the project affect people's health and wellbeing, or the environment?

Shade fits: heat illness is a health outcome, and the tool targets the people most exposed to a warming climate.

## What to submit

- [ ] A project page with name, what it does, how it was built, and the tools used.
- [ ] A demo video of **up to 3 minutes**, on YouTube or Vimeo, with embedding on, showing the project working.
- [ ] A link to the code (this repository).
- [ ] The chosen track.
- [ ] Every team member added on Devpost.

Deadline: **26 December 2026, 5:00 PM ET**. Late entries are not judged.

## Judging

| Criterion | Weight |
| --- | --- |
| Impact — does it solve a real problem for the track? | 25 % |
| Technical execution — does it work, and how much was built? | 25 % |
| Creativity — how original is the idea or approach? | 25 % |
| Presentation — do the video and page explain it clearly? | 25 % |

## How this project answers each criterion

- **Impact.** Heat is the leading weather-related cause of death. Shade targets people who must work in it, and answers the question they actually have: how much work is safe, hour by hour. It goes further than a number: clock times for every break, water for the whole crew, a printable shift card, and a message to send.
- **Technical execution.** A real WBGT model, the ACGIH criteria, a time-weighted-average solver, an optimiser for start times, a clock-block schedule, crew water totals, °C/°F display, share links, print styles, an assistant that edits the plan, **51 unit tests**, and a five-page responsive app with no backend.
- **Creativity.** Existing tools report a number; Shade returns a schedule, assumes rest in shade, shows what a cooler start is worth, and turns the result into something a crew can use: a card on the wall and a message on the phone. The interface is a **field docket** — paper, safety orange, a shift tape, numbered breaks and a hatched over-limit zone — not another dark dashboard.
- **Presentation.** Five pages that share one job: the plan, conditions, the job, the guide and the method. A black job strip carries the place, date, shift and crew on every page. A one-page print card for a normal shift and a demo PDF show the output. A 2:50 narrated film at 1920 × 1080 and 60 fps is in `docs/demo.mp4`; the shot list is in `docs/demo-script.md`.

## Files for the submission

- Live demo — <https://shade-s5p9up-preview.freebuff.site> (static app on Freebuff Sites; the worker and manifest are in `site/`).
- `docs/devpost-submission.md` — every Devpost field ready to paste, links, gallery order and the upload checklist.
- `docs/screenshot.png` — the Plan page.
- `docs/screenshot-conditions.png` — the Conditions page.
- `docs/screenshot-guide.png`, `docs/screenshot-method.png`, `docs/screenshot-job.png` — the other pages.
- `docs/screenshot-mobile.png` — the phone layout with the bottom tab bar.
- `docs/screenshot-stop.png` — the stop branch: no safe work, even in shade.
- `docs/shift-card.pdf` — the one-page print output.
- `docs/demo.mp4` — a 2:50 narrated film at 1920 × 1080, 60 fps: designed motion cards, real app motion, voiceover, original score.
- `docs/demo-poster.png` — the film poster and video thumbnail.
- `docs/demo-script.md` — the shot list and the film structure. `docs/demo-vo.md` — the voiceover script, timings and rebuild steps.
- `docs/shade-devpost-files.zip` — one download with the gallery images in order, the film, the poster, the shift card and the docs.
- `docs/shade-devpost-upload.zip` — the under-35 MB zip for the Devpost **Upload a File** field (Additional info): a 720p copy of the film, the ten gallery images, the shift-card PDF, the docs and the film scripts. Built by `docs/film/make-upload-zip.sh`.

## Before you submit

- [ ] Upload `docs/demo.mp4` to YouTube or Vimeo. Use `docs/demo-poster.png` as the thumbnail.
- [x] Deploy the app: live demo at <https://shade-s5p9up-preview.freebuff.site> (put this link on the project page).
- [ ] Add the repository link, the track and every teammate on Devpost.
- [ ] Check the deadline: **26 December 2026, 5:00 PM ET**.

## Prizes (summary)

- 1st: CAD 500 + credits and licences (Momen, Formaloo, Deployxa, MojoAuth, CodeCrafters, Adaption Lab, Mobbin, YRI scholarship).
- 2nd: CAD 200. 3rd: CAD 150.
- Track winners: CAD 50 each.
- Best Use of Deployxa: details to come; opt in if deployed there.
