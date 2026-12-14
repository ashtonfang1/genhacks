# Demo film — shot list

`docs/demo.mp4` is 3 minutes 11 seconds, 1600 × 900 at 30 fps, H.264 with AAC stereo. It has a voiceover and an original score. The narration is in [demo-vo.md](demo-vo.md).

A contact sheet of the nine scenes is in [demo-contact.png](demo-contact.png).

The film is built from nine recorded scenes. Four are animated cards (`video-stage.html`); five are the real app, driven by a script and recorded with a cursor, a camera push-in and animated lower thirds. Nothing is a still image: every scene moves from its first frame to its last.

| In | Scene | On screen | Motion |
| --- | --- | --- | --- |
| 0:00 | Title | `SHADE.` and the shift card | Word rises, rule wipes, numbers count up, card settles, sun orb crosses, ticker runs, slow push-in |
| 0:24 | The problem | Dark card, thermometer at 41° | Lines rise, mercury climbs, heat lines drift, glow pulses |
| 0:39 | The plan | **Plan** page, Toronto sample day | Camera pushes in, cursor enters, headline and shift card are boxed, page scrolls to the timeline and the break list, then to the hourly table |
| 1:13 | Conditions | **Conditions** page | Nav click, stat strip boxed, the heat curve is dragged from 15:00 to 12:00 and back, page scrolls to the ranked start times |
| 1:42 | The job | **Job** page | Scroll to the crew row, three clicks on **One person more**, summary boxed, acclimatisation switched off, summary boxed again |
| 2:08 | Ask Shade | Drawer over the plan | Drawer slides in, **How many breaks?** clicked, answer boxed, **I am not acclimatised** clicked, the plan changes to 0 h and the answer is boxed |
| 2:27 | The guide | **Guide** page | Nav click, three cards boxed, page scrolls to the two heat emergencies and the first ten minutes |
| 2:42 | The print card | Crew message and one-page card | Message rises, sheet settles, tape draws, six break rows appear, scan line passes |
| 2:58 | End | `SHADE.` and the promise | Word scales in, line and chips rise, glow pulses, ticker runs |

## How it is made

- `docs/film/segments.mjs` records each scene with Playwright and Chrome's screencast, then encodes it to H.264. The app scenes use absolute beats, so a slow click cannot push the rest of the scene late.
- `docs/film/lib.mjs` holds the capture code and the film furniture: the bottom bar, the lower third, the highlight box and the cursor.
- `docs/film/audio.py` generates the score: a pad, a low pulse, air, a riser and a thump at each scene change.
- `docs/film/assemble.mjs` joins the scenes with 0.7 s cross-dissolves, adds a warm grade and a fade in and out, places the voiceover, mixes the score, normalises to −16 LUFS and writes `docs/demo.mp4`.

The motion is smooth on purpose: no shake, no jitter, no hard cuts. Every move eases in and out, the grain is still, and the cards drift and breathe instead of snapping.

The app is recorded at 1600 × 900 with the real Toronto sample day. Every number on screen comes from the app, not from a mock.
