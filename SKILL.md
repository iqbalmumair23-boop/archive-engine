---
name: archive-engine
description: Turn Raheel's script and voiceover into a classic-Hollywood archive documentary (stars of the 60s-90s, 15-20 min) with this repo. Use when asked to plan shots, make, fix or re-hunt a film here.
---

# Archive Engine: director's manual

Raheel gives you a **script** and records the **voiceover** himself. You turn the script into
`films/<name>/film.json` with a shot plan for every beat. The engine does the rest: archive hunt with
face check, 5-second cap, credits, cutting his VO into beats, parallel render on GitHub, audio master.
Read this whole file and `SOURCES.md` before planning a film.

## 1. The quality bar: Dodford (@DodfordYT)

Dodford's tagline is "The whole story. In their own words." Its videos have no narrator: they are cut
from the star's own interviews against film clips and news reports. Our format keeps Raheel's narration
and borrows the DNA:

- **The star's own voice every 60-90 s.** A `soundbite` beat: 2-5 s of the star saying something
  sharp, from a real interview, played with its audio and subtitled. These are the strongest moments.
- **Pace.** A new visual every 2-5 s. Never hold one picture past ~6 s. The hook cuts every 1.5-3 s.
- **Real things only.** Footage of the star, stills from the actual films, real headlines. No stock
  footage, no AI images, no generic "Hollywood sign" filler when a specific picture exists.
- **Specific beats get specific visuals.** A line about Bullitt shows Bullitt. A line about his mother
  shows a photo of his mother, or a clipping about her, never a random woman.

## 2. Script → beats

Raheel's `script.txt` (format in `scripts/start.mjs`): `# 1968 | Title` = chapter, `> Name: words` =
soundbite, `" quote " -- Name` = quote card, everything else = narration. Run:

```
node scripts/start.mjs films/<name> --star "Steve McQueen" --title "The King of Cool"
```

That writes one beat per sentence. Never change his words in `text`: align.mjs matches them to his
recording. You add `shots`, `year`, `lower`, `note`, and you may add soundbite beats (Section 5) if he agrees.

## 3. Shots

| kind | use for | required |
|---|---|---|
| `clip` | footage of the star: interviews (muted), premieres, on set, TV appearances, film scenes, newsreels | `q` (or `url`) |
| `photo` | portraits, publicity stills, candids, family photos | `q`, or `film` + `year` for a still from that movie |
| `poster` | the film's poster or a magazine cover | `film` + `year`, or `q` |
| `print` | a newspaper or magazine scan, highlighted | `q` + `find` (exact words on the page) |
| `page` | a web article screenshot, highlighted | `url` + `find` |
| `soundbite` | the star's own voice (only in soundbite beats) | `find` = the exact words, `q` = which interview |

Options on any shot: `year` (the hunter prefers that year), `from` (sources, see SOURCES.md), `at`
(word index where the shot starts), `star: false` (no face check: places, crowds, other people, cars),
`url` (+ `t` seconds) to force an exact source.

**Queries** describe the frame, 3-7 words, with name and year: `"Steve McQueen Bullitt 1968 on set"`,
`"Steve McQueen interview 1970"`, `"Steve McQueen Le Mans 1971 racing"`. For other people, set `star:false`
and name them: `{"kind":"photo","q":"Neile Adams 1960","star":false}`.

**How many:** body lines up to ~5 s get one shot; longer lines get two or three, split with `at` on a
noun. Hook lines get a shot every 1.5-3 s. A clip is at most 5 s and can stretch to 6.2 s; past that it
freezes, so add a shot. Mix kinds: in every minute aim for ~50 % clips, ~30 % photos/posters, ~10 %
print, plus a soundbite.

**Overlays on a line:** `"year": 1968` (stamp top-left, use when time jumps), `"lower": {"name": "Neile
Adams", "role": "First wife"}` (first time a person appears), `"note": "..."` (italic caveat top-right).

## 4. Chapters and quotes

Chapters every 2-4 minutes, titled like a film essay, not a Wikipedia heading: "The Boy From Nowhere",
"Faster Than Anyone", "The Last Ride". Give a `year` whenever the chapter starts in one.
Quote cards: only real, sourced quotes. Raheel's voice reads them.

## 5. Soundbites

The hunter searches interviews, reads their captions (or transcribes them), finds the words in `find`
and cuts 5 s or less with audio. So `find` must be words the star really said on camera, as close to
verbatim as possible. Search for real quotes from TV interviews (Cavett, Carson, Parkinson, Frost, BBC,
AP press junkets) and give the interview in `q`: `"q": "Steve McQueen Dick Cavett 1970"`. If the line
runs over 5 s the hunter keeps the first 5 s and subtitles only what is said in it.

## 6. film.json

```json
{
  "title": "The King of Cool",
  "star": {"name": "Steve McQueen", "era": [1960, 1980]},
  "look": {"grain": 0.06, "vignette": 0.45},
  "beats": [
    {"seg": "hook", "text": "In 1968 the most famous man in Hollywood ...", "year": 1968, "shots": [
      {"kind": "clip", "q": "Steve McQueen Bullitt 1968 car chase", "from": ["youtube", "archive"]},
      {"kind": "photo", "film": "Bullitt", "year": 1968, "at": 7},
      {"kind": "clip", "q": "Steve McQueen 1968 premiere", "at": 13}]},
    {"seg": "chapter", "title": "The Boy From Nowhere", "year": "1930"},
    {"seg": "line", "text": "He was born in Beech Grove, Indiana.", "shots": [
      {"kind": "photo", "q": "Beech Grove Indiana 1930s", "star": false}]},
    {"seg": "line", "text": "By fourteen he was in a reform school in California.", "shots": [
      {"kind": "print", "q": "Steve McQueen Boys Republic Chino", "find": "Boys Republic"}]},
    {"seg": "soundbite", "who": "Steve McQueen", "shots": [
      {"kind": "soundbite", "q": "Steve McQueen interview 1970", "find": "When I believe in something, I fight like hell for it."}]},
    {"seg": "quote", "text": "I'd rather wake up in the middle of nowhere...", "quote": "I'd rather wake up in the middle of nowhere...", "by": "Steve McQueen"}
  ]
}
```

## 7. Make it (everything runs on GitHub)

1. Voice: either the person records the script and saves `films/<name>/vo/voice.mp3` (mp3/m4a, under
   100 MB), or set `"voice": "aura-2-zeus-en"` in film.json and Deepgram reads it (other American male
   voices: aura-2-orion-en, aura-2-arcas-en, aura-2-apollo-en).
2. `node scripts/validate.mjs films/<name> --allow-missing`, fix every error, commit, push.
3. GitHub (Actions -> Make video) hunts footage, runs the face check and the vision check (right
   person, right decade, no logos/subtitles/watermarks), cuts the voice into beats, renders on parallel
   machines, mixes, and uploads the MP4 + contact sheet + credits as the run's artifact.
   If any shot is still missing it renders a 540p draft with red cards; when all are found, 1080p.
4. Watch it: `gh run watch` (or the Actions tab). Read the hunt log for NOT FOUND shots.
5. Review the contact sheet. Bad shot: `node scripts/redo.mjs films/<name> b05-0,b07-1 "better query"`,
   commit, push: GitHub re-hunts only those. Shot ids are `b<beat>-<shot>` (listed in credits.md).
6. YouTube is blocked from GitHub. YouTube-only shots (mostly soundbites) need either the `HUNT_PROXY`
   secret (a residential proxy URL) or the laptop hunt: `.\hunt\run.ps1 <name>`.
7. Artifacts: MP4, contact sheet, credits.md and `<name>.description.txt` (credits block for YouTube).

## Broadcast style: ON AIR vs OFF AIR (film.style = "broadcast")

Turn it on with `"style": "broadcast"` in film.json. The edit itself tells the story:

- **On air** (every line by default): archive shots play inside a period set. Chapters alternate between a
  1960s wooden TV (4:3 screen) and a studio monitor with a blinking ON AIR light. Scanlines, flicker, a
  tracking tear as each shot lands, and a VHS display: PLAY, the year, a running counter. Cuts between
  lines on air are a burst of static (a channel change).
- **Off air** (`"mode": "offair"` on a line): the record. The TV powers off (picture squeezes to a line,
  then a dot), and the picture runs clean, darker and desaturated. Put the
  fact in `"truth"`: it appears in modern dark-mode type, left-aligned with a teal bar ("/" breaks lines;
  `"truth_label"` changes the small heading, default THE RECORD). The TV powers back on when the story
  returns on air.
- **Split** (`"split": {...}` on a line with at least two shots): myth vs reality for the whole line.
  shots[0] plays on air on the left (sepia, scanlines), shots[1] off air on the right (clean, dark).
  `left` / `right` are the labels (default ON AIR / THE RECORD), `left_text` the public claim in italic serif,
  `right_text` the record in bold sans, `"diagonal": true` leans the divide.

**TV only now and then** (`"tv": "some"` in film.json): lines run full-frame with the normal camera moves,
and only lines marked `"mode": "onair"` play inside the TV set (with the power-on / power-off between).
Use it when the TV look on every line would feel boxed in: put the set on a handful of lines per chapter
(an archive TV clip, a news moment, a chapter opener), keep off air and splits as before.

Use it with purpose: off air only where the script reveals what was really going on, a split only where a
public story and the record contradict each other (3-6 per film), and keep `truth` / split text short (one
or two lines). Never put an invented date, figure or quote on screen: the tape display shows only the year.

`"show_credits": false` in film.json hides the source line on each shot; the credits then live only in
the YouTube description (keep them there: the licences ask for it).
