# Visual acceptance

Every stop was rendered headlessly at 1280×800 (Chromium with SwiftShader software WebGL) after its camera move finished. The images are in `docs/screenshots/`, one per stop, and each was inspected for correctness, legibility and overlap.

| Check | Result |
|---|---|
| Every stop renders its environment with no console errors | Pass (39/39) |
| Dark blue/violet theme across the shell, panels, dialogs, HUD, graphs and start screen | Pass |
| Text contrast (computed): body text 14.7:1, muted text 9.0:1, accent links 7.1:1, white on primary buttons 6.3:1, tags 7.1–9.6:1, graph series 8.3–12.1:1 against the graph background | Pass (all ≥ 6.3:1; WCAG AA needs 4.5:1) |
| High-contrast mode: black background, white headings and text, yellow primary buttons | Pass (inspected) |
| Series and hormones are distinguishable without colour (marker shape and dash pattern; hexagon, diamond and pyramid markers) | Pass |
| The synapse step read-out matches the six taught steps | **Fixed during QA:** it said “of 7” before |
| c8-diabetes view shows the pancreas and islet in context | **Fixed during QA:** the camera was previously inside the islet |
| IVF stage labels do not overlap; the whole five-stage sequence is in view | **Fixed during QA:** labels shortened, numbered and staggered; camera pulled back |
| Scale ladder and scale bar show the right scale for each stop | Pass |
| Accelerated time is labelled wherever the shared body simulation is shown | Pass |

## Known visual compromises

- Hotspot labels can occasionally sit under the scale ladder (top right of the view) at some camera angles. The hotspot list in the panel always gives the same content.
- In the IVF overview the stage labels are small at 1280 px wide. The per-stage views (Next stage) are close-ups.
- SwiftShader does not show real-GPU antialiasing quality. Edges are softer on real hardware.

## V1.1 before/after (9 December 2026)

`node tests/va.mjs <outdir>` captures the 18 views the V1.1 brief names, in the real app at 1280×800. Side-by-side before (V1.0) and after (V1.1) sheets are in `docs/screenshots/v1.1/`, and every after image was inspected.

| View | Shows | Checked | Result |
|---|---|---|---|
| [01-endocrine](screenshots/v1.1/01-endocrine.jpg) | Endocrine glands | All AQA glands visible; adrenals sit on clearly visible kidneys; separate female/male bodies; labels have leader lines and no overlaps | Pass |
| [02-thyroxine-feedback](screenshots/v1.1/02-thyroxine-feedback.jpg) | Thyroid feedback view | Dedicated view; arrows in front of the neck, labels do not cover the glands; TRH hidden on Higher (shown only on Advanced) | Pass |
| [03-skin-warm](screenshots/v1.1/03-skin-warm.jpg) | Skin, too hot | Arteriole dilated, sweat at pores, hairs flat | Pass |
| [04-skin-cold](screenshots/v1.1/04-skin-cold.jpg) | Skin, too cold | Arteriole constricted, hairs raised (supporting), no sweat | Pass |
| [05-female-system](screenshots/v1.1/05-female-system.jpg) | Female reproductive system | Myometrium, functional and basal layers, cervix, vagina, fimbriae and follicles labelled without overlap; no male hotspot in the female view | Pass |
| [06-ovulation](screenshots/v1.1/06-ovulation.jpg) | Ovulation (day 14) | One dominant follicle ruptures; egg enlarged and labelled; side from the irregular sequence | Pass |
| [07-endometrial-thickening](screenshots/v1.1/07-endometrial-thickening.jpg) | Secretory phase (day 21) | Functional layer thick, glands and spiral arteries; corpus luteum | Pass |
| [08-menstruation](screenshots/v1.1/08-menstruation.jpg) | Menstruation (day 2) | Only the functional layer is shed; the basal layer remains | Pass |
| [09-copper-iud](screenshots/v1.1/09-copper-iud.jpg) | Copper IUD | T-frame in the cavity, copper ions, threads through the cervix; not hormonal | Pass |
| [10-hormonal-ius](screenshots/v1.1/10-hormonal-ius.jpg) | Hormonal IUS | Separate model: hormone released locally, mucus thickened, lining thinned | Pass |
| [11-implant](screenshots/v1.1/11-implant.jpg) | Implant | Rod under the skin of the upper arm; hormone enters capillaries | Pass |
| [12-barrier](screenshots/v1.1/12-barrier.jpg) | External condom | Sperm retained; STI protection noted | Pass |
| [13-sterilisation](screenshots/v1.1/13-sterilisation.jpg) | Female sterilisation | Clips on both oviducts; sperm cannot reach the egg | Pass |
| [14-brain-external](screenshots/v1.1/14-brain-external.jpg) | Brain, external | Cortex, cerebellum with parallel folia, brain stem parts in distinct colours, spinal cord | Pass |
| [15-brain-sagittal](screenshots/v1.1/15-brain-sagittal.jpg) | Brain, sagittal | Matches the external model; midbrain/pons/medulla/cord, fourth ventricle, arbor vitae, corpus callosum, hypothalamus, pituitary | Pass (see compromises) |
| [16-reflex-arc](screenshots/v1.1/16-reflex-arc.jpg) | Reflex arc | Bones, elbow, tendons and enlarged cord parts labelled; sensory enters dorsally, motor leaves ventrally | Pass (busy at 1280 px) |
| [17-eye-accommodation](screenshots/v1.1/17-eye-accommodation.jpg) | Eye, near focus | Optics re-verified (near/far, myopia, hyperopia, both corrections); view unchanged by design | Pass |
| [18-ivf](screenshots/v1.1/18-ivf.jpg) | IVF overview | Numbered stages with arrows, enlarged cells, transfer vs implantation, single-embryo note | Pass |

### Unresolved or partial (recorded honestly)

- **Reflex overview** has many labels at 1280 px. None overlap, but the view is busy. The cord and muscle close-ups are clearer.
- **Brain sagittal:** the corpus callosum and ventricles are stylised bands, and the thalamus has no hotspot (it can be highlighted). In section, the arbor vitae is drawn as a branching pattern, not traced from the 3D folia.
- **Synapse:** the receptors' embedded halves can only be seen near the cut edge. A postsynaptic density is not shown.
- **Eye (view 17)** is the same close-up as V1.0. The brief asked for the optics to be kept unless a problem was found. The only problem found was the blind spot projecting next to the focal point in the section view; it is fixed (see the c6-structure view).
- **Endocrine:** the glands are not to scale (they are enlarged to be visible), and the hormone markers are symbols.
- **IVF** shows one embryo being transferred. In the transfer view its label follows it, so it reads “placed in the uterus” while it is still in the tube.
- All screenshots use SwiftShader. Antialiasing and colours on real GPUs will differ slightly.

The V1.0 compromise “hotspot labels can sit under the scale ladder” is **resolved**: the label manager keeps labels clear of the HUD, and the ladder closes after a choice.

## V1.1.1 anatomical continuity (9 December 2026)

The images were captured in the real app at 1280×800, with the camera and scene state fixed: `node tests/va111.mjs <outdir> [baseUrl]`. Each sheet in `docs/screenshots/v1.1.1/` puts V1.1 (before, same camera) beside V1.1.1 (after). Views 10–13 have no exact V1.1 equivalent, but the same camera position was used. The skin was also checked numerically during animation and at both quality levels (`tests/continuity.e2e.mjs`, see TESTING.md).

| View | Shows | Checked | Result |
|---|---|---|---|
| [01-brain-external](screenshots/v1.1.1/01-brain-external.jpg) | External brain | Unchanged apart from the pons, which now bulges forwards only. Same proportions and orientation as before. | Pass |
| [02-brain-sagittal](screenshots/v1.1.1/02-brain-sagittal.jpg) | Sagittal section | Outline matches the external model. Gyri and sulci with grey over white matter. C-shaped corpus callosum, ventricle, thalamus, hypothalamus, infundibulum, pituitary, brain stem, cerebellum. No angular joints, gaps or stray shapes. | Pass |
| [03-brain-sagittal-stem-cerebellum](screenshots/v1.1.1/03-brain-sagittal-stem-cerebellum.jpg) | Stem and cerebellum close-up | Rounded anterior pons bulge with a smooth back. Fourth-ventricle tent with its fastigium. Medulla tapers into the cord. Vermis lobules, folia and arbor vitae all inside the grey layer. | Pass |
| [04-brain-sagittal-diencephalon](screenshots/v1.1.1/04-brain-sagittal-diencephalon.jpg) | Diencephalon close-up | Thalamus within the diencephalon, continuous with the midbrain. Hypothalamus below the thalamus front, with the mammillary body and optic chiasm. Infundibulum to a two-lobed pituitary. | Pass |
| [05-brain-sagittal-oblique](screenshots/v1.1.1/05-brain-sagittal-oblique.jpg) | Section, orbiting | Section stays aligned with the 3D hemisphere and cerebellum. No flicker at the cut edges. | Pass |
| [06-skin-neutral](screenshots/v1.1.1/06-skin-neutral.jpg) | Skin, normal | One connected network. Red → purple → blue colour gradient. Cells visible inside the lumens. | Pass |
| [07-skin-warm](screenshots/v1.1.1/07-skin-warm.jpg) | Skin, too hot | Muscular segment widened (1.6×). Most cells through the loops. Sweat, evaporation and heat arrows. Hairs flatter. | Pass |
| [08-skin-cold](screenshots/v1.1.1/08-skin-cold.jpg) | Skin, too cold | Segment narrowed (0.45×). Most cells through the shunt. No sweat. Hairs more upright. Muscles shiver. | Pass |
| [09-skin-transition](screenshots/v1.1.1/09-skin-transition.jpg) | Mid-transition (cold → hot) | Arteriole part-way widened. All junctions still joined, with no change in depth. | Pass |
| [10-junction-deep-artery-arteriole](screenshots/v1.1.1/10-junction-deep-artery-arteriole.jpg) | Deep artery → arteriole | Branch flares out of the parent. Lumens continuous. | Pass |
| [11-junction-arteriole-shunt](screenshots/v1.1.1/11-junction-arteriole-shunt.jpg) | Arteriole → shunt | Shunt leaves below the muscular segment (rings above it). Continuous. | Pass |
| [12-junction-venous](screenshots/v1.1.1/12-junction-venous.jpg) | Shunt → venule → deep vein | Shunt joins the descending venule, which enters the deep vein. Clear of the deep artery (wall clearance at least 0.05). | Pass |
| [13-capillary-connections](screenshots/v1.1.1/13-capillary-connections.jpg) | Capillary loops | Each loop rises from the superficial arteriole into a papilla and returns to the venule. The terminal arteriole runs into the last loop; the first loop runs into the venule. All within the dermis. | Pass |
| [14-hair-follicle-warm](screenshots/v1.1.1/14-hair-follicle-warm.jpg) | Follicle, warm | Shaft through the epidermis. Follicle to the deep dermis. Gland and arrector pili on the same side. Muscle runs obliquely from the follicle wall to the papillary dermis. | Pass |
| [15-hair-follicle-cold](screenshots/v1.1.1/15-hair-follicle-cold.jpg) | Follicle, cold | Muscle shorter and thicker. Follicle and hair more upright. Both ends still in the tissue. | Pass |
| [16-skin-oblique-left](screenshots/v1.1.1/16-skin-oblique-left.jpg) | Network from the left | Vessels lie on the cut face. No floating pieces or gaps from this angle. | Pass |
| [17-skin-oblique-above](screenshots/v1.1.1/17-skin-oblique-above.jpg) | Network from above (cold) | Loops sit in the papillae under the epidermis. Junctions intact. | Pass |

### Brain compared with the midsagittal reference

| Reference feature | V1.1 | V1.1.1 |
|---|---|---|
| Gyri and sulci on the medial surface and contour | Smooth outline, three sulcus lines | 14 named sulci; grey cortex on every bank over white matter; dips in the contour where sulci reach the surface |
| C-shaped corpus callosum | Thin stroked arc | Thick C: rostrum, genu, body, bulbous splenium |
| Lateral ventricle under the corpus callosum (blue) | Half-ellipse | Crescent between the corpus callosum and the fornix |
| Thalamus integrated into the surroundings | Free ellipse | Within the diencephalon, merging into the midbrain; hypothalamic sulcus |
| Hypothalamus (green) with pituitary on a stalk | Ellipse, straight stalk | Shaped hypothalamus with mammillary body and optic chiasm; tapering infundibulum; two-lobed pituitary |
| Brain stem with a rounded pons bulge, tapering into the cord | Segmented blocks; bulge both ways | One continuous outline; rounded anterior bulge only; smooth medulla → cord taper; aqueduct and central canal |
| Cerebellum with arbor vitae | Scalloped ellipse, arbor near the edge | Vermis with lobules, fissures and folia; arbor vitae inside the grey layer; hemisphere visible beyond the cut |
| Fourth ventricle | Polygon | Tent with the fastigium, continuous with the aqueduct and central canal |

Remaining differences from the reference, by design: the reference is a flat cartoon, while here the section sits in a 3D model, so the far hemisphere and cerebellar hemisphere show around it. The septum pellucidum is not drawn. See LIMITATIONS.md.

