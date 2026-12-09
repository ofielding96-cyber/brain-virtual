# Scientific design

The priorities, in order: scientific accuracy, then curriculum fit, then teaching value, then immersion. Where a visual simplification was needed, it is labelled in the app (for example “not to scale”, “symbolic markers”, “accelerated time”, “drawn wider for visibility”).

## Principles used everywhere

- **Nervous impulses are a travelling change across the membrane.** They are drawn as a gold band moving along the neurone (`impulseMat` in `js/scenes/common.js`), never as balls, sparks or “electrons”. Misconception M2 (“a nerve impulse is electricity / electrons flowing”) is addressed directly at stop c2-impulse.
- **Direction is fixed:** receptor → sensory neurone → CNS → motor neurone → effector. Synapses work in one direction only (M3, M4).
- **Hormones are carried in the blood plasma** to every part of the body, but only target cells with matching receptors respond (bloodstream scene). Markers are symbolic and each stands for many molecules. Hormones differ by **shape as well as colour**: glucose is a hexagon, insulin a diamond and glucagon a pyramid.
- **One simulation, one truth.** The body model (`js/sim/body.js`) runs once (`js/sim/runner.js`). The glucose and skin scenes, the simulators, the live graphs and the read-outs all read the same state, so a scene can never disagree with its graph. Time is accelerated (1 s ≈ 10 simulated minutes), and this is labelled wherever it is used.
- **Effectors are muscles and glands.** Muscles contract and pull; they never push (reflex and neurones scenes, M9).

## Scene by scene

**Whole-body network (`body.js`).** CNS (brain and spinal cord) and peripheral nerves, receptors and effectors, and the endocrine glands (pituitary, thyroid, adrenal glands, pancreas, ovaries or testes). Hormones travel in the blood to named target organs. The thyroid axis (TRH → TSH → thyroxine, with inhibition) is shown as a loop. Adrenaline is shown as a one-off release with effects on heart, liver and muscle, **not** as a feedback loop.

**Neurones (`neurones.js`).** A sensory, a relay and a motor neurone in series, joined by synapses, from a receptor to muscle fibres. Myelin sheath segments, with the gaps between them, insulate the long axons. The Advanced text explains that the impulse jumps between the gaps.

**Synapse (`synapse.js`, flagship).** A deterministic timeline drives the animation, the step read-out and the controls (pause, step, replay, slow motion). The stop teaches the six-step sequence: (1) impulse arrives, (2) vesicles move to the membrane and release neurotransmitter, (3) it diffuses across the gap, (4) it binds to receptors, (5) a new impulse is triggered, (6) it is removed and recycled. Neurotransmitter is created only inside vesicles and leaves only by vesicle fusion at the presynaptic membrane, so the one-way nature is visible. The cleft (about 20–40 nm) is drawn about 1.5× wider for visibility, and this is labelled. Calcium ions appear only in the Advanced text.

**Reflex arc (`reflex.js`, flagship).** Hot surface → receptor → sensory neurone → **dorsal root (with its ganglion)** → synapse → relay neurone in the grey matter → synapse → motor neurone → **ventral root** → biceps. The biceps visibly shortens and thickens, and the forearm movement follows from that contraction. A second branch carries impulses up the cord to the brain, and awareness of pain arrives **after** the hand has started to move (M7: “you pull your hand away because you feel the pain”). The reflex itself does not involve the conscious brain (M6). The spinal cord section is drawn about 8× enlarged and time is slowed; both are labelled.

**Ruler-drop reaction test (`reaction.js`, `js/sim/ruler.js`).** t = √(2d/g) with g = 9.81 m/s². Catching a ruler is presented as a **conscious response, not a reflex** (M8).

**Brain (`brain.js`, flagship).** Procedural hemispheres with gyri and sulci, a cerebellum with folia, and the brain stem down to the medulla. Hypothalamus, pituitary, corpus callosum and thalamus appear in the mid-sagittal section. GCSE functions: cerebral cortex (consciousness, intelligence, memory, language), cerebellum (coordination of muscular activity) and medulla (unconscious activities such as breathing and heart rate). Higher Tier methods use **fictional patients** with damage to a region, electrical stimulation and MRI. The text states that mapping is incomplete and that regions work together (M10).

**Eye (`eye.js`, flagship; `js/sim/optics.js`).**

- Every ray inside the eye comes from a real paraxial ray trace: the cornea is about 43 D, plus a thin crystalline lens and an optional spectacle or contact lens. Where the rays meet, the read-outs and the lens shape always agree.
- **Accommodation:**
  - Near object: the ciliary muscles contract, the suspensory ligaments slacken, and the lens becomes thicker and refracts more.
  - Distant object: the ciliary muscles relax, the ligaments are pulled tight, and the lens becomes thinner.
- **Pupil reflex:**
  - Bright light: the circular muscles contract and the radial muscles relax, so the pupil gets smaller.
  - Dim light: the radial muscles contract, so the pupil gets larger.
  - The pupil is an opening, not a structure (M13).
- **Defects:**
  - Myopia: the eyeball is too long or the lens too strong. Focus falls in front of the retina; corrected with a concave lens.
  - Hyperopia: the eyeball is too short or the lens too weak. Focus falls behind the retina; corrected with a convex lens.
  - **Hyperopia is modelled as a short eyeball, not as a stiff lens** (M15). Presbyopia is a separate condition (the lens loses flexibility), and a unit test enforces the distinction.
- Light is absorbed at the retina. Impulses, not light, travel along the optic nerve (M12).
- Simplifications are stated in the app: the outside-eye distance is compressed, and the accommodation amplitude is reduced to 6 D so the effect of hyperopia on near vision is visible.

**Endocrine glands and bloodstream (`body.js`, `bloodstream.js`).** Target and non-target cells in a capillary: every cell is exposed, but only cells with matching receptors respond. Hormonal responses are slower and last longer than nervous ones; the nervous-versus-hormonal race activity shows this with timings.

**Blood glucose (`glucose.js`, `body.js`).**

- Meal → absorption from the gut → glucose rises → β cells release insulin → glucose moves into cells. Liver and muscle store the excess as glycogen, so glucose falls.
- Glucose low → glucagon (HT) → the liver converts glycogen back to glucose.
- **Type 1:** the pancreas makes little or no insulin.
- **Type 2:** cells respond less to insulin. Insulin may be normal or high, so the person is not “low on insulin” (M21).
- Fasting glucose sits about 4–6 mmol/dm³ and peaks about 7–8 after a meal in a healthy person; the values are illustrative.

**Thermoregulation (`skin.js`, `body.js`).**

- The thermoregulatory centre in the brain compares the blood temperature with 37 °C, using information from skin thermoreceptors.
- **Too hot:**
  - Vasodilation: the arterioles supplying surface capillaries widen.
  - Sweating: heat is transferred away when the sweat evaporates.
- **Too cold:**
  - Vasoconstriction.
  - Shivering: muscles contract, and respiration releases heat.
  - Less sweating.
- **The vessels never move up or down; only their diameter changes** (M23). Sweat cools by evaporation, not because it is cold (M24). The shunt vessel is shown and named.

**Thyroxine, adrenaline and ADH (`body.js`, HT).**

- **Thyroxine:** low thyroxine → more TSH → more thyroxine; high thyroxine inhibits TSH. This is negative feedback, and thyroxine sets the basal metabolic rate.
- **Adrenaline:** released in fear or stress. It raises heart rate and increases the supply of oxygen and glucose to the brain and muscles. It is **not** negative feedback: it falls when the stimulus ends (M22).
- **ADH:** a refresher only; the detail is in the Renal Expedition. Sweating → blood more concentrated → more ADH → kidneys reabsorb more water.

**Menstrual cycle and reproduction (`js/sim/cycle.js`, `reproduction.js`).**

- **Cycle:** a representative 28-day cycle. The text states that real cycles vary (commonly about 21–35 days) and that ovulation timing varies.
  - FSH rises early, and the follicle matures and makes oestrogen.
  - Oestrogen builds the lining and inhibits FSH.
  - **The LH surge (around day 13–14) triggers ovulation.**
  - Progesterone from the corpus luteum maintains the lining and inhibits FSH and LH.
  - If there is no fertilisation, progesterone falls and the lining breaks down.
- **Synchronisation:** the graph, the uterus-lining thickness, the ovary state and the phase text are all computed from the same model day, and the cycle simulator drives the 3D scene.
- **Contraception:** overlays show where each method acts. **Hormonal methods, the diaphragm, spermicide, the IUD, fertility awareness and sterilisation give no protection against STIs** (M29). Only condoms (male or female), or not having intercourse at all, protect against STIs. The pill works by inhibiting FSH, so no eggs mature; it does not kill sperm (M28).

**IVF (`ivf.js`, HT).**

- The five stages:
  1. FSH and LH are given, so several eggs mature.
  2. The eggs are collected.
  3. They are fertilised in the laboratory.
  4. The embryos develop into small balls of cells.
  5. One or two embryos are inserted into the uterus.
- The text covers low success rates, emotional and physical stress, and the risks of multiple births.

## Investigation models

| Investigation | Model | Honest labelling |
|---|---|---|
| RP7 ruler drop | Simulated participant: baseline reaction about 0.175 s (about 15 cm), effect of condition (`RP7_EFFECT`: dominant hand, non-dominant hand +15 ms, distracted +45 ms), a learning effect in the first drops, occasional lapses (anomalies), readings to 0.5 cm, a missed catch beyond 30 cm. | “Simulated data — not real measurements.” |
| Live reaction test | Real reaction times measured with `performance.now()` from the learner's key or tap presses. Early presses and responses over 1.5 s are rejected. | “Real data” (the device adds a few milliseconds of latency, which the evaluation stage discusses). |
| Lenses | The same paraxial ray trace as the eye scene (`lensBlur`). | Simulated. |
| Glucose data | Three fictional participants run through the body model. Participant C (Type 2) uses insulin sensitivity 0.07. | “Fictional participants, simulated data.” |
| Thermoregulation | Newton's-law cooling with different constants (`COOL_K`) for a dry paper towel, a wet paper towel and a wet towel with a fan. | Simulated. |
| Cycle hormones | The cycle model. | Simulated; representative cycle. |

## V1.1 refinements

**Labels (`js/ui/labels.js`).** Labels are anchored to the structure they name and placed in screen space by one manager. A label that has to move away from its anchor gets a leader line, so it can never point at the wrong structure.

**Skin (`skin.js`).** Arterioles change diameter; they never move up or down (M23). The shunt vessel carries blood past the surface capillaries when they constrict. Hair erection is labelled as supporting context: it traps air in furry mammals but has little effect in humans.

**Female reproductive system (`reproduction.js`).**
- Only the functional layer of the endometrium is shed; the basal layer stays and regenerates it.
- One dominant follicle ovulates per cycle, and the side varies irregularly (no strict alternation).
- The corpus luteum forms after ovulation and degenerates if there is no pregnancy.
- The 28-day pattern is labelled as illustrative.
- The sagittal section is simplified and labelled as such.

**Contraception Laboratory (`contraception.js`, `js/data/reproduction.js`).** Each method's effects drive the model from one data table:
- whether ovulation stops, or only sometimes stops;
- mucus thickened, lining thinned;
- barrier, sperm killed or harmed, ducts blocked.

The hormonal routes show the hormone entering the blood from the gut, arm or skin, and acting on the pituitary and ovaries. A copper IUD releases copper ions that harm sperm and eggs; it is not hormonal. Effectiveness figures are the NHS's “perfect use” and “typical use” values, given as ranges and approximations. They are never presented as a guarantee or as personal advice.

**Endocrine (`body.js`).**
- Adrenal glands are caps on the kidneys; the pancreas lies below them, in front of the kidneys.
- Hormone markers leave the gland into a small vein, join the main vessels and branch to their targets.
- The feedback arrows sit in front of the face and neck, so they cannot hide the glands.

**Brain (`brain.js`).** The brain stem is three parts plus the spinal cord, with the boundaries drawn as shallow grooves:
- midbrain (u 0–0.2);
- pons (with its anterior bulge);
- medulla oblongata (tapering to the foramen magnum);
- spinal cord.

The section uses the same profile and colours. Folia are parallel, gently curved transverse folds with a few deeper fissures.

**Neurones and synapse.** Myelin is drawn as sleeves around a continuous axon; only the nodes expose the axon membrane. Arrows always point receptor → effector, matching the travelling impulse. Receptors are proteins spanning the postsynaptic membrane, and only the binding site projects into the cleft.

**Reflex.** The biceps inserts on the radius and the triceps on the olecranon of the ulna. Muscles only pull: the forearm rotation is computed from the biceps shortening.

**Eye.** The optical axis meets the retina at the fovea, where the image is focused. The optic disc is about 3 mm off-axis and has no receptors (blind spot).

**IVF.** Stage magnifications are labelled: the ovary and uterus are near life size, and the eggs and embryos are about ×300. Transfer (placing an embryo in the uterus) is distinguished from implantation (embedding in the lining days later, which may not happen).

## V1.1.1 anatomical continuity corrections

**Sagittal brain (`brain.js`, `drawSection`).**
- **Construction.** The section is drawn from smooth Catmull–Rom paths in world units, following a standard midsagittal reference.
  - The cerebrum's outer contour is taken from the 3D hemisphere, so it matches the external model's size and orientation.
  - The brain-stem outline uses the same profile function as the 3D stem (`stemOff`, `rStem`).
  - The cerebellar hemisphere uses the same equation as the 3D cerebellum.
- **Cerebral cortex.** Grey matter lines the outer surface and both banks of every sulcus, so each gyrus shows a white-matter core.
  - The sulci are those of the medial surface: cingulate (with its marginal ramus), paracentral, the top of the central sulcus, subparietal, parieto-occipital, calcarine, cuneal, lingual, precuneal, medial frontal, rostral and paraolfactory.
  - The cingulate gyrus lies between the callosal and cingulate sulci.
- **Corpus callosum.** A C-shaped commissure of varying thickness: thin rostrum, thick genu, body, and the thickest part, the splenium.
- **Lateral ventricle and fornix.** The lateral ventricle (CSF, blue) lies beneath the body of the corpus callosum. The fornix arches below it down to the anterior commissure.
- **Diencephalon.** The thalamus sits within the wall of the third ventricle. The hypothalamic sulcus separates it from the hypothalamus.
  - The hypothalamus lies anterior–inferior to the thalamus, behind the optic chiasm, with the mammillary body behind.
  - The infundibulum joins the hypothalamus to the pituitary, which has a paler posterior lobe and an anterior lobe.
  - The pineal gland lies behind the thalamus, under the splenium.
- **Midbrain.** It merges upwards into the diencephalon. It carries the colliculi (tectum) behind and the cerebral aqueduct inside.
- **Pons.** It bulges forwards only (`stemOff` = radius increase), so its back stays smooth as the floor of the fourth ventricle.
- **Fourth ventricle.** A tent whose apex, the fastigium, points into the cerebellum. It continues as the central canal.
- **Medulla.** It tapers smoothly into the spinal cord, with no groove at the junction.
- **Cerebellum.** Cut through the vermis: about ten lobules separated by fissures (two deeper ones), folia on the surface, and white matter branching from a central body.
  - The arbor vitae is clipped inside an inset outline, so it never reaches the surface.
  - The cerebellar hemisphere, which lies beyond the midline, shows around the vermis with its transverse folia.
- **Empty spaces.** A depth-only backing mesh stops the hollow insides of the clipped 3D parts showing through the spaces between structures. The cisterns therefore read as empty space, as in the reference.
- **Clipping.** The 3D clip plane sits 0.04 units behind the section, so the cut edges never z-fight with it.

**Skin vascular network (`skin.js`).** The vessels form one graph of tubes. Each tube is built around a centre line, with its radius set per ring.

| Vessel | From | To |
|---|---|---|
| Arteriole | on the deep artery's centre line | vertical muscular segment → bend → superficial arteriole → terminal arteriole → last capillary loop → on the superficial venule's centre line |
| Superficial venule | on the superficial arteriole's centre line (as the first capillary loop) | horizontal → bend → descending venule → on the deep vein's centre line |
| Middle capillary loop | on the arteriole's centre line | on the venule's centre line |
| Shunt (arteriovenous anastomosis) | arteriole, below the muscular segment | descending venule |

- **Junctions.** Branches flare by up to 45% where they leave their parent. Bends are part of the tube itself. Wall clearance between different vessels away from junctions is at least 0.05 units (checked).
- **Oxygenation colour.** It changes gradually along each path: red in the arterial vessels, red → purple → blue round each loop, blue in the venous vessels. The shunt carries mostly oxygenated blood into the venous side.
- **Thermoregulation.**
  - Warm: the muscular segment widens to 1.6× and the superficial arteriole widens a little. More cells (up to 95%) take the loop routes, the heat arrows grow, sweat appears and the hairs lie flatter.
  - Cold: the segment narrows to 0.45×, most cells take the shunt route, sweating stops, shivering starts and the hairs rise.
  - Only radii change; the centre lines are fixed, so vessel depth never changes (M23).
  - Capillaries keep a constant radius: they have no muscle.
- **Blood cells.** Each route is built from the vessels' own centre lines (deep artery → arteriole → loop or shunt → venule → deep vein). The cells move along it, so every cell stays inside a lumen at every animation state (checked during transitions).
- **Shunt (stated in the legend).** It represents one alternative route that bypasses the surface capillaries. Real skin has many capillary beds, and they are not all identical.

**Hair follicle.**
- The follicle runs obliquely to the deep dermis, with the hair bulb and papilla at its base.
- The sebaceous gland opens into the follicle on the obtuse-angle side.
- The arrector pili runs from the follicle wall at the bulge (below the gland) obliquely up to the papillary dermis just beneath the epidermis, on the side the hair slopes towards.
- Contraction shortens the muscle by about 20% and rotates the follicle and hair about the skin surface: the hair goes from 34° to 13° from vertical.
- Sweat ducts are continuous tubes from the coiled gland to a pore, spiralling through the epidermis.

