/**
 * Assessment bank. AO classification follows AQA's definitions:
 * AO1 knowledge/understanding; AO2 application (incl. calculations in context);
 * AO3 analysis, interpretation and evaluation of information/data/methods.
 * tier: 'F' (both tiers) | 'H' (Higher Tier only content). sep: Biology-only content (not in Combined Science).
 * cp: checkpoint whose challenge uses the item. Patients and datasets are fictional.
 * Structure reused from Botanical Expedition (questions.js); all content is new.
 */
const mcq = (id, cp, ao, marks, spec, question, options, answer, explain, extra = {}) => ({ id, cp, type: 'mcq', ao, marks, spec, question, options, answer, explain, tier: 'F', ...extra });
const num = (id, cp, ao, marks, spec, question, answer, tolerance, unit, working, extra = {}) => ({ id, cp, type: 'numeric', ao, marks, spec, question, answer, tolerance, unit, working, tier: 'F', ...extra });
const multi = (id, cp, ao, marks, spec, question, options, answers, explain, extra = {}) => ({ id, cp, type: 'multi', ao, marks, spec, question, options, answers, explain, tier: 'F', ...extra });
const H = { tier: 'H' }, SEP = { sep: true };

export const QUESTIONS = [
  // ── Checkpoint 1 · Control systems
  mcq('q-homeo-def', 'cp1', 'AO1', 1, ['4.5.1'], 'Homeostasis is…', ['the regulation of internal conditions to maintain optimum conditions for function', 'keeping body temperature at exactly 37.0 °C at all times', 'the response of muscles to a stimulus', 'the release of hormones into the blood'], 0, 'Homeostasis maintains optimum conditions in response to internal and external changes. Conditions still fluctuate within a narrow range.', { misconceptions: ['M18'] }),
  mcq('q-effector', 'cp1', 'AO1', 1, ['4.5.1'], 'Which of these is an effector?', ['A gland that secretes a hormone', 'The brain', 'A light receptor in the retina', 'The spinal cord'], 0, 'Effectors are muscles or glands. The brain and spinal cord are coordination centres.', { misconceptions: ['M1'] }),
  mcq('q-coord-centre', 'cp1', 'AO1', 1, ['4.5.1'], 'Which list contains only coordination centres?', ['Brain, spinal cord, pancreas', 'Brain, muscles, glands', 'Skin, eye, ear', 'Pancreas, liver, muscles'], 0, 'AQA names the brain, spinal cord and pancreas as examples of coordination centres.'),
  mcq('q-control-apply', 'cp1', 'AO2', 1, ['4.5.1'], 'Someone smells smoke and runs out of a building. What is the receptor?', ['Chemical receptors in the nose', 'The leg muscles', 'The brain', 'The smoke'], 0, 'The smoke is the stimulus; receptors in the nose detect it; the leg muscles are effectors.'),
  mcq('q-why-homeo', 'cp1', 'AO2', 1, ['4.5.1'], 'Why does the body need to keep its temperature within a narrow range?', ['Enzymes work best at an optimum temperature', 'Blood would stop flowing', 'Neurones only work at exactly 37 °C', 'Hormones are destroyed by heat'], 0, 'Homeostasis maintains optimal conditions for enzyme action and all cell functions.'),
  mcq('q-pathway-order', 'cp1', 'AO1', 1, ['4.5.2.1'], 'What is the correct order?', ['stimulus → receptor → coordinator → effector → response', 'receptor → stimulus → effector → coordinator → response', 'stimulus → coordinator → receptor → response → effector', 'response → effector → coordinator → receptor → stimulus'], 0, 'Stimulus → receptor → coordinator → effector → response.'),
  // ── Checkpoint 2 · Neurones and impulses
  mcq('q-impulse-what', 'cp2', 'AO1', 1, ['4.5.2.1'], 'What is a nerve impulse?', ['An electrical signal: a change across the neurone membrane that travels along it', 'A flow of electrons along the inside of the neurone', 'A chemical carried in the blood', 'A small particle that moves along the axon'], 0, 'The impulse is a travelling change across the membrane, not a current of electrons.', { misconceptions: ['M2'] }),
  mcq('q-sensory-job', 'cp2', 'AO1', 1, ['4.5.2.1'], 'A sensory neurone carries impulses…', ['from a receptor to the CNS', 'from the CNS to a muscle', 'from one side of the brain to the other', 'from a gland to the blood'], 0, 'Sensory: receptor → CNS. Motor: CNS → effector.'),
  mcq('q-motor-effector', 'cp2', 'AO2', 1, ['4.5.2.1'], 'A neurone has its cell body in the spinal cord and its axon ends on a leg muscle. What type is it?', ['Motor neurone', 'Sensory neurone', 'Relay neurone', 'Receptor cell'], 0, 'It carries impulses from the CNS to an effector.'),
  mcq('q-myelin', 'cp2', 'AO2', 1, ['4.5.2.1'], 'Some neurones have a fatty sheath around the axon. What is the effect of this sheath?', ['Impulses travel faster', 'The neurone can carry hormones', 'Impulses can travel both ways', 'The neurone releases more neurotransmitter'], 0, 'The myelin sheath insulates the axon and speeds up impulses.'),
  mcq('q-long-axon', 'cp2', 'AO2', 1, ['4.5.2.1'], 'Why is it useful that a motor neurone supplying a foot muscle has a very long axon?', ['One cell carries the impulse the whole way, with no synapses that slow it down', 'Long axons store more glucose', 'It lets the neurone make hormones', 'It means the impulse is stronger'], 0, 'Fewer junctions means a faster signal. Impulses do not get “stronger”.'),
  num('q-impulse-speed', 'cp2', 'AO2', 2, ['4.5.2.1'], 'An impulse travels 0.90 m along a neurone in 0.012 s. Calculate its speed in m/s.', 75, 1, 'm/s', ['speed = distance ÷ time', '= 0.90 ÷ 0.012', '= 75 m/s']),
  // ── Checkpoint 3 · Synapses
  mcq('q-synapse-cross', 'cp3', 'AO1', 1, ['4.5.2.1'], 'How does the signal cross a synapse?', ['A chemical diffuses across the gap and binds to receptors on the next neurone', 'Electrons jump across the gap', 'The two neurones touch and the impulse passes straight through', 'The blood carries the impulse across'], 0, 'Neurotransmitter diffuses across the gap.', { misconceptions: ['M4'] }),
  mcq('q-oneway', 'cp3', 'AO2', 1, ['4.5.2.1'], 'Why can a synapse only pass a signal in one direction?', ['Only the first neurone releases neurotransmitter, and only the next neurone has receptors for it', 'The gap is too wide in the other direction', 'Impulses can only travel towards the brain', 'Blood flows in one direction'], 0, 'Vesicles are on one side, receptors on the other.', { misconceptions: ['M3'] }),
  mcq('q-synapse-removed', 'cp3', 'AO1', 1, ['4.5.2.1'], 'What happens to neurotransmitter after it has passed on the signal?', ['It is removed from the gap — taken back up or broken down — so the signal stops', 'It stays in the gap permanently', 'It travels on along the next axon', 'It enters the blood as a hormone'], 0, 'Rapid removal stops the response continuing.', { misconceptions: ['M5'] }),
  mcq('q-synapse-drug', 'cp3', 'AO2', 1, ['4.5.2.1'], 'A drug blocks the receptors on the second neurone at a synapse. What is the most likely effect?', ['Fewer or no impulses start in the second neurone', 'More impulses start in the second neurone', 'Impulses travel backwards', 'The first neurone stops making impulses'], 0, 'Neurotransmitter cannot bind, so the second neurone is not stimulated.'),
  mcq('q-synapse-mito', 'cp3', 'AO2', 1, ['4.5.2.1'], 'The end of the first neurone at a synapse has many mitochondria. Suggest why.', ['To release energy from respiration for making and releasing neurotransmitter', 'To make the impulse electrical', 'To produce glucose', 'To store hormones'], 0, 'Mitochondria are the site of aerobic respiration.', SEP),
  mcq('q-synapse-delay', 'cp3', 'AO3', 2, ['4.5.2.1'], 'A pathway with 3 synapses takes longer than a pathway of the same length with 1 synapse. Which conclusion is best supported?', ['Crossing a synapse adds time, because diffusion of a chemical is slower than impulse conduction', 'Synapses make impulses weaker', 'Longer neurones are always slower', 'Synapses are only found in the brain'], 0, 'More synapses → more chemical steps → longer delay.'),
  // ── Checkpoint 4 · Reflexes and reaction time
  mcq('q-reflex-brain', 'cp4', 'AO1', 1, ['4.5.2.1'], 'Which statement about reflex actions is correct?', ['They are automatic and rapid and do not involve the conscious part of the brain', 'They are controlled by the cerebral cortex', 'They are slower than conscious actions', 'They involve hormones carried in the blood'], 0, 'Definition from the specification.', { misconceptions: ['M6'] }),
  mcq('q-reflex-order', 'cp4', 'AO1', 1, ['4.5.2.1'], 'Which is the correct order in a reflex arc?', ['receptor → sensory neurone → relay neurone → motor neurone → effector', 'receptor → motor neurone → relay neurone → sensory neurone → effector', 'effector → sensory neurone → relay neurone → motor neurone → receptor', 'receptor → relay neurone → sensory neurone → effector → motor neurone'], 0, 'Sensory in, relay in the CNS, motor out.'),
  mcq('q-muscle-pull', 'cp4', 'AO1', 1, ['4.5.2.1'], 'In the withdrawal reflex, how does the biceps move the arm?', ['It contracts and pulls on the bone', 'It expands and pushes the bone', 'It relaxes and pushes the hand away', 'It releases a hormone that moves the bone'], 0, 'Muscles can only pull.', { misconceptions: ['M9'] }),
  mcq('q-reflex-why', 'cp4', 'AO2', 1, ['4.5.2.1'], 'Why is it an advantage that the withdrawal reflex does not need the conscious brain?', ['It is faster, so less damage is done to the body', 'It uses less blood', 'It makes the person remember the danger', 'It stops impulses reaching the brain'], 0, 'Reflexes are rapid and protect the body.'),
  mcq('q-cut-relay', 'cp4', 'AO2', 1, ['4.5.2.1'], 'In an injured person the relay neurone of a reflex arc is damaged. Which happens when the hand touches something hot?', ['The muscle does not contract by the reflex, but the receptors still send impulses along the sensory neurone', 'The reflex happens as normal', 'The muscle contracts but no impulses are produced', 'Only the brain moves the hand, faster than usual'], 0, 'The arc is broken at the relay neurone, so no impulse reaches the motor neurone by that route.'),
  mcq('q-ruler-reflex', 'cp4', 'AO2', 1, ['4.5.2.1'], 'Is catching a dropped ruler a reflex action?', ['No — you see the ruler and decide to catch it, so it involves the conscious brain', 'Yes — it is automatic', 'Yes — it uses a relay neurone', 'No — it uses hormones'], 0, 'It is a conscious response to a visual stimulus.', { misconceptions: ['M8'] }),
  num('q-ruler-time', 'cp4', 'AO2', 2, ['4.5.2.1'], 'A ruler is caught after falling 18.0 cm. Use t = √(2d / g) with g = 9.81 m/s² to calculate the reaction time in seconds. Give 2 significant figures.', 0.19, 0.005, 's', ['d = 18.0 cm = 0.180 m', 't = √(2 × 0.180 ÷ 9.81)', '= √0.0367 = 0.19 s']),
  num('q-ruler-mean', 'cp4', 'AO2', 1, ['4.5.2.1'], 'Five catches were 14 cm, 12 cm, 15 cm, 29 cm and 13 cm. 29 cm is an anomaly. Calculate the mean distance of the other results in cm.', 13.5, 0.05, 'cm', ['Exclude 29 cm', '(14 + 12 + 15 + 13) ÷ 4', '= 54 ÷ 4 = 13.5 cm']),
  mcq('q-rp7-control', 'cp4', 'AO3', 1, ['4.5.2.1'], 'A student investigates the effect of caffeine on reaction time. Which is a control variable?', ['Same person catching with the same hand each time', 'The distance the ruler falls', 'Whether the person had caffeine', 'The reaction time'], 0, 'Independent: caffeine. Dependent: distance/time. Control: hand, person, starting position, time of day.'),
  mcq('q-rp7-improve', 'cp4', 'AO3', 2, ['4.5.2.1'], 'Results for one person vary a lot between catches. Which change most improves the reliability (repeatability) of the mean?', ['Repeat more times and calculate a mean, excluding anomalies', 'Use a longer ruler', 'Measure to the nearest metre', 'Change the person each time'], 0, 'More repeats reduce the effect of random error on the mean.'),
  mcq('q-rp7-practice', 'cp4', 'AO3', 2, ['4.5.2.1'], 'Distances fall steadily over ten catches: 21, 19, 18, 16, 15, 14, 14, 13, 13, 13 cm. What is the best explanation?', ['The person improves with practice, so practice runs should be done before recording', 'The ruler is getting lighter', 'Reaction time is getting slower', 'The results show caffeine has an effect'], 0, 'A learning effect is a systematic change; allow practice before measuring.'),
  // ── Checkpoint 5 · The brain
  mcq('q-cortex', 'cp5', 'AO1', 1, ['4.5.2.2'], 'Which part of the brain is responsible for consciousness, intelligence, memory and language?', ['Cerebral cortex', 'Cerebellum', 'Medulla', 'Pituitary gland'], 0, 'The cerebral cortex.', SEP),
  mcq('q-cerebellum', 'cp5', 'AO1', 1, ['4.5.2.2'], 'The cerebellum is responsible for…', ['coordination of muscular activity', 'controlling heartbeat', 'memory and language', 'producing hormones'], 0, 'Cerebellum: coordinating muscular activity.', SEP),
  mcq('q-medulla-apply', 'cp5', 'AO2', 1, ['4.5.2.2'], 'A fictional patient, “Patient R”, has damage that affects control of their breathing rate. Which region is most likely to be damaged?', ['Medulla', 'Cerebral cortex', 'Cerebellum', 'Lens'], 0, 'The medulla controls unconscious activities such as breathing and heartbeat.', SEP),
  mcq('q-cerebellum-apply', 'cp5', 'AO2', 1, ['4.5.2.2'], '“Patient T” (fictional) can speak and remember normally but walks unsteadily and cannot touch their nose with eyes closed. Which region is most likely damaged?', ['Cerebellum', 'Medulla', 'Cerebral cortex (language area)', 'Spinal cord'], 0, 'Coordination of muscular activity is affected.', SEP),
  mcq('q-cortex-apply', 'cp5', 'AO2', 1, ['4.5.2.2'], '“Patient L” (fictional) has normal balance and breathing but has difficulty finding words and forming new memories. Which region is most likely affected?', ['Cerebral cortex', 'Cerebellum', 'Medulla', 'Spinal cord'], 0, 'Memory and language are cerebral cortex functions.', SEP),
  mcq('q-methods', 'cp5', 'AO1', 1, ['4.5.2.2'], 'Which method lets scientists see the structure of a living person’s brain without surgery?', ['MRI scanning', 'Electrical stimulation', 'Studying brain damage after death', 'Ruler drop test'], 0, 'MRI produces images non-invasively.', { ...H, ...SEP }),
  mcq('q-brain-treat', 'cp5', 'AO3', 2, ['4.5.2.2'], 'Why is treating brain disorders difficult?', ['The brain is complex and delicate, and surgery risks damaging other areas; some drugs cannot reach the brain', 'The brain has no blood supply', 'Brain cells cannot be seen with any technique', 'All brain regions do the same job'], 0, 'Complexity and delicacy make treatment risky.', { ...H, ...SEP, misconceptions: ['M10'] }),
  // ── Checkpoint 6 · The eye
  mcq('q-retina', 'cp6', 'AO1', 1, ['4.5.2.3'], 'Which part of the eye contains receptor cells sensitive to light intensity and colour?', ['Retina', 'Cornea', 'Sclera', 'Iris'], 0, 'Receptors are in the retina.', SEP),
  mcq('q-cornea', 'cp6', 'AO1', 1, ['4.5.2.3'], 'What is the function of the cornea?', ['Refracts light into the eye', 'Controls the size of the pupil', 'Carries impulses to the brain', 'Detects colour'], 0, 'The transparent cornea refracts light.', SEP),
  mcq('q-accom-near', 'cp6', 'AO1', 1, ['4.5.2.3'], 'When the eye focuses on a near object…', ['ciliary muscles contract, suspensory ligaments loosen, lens is thicker', 'ciliary muscles relax, suspensory ligaments tighten, lens is thinner', 'ciliary muscles contract, suspensory ligaments tighten, lens is thinner', 'the lens moves forwards'], 0, 'Near: contract–loosen–thick. The lens changes shape; it does not move.', { ...SEP, misconceptions: ['M11'] }),
  mcq('q-accom-far', 'cp6', 'AO2', 1, ['4.5.2.3'], 'A student looks up from a book at a distant tree. What happens to the lens?', ['It becomes thinner, refracting light less strongly', 'It becomes thicker, refracting light more strongly', 'It stays the same', 'It moves closer to the retina'], 0, 'Distant: ciliary muscles relax, ligaments pulled tight, lens thin.', SEP),
  mcq('q-pupil', 'cp6', 'AO1', 1, ['4.5.2.3'], 'In bright light, the pupil gets smaller because…', ['circular muscles of the iris contract and radial muscles relax', 'radial muscles contract and circular muscles relax', 'the pupil muscle contracts', 'the lens becomes thicker'], 0, 'Circular contract → pupil constricts (reflex).', { ...SEP, misconceptions: ['M13'] }),
  mcq('q-myopia-lens', 'cp6', 'AO1', 1, ['4.5.2.3'], 'Myopia (short sightedness) is corrected with…', ['a concave lens', 'a convex lens', 'a thicker natural lens', 'a stronger iris'], 0, 'Concave lenses diverge light so it focuses on the retina.', { ...SEP, misconceptions: ['M14'] }),
  mcq('q-myopia-cause', 'cp6', 'AO2', 1, ['4.5.2.3'], 'In an eye with myopia, light from a distant object focuses…', ['in front of the retina', 'behind the retina', 'exactly on the retina', 'on the cornea'], 0, 'Eyeball too long or lens too thick: focus in front of the retina.', SEP),
  mcq('q-hyperopia', 'cp6', 'AO2', 1, ['4.5.2.3'], 'A 15-year-old cannot see near objects clearly because their eyeball is slightly short. Which is correct?', ['They have hyperopia, corrected with a convex lens', 'They have presbyopia because of old age', 'They have myopia, corrected with a concave lens', 'Their pupil is too small'], 0, 'Hyperopia can occur at any age and is not the same as presbyopia.', { ...SEP, misconceptions: ['M15'] }),
  mcq('q-eye-tech', 'cp6', 'AO3', 2, ['4.5.2.3'], 'Which is a valid disadvantage of laser eye surgery compared with glasses?', ['It carries a risk of complications and is not easily reversible', 'It cannot correct myopia', 'It needs replacing every day', 'It increases the risk of eye infection every day it is worn'], 0, 'Surgery has risks and is permanent; contact lenses carry an infection risk if not cleaned.', SEP),
  mcq('q-lens-data', 'cp6', 'AO3', 2, ['4.5.2.3'], 'In a lens investigation, a student finds a convex lens focuses a distant lamp 12 cm away, and a thicker convex lens focuses it 6 cm away. Which conclusion is supported?', ['A thicker convex lens refracts light more strongly, so it has a shorter focal length', 'Thicker lenses refract light less', 'Concave lenses focus light at 6 cm', 'Lens thickness has no effect'], 0, 'This is why the lens thickens for near objects.', SEP),
  // ── Checkpoint 7 · Endocrine system
  mcq('q-hormone-travel', 'cp7', 'AO1', 1, ['4.5.3.1'], 'How are hormones carried to their target organs?', ['In the bloodstream (plasma)', 'Along neurones', 'Through the lymph only', 'By diffusion through the air'], 0, 'Endocrine glands secrete hormones directly into the blood.', { misconceptions: ['M16'] }),
  mcq('q-pituitary', 'cp7', 'AO1', 1, ['4.5.3.1'], 'Why is the pituitary gland called a “master gland”?', ['It secretes hormones that act on other glands to make them release hormones', 'It is the largest gland', 'It makes all the body’s hormones', 'It controls reflexes'], 0, 'E.g. TSH acts on the thyroid; FSH and LH act on the ovaries.'),
  mcq('q-gland-match', 'cp7', 'AO1', 1, ['4.5.3.1'], 'Which gland produces adrenaline?', ['Adrenal gland', 'Thyroid', 'Pancreas', 'Pituitary'], 0, 'Adrenal glands sit on top of the kidneys.'),
  mcq('q-compare', 'cp7', 'AO2', 1, ['4.5.3.1'], 'Compared with nervous responses, hormonal effects are generally…', ['slower but act for longer', 'faster and act for a shorter time', 'faster and act for longer', 'always the same speed'], 0, 'Hormones travel in the blood: slower, longer lasting.'),
  mcq('q-target', 'cp7', 'AO2', 1, ['4.5.3.1'], 'Insulin reaches nearly every cell in the body. Why do only some cells respond?', ['Only target cells have receptors that insulin can bind to', 'Insulin is only released next to the liver', 'Other cells break insulin down immediately', 'Insulin travels along nerves to its target'], 0, 'Response depends on having the matching receptors.', { misconceptions: ['M17'] }),
  mcq('q-type-response', 'cp7', 'AO2', 1, ['4.5.3.1', '4.5.2.1'], 'Which response is most likely controlled by hormones rather than nerves?', ['Growth during puberty', 'Pulling your hand from a hot pan', 'Blinking when something approaches your eye', 'The pupil narrowing in bright light'], 0, 'Slow, long-term changes are hormonal.'),
  // ── Checkpoint 8 · Homeostasis lab
  mcq('q-feedback', 'cp8', 'AO1', 1, ['4.5.1', '4.5.3.7'], 'In negative feedback, a rise above the normal level causes…', ['a response that brings the level back down', 'a further rise', 'no response', 'a response that stops all hormones'], 0, 'The response reverses the change.', { misconceptions: ['M18'] }),
  mcq('q-insulin-effect', 'cp8', 'AO1', 1, ['4.5.3.2'], 'When blood glucose rises after a meal, the pancreas releases insulin. What does insulin cause?', ['Glucose moves from the blood into cells; in liver and muscle, excess is stored as glycogen', 'Glycogen is converted into glucose', 'Glucose is broken down in the blood', 'The gut stops absorbing glucose'], 0, 'Insulin lowers blood glucose.', { misconceptions: ['M20'] }),
  mcq('q-glycogen', 'cp8', 'AO1', 1, ['4.5.3.2'], 'Which statement is correct?', ['Glycogen is a stored carbohydrate; glucagon is a hormone', 'Glycogen and glucagon are both hormones', 'Glucagon is stored in muscles', 'Glycogen is made in the pancreas'], 0, 'Glycogen is stored in liver and muscle; glucagon is secreted by the pancreas (HT).', { ...H, misconceptions: ['M19'] }),
  mcq('q-glucagon', 'cp8', 'AO2', 1, ['4.5.3.2'], 'After 3 hours of exercise without eating, blood glucose falls. Which happens?', ['Pancreas releases glucagon; liver converts glycogen to glucose', 'Pancreas releases insulin; liver stores more glycogen', 'Liver releases insulin', 'Muscles release glucagon'], 0, 'Glucagon interacts with insulin in a negative feedback cycle.', H),
  mcq('q-type1', 'cp8', 'AO1', 1, ['4.5.3.2'], 'Type 1 diabetes is caused by…', ['the pancreas failing to produce sufficient insulin', 'body cells no longer responding to insulin', 'eating too much sugar', 'too much glucagon'], 0, 'Type 1: insufficient insulin; treated with insulin injections.'),
  mcq('q-type2', 'cp8', 'AO1', 1, ['4.5.3.2'], 'Type 2 diabetes is when…', ['body cells no longer respond to insulin', 'the pancreas makes no insulin at all', 'blood glucose is always too low', 'the liver has no glycogen'], 0, 'Obesity is a risk factor. Treated with a carbohydrate-controlled diet and exercise.', { misconceptions: ['M21'] }),
  num('q-glucose-rate', 'cp8', 'AO2', 2, ['4.5.3.2'], 'Blood glucose rose from 5.0 to 8.6 mmol/dm³ in the 30 minutes after a meal. Calculate the mean rate of increase in mmol/dm³ per minute.', 0.12, 0.005, 'mmol/dm³ per min', ['change = 8.6 − 5.0 = 3.6 mmol/dm³', 'rate = 3.6 ÷ 30', '= 0.12 mmol/dm³ per min']),
  mcq('q-glucose-graph', 'cp8', 'AO3', 2, ['4.5.3.2'], 'After the same drink, Person A’s glucose peaks at 7.8 and returns to 5 within 2 h. Person B’s peaks at 15 and is still 12 after 2 h. Person B’s insulin is higher than Person A’s throughout. Which conclusion is best supported?', ['Person B probably has Type 2 diabetes — insulin is made but cells respond poorly', 'Person B has Type 1 diabetes — no insulin is made', 'Person A has diabetes', 'Person B drank more'], 0, 'High glucose despite high insulin suggests insulin resistance (Type 2).', { misconceptions: ['M21'] }),
  mcq('q-vasodilation', 'cp8', 'AO1', 1, ['4.5.2.4'], 'When body temperature is too high, blood vessels supplying the skin capillaries…', ['dilate, so more blood flows near the surface and more energy is transferred to the surroundings', 'move closer to the skin surface', 'constrict to keep heat in', 'move deeper into the body'], 0, 'Vessels change diameter; they do not move.', { ...SEP, misconceptions: ['M23'] }),
  mcq('q-sweat', 'cp8', 'AO2', 1, ['4.5.2.4'], 'Why is sweating less effective at cooling on a very humid day?', ['Less water evaporates from the sweat, so less energy is transferred from the skin', 'Sweat is warmer when it is humid', 'Sweat glands stop working', 'Blood vessels constrict'], 0, 'Cooling is by evaporation.', { ...SEP, misconceptions: ['M24'] }),
  mcq('q-thermo-centre', 'cp8', 'AO1', 1, ['4.5.2.4'], 'Where is the thermoregulatory centre?', ['In the brain', 'In the skin', 'In the pancreas', 'In the liver'], 0, 'It contains receptors sensitive to the temperature of the blood.', SEP),
  mcq('q-shiver', 'cp8', 'AO2', 1, ['4.5.2.4'], 'How does shivering raise body temperature?', ['Muscles contract rapidly, and respiration in muscle cells releases energy', 'Friction between skin and clothes', 'Blood vessels move away from the skin', 'Sweat glands release warm liquid'], 0, 'Shivering is muscle contraction powered by respiration.', { ...H, ...SEP }),
  mcq('q-thermo-data', 'cp8', 'AO3', 2, ['4.5.2.4'], 'In a model investigation, two tubes of water at 60 °C were left to cool; one was wrapped in a wet paper towel. After 10 min the wet tube was 41 °C and the dry tube 49 °C. Which conclusion is valid?', ['Evaporation of water from the towel transferred more energy away, modelling cooling by sweating', 'Wet paper is colder, so it cooled the tube', 'Both cooled at the same rate', 'This proves sweating is the only way the body cools'], 0, 'A model supports, but cannot prove, the explanation for the body.', SEP),
  num('q-temp-pc', 'cp8', 'AO2', 2, ['4.5.2.4'], 'Skin blood flow rose from 0.20 to 0.65 dm³/min during exercise. Calculate the percentage increase.', 225, 0.5, '%', ['change = 0.65 − 0.20 = 0.45', '0.45 ÷ 0.20 × 100', '= 225%'], SEP),
  mcq('q-thyroxine', 'cp8', 'AO1', 1, ['4.5.3.7'], 'High thyroxine levels in the blood cause the pituitary to…', ['release less TSH, so less thyroxine is produced', 'release more TSH', 'release adrenaline', 'release insulin'], 0, 'Thyroxine is controlled by negative feedback.', H),
  mcq('q-adrenaline-fb', 'cp8', 'AO2', 1, ['4.5.3.7'], 'Why is the release of adrenaline not usually described as a negative feedback loop?', ['It is triggered by fear or stress, not by a change in its own level away from a set point', 'Adrenaline is not a hormone', 'Adrenaline is made by the pituitary', 'It lowers heart rate'], 0, 'Adrenaline prepares the body for flight or fight.', { ...H, misconceptions: ['M22'] }),
  mcq('q-adh', 'cp8', 'AO2', 1, ['4.5.3.3'], 'After heavy sweating, blood water concentration is too low. Which happens?', ['More ADH is released, kidney tubules reabsorb more water, less urine is produced', 'Less ADH is released, more urine is produced', 'Insulin is released', 'The kidneys stop working'], 0, 'ADH increases water reabsorption (HT).', { ...H, ...SEP }),
  // ── Checkpoint 9 · Reproduction
  mcq('q-oestrogen', 'cp9', 'AO1', 1, ['4.5.3.4'], 'Where is oestrogen mainly produced?', ['The ovaries', 'The pituitary gland', 'The uterus', 'The testes'], 0, 'Oestrogen is the main female reproductive hormone, from the ovary.'),
  mcq('q-fsh-source', 'cp9', 'AO1', 1, ['4.5.3.4'], 'FSH and LH are produced by…', ['the pituitary gland', 'the ovaries', 'the uterus lining', 'the adrenal glands'], 0, 'Pituitary hormones that act on the ovaries.', { misconceptions: ['M27'] }),
  mcq('q-lh', 'cp9', 'AO1', 1, ['4.5.3.4'], 'What is the role of LH in the menstrual cycle?', ['Stimulates the release of the egg (ovulation)', 'Causes the egg to mature', 'Maintains the uterus lining', 'Causes menstruation'], 0, 'LH triggers ovulation.'),
  mcq('q-progesterone', 'cp9', 'AO2', 1, ['4.5.3.4'], 'If progesterone levels fall at the end of the cycle, what happens?', ['The uterus lining breaks down (menstruation)', 'Ovulation happens', 'The lining thickens', 'FSH is inhibited'], 0, 'Progesterone maintains the lining; when it falls the lining is lost.'),
  mcq('q-interact', 'cp9', 'AO2', 1, ['4.5.3.4'], 'Which describes how oestrogen interacts with the pituitary hormones?', ['Oestrogen inhibits FSH release and stimulates LH release', 'Oestrogen stimulates FSH and inhibits LH', 'Oestrogen has no effect on the pituitary', 'Oestrogen is converted into LH'], 0, 'Rising oestrogen inhibits FSH and stimulates the LH surge.', H),
  mcq('q-pill', 'cp9', 'AO1', 1, ['4.5.3.5'], 'How does the combined oral contraceptive pill prevent pregnancy?', ['It contains hormones that inhibit FSH so no eggs mature', 'It kills sperm', 'It forms a barrier at the cervix', 'It removes the uterus lining'], 0, 'Oral contraceptives inhibit FSH production.', { misconceptions: ['M28'] }),
  mcq('q-sti', 'cp9', 'AO2', 1, ['4.5.3.5'], 'Which method also gives protection against sexually transmitted infections?', ['Condom', 'Contraceptive implant', 'Combined pill', 'Intrauterine device'], 0, 'Condoms are a barrier to the body fluids that carry STIs, so they reduce the risk; the other methods give no STI protection.', { misconceptions: ['M29'] }),
  multi('q-hormonal', 'cp9', 'AO1', 2, ['4.5.3.5'], 'Select ALL the hormonal methods of contraception.', ['Oral contraceptive (pill)', 'Contraceptive implant', 'Condom', 'Diaphragm', 'Progesterone injection'], [0, 1, 4], 'Pill, implant, injection and patch release hormones.'),
  mcq('q-copper-iud', 'cp9', 'AO1', 1, ['4.5.3.5'], 'How does a copper intrauterine device (IUD) mainly prevent pregnancy?', ['Copper is toxic to sperm and eggs, so fertilisation is prevented', 'It releases oestrogen into the blood', 'It blocks both oviducts', 'It stops the pituitary gland releasing FSH'], 0, 'A copper IUD contains no hormones. Copper affects how sperm move and survive; it may also prevent implantation.', { misconceptions: ['M30'] }),
  mcq('q-ius', 'cp9', 'AO1', 1, ['4.5.3.5'], 'A hormonal intrauterine system (IUS) releases progestogen into the uterus. How does this help to prevent pregnancy?', ['It thickens cervical mucus and thins the uterus lining', 'Copper ions kill sperm in the uterus', 'It cuts the oviducts', 'It forms a barrier over the cervix'], 0, 'Progestogen thickens cervical mucus (sperm cannot pass) and thins the lining; ovulation usually continues.', { misconceptions: ['M30'] }),
  multi('q-stop-ovulation', 'cp9', 'AO2', 2, ['4.5.3.5'], 'Select ALL the methods that usually work by stopping eggs maturing and being released.', ['Combined pill', 'Contraceptive implant', 'Copper IUD', 'Condom', 'Contraceptive injection'], [0, 1, 4], 'The combined pill, implant and injection (and patch) stop ovulation. A copper IUD and a condom act on sperm instead.'),
  mcq('q-vasectomy', 'cp9', 'AO2', 1, ['4.5.3.5'], 'A man has had a vasectomy. Why are his testosterone levels not affected?', ['Only the sperm ducts are cut; the testes still make testosterone', 'Testosterone is made in the sperm ducts', 'The operation removes the pituitary gland', 'Testosterone is only made before puberty'], 0, 'The testes are not touched: they still make sperm (reabsorbed) and testosterone.', { misconceptions: ['M31'] }),
  mcq('q-female-ster', 'cp9', 'AO1', 1, ['4.5.3.5'], 'In female sterilisation, which structures are cut, sealed or blocked?', ['Both oviducts', 'Both ovaries', 'The cervix', 'The uterus lining'], 0, 'With the oviducts closed, eggs and sperm cannot meet. The ovaries still work and periods continue.', { misconceptions: ['M31'] }),
  num('q-typical-use', 'cp9', 'AO2', 2, ['4.5.3.5'], 'The NHS gives external condoms as about 82% effective with typical use over one year. Out of 200 couples relying on condoms with typical use for a year, about how many pregnancies would you expect?', 36, 1, 'pregnancies', '100 − 82 = 18% become pregnant; 18% of 200 = 36.'),
  mcq('q-diaphragm-sti', 'cp9', 'AO3', 1, ['4.5.3.5'], 'A student says: "A diaphragm is a barrier method, so it protects against STIs as well as a condom does." Which is the best response?', ['Incorrect: a diaphragm only covers the cervix and does not reliably protect against STIs', 'Correct: all barrier methods give the same protection', 'Correct: the spermicide used with it kills all infections', 'Incorrect: a diaphragm is a hormonal method'], 0, 'Barrier methods are not all equivalent: condoms reduce the risk of STIs; a diaphragm does not reliably do so.', { misconceptions: ['M29'] }),
  mcq('q-ivf-order', 'cp9', 'AO1', 1, ['4.5.3.6'], 'In IVF, what happens first?', ['The mother is given FSH and LH to stimulate several eggs to mature', 'Embryos are inserted into the uterus', 'Eggs are fertilised in the lab', 'The embryo divides into a ball of cells'], 0, 'Hormones → collect eggs → fertilise in the lab → embryos → insert.', { ...H, ...SEP }),
  mcq('q-ivf-eval', 'cp9', 'AO3', 2, ['4.5.3.6'], 'A fictional clinic reports a 26% live-birth rate per IVF cycle. Which is a valid evaluation point?', ['Success rates are low, so treatment is often repeated, which is emotionally and physically stressful and can lead to multiple births', 'IVF always works first time', 'IVF does not use hormones', 'IVF protects against STIs'], 0, 'AQA lists low success rates, stress and multiple births as issues.', { ...H, ...SEP }),
  num('q-cycle-pc', 'cp9', 'AO2', 2, ['4.5.3.4'], 'In one fictional cycle, oestrogen rose from 50 to 250 arbitrary units before ovulation. Calculate the percentage increase.', 400, 0.5, '%', ['change = 250 − 50 = 200', '% change = 200 ÷ 50 × 100', '= 400%'])
];

/** Extended responses (self-assessed against levels; never by keyword matching). */
export const EXTENDED = [
  {
    id: 'er-reflex', title: 'The withdrawal reflex', marks: 6, ao: { AO1: 4, AO2: 2 }, command: 'Explain', spec: ['4.5.2.1'],
    question: 'A person touches a hot pan and pulls their hand away. Explain how the reflex arc causes this response and why reflexes are important.',
    guidance: '“Explain” means give reasons: describe each step and say why it happens.',
    plan: ['Stimulus and receptor', 'Sensory neurone to spinal cord', 'Synapse and relay neurone', 'Motor neurone to effector', 'Muscle contracts (pulls)', 'Why: fast, automatic, protects; brain informed after'],
    indicative: [
      'Heat (stimulus) is detected by receptors in the skin.',
      'Impulses travel along a sensory neurone to the spinal cord (CNS).',
      'At a synapse, a chemical (neurotransmitter) is released and diffuses across the gap.',
      'The relay neurone carries impulses to a motor neurone.',
      'Impulses travel along the motor neurone to the effector (muscle in the arm, e.g. biceps).',
      'The muscle contracts, pulling the hand away; muscles cannot push.',
      'The conscious part of the brain is not involved, so the response is rapid and automatic.',
      'This reduces damage to tissue; impulses also travel to the brain, so pain is felt after the hand moves.'
    ],
    levels: [
      { level: 3, marks: '5–6', descriptor: 'A detailed, correctly sequenced account of the whole arc including the synapse, with a clear explanation of why reflexes are important.' },
      { level: 2, marks: '3–4', descriptor: 'Most of the arc in the correct order, with some explanation of importance. Minor errors or omissions (e.g. synapse not mentioned).' },
      { level: 1, marks: '1–2', descriptor: 'Some relevant structures named, possibly out of order, or simple statements such as “it is quick”.' },
      { level: 0, marks: '0', descriptor: 'No relevant content.' }
    ],
    model: 'The heat of the pan is the stimulus. It is detected by receptors in the skin of the hand, which produce electrical impulses. These travel along a sensory neurone to the spinal cord. At a synapse, the sensory neurone releases a chemical that diffuses across the gap and causes impulses in a relay neurone in the spinal cord. The relay neurone passes the signal across another synapse to a motor neurone, which carries impulses to the effector, the biceps muscle. The muscle contracts and pulls the forearm up, moving the hand away. Because the conscious part of the brain is not involved, the response is automatic and very fast, so less damage is done to the skin. Impulses do also travel up the spinal cord to the brain, so the person feels the pain — but only after the hand has started to move.',
    misconceptions: ['Saying the brain decides to move the hand', 'Saying the muscle pushes the hand', 'Saying electricity jumps across the synapse']
  },
  {
    id: 'er-synapse', title: 'Crossing a synapse', marks: 4, ao: { AO1: 3, AO2: 1 }, command: 'Describe', spec: ['4.5.2.1'],
    question: 'Describe how a signal passes from one neurone to the next across a synapse.',
    guidance: '“Describe” means give an account in order. Use the key terms.',
    plan: ['Impulse arrives', 'Neurotransmitter released', 'Diffuses across gap', 'Binds to receptors → new impulse', '(Removed afterwards)'],
    indicative: [
      'An impulse arrives at the end of the first neurone.',
      'Vesicles release a chemical (neurotransmitter) into the gap.',
      'The chemical diffuses across the gap.',
      'It binds to receptors on the next neurone.',
      'This triggers a new electrical impulse in the next neurone.',
      'The chemical is then removed (reabsorbed or broken down), so the signal stops; this only works in one direction.'
    ],
    levels: [
      { level: 2, marks: '3–4', descriptor: 'A clear, ordered description including release, diffusion across the gap and binding to receptors that triggers a new impulse.' },
      { level: 1, marks: '1–2', descriptor: 'Some correct points, e.g. “a chemical crosses the gap”, with little sequence or detail.' },
      { level: 0, marks: '0', descriptor: 'No relevant content.' }
    ],
    model: 'When an impulse reaches the end of the first neurone, it causes vesicles to release a chemical called a neurotransmitter into the gap. The neurotransmitter diffuses across the gap and binds to receptor molecules on the membrane of the next neurone. This starts a new electrical impulse in the second neurone. The neurotransmitter is then quickly removed from the gap, so the signal does not continue, and because only the first neurone releases it and only the second has receptors, the signal can only pass in one direction.',
    misconceptions: ['Saying electricity or electrons jump across', 'Saying the neurones touch']
  },
  {
    id: 'er-accommodation', title: 'Accommodation', marks: 6, ao: { AO1: 4, AO2: 2 }, command: 'Explain', spec: ['4.5.2.3'], sep: true,
    question: 'A student reads a book and then looks out of the window at a distant hill. Explain how the eye changes so that both the book and the hill are seen clearly.',
    guidance: 'Compare near and distant. Link muscles → ligaments → lens shape → refraction → focus on retina.',
    plan: ['Near: ciliary contract', 'Near: ligaments slacken', 'Near: lens thicker, refracts more', 'Far: ciliary relax', 'Far: ligaments tight', 'Far: lens thinner, refracts less', 'Focus on retina'],
    indicative: [
      'This process is called accommodation: the lens changes shape.',
      'Reading (near): ciliary muscles contract.',
      'Suspensory ligaments loosen (slacken).',
      'The lens becomes thicker (more rounded) and refracts light rays more strongly.',
      'Hill (distant): ciliary muscles relax.',
      'Suspensory ligaments are pulled tight.',
      'The lens is pulled thin and refracts light rays only slightly.',
      'In each case the light is focused on the retina, where receptors send impulses along the optic nerve.'
    ],
    levels: [
      { level: 3, marks: '5–6', descriptor: 'Correct, linked sequence for BOTH near and distant objects, including muscles, ligaments, lens shape and refraction.' },
      { level: 2, marks: '3–4', descriptor: 'Correct sequence for one distance, or both with some errors or missing links.' },
      { level: 1, marks: '1–2', descriptor: 'Some correct statements, e.g. “the lens changes shape”, possibly with muscle/ligament states confused.' },
      { level: 0, marks: '0', descriptor: 'No relevant content.' }
    ],
    model: 'The eye focuses by accommodation, which changes the shape of the lens. When reading the book, the ciliary muscles contract. This loosens the suspensory ligaments, so the elastic lens becomes thicker and more rounded. A thicker lens refracts the light rays more strongly, so light from the near book is focused on the retina. When the student looks at the distant hill, the ciliary muscles relax. The suspensory ligaments are pulled tight, which pulls the lens thin. A thin lens refracts the light only slightly, which is all that is needed because rays from a distant object are almost parallel, so the image is again focused on the retina. Receptor cells there send impulses along the optic nerve to the brain.',
    misconceptions: ['Saying ciliary muscles relax for near objects', 'Saying the lens moves', 'Saying the eye sends light to the brain']
  },
  {
    id: 'er-glucose', title: 'Controlling blood glucose', marks: 6, ao: { AO1: 3, AO2: 3 }, command: 'Explain', spec: ['4.5.3.2'],
    question: 'Explain how blood glucose concentration is returned to normal after a meal, and why a person with Type 1 diabetes needs insulin injections. (Higher Tier: include what happens if glucose falls too low.)',
    guidance: 'Use the receptor–coordinator–effector chain and name the hormone, its target organs and its effect.',
    plan: ['Meal → glucose absorbed → rises', 'Pancreas detects', 'Insulin released into blood', 'Cells take up glucose; liver and muscle store glycogen', 'Glucose falls back (negative feedback)', 'Type 1: insufficient insulin', 'HT: glucagon → glycogen to glucose'],
    indicative: [
      'Glucose from digested carbohydrate is absorbed into the blood, so concentration rises.',
      'The pancreas monitors blood glucose concentration.',
      'The pancreas releases insulin into the blood.',
      'Insulin causes glucose to move from the blood into cells.',
      'In liver and muscle cells, excess glucose is converted to glycogen for storage.',
      'Blood glucose falls back towards normal.',
      'Type 1: the pancreas fails to produce sufficient insulin, so glucose stays high; injections replace the missing insulin.',
      'HT: if glucose is too low, the pancreas releases glucagon, which causes glycogen to be converted into glucose and released into the blood — a negative feedback cycle with insulin.'
    ],
    levels: [
      { level: 3, marks: '5–6', descriptor: 'A detailed, linked explanation: pancreas, insulin, cells take up glucose, glycogen storage, and a clear explanation of Type 1. (Higher: glucagon correctly included.)' },
      { level: 2, marks: '3–4', descriptor: 'Insulin’s role described with some linking; Type 1 mentioned. Some confusion (e.g. glycogen/glucagon) may be present.' },
      { level: 1, marks: '1–2', descriptor: 'Simple statements, e.g. “insulin lowers blood sugar”.' },
      { level: 0, marks: '0', descriptor: 'No relevant content.' }
    ],
    model: 'After a meal, carbohydrate is digested and glucose is absorbed into the blood, so blood glucose concentration rises. The pancreas monitors this concentration and responds by secreting the hormone insulin into the blood. Insulin causes glucose to move from the blood into body cells. In liver and muscle cells, excess glucose is converted into glycogen for storage. Blood glucose therefore falls back to its normal level. In Type 1 diabetes the pancreas fails to produce sufficient insulin, so blood glucose stays too high after meals; injecting insulin replaces the missing hormone. If blood glucose falls too low, the pancreas secretes glucagon instead, which causes glycogen in the liver to be converted back into glucose and released into the blood. Insulin and glucagon interact in a negative feedback cycle.',
    misconceptions: ['Confusing glycogen and glucagon', 'Saying insulin breaks down glucose', 'Saying Type 1 is caused by eating sugar']
  },
  {
    id: 'er-temperature', title: 'Cooling down', marks: 6, ao: { AO1: 3, AO2: 3 }, command: 'Explain', spec: ['4.5.2.4'], sep: true,
    question: 'A runner’s core body temperature rises during a race. Explain how the body detects this and brings the temperature back down.',
    guidance: 'Include detection, coordination and two effectors. Explain how each response transfers energy.',
    plan: ['Receptors: blood temperature in the thermoregulatory centre + skin', 'Centre in brain', 'Effector: arterioles dilate', 'More blood near skin → energy transferred to surroundings', 'Effector: sweat glands', 'Evaporation transfers energy', 'Negative feedback'],
    indicative: [
      'The thermoregulatory centre in the brain contains receptors sensitive to the temperature of the blood.',
      'Temperature receptors in the skin also send impulses to the centre.',
      'The centre sends impulses to effectors.',
      'Blood vessels (arterioles) supplying the skin capillaries dilate (vasodilation).',
      'More blood flows through capillaries near the skin surface, so more energy is transferred to the surroundings; the vessels do not move.',
      'Sweat glands release more sweat.',
      'Water in sweat evaporates, transferring energy from the skin to the environment.',
      'As temperature returns to normal, the responses decrease (negative feedback).'
    ],
    levels: [
      { level: 3, marks: '5–6', descriptor: 'Detection and coordination described; vasodilation AND sweating explained in terms of energy transfer; no claim that vessels move.' },
      { level: 2, marks: '3–4', descriptor: 'Two responses given with partial explanation, or detection omitted.' },
      { level: 1, marks: '1–2', descriptor: 'Simple statements such as “you sweat” or “vessels get bigger”.' },
      { level: 0, marks: '0', descriptor: 'No relevant content.' }
    ],
    model: 'The rise in temperature is detected by receptors in the thermoregulatory centre of the brain, which are sensitive to the temperature of the blood, and by temperature receptors in the skin, which send impulses to the centre. The thermoregulatory centre then sends impulses to effectors. The arterioles supplying the skin capillaries dilate. The vessels do not move, but because they are wider more blood flows through the capillaries near the skin surface, so more energy is transferred from the blood to the surroundings. Sweat glands also secrete more sweat onto the skin. As the water in the sweat evaporates, it transfers energy from the skin to the environment, cooling the body. When the temperature falls back towards normal, these responses are reduced: this is negative feedback.',
    misconceptions: ['Saying blood vessels move to the surface', 'Saying sweat is cold', 'Saying the skin is the coordination centre']
  },
  {
    id: 'er-cycle', title: 'Hormones in the menstrual cycle', marks: 6, ao: { AO1: 4, AO2: 2 }, command: 'Explain', spec: ['4.5.3.4'], tier: 'H',
    question: 'Explain how the hormones FSH, oestrogen, LH and progesterone interact to control the menstrual cycle.',
    guidance: 'Name where each hormone is made, what it does, and how it affects the others. A graph may help you plan.',
    plan: ['FSH (pituitary) → egg matures, ovary makes oestrogen', 'Oestrogen → lining thickens; inhibits FSH; stimulates LH', 'LH surge → ovulation', 'Progesterone (ovary) → maintains lining; inhibits FSH and LH', 'Progesterone falls → menstruation → FSH rises again'],
    indicative: [
      'FSH is released by the pituitary gland and causes an egg to mature in the ovary.',
      'FSH stimulates the ovaries to produce oestrogen.',
      'Oestrogen causes the uterus lining to grow.',
      'Oestrogen inhibits the release of FSH and stimulates the release of LH.',
      'LH (from the pituitary) stimulates ovulation, around day 14 in a representative 28-day cycle.',
      'After ovulation the ovary produces progesterone, which maintains the uterus lining.',
      'Progesterone inhibits FSH and LH.',
      'If no embryo implants, progesterone falls, the lining breaks down (menstruation) and FSH can rise again.'
    ],
    levels: [
      { level: 3, marks: '5–6', descriptor: 'All four hormones with correct sources and effects, and at least two interactions (e.g. oestrogen inhibits FSH and stimulates LH; progesterone inhibits FSH and LH), in a logical sequence.' },
      { level: 2, marks: '3–4', descriptor: 'Most hormones with correct effects; at least one interaction described.' },
      { level: 1, marks: '1–2', descriptor: 'Some hormones named with simple effects.' },
      { level: 0, marks: '0', descriptor: 'No relevant content.' }
    ],
    model: 'At the start of the cycle the pituitary gland releases FSH, which causes an egg to mature in a follicle in the ovary and stimulates the ovary to produce oestrogen. Oestrogen causes the lining of the uterus to grow. As oestrogen rises it inhibits the release of FSH, so no more eggs mature, and stimulates the pituitary to release LH. A sharp rise in LH stimulates ovulation — the release of the mature egg — around day 14 in a representative 28-day cycle. After ovulation, the ovary produces progesterone, which maintains the thick lining ready for an embryo, and inhibits both FSH and LH. If no embryo implants, progesterone levels fall, the lining breaks down and is lost during menstruation, and with progesterone no longer inhibiting it, FSH rises and the cycle begins again.',
    misconceptions: ['Saying FSH and LH are made in the ovary', 'Saying ovulation is always on day 14']
  },
  {
    id: 'er-reaction-eval', title: 'Evaluating a reaction-time investigation', marks: 6, ao: { AO3: 6 }, command: 'Evaluate', spec: ['4.5.2.1'],
    question: 'Two students investigated whether drinking an energy drink affects reaction time. Student A did five ruler drops before the drink and five 20 minutes after. Student B did one drop before and one after, using a different catcher each time. Student A’s means were 15.2 cm before and 12.8 cm after. Evaluate the two methods and the conclusion that “the energy drink improves reaction time”.',
    guidance: '“Evaluate” means give strengths AND weaknesses and reach a judgement.',
    plan: ['Variables', 'Repeats and means', 'Control of catcher', 'Practice / learning effect', 'Size of difference vs spread', 'Sample size', 'Judgement'],
    indicative: [
      'Student A repeated readings and calculated a mean, reducing the effect of random error; Student B took one reading, so it is not repeatable.',
      'Student B changed the catcher, so the control variable was not kept constant; differences may be due to the person, not the drink.',
      'Student A always did the “after” drops second, so improvement may be due to practice (learning effect); practice drops or a randomised order would help.',
      'Need the spread (range) of results: a 2.4 cm difference may lie within the variation between catches.',
      'Only one person (or a very small sample) — cannot generalise to everyone; more participants needed.',
      'A control (placebo) drink would show whether the drink itself or expectation caused the change.',
      'Converting distances to times (t = √(2d/g)) shows the difference is about 0.015 s, small compared with typical variation.',
      'Judgement: Student A’s method is better, but the conclusion is not yet valid; it suggests a possible effect needing a fairer test.'
    ],
    levels: [
      { level: 3, marks: '5–6', descriptor: 'Strengths and weaknesses of both methods, with reasons, and a justified judgement about whether the conclusion is valid.' },
      { level: 2, marks: '3–4', descriptor: 'Several valid points about the methods with some reasoning; judgement may be missing or weakly justified.' },
      { level: 1, marks: '1–2', descriptor: 'One or two simple points, e.g. “B should repeat”.' },
      { level: 0, marks: '0', descriptor: 'No relevant content.' }
    ],
    model: 'Student A’s method is better than Student B’s. Student A took five readings each time and calculated a mean, which reduces the effect of random variation between catches; Student B took a single reading, so one unusual catch could give a misleading result. Student B also changed the catcher, so a control variable was not kept constant and any difference could be due to the different people. However, Student A’s method still has problems. The “after” readings were always taken second, so the improvement could be caused by practice rather than the drink; doing practice drops first, or a control group with water or a placebo drink, would make the test fairer. Only one person was tested, so the result cannot be generalised. The difference in the means (2.4 cm, about 0.015 s using t = √(2d/g)) is small, and without knowing the range of results it may be within normal variation. Overall the conclusion that the energy drink improves reaction time is not justified by this data; it is only a possible effect that needs a larger, controlled investigation.',
    misconceptions: ['Calling the ruler catch a reflex', 'Thinking one repeat is enough']
  },
  {
    id: 'er-contraception', title: 'Choosing contraception', marks: 4, ao: { AO2: 2, AO3: 2 }, command: 'Evaluate', spec: ['4.5.3.5'],
    question: 'Evaluate the use of the contraceptive implant compared with condoms.',
    guidance: 'Give advantages and disadvantages of each, then a judgement that depends on the situation.',
    plan: ['How each works', 'Effectiveness / remembering', 'STI protection', 'Side effects', 'Judgement'],
    indicative: [
      'The implant releases progesterone over several years, inhibiting maturation and release of eggs; it does not need remembering each time.',
      'The implant is very effective but can have side effects and must be fitted and removed by a professional.',
      'Condoms are a barrier that stops sperm reaching an egg; they are available without prescription.',
      'Condoms also protect against sexually transmitted infections; the implant does not.',
      'Condoms can split or be used incorrectly, so they are less effective in typical use.',
      'Judgement: depends on the person’s needs; combining methods gives both reliable contraception and STI protection.'
    ],
    levels: [
      { level: 2, marks: '3–4', descriptor: 'Advantages and disadvantages of both, including STI protection, with a justified judgement.' },
      { level: 1, marks: '1–2', descriptor: 'Some valid points about one or both methods.' },
      { level: 0, marks: '0', descriptor: 'No relevant content.' }
    ],
    model: 'The implant slowly releases progesterone for several years, inhibiting the maturation and release of eggs. It is very effective because the user does not have to remember anything, but it must be inserted by a professional and can cause side effects. It gives no protection against sexually transmitted infections. A condom is a barrier that prevents sperm reaching an egg. It is cheap, available without prescription and also protects against STIs, but it can split or be used incorrectly, so it is less effective in typical use. The better choice depends on the person; using both together gives highly reliable contraception and protection against STIs.',
    misconceptions: ['Saying hormonal methods protect against STIs']
  },
  {
    id: 'er-iud', title: 'Two kinds of intrauterine device', marks: 4, ao: { AO1: 2, AO2: 2 }, command: 'Compare', spec: ['4.5.3.5'],
    question: 'Compare how a copper IUD and a hormonal IUS prevent pregnancy.',
    guidance: 'Give a similarity and the differences in how each one works.',
    plan: ['Where each is placed', 'Copper IUD: action', 'IUS: action', 'Hormonal or not', 'STI protection'],
    indicative: [
      'Both are small T-shaped devices placed inside the uterus by a trained professional and last several years.',
      'A copper IUD contains no hormones; copper is toxic to sperm and eggs, so fertilisation is prevented; it may also prevent implantation.',
      'An IUS releases progestogen into the uterus; this thickens cervical mucus so sperm cannot pass and thins the lining so an embryo is less likely to implant.',
      'Neither blocks the oviducts; ovulation usually continues with both.',
      'Neither protects against sexually transmitted infections.'
    ],
    levels: [
      { level: 2, marks: '3–4', descriptor: 'A clear comparison: a similarity and the different mechanisms of both devices.' },
      { level: 1, marks: '1–2', descriptor: 'A correct point about one device, or a similarity only.' },
      { level: 0, marks: '0', descriptor: 'No relevant content.' }
    ],
    model: 'Both are small T-shaped devices fitted inside the uterus that work for several years, and neither protects against STIs. The copper IUD contains no hormones: copper is toxic to sperm and eggs, so fertilisation is prevented, and it may also stop an embryo implanting. The IUS releases the hormone progestogen into the uterus, which thickens the cervical mucus so sperm cannot get through and thins the lining. Neither device blocks the oviducts.',
    misconceptions: ['Saying an IUD blocks the oviducts', 'Saying all IUDs release hormones']
  }
];

export function questionById(id) { return QUESTIONS.find(q => q.id === id) || EXTENDED.find(e => e.id === id); }
export function challengeFor(cp, pathway = 'foundation') {
  return QUESTIONS.filter(q => q.cp === cp && (pathway === 'higher' || pathway === 'advanced' || q.tier !== 'H')).slice(0, 5);
}
export function aoSummary(list = QUESTIONS) {
  const t = { AO1: 0, AO2: 0, AO3: 0 };
  for (const q of list) t[q.ao] += q.marks;
  for (const e of EXTENDED) for (const [k, v] of Object.entries(e.ao)) t[k] += v;
  return t;
}
