# Performance

## How these numbers were measured

`node tests/perf.mjs`, saved to `tests/perf-report.json`. The setup was headless Chromium at 1366×800 with **SwiftShader software WebGL**, in a cloud container with no GPU. For each of the 12 environments, the probe loads the first stop that uses it, waits 4 s, and reads the engine's own statistics. These are the same figures the app shows in Tools → Performance.

- **Draw calls and triangles** depend only on the scene, so they hold on any device.
- **Frame rates** here come from a CPU emulating a GPU. They are **not** a prediction of real-device performance, and are useful only for comparing scenes. Tools → Performance in the app reads the WebGL renderer string and **says when it is running on a software renderer** (SwiftShader, llvmpipe), so teachers are not misled by low numbers on such machines.
- **Load time** runs from navigation until the app reports ready, served from localhost.

**No real-device measurements were made.**

| Environment | Draw calls | Triangles (standard) | Triangles (low) | fps standard / low (SwiftShader) | Ready (ms) |
|---|---:|---:|---:|---:|---:|
| body (whole-body network) | 90 | 98,144 | 65,808 | 16 / 22 | 2,259 |
| neurones | 5 | 24,536 | 24,536 | 24 / 29 | 1,922 |
| synapse (flagship) | 38 / 24 | 106,856 | 44,752 | 13 / 19 | 2,228 |
| reflex (flagship) | 41 | 26,992 | 25,872 | 15 / 20 | 2,215 |
| reaction (ruler drop) | 15 | 4,080 | 4,080 | 28 / 32 | 1,832 |
| brain (flagship) | 14 | 194,732 | 75,300 | 13 / 20 | 2,315 |
| eye (flagship) | 19 | 49,864 | 33,320 | 11 / 15 | 2,268 |
| bloodstream | 71 | 13,052 | 12,980 | 18 / 22 | 2,035 |
| glucose | 63 / 48 | 18,004 | 13,316 | 17 / 21 | 2,179 |
| skin (rebuilt V1.1, vessels V1.1.1) | 73 / 57 | 162,896 | 96,192 | 11 / 12 | 3,126 |
| reproduction (rebuilt in V1.1) | 112 / 92 | 64,286 | 46,214 | 14 / 20 | 2,135 |
| contraception (new in V1.1) | 59 / 51 | 66,154 | 45,166 | 12 / 17 | 2,380 |
| ivf | 110 | 41,428 | 39,508 | 23 / 28 | 2,208 |

## Budget and design choices

- **Triangles (re-measured for V1.1.1, 9 December 2026):** every scene is under 200k in standard quality. In low quality every scene is under 80k except skin (96k). The brain is the heaviest (folded cortex plus the finer cerebellar folia added in V1.1); low quality cuts it by 61%. The brain's V1.1.1 section redraw is a texture, so it adds no triangles. Skin is second (163k; 96k low). It rose from 124k in V1.1 because V1.1.1 made the vessels one continuous, smoothly swept tube network with flared junctions and smooth-muscle rings. Its low-quality frame rate in the headless test (12 fps, software rendering) is the same as before.
- **Draw calls:** at most 112 (the rebuilt reproductive model; IVF 110). Repeated objects such as vesicles, receptors, blood cells and glucose/hormone markers are instanced.
- **Low quality** (`?quality=low` or Settings) reduces geometry detail, particle counts and pixel ratio.
- **Labels:** the label manager places labels in the DOM. Occlusion is tested with a few rays per frame, round-robin, and the HUD is re-measured every 12 frames or on resize, so labels add no draw calls.
- **Pausing:** rendering stops when the tab is hidden and when the learner presses Pause (`K`). The body simulation pauses with it.
- **Size:** about 2.0 MB with no build step and no network fetches, including the vendored Three.js and fonts. The screenshot gallery (about 4 MB) is not loaded by the app.

## What to check on real devices

1. On a typical school Chromebook or laptop, open `?stop=c5-regions` (brain), `?stop=c3-sequence` (synapse) and `?stop=c1-arrival` (body), then read Tools → Performance after 10 s, in standard and low quality.
2. Repeat on an iPad in Safari.
3. If a flagship scene runs below about 30 fps, make low quality the classroom default; the app remembers the setting.
