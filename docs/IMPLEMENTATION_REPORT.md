# Implementation report: Neural Expedition v1.0.0

Branch `claude/neural-expedition` in `ofielding96-cyber/brain-virtual`. Static site; no build step.

## Delivered against the brief

| Brief item | Status |
|---|---|
| 9 checkpoints, 35–40 stops, guided and free modes | 39 stops (35 GCSE Core, 4 Higher Tier) |
| 60–75 hotspots | 75 (54 with a quick check) |
| Route map, progress, specimen inspector, field journal, accessible hotspot list, curriculum filter, scale transitions | Done |
| Impulse as a membrane change; 6-step synapse with pause/replay/slow/step; reflex arc with DRG, relay neurone, ventral root, muscles pulling, branch to the brain | Done |
| Brain regions + HT methods with fictional patients | Done |
| Eye: ray-traced accommodation, pupil reflex (circular/radial), myopia/hyperopia corrections, hyperopia ≠ presbyopia | Done (unit-tested) |
| Endocrine glands and target cells; glucose (insulin, glucagon, glycogen, Type 1/2); thermoregulation (diameter changes, not movement); adrenaline not feedback; thyroxine/TSH; ADH | Done, one shared simulation, accelerated time labelled |
| Menstrual cycle synced with anatomy, LH surge, contraception (no STI protection from hormonal methods), IVF (HT) | Done |
| 6 investigations incl. RP7 (t = √(2d/g), g = 9.81) and a live reaction test | Done, all saving to the journal |
| 4 pathways × 3 lengths; 12 missions independent of saved progress; `practical`, `quality=low`, `stop`, `skipIntro` | Done (tested) |
| AO split ≈ 40/40/20 | 42/39/19 |
| 7+ extended responses with levels, model answers, no keyword marking | 8 |
| Maths practice, 9 badges, certificate | Done (10 maths skills) |
| Accessibility: keyboard, reduced motion, high contrast, large text, dyslexia font, read-aloud, text alternatives, no flashing, syllables/roots, translatable strings, never colour alone | Done; not tested with screen readers |
| Dark blue/violet theme | Done (all text ≥ 6.3:1 contrast) |
| 29 misconceptions | Done, all linked |
| Performance metrics that tell software from hardware rendering | Done (Tools → Performance) |
| `neuralExpedition.*` storage, WebGL fallback | Done (tested) |
| Docs, screenshots, ZIP | Done |

## Tests (all run 8–9 December 2026)

Data integrity pass; 42/42 unit tests; 51/51 stops and missions load without errors; 69/69 lab, URL and storage checks; RP7 walked through all 11 stages. Details in `TESTING.md` and `QA_SUMMARY.md`.

## Not done or not verified

- No real-device, screen-reader, Firefox or Safari testing. Frame rates were measured only under software rendering.
- English only (strings are ready for translation).
- Investigation data is simulated (labelled), apart from the live reaction test.
- The Combined Science option filters questions and investigations only.

## Reuse

The shell, investigation framework, graphs and storage come from Botanical Expedition. Scene materials and geometry are adapted from the Cellular and Renal Expeditions. See `ATTRIBUTION.md`.
