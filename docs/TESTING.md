# Testing

## Automated tests (V1.0 run on 8 December 2026; V1.1 and V1.1.1 re-run on 9 December 2026)

| Test | Command | What it checks | Result |
|---|---|---|---|
| Data integrity | `node tests/data.test.mjs` | 40 stops, 84 hotspots, 57 quick checks. Every route length per pathway; every glossary term used exists (85/85); all 31 misconception links resolve to real stops, hotspots, labs or questions; question and extended-response structure; challenge counts; AO split. | **Pass**: “data OK”; AO 42/39/19 |
| Model unit tests | `node tests/unit.test.mjs` | Optics (myopia, hyperopia and corrections; hyperopia ≠ presbyopia), glucose and insulin/glucagon/glycogen responses, Type 1 and Type 2, thermoregulation effectors, thyroxine/TSH feedback, adrenaline decay, ADH, cycle hormones (LH surge, oestrogen before LH, progesterone after ovulation, lining), cycle-length scaling, ruler formula, the lens/thermo/RP7/glucose investigation models, the shared runner | **42 passed, 0 failed** |
| Whole-app smoke | `node tests/app.smoke.mjs` | Loads every stop (`?skipIntro&stop=…`) and every mission (`?mission=…`) in the real app with WebGL; reports console and page errors, panel title and marker count | **53/53 pass** (40 stops + 13 missions), no errors |
| Labs and URL e2e | `node tests/labs.e2e.mjs` | Opens every lab, tool, simulator and investigation (34), every checkpoint challenge (9) and every extended response (8) via `?lab=`. In each, it changes every input and clicks every button for three rounds (a crude fuzz). Also: `?practical=`, all 12 missions **with conflicting saved progress present**, `quality=low`, `nogl=1`, the start screen, and that every storage key starts with `neuralExpedition.` | **69/69 pass**, no errors |
| RP7 walkthrough | `node tests/rp7.walk.mjs` | Goes through all 11 stages of RP7, collecting five catches in two conditions, and screenshots the results, calculations and graph | **Pass**, no errors; results table, anomaly flag, means and bar chart checked by eye |
| Label manager (V1.1) | `node tests/labels.test.mjs` | For every stop (40), at rest, while the camera orbits and zooms, and after a resize to 900×700: the labels shown (scene and hotspot) do not overlap one another, the hotspot dots or the HUD, and stay inside the view | **120/120 checks pass** (3 per stop) |
| Visual acceptance (V1.1.1) | `node tests/va111.mjs <outdir> [baseUrl]` | Captures the 17 V1.1.1 views (brain external and sagittal, skin neutral, warm, cold and mid-transition, junction and capillary close-ups, hair follicle warm and cold, oblique views) | 17/17 captured, inspected (VISUAL_ACCEPTANCE.md) |
| Visual acceptance (V1.1) | `node tests/va.mjs <outdir>` | Captures the 18 views listed in VISUAL_ACCEPTANCE.md with fixed scene states | 18/18 captured, no errors; inspected |
| Continuity (V1.1.1) | `node tests/continuity.e2e.mjs` | Skin, at both quality levels, at rest and mid-transition between presets: every red blood cell inside a lumen; every branch on its parent's centre line (8 junctions); no vessel walls intersecting away from junctions; arteriole centre line identical in every state; arrector pili attached to the follicle wall with both ends in the dermis, shorter and with the hair more upright in the cold. Brain section: stem and cord continuous with no gaps; midbrain continuous with the diencephalon; pons bulges beyond the medulla; pituitary and infundibulum; fourth ventricle; corpus callosum and lateral ventricle; empty spaces clear | Pass, all checks at both quality levels |
| Performance probe | `node tests/perf.mjs` | Draw calls, triangles, fps and load time for each environment at standard and low quality | Recorded in `tests/perf-report.json` (see PERFORMANCE.md) |

All browser tests use headless Chromium with SwiftShader (software WebGL), served from `npx http-server -p 8123 .`.

## V1.1 scripted state checks

- **Eye optics:** near (0.25 m) and far, for normal, myopic and hyperopic eyes, with and without glasses. Focus is on the retina where expected; myopia is corrected by a concave lens and hyperopia by a convex one. The focus read-out agrees with the in-focus test.
- **Endocrine:** the male body hides the ovaries and uterus, and the female body hides the testes. TRH is shown only on the Advanced pathway (checked at Higher and Advanced). The adrenal glands are above the kidneys (`getState().adrenalAboveKidney`).
- **Skin:** warm and cold presets give a dilated or constricted arteriole, sweat or none, and flat or raised hairs.
- **Contraception:** for each method, `getState()` reports ovulation, mucus, lining, sperm reach and ducts as in the data table.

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
