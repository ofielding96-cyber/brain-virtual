# Changelog

## 1.1.1 (2026-12-09): anatomical continuity corrections

A correction release for three structures. Every other V1.1 feature, the stops, hotspots, questions and saved progress (same storage keys) are unchanged.

- **Sagittal brain section rebuilt** (`js/scenes/brain.js`). It is now drawn as smooth anatomical paths at higher resolution (2048 px), following a standard midsagittal reference:
  - The outer contour comes from the 3D hemisphere, with dips where sulci reach the surface.
  - Gyri and sulci of the medial surface: cingulate, marginal, paracentral, subparietal, parieto-occipital, calcarine and others. Grey cortex lines the surface and both banks of every sulcus, over white matter.
  - A thick C-shaped corpus callosum (rostrum, genu, body, splenium), with the fornix and the lateral ventricle beneath it.
  - The thalamus sits inside the diencephalon, which merges into the midbrain. The hypothalamus has its mammillary body and the optic chiasm.
  - The infundibulum joins the hypothalamus to a two-lobed pituitary.
  - The midbrain has a tectum and the cerebral aqueduct. The pons has a rounded bulge at the front only, with a smooth back that forms the floor of the fourth ventricle.
  - The medulla tapers smoothly into the spinal cord, which has a central canal.
  - The cerebellum is cut through the vermis, with lobules, fissures, folia and a branching arbor vitae kept inside the grey layer. The cerebellar hemisphere beyond the cut shows around it.
  - Spaces between structures read as empty space. The cut edges of the 3D parts no longer flicker through.
  - New section labels: thalamus, corpus callosum, lateral ventricle, midbrain, pons, medulla oblongata, spinal cord, fourth ventricle, cortex (grey matter) and white matter.
  - "Highlight region" now also tints the section. All hotspots and the MRI view are kept.
- **Skin vascular network rebuilt** (`js/scenes/skin.js`). One connected network of tubes built on shared centre lines:
  - The route runs deep artery → arteriole (muscular segment) → superficial arteriole → three capillary loops in the dermal papillae → superficial venule → venule → deep vein.
  - The shunt leaves the arteriole below its muscular segment and joins the venule.
  - Each branch starts on its parent's centre line and flares slightly where it leaves.
  - The terminal arteriole runs on into the last loop, and the first loop runs on into the venule.
  - Colour changes gradually from red (oxygenated) through purple to blue (deoxygenated).
  - Vessel walls are see-through, so the red blood cells can be seen moving along the same centre lines, inside the lumen.
  - Warm or cold changes only the radius of the arteriole's muscular segment. No centre line moves, so vessel depth never changes.
  - New close-up views: deep junction, arteriole–shunt junction, venous junction and capillary loops.
- **Hair follicle.** The follicle reaches the deep dermis. The shaft emerges through the epidermis. The sebaceous gland is on the muscle side. The arrector pili runs obliquely from the follicle wall at the bulge to the papillary dermis. In the cold it shortens and pulls the hair more upright, and both ends stay in the tissue. The sweat ducts stay continuous from the gland to the pore. The note that hair erection does little for humans is kept.
- **Tests.** New `tests/continuity.e2e.mjs` checks the skin at both quality levels, including mid-transition, and the brain section:
  - every red blood cell is inside a lumen;
  - every junction is on its parent's centre line;
  - no vessel walls intersect;
  - the centre lines are unchanged by dilation;
  - the arrector pili ends are in the dermis, the muscle shortens and the hair rises;
  - the brain stem is continuous, with no gaps;
  - the pons bulge, pituitary/infundibulum, fourth ventricle, corpus callosum and ventricle are where the anatomy puts them.

## 1.1.0 (2026-12-09): targeted refinement

A refinement of V1.0, not a rebuild. Visual identity, curriculum coverage, investigations, questions, simulations, navigation, accessibility and saved progress are all kept (same storage keys).

- **Labels.** One label manager (`js/ui/labels.js`) places every scene and hotspot label in screen space each frame. Labels no longer overlap one another, the HUD or each other's markers; selected hotspots win; leader lines are drawn when a label moves away from its anchor; labels hidden behind opaque geometry are dropped. A **Labels on/off** toggle has been added. The hotspot list always stays available, and the scale menu closes after a choice.
- **Skin.** Rebuilt cross-section: epidermis, dermis and fat, hair follicles with arrector pili, sweat glands and ducts, arterioles, shunt vessels and capillary loops, thermoreceptors. Warm: arterioles dilate, sweat, hairs flat. Cold: arterioles constrict, shivering, hairs raised (labelled as supporting context).
- **Female reproductive system.** Rebuilt coronal section with myometrium, basal and functional endometrium, glands and spiral arteries, cervix and canal, vagina, fimbriae, follicle cohorts, ovulation, corpus luteum and menstrual shedding of the functional layer only. Ovulation side follows an irregular sequence, not strict alternation. A note says the 28-day cycle is illustrative. Adds an optional simplified sagittal section (bladder, uterus, rectum).
- **Contraception Laboratory (new environment and stop).** 14 methods, each with its own model: combined pill, progestogen-only pill, implant, injection, patch, external condom, diaphragm, spermicide, copper IUD, hormonal IUS, fertility awareness, abstinence, vasectomy and female sterilisation. Shows where each acts (ovulation, mucus, lining, barrier, sperm, ducts) and the route of hormones from the arm or gut. Adds a comparison table with filters, NHS typical- and perfect-use effectiveness, 7 new exam questions, an extended response, 2 misconceptions and a `?mission=contraception` route. No personal advice is given.
- **Endocrine.** Separate female and male bodies. An “Isolate a gland” control flies to close-ups of each gland. Adrenal glands sit on the kidneys, which are clearly visible. Hormones are visibly secreted from the gland into its vein, then carried round in the blood. A dedicated thyroid-feedback view whose labels never cover the glands. TRH appears only on the Advanced pathway.
- **Brain.** The external model is kept. The midbrain, pons, medulla oblongata and spinal cord are separate parts, each with its own colour, so the medulla is no longer the whole brain stem. Cerebellar folia are now parallel curved folds. The sagittal section matches the 3D model, with brain stem parts, fourth ventricle, arbor vitae inside the folded grey layer, corpus callosum, thalamus, hypothalamus and pituitary. New section hotspots.
- **Neurones and synapse.** Direction chevrons and arrows (receptor → sensory → relay → motor → effector) match the animated impulse. Myelin sleeves wrap a continuous axon, with a cut-away showing the axon inside. Synapse receptors span the postsynaptic membrane, each set in a membrane collar. The neurotransmitter lifecycle is unchanged (it was already correct).
- **Reflex arm.** Humerus with condyles, radius and ulna with olecranon, elbow joint, biceps and triceps tendons. The biceps contraction rotates the forearm. Labels for the enlarged spinal-cord parts: grey and white matter, central canal, dorsal root and ganglion, ventral root.
- **Eye.** Verified, and the optical model is kept. The focal point is labelled on the fovea. The optic disc (blind spot) now sits clearly off-axis with the optic nerve leaving there. The focus read-out now agrees with the in-focus test.
- **IVF.** Overview with numbered stages and direction arrows, plus an “Overview / stage” selector. Eggs and embryos are enlarged, with magnification labels. Transfer is shown separately from implantation. The app notes that a single embryo is usually transferred today (AQA wording “one or two” kept). Benefits and risks text kept.
- Totals: 40 stops, 84 hotspots, 87 exam items plus 9 extended responses, 85 glossary terms, 31 misconceptions, 13 missions, 13 environments.

## 1.0.0 (2026-12-08): first release

- 9 checkpoints, 39 stops and 75 hotspots covering AQA 8461 section 4.5, in 12 procedural 3D environments.
- Shared body simulation (glucose, temperature, thyroxine, adrenaline, ADH) driving scenes, simulators and graphs, with accelerated time labelled.
- Menstrual-cycle model synchronised between the graph, the 3D anatomy and the text. Eye optics from a real paraxial ray trace.
- Six investigations (including Required Practical 7 and a live reaction test), 14 activities and 6 simulators.
- 80 exam items and 8 extended responses (AO 42/39/19), checkpoint challenges, badges, certificate and maths practice.
- 83-term glossary, 29 misconceptions, curriculum filter and Combined Science mode.
- KS3, Foundation, Higher and Advanced pathways; Express, Core and Full lengths; guided and free modes; 12 mission links.
- Accessibility: keyboard, reduced motion, high contrast, large text, dyslexia font, read-aloud, text alternatives and a WebGL-free fallback.
- Dark blue/violet theme (contrast-checked: every text and background pair is at least 6.3 : 1).
- App shell, investigation shell, activities framework, graphs and storage reused from Botanical Expedition. Scene materials and geometry adapted from the Cellular and Renal Expeditions (see docs/ATTRIBUTION.md).
