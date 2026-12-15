#!/usr/bin/env bash
# Build docs/shade-devpost-upload.zip: the under-35 MB pack for Devpost's
# "Upload a File" field. It holds a 720p copy of the film, the ten gallery
# images, the shift-card PDF, the docs, the film scripts and START-HERE.txt.
#
# Needs ffmpeg (FF, default /tmp/ff/node_modules/ffmpeg-static/ffmpeg) and zip.
# Run from the repository root after docs/demo.mp4, docs/demo-poster.png and
# docs/demo-contact.png are up to date:
#
#     bash docs/film/make-upload-zip.sh

set -euo pipefail

REPO="$(cd "$(dirname "$0")/../.." && pwd)"
FF="${FF:-/tmp/ff/node_modules/ffmpeg-static/ffmpeg}"
NAME="shade-devpost-upload"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
U="$WORK/$NAME"
mkdir -p "$U/gallery" "$U/docs" "$U/film/vo"

echo "encoding 720p copy..."
"$FF" -y -loglevel error -i "$REPO/docs/demo.mp4" -vf "scale=1280:720:flags=lanczos" -r 60 \
  -c:v libx264 -preset fast -crf 23 -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 128k -ar 48000 -ac 2 -movflags +faststart "$U/demo-720p.mp4"

cp "$REPO/docs/screenshot.png" "$U/gallery/01-plan.png"
cp "$REPO/docs/screenshot-conditions.png" "$U/gallery/02-conditions.png"
cp "$REPO/docs/print-preview.png" "$U/gallery/03-shift-card.png"
cp "$REPO/docs/screenshot-stop.png" "$U/gallery/04-stop-branch.png"
cp "$REPO/docs/screenshot-job.png" "$U/gallery/05-job.png"
cp "$REPO/docs/screenshot-guide.png" "$U/gallery/06-guide.png"
cp "$REPO/docs/screenshot-method.png" "$U/gallery/07-method.png"
cp "$REPO/docs/screenshot-mobile.png" "$U/gallery/08-mobile.png"
cp "$REPO/docs/demo-poster.png" "$U/gallery/09-film-poster.png"
cp "$REPO/docs/demo-contact.png" "$U/gallery/10-film-scenes.png"
cp "$REPO/docs/shift-card.pdf" "$U/shift-card.pdf"
cp "$REPO/docs/devpost-submission.md" "$REPO/docs/hackathon.md" "$REPO/docs/demo-script.md" "$REPO/docs/demo-vo.md" "$U/docs/"
cp "$REPO/docs/film/lib.mjs" "$REPO/docs/film/plan.mjs" "$REPO/docs/film/segments.mjs" \
  "$REPO/docs/film/audio.py" "$REPO/docs/film/assemble.mjs" "$REPO/docs/film/tts.py" \
  "$REPO/docs/film/make-upload-zip.sh" "$U/film/"
cp "$REPO"/docs/film/vo/*.txt "$U/film/vo/"
cp "$REPO/video-stage.html" "$U/film/video-stage.html"

cat > "$U/START-HERE.txt" <<'TXT'
SHADE - PROJECT FILES FOR JUDGES
================================

A heat plan, not a heat warning.

Live demo:  https://shade-s5p9up-preview.freebuff.site
Code:       https://github.com/ashtonfang1/genhacks
Full film:  https://github.com/ashtonfang1/genhacks/blob/main/docs/demo.mp4
Full pack (56 MB, everything): https://github.com/ashtonfang1/genhacks/raw/main/docs/shade-devpost-files.zip

This zip is the small pack for Devpost's "Upload a File" field (limit 35 MB).
The full pack above is too big for that field; it holds the 1920 x 1080 film,
the hosting files and the same gallery and docs.

What is inside this zip
-----------------------
demo-720p.mp4    The 2:50 demo film, 1280 x 720 at 60 fps with sound (14 MB).
                 The 1920 x 1080, 60 fps master is docs/demo.mp4 in the repository.
gallery/         Ten PNG images, in order: Plan, Conditions, shift card, stop
                 day, Job, Guide, Method, phone layout, film poster, film scenes.
shift-card.pdf   Example of the one-page printed shift card.
docs/            Devpost submission text, hackathon brief, film shot list, voice
                 script and timings. The submission text uses repository paths
                 (docs/...): in this zip the film is demo-720p.mp4, the gallery
                 is the gallery/ folder at the root, and the PDF is shift-card.pdf.
film/            The scripts that build the film: capture, motion stage, score,
                 voice text, assembly, and make-upload-zip.sh for this pack.

The app is a static site with no backend, no accounts and no API keys. It opens
on a real heat-wave day (Toronto, 23 June 2025, 35.6 °C) so it works offline;
press Live on the Job page to load today's forecast for any city (Open-Meteo).
TXT

rm -f "$REPO/docs/shade-devpost-upload.zip"
(cd "$WORK" && zip -r -q -X "$REPO/docs/shade-devpost-upload.zip" "$NAME")
echo "wrote docs/shade-devpost-upload.zip ($(wc -c < "$REPO/docs/shade-devpost-upload.zip") bytes)"
