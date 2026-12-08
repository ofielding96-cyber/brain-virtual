/**
 * AQA GCSE Biology 8461 — section 4.5 Homeostasis and response (nervous and endocrine content).
 * Checked against the published subject content on aqa.org.uk (specification for first teaching 2016,
 * page dated 21 Sep 2015, read 8 Dec 2026). Wording is PARAPHRASED; consult the specification for exact text.
 * tier: 'both' | 'HT' | 'mixed' (section contains some HT-only statements).
 * separate: true = Biology (8461) only, not in Combined Science Trilogy (8464). Recorded independently of tier.
 */
export const SPEC = [
  { ref: '4.5.1', title: 'Homeostasis', tier: 'both', separate: false, points: [
    'Homeostasis is the regulation of the internal conditions of a cell or organism to maintain optimum conditions for function in response to internal and external changes.',
    'It maintains optimal conditions for enzyme action and all cell functions; in the human body this includes control of blood glucose concentration, body temperature and water levels.',
    'Automatic control systems may involve nervous responses or chemical responses.',
    'All control systems include receptors (detect stimuli), coordination centres such as the brain, spinal cord and pancreas (receive and process information), and effectors — muscles or glands — which bring about responses that restore optimum levels.'] },
  { ref: '4.5.2.1', title: 'Structure and function of the nervous system', tier: 'both', separate: false, points: [
    'The nervous system enables humans to react to their surroundings and coordinate their behaviour.',
    'Information from receptors passes along cells (neurones) as electrical impulses to the central nervous system (brain and spinal cord), which coordinates the response of effectors (muscles contracting or glands secreting hormones).',
    'Stimulus → receptor → coordinator → effector → response.',
    'Explain how the structures in a reflex arc relate to their function: sensory neurone, synapse, relay neurone, motor neurone.',
    'Reflex actions are automatic and rapid; they do not involve the conscious part of the brain. Explain why reflex actions are important.',
    'Required practical activity 7: plan and carry out an investigation into the effect of a factor on human reaction time.'] },
  { ref: '4.5.2.2', title: 'The brain', tier: 'mixed', separate: true, points: [
    'The brain controls complex behaviour; it is made of billions of interconnected neurones and has different regions that carry out different functions.',
    'Identify the cerebral cortex, cerebellum and medulla on a diagram of the brain and describe their functions.',
    'HT only: neuroscientists have mapped regions of the brain to particular functions by studying patients with brain damage, electrically stimulating different parts of the brain and using MRI scanning techniques.',
    'HT only: the complexity and delicacy of the brain makes investigating and treating brain disorders very difficult; evaluate benefits and risks of procedures on the brain and nervous system.'] },
  { ref: '4.5.2.3', title: 'The eye', tier: 'both', separate: true, points: [
    'The eye is a sense organ containing receptors sensitive to light intensity and colour.',
    'Relate the structures of the eye to their functions, including accommodation and adaptation to dim light.',
    'Identify the retina, optic nerve, sclera, cornea, iris, ciliary muscles and suspensory ligaments.',
    'Near object: ciliary muscles contract, suspensory ligaments loosen, lens is thicker and refracts light rays strongly. Distant object: ciliary muscles relax, suspensory ligaments are pulled tight, lens is pulled thin and only slightly refracts light rays.',
    'Myopia (short sightedness) and hyperopia (long sightedness): light rays do not focus on the retina. Generally treated with spectacle lenses (ray diagrams required).',
    'New technologies: hard and soft contact lenses, laser surgery to change the shape of the cornea, and a replacement lens in the eye.'] },
  { ref: '4.5.2.4', title: 'Control of body temperature', tier: 'mixed', separate: true, points: [
    'Body temperature is monitored and controlled by the thermoregulatory centre in the brain, which contains receptors sensitive to the temperature of the blood; skin temperature receptors send nervous impulses to it.',
    'Too high: blood vessels dilate (vasodilation) and sweat is produced from sweat glands; both transfer more energy from the skin to the environment.',
    'Too low: blood vessels constrict (vasoconstriction), sweating stops and skeletal muscles contract (shiver).',
    'HT only (skills): explain how these mechanisms lower or raise body temperature in a given context.'] },
  { ref: '4.5.3.1', title: 'Human endocrine system', tier: 'both', separate: false, points: [
    'The endocrine system is composed of glands which secrete hormones directly into the bloodstream; the blood carries the hormone to a target organ where it produces an effect.',
    'Compared with the nervous system, effects are slower but act for longer.',
    'The pituitary gland in the brain is a "master gland" which secretes several hormones in response to body conditions; some act on other glands to stimulate the release of other hormones.',
    'Identify the pituitary gland, pancreas, thyroid, adrenal gland, ovary and testes on a diagram.'] },
  { ref: '4.5.3.2', title: 'Control of blood glucose concentration', tier: 'mixed', separate: false, points: [
    'Blood glucose concentration is monitored and controlled by the pancreas.',
    'If blood glucose is too high, the pancreas produces insulin, which causes glucose to move from the blood into cells; in liver and muscle cells excess glucose is converted to glycogen for storage.',
    'Type 1 diabetes: the pancreas fails to produce sufficient insulin; uncontrolled high blood glucose; normally treated with insulin injections.',
    'Type 2 diabetes: body cells no longer respond to insulin produced by the pancreas; a carbohydrate-controlled diet and an exercise regime are common treatments; obesity is a risk factor.',
    'Interpret graphs of the effect of insulin on blood glucose levels in people with and without diabetes.',
    'HT only: if blood glucose falls, the pancreas produces glucagon, which causes glycogen to be converted into glucose and released into the blood.',
    'HT only: explain how glucagon interacts with insulin in a negative feedback cycle to control blood glucose.'] },
  { ref: '4.5.3.3', title: 'Maintaining water and nitrogen balance in the body', tier: 'mixed', separate: true, points: [
    'Cells do not function efficiently if they lose or gain too much water by osmosis.',
    'Water leaves the body via the lungs during exhalation; water, ions and urea are lost from the skin in sweat; there is no control over these losses. Excess water, ions and urea are removed via the kidneys in urine.',
    'HT only: ADH, released by the pituitary gland when blood is too concentrated, causes more water to be reabsorbed back into the blood from the kidney tubules; controlled by negative feedback.',
    'Kidney structure, nephron detail, deamination and dialysis are taught in Renal Expedition (here: refresher only).'] },
  { ref: '4.5.3.4', title: 'Hormones in human reproduction', tier: 'mixed', separate: false, points: [
    'During puberty reproductive hormones cause secondary sex characteristics to develop.',
    'Oestrogen is the main female reproductive hormone, produced in the ovary; at puberty eggs begin to mature and one is released approximately every 28 days (ovulation).',
    'Testosterone is the main male reproductive hormone, produced by the testes; it stimulates sperm production.',
    'Menstrual cycle: FSH causes maturation of an egg in the ovary; LH stimulates the release of the egg; oestrogen and progesterone are involved in maintaining the uterus lining.',
    'HT only: explain the interactions of FSH, oestrogen, LH and progesterone in the control of the menstrual cycle; extract and interpret data from graphs showing hormone levels during the cycle.'] },
  { ref: '4.5.3.5', title: 'Contraception', tier: 'both', separate: false, points: [
    'Fertility can be controlled by hormonal and non-hormonal methods; evaluate the different methods.',
    'Oral contraceptives containing hormones that inhibit FSH production so that no eggs mature.',
    'Injection, implant or skin patch of slow-release progesterone to inhibit the maturation and release of eggs for a number of months or years.',
    'Barrier methods such as condoms and diaphragms which prevent sperm reaching an egg.',
    'Intrauterine devices which prevent the implantation of an embryo or release a hormone.',
    'Spermicidal agents which kill or disable sperm.',
    'Abstaining from intercourse when an egg may be in the oviduct.',
    'Surgical methods of male and female sterilisation.'] },
  { ref: '4.5.3.6', title: 'The use of hormones to treat infertility', tier: 'HT', separate: false, points: [
    'Hormones are used in modern reproductive technologies to treat infertility: FSH and LH in a "fertility drug".',
    'IVF: FSH and LH given to stimulate maturation of several eggs; eggs collected and fertilised by sperm in the laboratory; fertilised eggs develop into embryos; at the stage of tiny balls of cells one or two embryos are inserted into the uterus.',
    'Although fertility treatment gives a woman the chance to have a baby, it is emotionally and physically stressful, success rates are not high, and it can lead to multiple births, which are a risk to both the babies and the mother.'] },
  { ref: '4.5.3.7', title: 'Feedback systems (negative feedback)', tier: 'HT', separate: false, points: [
    'Adrenaline is produced by the adrenal glands in times of fear or stress; it increases the heart rate and boosts the delivery of oxygen and glucose to the brain and muscles, preparing the body for "flight or fight".',
    'Thyroxine from the thyroid gland stimulates the basal metabolic rate; it plays an important role in growth and development.',
    'Thyroxine levels are controlled by negative feedback. Interpret and explain simple diagrams of negative feedback control.'] }
];
export const SPEC_SOURCE = 'AQA GCSE Biology (8461) specification, subject content 4.5 Homeostasis and response — aqa.org.uk, specification for first teaching in 2016 (document dated 21 Sep 2015). Read 8 December 2026. Wording paraphrased.';

export const REQUIRED_PRACTICALS = [
  { id: 'rp7', n: 7, ref: '4.5.2.1', title: 'Plan and carry out an investigation into the effect of a factor on human reaction time.', at: 'AT 1, 3, 4' }
];
export const LEVELS = {
  core: { label: 'GCSE Core', short: 'Core', desc: 'Required for both tiers.' },
  higher: { label: 'Higher Tier only', short: 'HT', desc: 'Assessed on Higher Tier papers only.' },
  support: { label: 'Supporting scientific context', short: 'Context', desc: 'Helps understanding; not directly assessed by this specification point.' },
  beyond: { label: 'Beyond GCSE', short: 'Enrichment', desc: 'A-level style enrichment; never needed for GCSE missions or assessments.' }
};
/** Cross-expedition coverage: which app in the series is the main home for each topic. */
export const CROSS_EXPEDITION = [
  { topic: 'Kidney structure, nephron, ADH detail, dialysis, transplant', home: 'Renal Expedition', here: 'Compact ADH refresher and negative feedback only' },
  { topic: 'Specialised cells (nerve, muscle), membranes, diffusion', home: 'Cellular Expedition', here: 'Neurone structure, synapse membranes, diffusion of neurotransmitter' },
  { topic: 'Blood, vessels, heart, capillaries', home: 'Bloodstream Expedition', here: 'Hormones carried in blood plasma; vasodilation and vasoconstriction' },
  { topic: 'Respiration, exercise, muscle', home: 'Respiratory Expedition', here: 'Muscle contraction as an effector response; exercise in glucose and temperature labs' },
  { topic: 'Enzymes and digestion of carbohydrates', home: 'Digestive Expedition', here: 'Meal raises blood glucose; enzymes need optimum conditions (why homeostasis matters)' },
  { topic: 'Monoclonal antibodies (pregnancy tests)', home: 'Immune Expedition', here: 'Not repeated' },
  { topic: 'Plant hormones and tropisms (4.5.4)', home: 'Botanical Expedition', here: 'Not repeated; contrasted with animal hormones in one hotspot' },
  { topic: 'Meiosis, inheritance, DNA, genetic technologies', home: 'Genetic Expedition (planned)', here: 'Fertilisation shown only as an IVF step' }
];
