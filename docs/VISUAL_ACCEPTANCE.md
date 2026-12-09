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
