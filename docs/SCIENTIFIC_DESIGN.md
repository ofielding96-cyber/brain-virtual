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
