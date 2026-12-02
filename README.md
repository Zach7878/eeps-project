# Voice on Titan

A small HTML, CSS, and JavaScript site to explore Titan, Saturn’s moon. Visit the Sound page to learn how sound travels there, try the Studio to hear a **lower-pitched**, **muffled** version of your voice, explore the Physics placeholder, or rotate Titan in the Globe.

The **Studio** tab lets you record your voice or play sample tracks and compare Earth and Titan. The **Physics** tab is a placeholder for an explanation of how Titan’s atmosphere affects sound. The **Globe** tab features a rotatable illustration of Titan.

## Run it

Serve the folder locally to use the full site. The globe loads its named-feature catalog from the JSON file, which browsers do not allow pages opened with `file://` to fetch:

```bash
python -m http.server 8080
```

Then go to `http://127.0.0.1:8080/`. Allow microphone access. Chrome or Edge work best.

1. Click **Record** and speak.
2. Click **Stop recording**.
3. Compare **Play on Earth** and **Play on Titan**.

Or skip the mic and use the bundled sample:

1. Click **Play original** for the MP3 as-is.
2. Click **Play on Titan** for the same track with the pitch/muffle effect (first Titan play may take a bit to process).

Recordings stop automatically after `MAX_SECONDS`. The sample filename is set by `SAMPLE_FILE` in `constants.js`.

## Tune the Titan voice

Edit **`constants.js`**, refresh the page, and **record again**. The Titan mix is built when recording stops, not when you hit play.

| Constant | Default | What it does |
| --- | --- | --- |
| `PITCH` | `0.57` | How low the voice goes. `1` is unchanged. `0.5` is a full octave down. `0.57` is roughly Titan (speed of sound ~194 m/s vs ~343 m/s on Earth). |
| `MUFFLE` | `0.7` | How thick the air sounds. `0` is almost clear. `1` is very muffled (low-pass + extra bass, less treble). |
| `MAX_SECONDS` | `12` | Longest recording length. |
| `SAMPLE_FILE` | `Beethoven's 5th Symphony.mp3` | Bundled track for original vs Titan playback. |

Examples:

```js
const PITCH = 0.8;   // only a little lower
const MUFFLE = 0.3;  // still fairly clear
```

```js
const PITCH = 0.5;   // octave down
const MUFFLE = 1;    // as muffled as it gets
```

## Why it sounds like that

Titan’s surface air is colder, denser nitrogen–methane at about 1.45 bar and −179°C. Sound is slower there, so vocal-tract resonances sit lower. The dense gas also damps high frequencies, which is the muffled part.

This is an approximation in the browser, not a full acoustic simulation.

## Files

| File | Role |
| --- | --- |
| `index.html` | Home page and links to the site sections |
| `sound.html` | Sound explainer page |
| `studio.html` | Recording and playback studio |
| `physics.html` | Physics explainer placeholder |
| `globe.html` | Globe page |
| `styles.css` | Titan-themed styling |
| `constants.js` | Pitch, muffle, and recording length |
| `app.js` | Mic recording, pitch shift, filters, playback |
