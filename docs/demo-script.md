# Demo film — shot list

`docs/demo.mp4` is 2 minutes 50 seconds, 1920 × 1080 at 60 fps, H.264 with AAC stereo. It has a voiceover and an original score. The narration is in [demo-vo.md](demo-vo.md).

A contact sheet of the ten scenes is in [demo-contact.png](demo-contact.png).

The film is built from ten scenes. Five are designed cards (`video-stage.html`) rendered frame by frame at 60 fps; five are the real app, captured at half speed and played faster so every move lands at a true 60 fps. Nothing is a still image: every scene moves from its first frame to its last.

| In | Scene | On screen | Motion |
| --- | --- | --- | --- |
| 0:00 | Hook | Dark card: "What can we actually do today?", a 41° counter, the SHADE wordmark | Label and question rise, the number counts up 28 → 41, the question lands in three lines, the wordmark scales in |
| 0:14 | The problem | Dark card: "Heat is the deadliest weather hazard", worker chips, an outlined WARNING, a thermometer and a running advisory ticker | Lines slide in, the thermometer fills 24 → 41, chips pop one by one, the ticker scrolls |
| 0:37 | The idea | Paper card: "SHADE. turns a forecast into a plan.", a heat-load curve and the shift tape | The curve draws itself, the limit line and hatched band appear, the tape fills with work and shade blocks, break dots pop |
| 0:52 | The plan | **Plan** page at 1920 × 1080 | Slow push-in, callouts on the hero clock and shift card, scrolls to the timeline, the break list and the hourly table; captions and tags ease in |
| 1:21 | Conditions | **Conditions** page | Nav click, stat strip callout, scrolls to the ranked start times, best-start window called out |
| 1:42 | The job | **Job** page | Scroll to the crew row, three clicks on **One person more**, summary called out at 10.0 L water and 1 × 18 L jug, acclimatisation switched off, summary called out again |
| 2:03 | Ask Shade | Drawer over the plan | Drawer opens, **How many breaks?** clicked, answer called out, **I am not acclimatised** clicked, the plan changes and is called out |
| 2:21 | The guide | **Guide** page | Nav click, scrolls to the two heat emergencies, the first ten minutes called out |
| 2:29 | The shift card | Paper card: "One page. For the wall." and the printed shift card | The sheet settles, stats and tape draw, six break rows appear, tape strips and a round stamp land on the sheet |
| 2:40 | End | Dark card: SHADE., the promise, three chips and the repo address | Wordmark scales in, line and chips rise, the warm glow breathes |

## How it is made

- `docs/film/plan.mjs` holds the scene order, the voiceover file, the lead-in and the length of every scene. The whole film stays under the 3-minute limit of the hackathon: 2:50.
- `docs/film/segments.mjs` renders the five stage cards frame by frame at 1920 × 1080 and 60 fps, and records the five app scenes with Chrome's screencast as lossless PNG frames. The app scenes are captured at about half speed, so playback at 60 fps is smooth.
- `video-stage.html` holds the five designed cards: hook, problem, idea, shift card and end. Each one is a pure function of time, so every frame is exact.
- `docs/film/lib.mjs` holds the capture code and the film furniture for the app scenes: scrim, captions, chapter bar with a progress line, highlight ring, pill tag with a leader line, cursor, click ring and the slow camera push-in (the Ask Shade scene is held still, so the side drawer stays exactly in place).
- `docs/film/tts.py` and `docs/film/vo/*.txt` hold the voiceover: Kokoro 82M, voice `am_michael`, speed 0.95, generated locally and free.
- `docs/film/audio.py` generates the score with numpy only: a warm keys arpeggio, a soft pad, sub bass, air and a riser and thump at each scene change.
- `docs/film/assemble.mjs` joins the scenes with 0.6 s cross-dissolves, fades in and out, places the voiceover, ducks the score under the voice, normalises to −16 LUFS and writes `docs/demo.mp4` at 1920 × 1080, 60 fps, H.264 CRF 16 with AAC 320k.

The motion is smooth on purpose: no shake, no jitter, no hard cuts. Every move eases in and out, and every number on screen comes from the app, not from a mock.
