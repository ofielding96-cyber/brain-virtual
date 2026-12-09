# Performance

## How these numbers were measured

`node tests/perf.mjs`, saved to `tests/perf-report.json`. The setup was headless Chromium at 1366×800 with **SwiftShader software WebGL**, in a cloud container with no GPU. For each of the 12 environments, the probe loads the first stop that uses it, waits 4 s, and reads the engine's own statistics. These are the same figures the app shows in Tools → Performance.

- **Draw calls and triangles** depend only on the scene, so they hold on any device.
- **Frame rates** here come from a CPU emulating a GPU. They are **not** a prediction of real-device performance, and are useful only for comparing scenes. Tools → Performance in the app reads the WebGL renderer string and **says when it is running on a software renderer** (SwiftShader, llvmpipe), so teachers are not misled by low numbers on such machines.
- **Load time** runs from navigation until the app reports ready, served from localhost.

**No real-device measurements were made.**

| Environment | Draw calls | Triangles (standard) | Triangles (low) | fps standard / low (SwiftShader) | Ready (ms) |
|---|---:|---:|---:|---:|---:|
| body (whole-body network) | 85 | 97,908 | 65,572 | 14 / 20 | 2,182 |
| neurones | 3 | 11,460 | 11,460 | 24 / 29 | 1,939 |
| synapse (flagship) | 37 / 23 | 105,128 | 43,744 | 12 / 19 | 2,316 |
| reflex (flagship) | 43 | 26,996 | 25,876 | 14 / 18 | 2,307 |
| reaction (ruler drop) | 17 | 4,084 | 4,084 | 24 / 29 | 1,934 |
| brain (flagship) | 14 | 167,950 | 69,190 | 13 / 19 | 2,375 |
| eye (flagship) | 21 | 50,664 | 34,120 | 11 / 15 | 2,466 |
| bloodstream | 77 | 13,064 | 12,992 | 16 / 21 | 2,172 |
| glucose | 65 / 50 | 18,008 | 13,320 | 16 / 20 | 2,262 |
| skin | 34 | 21,852 | 14,892 | 14 / 18 | 2,210 |
| reproduction | 60 | 19,314 | 17,898 | 13 / 18 | 2,177 |
| ivf | 111 | 40,722 | 38,802 | 23 / 28 | 2,157 |

## Budget and design choices

- **Triangles:** every scene is under 170k in standard quality and under 70k in low quality. The brain (folded cortex) is the heaviest; low quality cuts it by 59%.
- **Draw calls:** at most 111 (IVF, which has many small labelled objects). Repeated objects such as vesicles, receptors, blood cells and glucose/hormone markers are instanced.
- **Low quality** (`?quality=low` or Settings) reduces geometry detail, particle counts and pixel ratio.
- **Pausing:** rendering stops when the tab is hidden and when the learner presses Pause (`K`). The body simulation pauses with it.
- **Size:** about 2.0 MB with no build step and no network fetches, including the vendored Three.js and fonts. The screenshot gallery (about 4 MB) is not loaded by the app.

## What to check on real devices

1. On a typical school Chromebook or laptop, open `?stop=c5-regions` (brain), `?stop=c3-sequence` (synapse) and `?stop=c1-arrival` (body), then read Tools → Performance after 10 s, in standard and low quality.
2. Repeat on an iPad in Safari.
3. If a flagship scene runs below about 30 fps, make low quality the classroom default; the app remembers the setting.
