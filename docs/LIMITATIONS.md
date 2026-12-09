# Known limitations

- **Simulated data.** Apart from the live reaction test, investigation data comes from models and fictional participants, and is labelled as such. The models are qualitative and calibrated to realistic orders of magnitude, not to physiological datasets.
- **Accelerated time.** The body simulation runs at about 10 simulated minutes per real second. Fast processes (impulses, reflexes) are slowed down and slow ones (glucose, the menstrual cycle) are sped up. Each is labelled.
- **Scale.** Synaptic cleft width, spinal cord size and IVF embryos are drawn enlarged, with labels saying so. Eye ray angles outside the eye are exaggerated, but the focusing calculation uses real distances.
- **Representative cycle.** The menstrual cycle uses a textbook 28-day pattern, with cycle-length scaling; real cycles vary.
- **ADH and the kidney.** ADH is a refresher; the kidney, urea, dialysis and transplants are in the Renal Expedition. Plant hormones (4.5.4) are in Botanical Expedition.
- **Combined Science.** The course option hides Biology-only questions and investigations. Biology-only stops stay visible but are tagged.
- **No real-device or screen-reader testing** (see TESTING.md). Frame rates were measured only under software rendering.
- **English only.** All interface strings are in `js/data/strings.js` and ready for translation, but no translations are included. Stop text and questions are in the data files.
- **Read-aloud** depends on the browser's speech synthesis, so voices and availability vary.
- **Storage** is per device and browser (`localStorage`). Progress does not follow a learner between devices unless they export and import it from the journal.
- **Live reaction test** timings include input and display latency (typically 10–50 ms, depending on the device). The evaluation stage discusses this.
- **Contraception figures.** Effectiveness values are the NHS's published perfect- and typical-use figures (nhs.uk contraception guide). The build environment could not open nhs.uk directly (network policy), so the values were taken from the NHS pages as returned by web search, and cross-checked between two NHS pages. They should be re-checked against nhs.uk before each school year. The laboratory explains how methods work. It is **not** medical or personal advice.
- **Simplified anatomy (V1.1).** The female sagittal section, the endocrine glands (not to scale) and the brain-stem boundaries are teaching simplifications. Hormone markers are symbols: each stands for very many molecules.
- **Labels.** On small screens the label manager hides lower-priority scene labels when there is no free space. Hotspot text always remains in the panel's list.
- **Sagittal brain (V1.1.1).**
  - The section is a teaching drawing on a plane, not a sliced 3D volume. Orbiting shows it as a flat cut face, with the 3D hemisphere behind it.
  - The medial-surface gyri are cut just off the midline so grey and white matter can be shown, as most textbook diagrams do. A true midline cut shows mostly the medial cortical surface.
  - The septum pellucidum is not drawn separately, so the lateral ventricle shows through.
  - Sulcal patterns vary between people; one typical pattern is drawn.
- **Skin vessels (V1.1.1).**
  - One detailed vascular unit is shown: one arteriole, three capillary loops, one venule and one shunt. Real skin has a dense plexus at several levels, including a reticular plexus that is not drawn.
  - The deep (subcutaneous) plexus is shown as one artery and one vein.
  - The vessel walls are see-through, so the blood cells can be seen, and their diameters are greatly enlarged.
  - The blood cells are symbols and fewer than real.
  - The shunt stands for an alternative route. Arteriovenous anastomoses are concentrated in skin such as the fingers, toes, ears and nose; they are not present in every patch of skin.
- **Hair (V1.1.1).** Follicle angle, length and muscle size are simplified. Hair erection is supporting context only: it has little thermoregulatory effect in humans.

