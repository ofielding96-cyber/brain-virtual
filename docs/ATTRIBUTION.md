# Attribution and licences

| Asset | Source | Licence |
|---|---|---|
| three.js r170 (`js/vendor/three/three.module.js`) and the OrbitControls, RoundedBoxGeometry and BufferGeometryUtils add-ons | https://threejs.org | MIT. See `js/vendor/three/LICENSE`. |
| Atkinson Hyperlegible font (400, 700; latin subset, woff2) | Braille Institute of America, via the @fontsource package | SIL Open Font License 1.1. See `assets/fonts/AtkinsonHyperlegible-LICENSE.txt`. |
| OpenDyslexic font (400, 700; latin subset, woff2) | Abbie Gonzalez, via the @fontsource package | SIL Open Font License 1.1. See `assets/fonts/OpenDyslexic-LICENSE.txt`. |

## Code reused from earlier Biology Expeditions

These come from the same author's earlier expedition repositories. Each reused file says so in its header comment.

| Reused | From | Changes |
|---|---|---|
| App shell structure (`js/main.js`), `index.html`, stylesheet layout, `js/core/engine.js`, `js/ui/dom.js`, `js/ui/store.js`, `js/ui/graph.js` | Botanical Expedition v1.1 | Rebranded and re-themed. Graph series now also differ by marker shape and dash pattern, with `markEvery` and vertical marker lines. Wiring rewritten for the shared body simulation. New controls throughout. |
| Investigation shell (`js/labs/investigation.js`), `sortTask` / `sequenceTask` in `js/labs/activities.js`, structure of `questions.js`, journal and assessment views | Botanical Expedition v1.1 | All content new. Adds a real-data mode, level suggestions that scale to the number of levels, and data figures in extended responses. |
| `bioMat`, `membraneMat`, `blobGeo`, `redBloodCellGeo`, mitochondrion model, `striationTexture` (`js/scenes/common.js`) | Cellular Expedition v1.2 | Ported to plain ES modules against the bundled Three.js. |
| `flowAlong`, `labelSprite`, `arrow`, `varTubeGeo`, `tubeMesh` (`js/scenes/common.js`) | Renal Expedition v1.2 | Ported, with the palette retuned. |
| Test-script pattern (`tests/shoot.mjs`, `tests/perf.mjs`), `tools/gen-docs.mjs` | Botanical Expedition v1.1 | Adapted to this app's data. |

**Everything else is original to this project.** That covers all 12 environments, the simulations (body, cycle, optics, ruler), every text, question, glossary entry, misconception, activity and investigation. All geometry and textures are generated in code at run time; there are no image or model files.

**Fictional data.** The patients in the brain-methods case files and the participants in the glucose investigation are fictional and are labelled as such.

**Curriculum wording.** AQA specification statements are paraphrased for curriculum mapping. AQA is not affiliated with this app.

**Contraception effectiveness (V1.1).** Typical- and perfect-use figures are from NHS guidance (“How effective is contraception at preventing pregnancy?” and the individual method pages on nhs.uk), paraphrased and attributed in the app. They were read via search results because the build environment could not reach nhs.uk directly. NHS content is Crown copyright, used under the Open Government Licence v3.0. No figures from other sources (for example Trussell tables) are used, as they could not be verified.

**Reference images.** The V1.1 brief included reference diagrams (female reproductive anatomy, implant, IUD, barrier methods, sterilisation, skin cross-section). They were used only to check anatomical accuracy; no image was copied or included. All geometry is still generated in code.
