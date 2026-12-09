# Testing

## Automated tests (run on 8 December 2026)

| Test | Command | What it checks | Result |
|---|---|---|---|
| Data integrity | `node tests/data.test.mjs` | 39 stops, 75 hotspots, 54 quick checks. Every route length per pathway; every glossary term used exists (83/83); all 29 misconception links resolve to real stops, hotspots, labs or questions; question and extended-response structure; challenge counts; AO split. | **Pass**: “data OK”; AO 42/39/19 |
| Model unit tests | `node tests/unit.test.mjs` | Optics (myopia, hyperopia and corrections; hyperopia ≠ presbyopia), glucose and insulin/glucagon/glycogen responses, Type 1 and Type 2, thermoregulation effectors, thyroxine/TSH feedback, adrenaline decay, ADH, cycle hormones (LH surge, oestrogen before LH, progesterone after ovulation, lining), cycle-length scaling, ruler formula, the lens/thermo/RP7/glucose investigation models, the shared runner | **42 passed, 0 failed** |
| Whole-app smoke | `node tests/app.smoke.mjs` | Loads every stop (`?skipIntro&stop=…`) and every mission (`?mission=…`) in the real app with WebGL; reports console and page errors, panel title and marker count | **51/51 pass** (39 stops + 12 missions), no errors |
| Labs and URL e2e | `node tests/labs.e2e.mjs` | Opens every lab, tool, simulator and investigation (34), every checkpoint challenge (9) and every extended response (8) via `?lab=`. In each, it changes every input and clicks every button for three rounds (a crude fuzz). Also: `?practical=`, all 12 missions **with conflicting saved progress present**, `quality=low`, `nogl=1`, the start screen, and that every storage key starts with `neuralExpedition.` | **69/69 pass**, no errors |
| RP7 walkthrough | `node tests/rp7.walk.mjs` | Goes through all 11 stages of RP7, collecting five catches in two conditions, and screenshots the results, calculations and graph | **Pass**, no errors; results table, anomaly flag, means and bar chart checked by eye |
| Performance probe | `node tests/perf.mjs` | Draw calls, triangles, fps and load time for each environment at standard and low quality | Recorded in `tests/perf-report.json` (see PERFORMANCE.md) |

All browser tests use headless Chromium with SwiftShader (software WebGL), served from `npx http-server -p 8123 .`.

## Manual and scripted checks

- **Keyboard:** `N` moves to the next stop. Arrow keys orbit only when the 3D view has focus (by design). Tab order goes from the panel to the controls, the hotspot list and the activities. Escape closes dialogs. Checked with a Playwright script.
- **Settings:** high contrast, large text, dyslexia font and reduced motion all apply on reload (body classes checked; screenshot inspected).
- **Text alternative:** `#view-alt` describes the environment, the stop and the visible points of interest for screen readers.
- **Visual review:** every stop's screenshot was inspected (see VISUAL_ACCEPTANCE.md).

## Not tested

- **Real devices.** No Chromebook, iPad, phone or GPU-equipped laptop was available, so frame rates on real hardware are unknown.
- **Screen readers.** No testing with NVDA, JAWS or VoiceOver. ARIA roles and labels are in place but have not been verified with assistive technology.
- **Read-aloud.** It uses the browser's speech synthesis, which headless Chromium does not provide, so only the button wiring was exercised.
- **Browsers other than Chromium.** No Firefox or Safari runs.
- **Live reaction test.** The timing was not checked against an external reference.
