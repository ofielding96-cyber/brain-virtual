# Neural Expedition: The Body’s Control Centre

*Follow an impulse from fingertip to brain, then the slower signals carried in the blood: discover how your body detects, decides and responds.*

**Biology Expeditions, Expedition 8** (after Cells, Immune, Botanical, Respiration, Renal, Circulatory and Digestive). An immersive 3D web app for **AQA GCSE Biology 8461, section 4.5 Homeostasis and response** (ages 14–16), with a KS3 pathway and an Advanced enrichment pathway.

**Version 1.1.1** (December 2026): anatomical continuity corrections. It redraws the sagittal brain section, rebuilds the skin blood vessels as one connected network, and corrects the hair follicle and arrector pili. Version 1.1 added a label manager, the Contraception Laboratory, and rebuilt skin and female reproductive models. See `CHANGELOG.md`.

## Quick start

```bash
npx http-server -p 8080 .
```

Then open http://localhost:8080. Any static server works. Opening `index.html` straight from the file system does not work, because browsers block ES modules on `file://`. For GitHub Pages, see `docs/DEPLOYMENT.md`.

There is no build step, no backend and no external requests. Three.js r170 and the fonts are bundled.

## What's inside

**Route**

- 9 checkpoints, 40 stops and 84 hotspots, 57 of them with a quick check.
- 13 procedural 3D environments (V1.1 added the Contraception Laboratory): whole-body network, neurones, synapse, reflex arc and spinal cord, ruler-drop reaction test, brain, eye, bloodstream and target cells, blood-glucose control, skin thermoregulation, reproductive systems, and IVF.
- Scale ladder (whole body → organ → tissue → cell → inside a cell → molecule), scale bar and transitions between scales.

**Pathways, lengths, modes and missions**

- 4 pathways: KS3, GCSE Foundation, GCSE Higher, Advanced. 3 lengths: Express (11 stops), Core and Full (up to 40). Guided and free modes.
- 13 mission links: `?mission=nervous`, `neurones`, `synapses`, `reflexes`, `brain`, `eye`, `endocrine`, `glucose`, `temperature`, `feedback`, `reproduction`, `contraception`, `fertility`. Missions work regardless of saved progress.

**One shared body simulation**

- A single simulated body (`js/sim/body.js`, driven by `js/sim/runner.js`) holds blood glucose, insulin, glucagon, glycogen, core and skin temperature, sweating, shivering, vessel dilation, thyroxine/TSH, adrenaline and ADH. Scenes, simulators, graphs and read-outs all read the same state, so they always agree.
- Time is accelerated (1 s ≈ 10 simulated minutes), and this is labelled wherever it applies.
- Separate pure models for the eye's optics (real paraxial ray trace), the menstrual cycle and the ruler drop (t = √(2d/g), g = 9.81 m/s²).

**Investigations** (11 stages each: objective → prediction → variables → method → experiment → results → calculations → graph → conclusion → evaluation → feedback; each saves to the field journal)

1. Required Practical 7: ruler-drop reaction time (simulated participant with realistic variation, learning effect and lapses)
2. Live reaction test (real measurements from the learner's own key or tap presses)
3. Focusing and lenses (ray-traced myopia, hyperopia and corrective lenses)
4. Blood glucose data (three fictional participants: no diabetes, Type 1, Type 2)
5. Thermoregulation (cooling curves; vasodilation and sweating)
6. Menstrual-cycle hormones (graph synchronised with the anatomy)

**Activities and simulators**

- 14 activities, including action-potential animation, synapse and reflex sequencing, reflex damage prediction, brain-region cases with fictional patients (HT), eye labelling, gland matching, nervous-versus-hormonal race, contraception comparison and IVF sequencing.
- 6 simulators: body simulator, glucose, negative feedback, thermoregulation, thyroxine (HT) and menstrual cycle (synchronised with the 3D anatomy).

**Assessment**

- 87 exam-style items plus 9 extended responses (6- and 4-mark). Marks by assessment objective: AO1 41%, AO2 40%, AO3 18%.
- Extended responses use levels-of-response mark schemes, indicative content and model answers, with self-assessment. There is no keyword auto-marking.
- 9 checkpoint challenges and 9 badges, a printable certificate, and a maths-skills generator covering 10 skills.

**Reference tools**

- Field journal (print, JSON export and import).
- Glossary of 85 terms with syllables and word roots.
- Misconception checker (31 entries).
- Curriculum filter by specification point.
- A Combined Science (8464) course option in exam practice, which hides Biology-only questions and investigations. Biology-only stops and hotspots stay visible and carry the “Separate Biology only” tag.

**Accessibility**

- Full keyboard operation (`?` lists shortcuts: `N`/`P` next/previous stop, `M` map, `J` journal, `G` glossary, `S` simulator, `R` read aloud, `H` hotspot list, `K` pause, `V` focus the 3D view, where the arrow keys orbit and +/− zoom; `1`–`9` jump to a visited checkpoint).
- Reduced motion, high contrast, large text, dyslexia-friendly font, read-aloud.
- A text alternative for every 3D view, text descriptions of every graph, and an accessible hotspot list.
- No flashing content. Colour is never the only cue: series and hormones also differ by shape and line style.
- Low-graphics mode, and a text-only fallback when WebGL is unavailable. All interface strings live in `js/data/strings.js` for translation.

## Project layout

```
index.html, css/style.css
js/main.js                 app shell: route, panel, hotspots, settings, URL parameters, simulation wiring
js/core/engine.js          renderer, camera transitions, projection, performance stats
js/scenes/*.js             13 procedural 3D environments plus the shared scene kit (common.js)
js/sim/*.js                body (homeostasis), cycle, optics, ruler and runner models: pure and unit-tested
js/data/*.js               stops, curriculum, questions, glossary, misconceptions, reproduction, strings
js/labs/*.js               activities, simulators, investigations, assessment, journal
js/ui/*.js                 DOM helpers, graphs, storage
tests/                     data, unit, smoke, e2e, practical walkthrough and performance scripts
tools/gen-docs.mjs         generates the curriculum, assessment and misconception docs from the data
docs/                      documentation and the screenshot gallery
```

## Tests

```bash
node tests/data.test.mjs
node tests/unit.test.mjs
```

The browser tests need a server on port 8123 (`npx http-server -p 8123 .`):

```bash
node tests/app.smoke.mjs
```

```bash
node tests/labels.test.mjs
```

```bash
node tests/va.mjs docs/screenshots/va
```

```bash
node tests/labs.e2e.mjs
```

```bash
node tests/rp7.walk.mjs
```

```bash
node tests/perf.mjs
```

See `docs/TESTING.md` and `docs/QA_SUMMARY.md` for results.

## Documentation

`docs/` contains CURRICULUM_MATRIX, CURRICULUM_AUDIT, SCIENTIFIC_DESIGN, MISCONCEPTIONS, ASSESSMENT_COVERAGE, PRACTICALS, VISUAL_ACCEPTANCE, TESTING, PERFORMANCE, QA_SUMMARY, LIMITATIONS, ATTRIBUTION, DEPLOYMENT, and `screenshots/` (one image per stop, see `screenshots/README.md`).

## Credits

Original code and content, reusing parts of earlier Biology Expeditions (see `docs/ATTRIBUTION.md`). Three.js (MIT), Atkinson Hyperlegible and OpenDyslexic (SIL OFL 1.1). AQA is not affiliated with this app; specification wording is paraphrased.
