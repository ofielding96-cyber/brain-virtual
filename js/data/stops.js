/**
 * Expedition content: 9 checkpoints, 39 guided stops, hotspots.
 * level: core | higher | support | beyond   (see docs/CURRICULUM_MATRIX.md)
 * sep:   true when the specification content is Biology-only (separate science, 8461 not 8464)
 * length: express | core | full   — the shortest expedition length that includes the stop
 * text:  gcse (Foundation + Higher), ks3 (simplified), higher (HT-only paragraph), advanced (Beyond GCSE)
 * Spec references are to AQA GCSE Biology 8461 section 4.5 (Homeostasis and response).
 */
export const SCALES = ['organism', 'organ', 'tissue', 'cell', 'organelle', 'molecule'];
export const SCALE_LABELS = { organism: 'Whole body', organ: 'Organ', tissue: 'Tissue', cell: 'Cell', organelle: 'Inside a cell', molecule: 'Molecule' };

export const CHECKPOINTS = [
  { id: 'cp1', n: 1, mission: 'nervous', title: "The body's communication network", badge: 'Neural Explorer', icon: '🧭', summary: 'Homeostasis, control systems, the CNS and nerves.' },
  { id: 'cp2', n: 2, mission: 'neurones', title: 'The electrical highway', badge: 'Signal Specialist', icon: '⚡', summary: 'Sensory, relay and motor neurones; the nervous impulse.' },
  { id: 'cp3', n: 3, mission: 'synapses', title: 'The synapse gap', badge: 'Synapse Scientist', icon: '🔬', summary: 'How a signal crosses a synapse, step by step.' },
  { id: 'cp4', n: 4, mission: 'reflexes', title: 'Reflex arc emergency', badge: 'Reflex Researcher', icon: '🖐️', summary: 'The withdrawal reflex, reaction time and RP7.' },
  { id: 'cp5', n: 5, mission: 'brain', title: 'The brain', badge: 'Brain Investigator', icon: '🧠', summary: 'Cerebral cortex, cerebellum, medulla; how the brain is studied.' },
  { id: 'cp6', n: 6, mission: 'eye', title: 'The eye', badge: 'Vision Specialist', icon: '👁️', summary: 'Eye structures, accommodation, the pupil reflex and correcting vision.' },
  { id: 'cp7', n: 7, mission: 'endocrine', title: 'The endocrine system', badge: 'Hormone Detective', icon: '🧪', summary: 'Glands, hormones in the blood, target organs and the pituitary.' },
  { id: 'cp8', n: 8, mission: 'feedback', title: 'The homeostasis lab', badge: 'Homeostasis Engineer', icon: '⚖️', summary: 'Negative feedback: glucose, temperature, thyroxine, adrenaline and water.' },
  { id: 'cp9', n: 9, mission: 'reproduction', title: 'Hormones in reproduction', badge: 'Reproductive Biology Researcher', icon: '🧬', summary: 'Puberty, the menstrual cycle, contraception and IVF.' }
];

const H = (id, anchor, title, body, extra = {}) => ({ id, anchor, title, body, level: 'core', ...extra });
const q = (question, options, answer, explain, ao = 'AO1') => ({ question, options, answer, explain, ao });

export const STOPS = [
  // ───────────────────────── CHECKPOINT 1 — the body's communication network
  {
    id: 'c1-arrival', cp: 'cp1', title: 'Mission briefing: keeping conditions constant', env: 'body', view: 'overview', scale: 'organism', length: 'express', level: 'core', spec: ['4.5.1'],
    text: {
      gcse: 'Your body is a crowd of about 30 trillion cells, and every one of them needs the right conditions. Enzymes work best at about 37 °C. Cells need a steady supply of glucose and the right amount of water. Homeostasis is the regulation of the internal conditions of a cell or organism to keep them at the optimum for cell functions, even when things change inside or outside the body. Two communication systems make this possible: the nervous system (fast electrical impulses along neurones) and the endocrine system (hormones carried in the blood).',
      ks3: 'Your cells need the right temperature, enough sugar and the right amount of water. Keeping these steady is called homeostasis. Your body uses nerves (fast electrical messages) and hormones (chemical messages in the blood) to do it.'
    },
    terms: ['homeostasis', 'enzyme', 'neurone', 'hormone'],
    options: { show: 'all', signal: false, hormone: 'none', axis: 'none' },
    hotspots: [
      H('h-homeo', 'brain', 'What does homeostasis control?', 'In humans, homeostasis controls blood glucose concentration, body temperature and water levels. Each is kept within a narrow range so that enzymes and cells work well.', { spec: ['4.5.1'], check: q('Which of these is NOT one of the conditions controlled by homeostasis in the specification?', ['Hair colour', 'Body temperature', 'Blood glucose concentration', 'Water levels'], 0, 'Homeostasis controls internal conditions such as temperature, blood glucose and water.') })
    ]
  },
  {
    id: 'c1-control', cp: 'cp1', title: 'Receptor → coordination centre → effector', env: 'body', view: 'overview', scale: 'organism', length: 'core', level: 'core', spec: ['4.5.1', '4.5.2.1'],
    text: {
      gcse: 'Every automatic control system has three parts. Receptors are cells that detect stimuli (changes in the environment). Coordination centres, such as the brain, spinal cord and pancreas, receive and process information from receptors. Effectors are muscles or glands that bring about responses which restore optimum levels. Use the buttons to show the receptors and the effectors in the body.',
      ks3: 'Receptors detect a change. A control centre (such as the brain) decides what to do. Effectors (muscles or glands) carry out the response.'
    },
    terms: ['stimulus', 'receptor', 'coordinationCentre', 'effector'],
    misconceptions: ['M1'],
    options: { show: 'receptors', signal: false, hormone: 'none' },
    controls: ['bodyShow'],
    lab: 'controlSort',
    hotspots: [
      H('h-receptors', 'skinReceptors', 'Receptors', 'Receptors are often grouped in sense organs: light receptors in the eyes, sound and balance receptors in the ears, taste receptors on the tongue, smell receptors in the nose, and touch, pressure, pain and temperature receptors in the skin.', { spec: ['4.5.2.1'], check: q('Which sense organ contains receptors sensitive to light?', ['Eye', 'Ear', 'Tongue', 'Skin'], 0, 'The retina of the eye contains light receptors.') }),
      H('h-effectors', 'muscle', 'Effectors', 'Effectors bring about a response: muscles contract, and glands secrete (release) hormones or other substances such as sweat.', { spec: ['4.5.1'], misconceptions: ['M1'], check: q('Which list contains only effectors?', ['Muscles and glands', 'Receptors and muscles', 'Brain and spinal cord', 'Neurones and glands'], 0, 'Effectors are muscles or glands.') })
    ]
  },
  {
    id: 'c1-cns', cp: 'cp1', title: 'The central nervous system', env: 'body', view: 'back', scale: 'organism', length: 'core', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'The central nervous system (CNS) is the brain and the spinal cord. Nerves — bundles of neurones — connect the CNS to receptors and effectors in every part of the body. Information from receptors passes along neurones as electrical impulses to the CNS. The CNS coordinates the response of effectors.',
      ks3: 'The brain and spinal cord form the central nervous system. Nerves carry messages between the brain, spinal cord and the rest of the body.'
    },
    terms: ['cns', 'nerve', 'neurone'],
    options: { show: 'cns', signal: false, hormone: 'none' },
    controls: ['bodyShow'],
    hotspots: [
      H('h-cns', 'spinalCord', 'Brain and spinal cord', 'The spinal cord runs inside the vertebral column (backbone), which protects it. The brain is protected by the skull.', { spec: ['4.5.2.1'], check: q('What makes up the central nervous system?', ['The brain and spinal cord', 'All the nerves in the body', 'The brain only', 'Receptors and effectors'], 0, 'The CNS is the brain and spinal cord.') })
    ]
  },
  {
    id: 'c1-pathway', cp: 'cp1', title: 'Following a signal through the body', env: 'body', view: 'arm', scale: 'organism', length: 'express', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'Watch a signal travel: stimulus → receptor → coordinator → effector → response. A touch receptor in the fingertip detects a stimulus. An impulse travels along a sensory neurone to the spinal cord and brain (the coordinator). An impulse then travels along a motor neurone to the biceps muscle (the effector), which contracts — the response.',
      ks3: 'Something touches your fingertip. A message travels to your spinal cord and brain, then back to your arm muscle, which moves your arm.'
    },
    terms: ['stimulus', 'impulse', 'response'],
    options: { show: 'all', signal: true, hormone: 'none' },
    lab: 'pathwaySequence',
    hotspots: [
      H('h-sequence', 'muscle', 'The response', 'The biceps muscle contracts and pulls on the bone of the forearm. Muscles can only pull (contract); they cannot push.', { spec: ['4.5.2.1'], misconceptions: ['M9'] }),
      H('h-brain-coord', 'brain', 'Coordinator', 'The CNS receives information from many receptors at once and coordinates a response — for example, which muscles contract and in what order.', { check: q('Put in order: A receptor, B effector, C coordinator, D stimulus, E response.', ['D A C B E', 'A D C B E', 'D C A B E', 'A C B D E'], 0, 'Stimulus → receptor → coordinator → effector → response.', 'AO1') })
    ]
  },

  // ───────────────────────── CHECKPOINT 2 — neurones
  {
    id: 'c2-chain', cp: 'cp2', title: 'Three kinds of neurone', env: 'neurones', view: 'overview', scale: 'cell', length: 'express', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'Neurones are cells specialised to carry electrical impulses. A sensory neurone carries impulses from a receptor to the CNS. A relay neurone, inside the CNS, carries impulses from a sensory neurone to a motor neurone. A motor neurone carries impulses from the CNS to an effector. The neurones are not joined: there is a tiny gap, a synapse, between each one.',
      ks3: 'Neurones are long, thin nerve cells. Sensory neurones carry messages to the spinal cord or brain, relay neurones pass them on, and motor neurones carry them to muscles.'
    },
    terms: ['sensoryNeurone', 'relayNeurone', 'motorNeurone', 'synapse'],
    options: { myelin: true, focus: 'all', playing: true, speed: 1 },
    controls: ['neuroneFocus', 'neuronePlay'],
    lab: 'neuroneSort',
    hotspots: [
      H('h-n-sensory', 'sensoryAxon', 'Sensory neurone', 'Carries impulses from receptors to the CNS. Its cell body sits on a short branch part-way along the fibre, just outside the spinal cord.', { spec: ['4.5.2.1'], check: q('Which neurone carries impulses from a receptor to the CNS?', ['Sensory neurone', 'Motor neurone', 'Relay neurone', 'Any neurone'], 0, 'Sensory neurones carry impulses from receptors to the CNS.') }),
      H('h-n-motor', 'motorAxon', 'Motor neurone', 'Carries impulses from the CNS to an effector (a muscle or gland). Its cell body is inside the CNS.', { spec: ['4.5.2.1'], check: q('Where is the cell body of a motor neurone?', ['Inside the CNS', 'In the muscle', 'In the skin', 'In the receptor'], 0, 'The motor neurone cell body is in the spinal cord or brain.') })
    ]
  },
  {
    id: 'c2-structure', cp: 'cp2', title: 'Built for carrying impulses', env: 'neurones', view: 'sensoryBody', scale: 'cell', length: 'core', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'A neurone has a cell body containing the nucleus, and long thin extensions. Dendrites and dendrons carry impulses towards the cell body; the axon carries impulses away from it. Long fibres let one cell carry an impulse a long way. Branched endings connect with many other cells. Many axons are wrapped in a fatty myelin sheath that insulates them.',
      ks3: 'A neurone has a cell body with a nucleus and long thin fibres. The fibres let it carry messages a long way, and the branched ends connect to other cells.'
    },
    terms: ['axon', 'dendrite', 'myelin'],
    options: { myelin: true, focus: 'sensory', playing: true },
    controls: ['neuroneFocus'],
    hotspots: [
      H('h-n-receptor', 'receptor', 'Receptor endings', 'The branched endings of this sensory neurone detect the stimulus and start an impulse.', { spec: ['4.5.2.1'] })
    ]
  },
  {
    id: 'c2-impulse', cp: 'cp2', title: 'What is a nervous impulse?', env: 'neurones', view: 'myelin', scale: 'cell', length: 'core', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'An impulse is an electrical signal that travels along a neurone. It is not a particle or electrons flowing like current in a wire: it is a brief change in the cell membrane that moves along the fibre, like a ripple. The gold band shows where the membrane is changing. Impulses always travel in one direction along a pathway: receptor → CNS → effector.',
      ks3: 'An impulse is an electrical message that travels along the outside (the membrane) of a neurone, a bit like a ripple travelling along a rope.',
      advanced: 'Beyond GCSE: at rest the inside of the membrane is about −70 mV compared with the outside. In an action potential, sodium ion channels open and Na⁺ ions diffuse in, so the inside briefly becomes positive (depolarisation), then potassium ions diffuse out (repolarisation). In myelinated axons this happens only at the nodes between Schwann cells, so the impulse “jumps” from node to node (saltatory conduction) and travels much faster.'
    },
    terms: ['impulse', 'myelin'],
    misconceptions: ['M2', 'M3'],
    options: { myelin: true, focus: 'all', playing: true, speed: 1 },
    controls: ['myelin', 'neuronePlay'],
    lab: 'actionPotential',
    hotspots: [
      H('h-myelin', 'myelin', 'Myelin sheath', 'A fatty layer made by Schwann cells. It insulates the axon so impulses travel faster. Turn myelin off to compare the timing.', { level: 'support', check: q('What is the main effect of a myelin sheath?', ['Impulses travel faster', 'Impulses travel in both directions', 'The neurone makes hormones', 'Impulses stop at each node'], 0, 'Myelin insulates the axon and speeds up the impulse.', 'AO1') }),
      H('h-effector-fibres', 'effector', 'Effector: muscle fibres', 'When the impulse reaches the motor neurone endings, the muscle fibres contract. Watch them shorten and fatten.', { spec: ['4.5.2.1'], misconceptions: ['M9'] })
    ]
  },

  // ───────────────────────── CHECKPOINT 3 — the synapse
  {
    id: 'c3-gap', cp: 'cp3', title: 'A gap between neurones', env: 'synapse', view: 'overview', scale: 'organelle', length: 'express', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'A synapse is the junction between two neurones. The neurones do not touch: there is a gap about 20 nm wide. An electrical impulse cannot jump this gap. Instead, the signal is carried across by a chemical, called a neurotransmitter, which diffuses across the gap.',
      ks3: 'Neurones do not touch. At a synapse there is a tiny gap. A chemical carries the message across the gap.'
    },
    terms: ['synapse', 'neurotransmitter', 'diffusion'],
    misconceptions: ['M4'],
    options: { playing: true, speed: 1, loop: true, advanced: false, inhibitory: false, removal: 'reuptake' },
    controls: ['synapsePlayer'],
    hotspots: [
      H('h-s-terminal', 'terminal', 'Axon terminal (synaptic knob)', 'The swollen end of the first neurone. It contains many vesicles of neurotransmitter and many mitochondria.', { spec: ['4.5.2.1'] }),
      H('h-s-cleft', 'cleft', 'Synaptic gap (cleft)', 'Neurotransmitter crosses this gap by diffusion — from a high concentration to a low concentration. No energy is needed for this step.', { spec: ['4.5.2.1'], misconceptions: ['M4'], check: q('How does the neurotransmitter cross the synaptic gap?', ['By diffusion', 'By active transport along a wire', 'As an electrical impulse', 'By osmosis'], 0, 'The chemical diffuses across the gap.') })
    ]
  },
  {
    id: 'c3-sequence', cp: 'cp3', title: 'Crossing the synapse: six steps', env: 'synapse', view: 'terminal', scale: 'organelle', length: 'core', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'Step through the sequence. 1 An impulse arrives at the end of the first neurone. 2 Vesicles move to the membrane and release neurotransmitter into the gap. 3 Neurotransmitter diffuses across the gap. 4 It binds to receptors on the next neurone. 5 This triggers a new impulse in the second neurone. 6 Neurotransmitter is removed from the gap and recycled, so the signal stops. Use Pause, Step and Slow to control it.',
      ks3: 'The impulse reaches the end of a neurone. A chemical is released, crosses the gap and fits receptors on the next neurone, which starts a new impulse. Then the chemical is removed.',
      advanced: 'Beyond GCSE: arrival of the impulse opens calcium-ion channels; Ca²⁺ diffuses in and triggers vesicles to fuse with the membrane (exocytosis).'
    },
    terms: ['vesicle', 'neurotransmitter', 'receptor'],
    misconceptions: ['M4', 'M5'],
    options: { playing: true, speed: 0.8, loop: true, advanced: false, inhibitory: false },
    controls: ['synapsePlayer', 'synapseAdvanced'],
    lab: 'synapseSequence',
    hotspots: [
      H('h-s-vesicle', 'vesicle', 'Vesicles', 'Small membrane bags filled with neurotransmitter. They fuse with the membrane and release their contents into the gap.', { spec: ['4.5.2.1'] }),
      H('h-s-receptor', 'receptor', 'Receptors on the next neurone', 'Neurotransmitter binds to receptor proteins with a complementary shape. This triggers a new electrical impulse in the second neurone.', { spec: ['4.5.2.1'], check: q('What happens when neurotransmitter binds to receptors on the second neurone?', ['A new impulse is started in the second neurone', 'The neurotransmitter enters the nucleus', 'The first neurone fires again', 'The synapse closes permanently'], 0, 'Binding triggers a new impulse.', 'AO1') }),
      H('h-s-oneway', 'postMembrane', 'Why one way only?', 'Neurotransmitter is released only from the first neurone, and receptors are only on the second neurone, so impulses cross a synapse in one direction.', { level: 'support', check: q('Why do signals cross a synapse in one direction only?', ['Neurotransmitter is released only by the first neurone and receptors are only on the second', 'The gap is too wide in the other direction', 'Impulses can only travel uphill', 'Myelin blocks the other direction'], 0, 'Release on one side, receptors on the other.', 'AO2') })
    ]
  },
  {
    id: 'c3-removal', cp: 'cp3', title: 'Switching the signal off', env: 'synapse', view: 'removal', scale: 'organelle', length: 'full', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'If the neurotransmitter stayed in the gap, the second neurone would keep firing. So it is removed quickly: either it is taken back into the first neurone and recycled into new vesicles, or an enzyme breaks it down. Mitochondria in the axon terminal release energy (by respiration) for making and recycling neurotransmitter.',
      ks3: 'After the message has passed, the chemical is cleared away and reused, so the next message can be sent.',
      advanced: 'Beyond GCSE: some synapses are inhibitory — their neurotransmitter makes the next neurone LESS likely to fire. Many medicines and drugs act at synapses (for example by blocking reuptake).'
    },
    terms: ['enzyme', 'mitochondrion'],
    options: { playing: true, speed: 0.8, loop: true, removal: 'reuptake' },
    controls: ['synapsePlayer', 'synapseRemoval', 'synapseAdvanced'],
    hotspots: [
      H('h-s-reuptake', 'transporter', 'Reuptake and recycling', 'Transport proteins take neurotransmitter back into the first neurone, where it is packed into new vesicles.', { level: 'support' })
    ]
  },

  // ───────────────────────── CHECKPOINT 4 — the reflex arc
  {
    id: 'c4-arc', cp: 'cp4', title: 'Reflex arc emergency', env: 'reflex', view: 'overview', scale: 'organ', length: 'express', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'A hand touches a hot surface. Before you even feel pain, the arm has pulled away. This is a reflex action: an automatic and rapid response that does not involve the conscious part of the brain. The pathway is a reflex arc: stimulus (heat) → receptor in the skin → sensory neurone → relay neurone in the spinal cord → motor neurone → effector (biceps muscle) → response (hand withdrawn).',
      ks3: 'Touching something hot makes you pull your hand away before you even think about it. This fast automatic response is a reflex.'
    },
    terms: ['reflex', 'reflexArc', 'effector'],
    misconceptions: ['M6', 'M7'],
    options: { mode: 'reflex', cut: 'none', stimulus: 'heat', playing: true, speed: 1 },
    controls: ['reflexPlayer'],
    lab: 'reflexSequence',
    hotspots: [
      H('h-r-receptor', 'receptor', 'Stimulus and receptor', 'Pain and temperature receptors in the skin of the hand detect the heat — the stimulus.', { spec: ['4.5.2.1'] }),
      H('h-r-why', 'hand', 'Why reflexes matter', 'Reflexes are rapid and automatic, so they protect the body from harm (burns, damage to the eye, choking) faster than a conscious decision could.', { spec: ['4.5.2.1'], check: q('Why are reflex actions important?', ['They are rapid and automatic, so they protect the body from harm', 'They let us think carefully before acting', 'They are controlled by hormones', 'They use the conscious part of the brain'], 0, 'Speed + automatic = protection.', 'AO1') })
    ]
  },
  {
    id: 'c4-cord', cp: 'cp4', title: 'Inside the spinal cord', env: 'reflex', view: 'cord', scale: 'tissue', length: 'core', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'The sensory neurone enters the spinal cord through the dorsal root (towards the back). Its cell body sits in a swelling called the dorsal root ganglion. In the grey matter, the impulse crosses a synapse to a relay neurone, then a second synapse to a motor neurone. The motor neurone leaves the cord through the ventral root (towards the front) and travels to the muscle.',
      ks3: 'The message enters the spinal cord, is passed to a relay neurone, then to a motor neurone that leaves the spinal cord and goes to the muscle.'
    },
    terms: ['relayNeurone', 'synapse', 'spinalCord'],
    options: { mode: 'reflex', cut: 'none', playing: true, speed: 0.8 },
    controls: ['reflexPlayer'],
    hotspots: [
      H('h-r-relay', 'relay', 'Relay neurone', 'In the grey matter of the spinal cord. It connects the sensory neurone to the motor neurone through two synapses.', { spec: ['4.5.2.1'], check: q('In a reflex arc, where is the relay neurone?', ['In the spinal cord (CNS)', 'In the skin', 'In the muscle', 'In the eye'], 0, 'Relay neurones are in the CNS.') })
    ]
  },
  {
    id: 'c4-muscle', cp: 'cp4', title: 'The effector responds', env: 'reflex', view: 'muscle', scale: 'organ', length: 'core', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'The motor neurone ends on muscle fibres at neuromuscular junctions — synapses between a neurone and a muscle. Neurotransmitter released there makes the muscle fibres contract. The biceps contracts (shortens and fattens) and pulls the forearm upwards, lifting the hand away from the heat. Muscles can only pull; to straighten the arm again, the opposing muscle (triceps) contracts.',
      ks3: 'The motor neurone makes the biceps muscle contract. It shortens and pulls the forearm up, so the hand moves away from the heat.'
    },
    terms: ['effector', 'muscle'],
    misconceptions: ['M9'],
    options: { mode: 'reflex', cut: 'none', playing: true, speed: 1 },
    controls: ['reflexPlayer'],
    hotspots: [
      H('h-r-biceps', 'biceps', 'Biceps: the effector', 'The biceps contracts. Contraction pulls on the tendon attached to the forearm bone.', { spec: ['4.5.2.1'], misconceptions: ['M9'], check: q('How does the biceps move the forearm?', ['It contracts (shortens) and pulls the forearm', 'It pushes the forearm away', 'It relaxes and lengthens to lift the arm', 'It releases a hormone that moves the arm'], 0, 'Muscles only pull, by contracting.') })
    ]
  },
  {
    id: 'c4-brain', cp: 'cp4', title: 'Reflex or conscious action?', env: 'reflex', view: 'brainPath', scale: 'organ', length: 'core', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'The relay neurone also sends impulses up the spinal cord to the brain, so you become aware of the pain — but only after the hand has already moved. Switch to a conscious (voluntary) action and compare: the pathway goes up to the brain and back, so the response is slower. Then predict and test: what happens if one neurone in the arc is cut?',
      ks3: 'Messages also go up to your brain, so you feel the pain — but after your hand has already moved. A decision you think about takes longer.'
    },
    terms: ['reflex', 'conscious'],
    misconceptions: ['M6', 'M7', 'M8'],
    options: { mode: 'reflex', cut: 'none', playing: true, speed: 1 },
    controls: ['reflexMode', 'reflexCut', 'reflexPlayer'],
    lab: 'reflexPredict',
    hotspots: [
      H('h-r-aware', 'toBrain', 'Awareness comes later', 'Impulses travel up the spinal cord to the brain. Pain is felt after the withdrawal has started.', { spec: ['4.5.2.1'], misconceptions: ['M7'], check: q('In a withdrawal reflex, when do you feel the pain?', ['After the hand has started to move', 'Before the hand moves', 'Never', 'At exactly the same moment as the stimulus'], 0, 'The reflex arc does not need the conscious brain; awareness follows.', 'AO2') }),
      H('h-r-cut', 'motor', 'Interrupt the arc', 'If the motor neurone is damaged, the muscle cannot respond — but the brain can still receive pain impulses. If the sensory neurone is damaged, there is no reflex and no feeling.', { level: 'support', check: q('A person’s motor neurone to the biceps is damaged. They touch a hot plate. What happens?', ['They feel pain but the arm does not withdraw', 'The arm withdraws but there is no pain', 'Neither pain nor withdrawal', 'The arm withdraws faster'], 0, 'Sensory pathway to the brain is intact; the effector receives no impulses.', 'AO2') })
    ]
  },
  {
    id: 'c4-reaction', cp: 'cp4', title: 'Measuring reaction time (RP7)', env: 'reaction', view: 'overview', scale: 'organism', length: 'core', level: 'core', spec: ['4.5.2.1'],
    text: {
      gcse: 'Reaction time is the time between a stimulus and a response. Catching a dropped ruler is a conscious response, not a reflex — you see the ruler fall (stimulus) and decide to close your fingers. The further the ruler falls before you catch it, the longer your reaction time. Use t = √(2d ÷ g), with d in metres and g = 9.81 m/s², to convert distance to time. In Required practical 7 you plan an investigation into a factor that affects reaction time.',
      ks3: 'Your reaction time is how quickly you respond. The further a ruler falls before you catch it, the slower your reaction.'
    },
    terms: ['reactionTime', 'variable'],
    misconceptions: ['M8'],
    options: {},
    controls: ['rulerDrop'],
    lab: 'rp7',
    hotspots: [
      H('h-rp7-zero', 'zero', 'Zero line', 'Start with the zero mark level with the top of the thumb, fingers open by a fixed gap. Read the ruler at the top of the thumb when caught.', { spec: ['4.5.2.1'], lab: 'rp7' }),
      H('h-rp7-cv', 'arm', 'Control variables', 'Keep the same hand, arm rested on the bench, same ruler, same starting gap, same catcher; the dropper should release without warning.', { spec: ['4.5.2.1'], lab: 'reactionLive', check: q('Why should the dropper let go without warning?', ['So the catcher reacts to the ruler moving, not to a signal', 'To make the ruler fall faster', 'So the ruler falls further', 'To keep the temperature constant'], 0, 'The stimulus must be the ruler falling.', 'AO3') })
    ]
  },

  // ───────────────────────── CHECKPOINT 5 — the brain
  {
    id: 'c5-regions', cp: 'cp5', title: 'Regions of the brain', env: 'brain', view: 'lateral', scale: 'organ', length: 'express', level: 'core', sep: true, spec: ['4.5.2.2'],
    text: {
      gcse: 'The brain controls complex behaviour. It is made of billions of interconnected neurones and has different regions that carry out different functions. The cerebral cortex is the folded outer layer of the cerebrum: it is concerned with consciousness, intelligence, memory and language. The cerebellum coordinates muscular activity (balance and smooth movement). The medulla controls unconscious activities such as heartbeat and breathing.',
      ks3: 'Different parts of the brain do different jobs. The outer folded layer is for thinking, memory and language. The cerebellum helps balance. The medulla controls breathing and heartbeat.'
    },
    terms: ['cerebralCortex', 'cerebellum', 'medulla'],
    misconceptions: ['M10'],
    options: { section: false, lobes: false, highlight: 'none', damage: 'none', electrode: 'none', mri: false },
    controls: ['brainHighlight', 'brainLobes'],
    lab: 'brainSort',
    hotspots: [
      H('h-b-cortex', 'cortex', 'Cerebral cortex', 'Consciousness, intelligence, memory and language. Its folds give a large surface area for many neurones.', { spec: ['4.5.2.2'], sep: true, check: q('Which region is concerned with consciousness, intelligence, memory and language?', ['Cerebral cortex', 'Cerebellum', 'Medulla', 'Spinal cord'], 0, 'The cerebral cortex.') }),
      H('h-b-cerebellum', 'cerebellum', 'Cerebellum', 'Coordinates muscular activity: balance, posture and accurate, smooth movement.', { spec: ['4.5.2.2'], sep: true, check: q('Damage to which region would most affect balance?', ['Cerebellum', 'Medulla', 'Cerebral cortex (language area)', 'Pituitary gland'], 0, 'The cerebellum coordinates muscular activity.', 'AO2') }),
      H('h-b-medulla', 'medulla', 'Medulla', 'The medulla oblongata is the lowest part of the brain stem, just above the spinal cord (the pons and midbrain are above it). It controls unconscious activities such as heart rate and breathing rate.', { spec: ['4.5.2.2'], sep: true, check: q('Which region controls heart rate and breathing?', ['Medulla', 'Cerebellum', 'Cerebral cortex', 'Thalamus'], 0, 'The medulla.') })
    ]
  },
  {
    id: 'c5-section', cp: 'cp5', title: 'Inside the brain', env: 'brain', view: 'section', scale: 'organ', length: 'core', level: 'core', sep: true, spec: ['4.5.2.2', '4.5.3.1'],
    text: {
      gcse: 'This section cuts the brain down the middle. Under the cortex, white matter contains bundles of axons linking regions. The brain stem — including the medulla — connects the brain to the spinal cord. The hypothalamus monitors body temperature and water content, and is joined to the pituitary gland, which releases hormones.',
      ks3: 'Inside, the brain has bundles of nerve fibres connecting different parts. The brain stem joins the brain to the spinal cord.'
    },
    terms: ['hypothalamus', 'pituitary'],
    options: { section: true, lobes: false, highlight: 'none' },
    controls: ['brainHighlight', 'brainSection'],
    hotspots: [
      H('h-b-pit', 'pituitary', 'Pituitary gland', 'The “master gland”. You will meet it again in Checkpoint 7.', { spec: ['4.5.3.1'] }),
      H('h-b-stem', 'ponsS', 'Brain stem: midbrain, pons, medulla', 'The brain stem has three parts. From the top: the midbrain, the pons (the forward bulge) and the medulla oblongata, which continues into the spinal cord. Only the medulla is named in the AQA specification: it controls heart rate and breathing rate.', { spec: ['4.5.2.2'] }),
      H('h-b-cc', 'corpusCallosum', 'Corpus callosum', 'A thick band of nerve fibres (white matter) linking the left and right cerebral hemispheres. Beyond GCSE: not required by AQA.', { level: 'beyond' }),
      H('h-b-arbor', 'arborVitae', 'Cerebellum in section', 'Cut through, the cerebellum shows a branching pattern of white matter (the “arbor vitae”, tree of life) inside its folded grey outer layer.', { spec: ['4.5.2.2'] }),
      H('h-b-hypo', 'hypothalamus', 'Hypothalamus', 'Below the thalamus, just above the pituitary gland: monitors body temperature and water content.', { spec: ['4.5.3.1'] })
    ]
  },
  {
    id: 'c5-methods', cp: 'cp5', title: 'How do we know? Investigating the brain', env: 'brain', view: 'mri', scale: 'organ', length: 'core', level: 'higher', sep: true, spec: ['4.5.2.2'],
    text: {
      gcse: 'Higher Tier. Neuroscientists have mapped regions of the brain to particular functions by: studying patients with brain damage (what can they no longer do?); electrically stimulating different parts of the brain (what does the person feel or do?); and MRI scanning, which shows which areas are active during a task. The brain is complex and delicate, so investigating and treating brain disorders is very difficult. Read the fictional case files and evaluate each method.',
      ks3: 'Scientists find out what each part of the brain does by studying people with brain injuries, by stimulating parts of the brain with tiny electric currents, and by using MRI scanners.',
      higher: 'Evaluate: damage studies are limited to injuries that happen naturally and damage is rarely confined to one region. Stimulation needs surgery to expose the brain (risk of infection or damage), so it is done only when an operation is needed anyway. MRI is non-invasive but shows only which areas are active (more blood flow), not exactly what they do; scans are expensive and the person must keep still. Treatments such as surgery risk damaging healthy tissue; drugs may not reach the brain or may have side effects.'
    },
    terms: ['mri'],
    misconceptions: ['M10'],
    options: { section: false, lobes: true, highlight: 'none', mri: true },
    controls: ['brainMethods'],
    lab: 'brainCases',
    hotspots: [
      H('h-b-damage', 'temporal', 'Case file A: brain damage (fictional)', '“Patient R” had a stroke affecting a small area of the left side of the cortex and could understand speech but not produce fluent sentences. Comparing many such patients linked areas to language. Limitation: damage is rarely limited to one area, and you cannot choose which area is damaged.', { level: 'higher', sep: true, spec: ['4.5.2.2'], check: q('Give one limitation of studying patients with brain damage.', ['Damage is rarely limited to one precise region', 'It needs a powerful magnet', 'It always damages the medulla', 'It cannot be done on adults'], 0, 'Natural damage is uncontrolled and often widespread.', 'AO3') }),
      H('h-b-electrode', 'frontal', 'Case file B: electrical stimulation (fictional)', 'During surgery for epilepsy, “Patient S” was awake. A tiny current applied to the motor area made their fingers twitch. Limitation: invasive — only done when surgery is needed anyway.', { level: 'higher', sep: true, spec: ['4.5.2.2'] }),
      H('h-b-mri', 'occipital', 'Case file C: MRI (fictional)', '“Volunteer T” looked at pictures in an MRI scanner. The occipital area showed increased activity. MRI is non-invasive, but shows activity (blood flow), not exactly what the region does.', { level: 'higher', sep: true, spec: ['4.5.2.2'], check: q('Which is an advantage of MRI scanning compared with electrical stimulation?', ['It is non-invasive', 'It shows exactly what each neurone does', 'It is cheap and quick', 'It can repair damaged regions'], 0, 'MRI does not need surgery.', 'AO3') })
    ]
  },

  // ───────────────────────── CHECKPOINT 6 — the eye
  {
    id: 'c6-structure', cp: 'cp6', title: 'Inside the eye', env: 'eye', view: 'section', scale: 'organ', length: 'express', level: 'core', sep: true, spec: ['4.5.2.3'],
    text: {
      gcse: 'The eye is a sense organ containing receptors sensitive to light intensity and colour. Light passes through the cornea, the pupil and the lens, and is focused on the retina. The retina contains the light receptors. The optic nerve carries impulses to the brain. The sclera is the tough white outer layer; the iris controls the size of the pupil; the ciliary muscles and suspensory ligaments change the shape of the lens.',
      ks3: 'Light enters through the clear cornea and the pupil. The lens focuses it on the retina at the back, which sends messages along the optic nerve to the brain.'
    },
    terms: ['retina', 'cornea', 'iris', 'opticNerve', 'sclera'],
    options: { distance: 6, condition: 'normal', correction: 'none', accMode: 'auto', light: 0.6, cutaway: true, rays: true, highlight: 'none' },
    controls: ['eyeHighlight'],
    lab: 'eyeLabel',
    hotspots: [
      H('h-e-cornea', 'cornea', 'Cornea', 'Transparent front of the eye. It refracts (bends) light — it does most of the focusing.', { spec: ['4.5.2.3'], sep: true, check: q('Which structure is the transparent front layer that refracts light?', ['Cornea', 'Sclera', 'Iris', 'Retina'], 0, 'The cornea.') }),
      H('h-e-retina', 'retina', 'Retina', 'Contains light receptors (rods for dim light, cones for colour).', { spec: ['4.5.2.3'], sep: true }),
      H('h-e-optic', 'opticNerve', 'Optic nerve', 'Carries impulses from the retina to the brain. There are no receptors where it leaves, so this is the blind spot.', { spec: ['4.5.2.3'], sep: true })
    ]
  },
  {
    id: 'c6-light', cp: 'cp6', title: 'From light to impulses', env: 'eye', view: 'retina', scale: 'organ', length: 'core', level: 'core', sep: true, spec: ['4.5.2.3'],
    text: {
      gcse: 'Light rays from an object are refracted by the cornea and the lens so they meet at a point on the retina. Receptor cells in the retina absorb the light and produce electrical impulses. The impulses travel along neurones in the optic nerve to the brain, which interprets them as an image. The eye does not send light to the brain — it sends impulses.',
      ks3: 'Light is focused on the retina. Cells in the retina turn the light into electrical messages that go along the optic nerve to the brain.'
    },
    terms: ['retina', 'opticNerve', 'refraction'],
    misconceptions: ['M12'],
    options: { distance: 6, condition: 'normal', correction: 'none', light: 0.6, rays: true, impulses: true, cutaway: true },
    hotspots: [
      H('h-e-impulse', 'opticNerve', 'Impulses in the optic nerve', 'The gold bands are impulses travelling to the brain. Light itself stops at the retina.', { spec: ['4.5.2.3'], sep: true, misconceptions: ['M12'], check: q('What travels along the optic nerve to the brain?', ['Electrical impulses', 'Light rays', 'Hormones', 'Images'], 0, 'Receptors convert light into impulses.', 'AO1') })
    ]
  },
  {
    id: 'c6-accommodation', cp: 'cp6', title: 'Accommodation: focusing near and far', env: 'eye', view: 'lens', scale: 'organ', length: 'core', level: 'core', sep: true, spec: ['4.5.2.3'],
    text: {
      gcse: 'Accommodation is the process of changing the shape of the lens to focus on near or distant objects. To focus on a NEAR object: the ciliary muscles contract, the suspensory ligaments loosen, the lens becomes thicker and refracts light rays more strongly. To focus on a DISTANT object: the ciliary muscles relax, the suspensory ligaments are pulled tight, the lens is pulled thin and refracts light rays only slightly. Move the object and watch all three change.',
      ks3: 'To see close up, a muscle ring tightens and the lens gets fatter. To see far away, the muscle relaxes and the lens is pulled thinner.'
    },
    terms: ['accommodation', 'ciliaryMuscle', 'suspensoryLigament', 'lens'],
    misconceptions: ['M11'],
    options: { distance: 0.25, condition: 'normal', correction: 'none', accMode: 'auto', rays: true, cutaway: true },
    controls: ['eyeDistance', 'eyeReadout'],
    lab: 'lensLab',
    hotspots: [
      H('h-e-ciliary', 'ciliary', 'Ciliary muscles', 'A ring of muscle around the lens. When it contracts, the ring gets smaller, so the ligaments slacken.', { spec: ['4.5.2.3'], sep: true, misconceptions: ['M11'], check: q('To focus on a near object, the ciliary muscles…', ['contract', 'relax', 'pull the ligaments tight', 'push the lens forward'], 0, 'Near: ciliary muscles contract → ligaments slacken → lens fatter.') }),
      H('h-e-ligaments', 'ligaments', 'Suspensory ligaments', 'Fibres that hold the lens. Tight ligaments pull the lens thin; slack ligaments let it become thicker (it is elastic).', { spec: ['4.5.2.3'], sep: true, check: q('When looking at a distant object, the suspensory ligaments are…', ['pulled tight, so the lens is thin', 'slack, so the lens is thick', 'contracted', 'removed from the lens'], 0, 'Distant: ciliary relax → ligaments tight → lens thin.') })
    ]
  },
  {
    id: 'c6-pupil', cp: 'cp6', title: 'The iris: bright and dim light', env: 'eye', view: 'front', scale: 'organ', length: 'core', level: 'core', sep: true, spec: ['4.5.2.3'],
    text: {
      gcse: 'The iris controls how much light enters the eye. In bright light, the circular muscles contract and the radial muscles relax, so the pupil gets smaller — less light enters, protecting the retina. In dim light, the radial muscles contract and the circular muscles relax, so the pupil gets bigger and more light reaches the retina. This pupil reflex is automatic. Use the light slider.',
      ks3: 'In bright light your pupils get smaller to protect your eyes. In dim light they get bigger to let more light in.'
    },
    terms: ['iris', 'pupil'],
    misconceptions: ['M13'],
    options: { light: 0.9, cutaway: false, rays: false },
    controls: ['eyeLight', 'eyeReadout'],
    hotspots: [
      H('h-e-iris', 'iris', 'Circular and radial muscles', 'Two sets of muscles in the iris work against each other: circular muscles narrow the pupil; radial muscles widen it.', { spec: ['4.5.2.3'], sep: true, misconceptions: ['M13'], check: q('In bright light, which muscles in the iris contract?', ['Circular muscles', 'Radial muscles', 'Ciliary muscles', 'Both circular and radial'], 0, 'Circular muscles contract → pupil smaller.', 'AO1') })
    ]
  },
  {
    id: 'c6-defects', cp: 'cp6', title: 'Correcting vision', env: 'eye', view: 'glasses', scale: 'organ', length: 'core', level: 'core', sep: true, spec: ['4.5.2.3'],
    text: {
      gcse: 'In myopia (short sightedness) distant objects look blurred: light from them is focused in front of the retina, often because the eyeball is too long or the lens too strong. It is corrected with a concave (diverging) lens. In hyperopia (long sightedness) near objects look blurred: light from them would focus behind the retina, often because the eyeball is too short or the lens too weak. It is corrected with a convex (converging) lens. Other options: hard or soft contact lenses, laser surgery to change the shape of the cornea, and replacing the lens.',
      ks3: 'Short-sighted people cannot see far things clearly; long-sighted people cannot see near things clearly. Glasses, contact lenses or laser surgery can fix this.',
      advanced: 'Beyond GCSE: presbyopia is the gradual loss of the lens’s ability to change shape with age, so near objects become harder to focus. It is NOT the same as hyperopia (which is usually about eye length or lens power at any age), although both are helped by convex reading lenses.'
    },
    terms: ['myopia', 'hyperopia', 'concave', 'convex'],
    misconceptions: ['M14', 'M15'],
    options: { distance: 'inf', condition: 'myopia', correction: 'none', accMode: 'auto', rays: true, cutaway: true },
    controls: ['eyeCondition', 'eyeCorrection', 'eyeDistance', 'eyeReadout'],
    lab: 'lensLab',
    hotspots: [
      H('h-e-myopia', 'retina', 'Myopia', 'Focus falls in front of the retina for distant objects. A concave lens spreads the rays out first so they focus on the retina.', { spec: ['4.5.2.3'], sep: true, misconceptions: ['M14'], check: q('Which lens corrects myopia?', ['Concave (diverging)', 'Convex (converging)', 'A thicker natural lens', 'No lens can help'], 0, 'Myopia → concave lens.') }),
      H('h-e-hyperopia', 'lens', 'Hyperopia', 'Focus would fall behind the retina for near objects. A convex lens converges the rays first.', { spec: ['4.5.2.3'], sep: true, misconceptions: ['M15'], check: q('A person can see distant objects clearly but near objects are blurred. Which condition and correction?', ['Hyperopia; convex lens', 'Myopia; concave lens', 'Myopia; convex lens', 'Hyperopia; concave lens'], 0, 'Near blurred = long-sighted = hyperopia → convex.', 'AO2') }),
      H('h-e-tech', 'cornea', 'New technologies', 'Contact lenses sit on the cornea (soft ones are comfortable; hard ones can correct more problems but may be less comfortable). Laser surgery reshapes the cornea to change its refraction. A replacement lens can be inserted (risks include infection and damage to the retina).', { spec: ['4.5.2.3'], sep: true, check: q('How does laser eye surgery correct vision?', ['It changes the shape of the cornea', 'It replaces the retina', 'It strengthens the ciliary muscles', 'It removes the iris'], 0, 'Laser surgery reshapes the cornea.', 'AO1') })
    ]
  },

  // ───────────────────────── CHECKPOINT 7 — endocrine system
  {
    id: 'c7-glands', cp: 'cp7', title: 'The endocrine glands', env: 'body', view: 'torso', scale: 'organism', length: 'express', level: 'core', spec: ['4.5.3.1'],
    text: {
      gcse: 'The endocrine system is made of glands that secrete chemicals called hormones directly into the bloodstream. The blood carries the hormone to a target organ, where it produces an effect. Find the main glands: pituitary gland, thyroid, pancreas, adrenal glands, ovaries (female) and testes (male).',
      ks3: 'Glands release hormones into the blood. The blood carries them around the body to the organs they affect.'
    },
    terms: ['gland', 'hormone', 'targetOrgan'],
    misconceptions: ['M16'],
    options: { show: 'endocrine', signal: false, hormone: 'none', axis: 'none', sex: 'female', focus: 'all' },
    controls: ['bodySex', 'glandFocus', 'bodyHormone'],
    lab: 'glandMatch',
    hotspots: [
      H('h-g-thyroid', 'thyroid', 'Thyroid', 'In the neck. Releases thyroxine.', { spec: ['4.5.3.1', '4.5.3.7'] }),
      H('h-g-pancreas', 'pancreas', 'Pancreas', 'Releases insulin (and glucagon) to control blood glucose.', { spec: ['4.5.3.1', '4.5.3.2'], check: q('Which gland produces insulin?', ['Pancreas', 'Thyroid', 'Adrenal gland', 'Pituitary gland'], 0, 'The pancreas.') }),
      H('h-g-adrenal', 'adrenal', 'Adrenal glands', 'On top of the kidneys. Release adrenaline.', { spec: ['4.5.3.1', '4.5.3.7'], check: q('Which gland releases adrenaline?', ['Adrenal gland', 'Thyroid', 'Pancreas', 'Testis'], 0, 'Adrenal glands.') }),
      H('h-g-ovary', 'gonad', 'Ovaries (female) or testes (male)', 'In the female body the ovaries release oestrogen and progesterone; in the male body the testes release testosterone. Use the Body control to switch between the female and the male configuration.', { spec: ['4.5.3.1', '4.5.3.4'] })
    ]
  },
  {
    id: 'c7-blood', cp: 'cp7', title: 'Carried in the blood', env: 'bloodstream', view: 'overview', scale: 'cell', length: 'core', level: 'core', spec: ['4.5.3.1'],
    text: {
      gcse: 'Hormones travel in the blood plasma to every part of the body. But a hormone only affects its target cells — cells with receptors that match the hormone. Non-target cells have no matching receptors, so the hormone has no effect on them. Choose a hormone to see its target.',
      ks3: 'Hormones go everywhere in the blood, but only certain cells (target cells) respond to each hormone.'
    },
    terms: ['hormone', 'targetOrgan', 'plasma'],
    misconceptions: ['M16', 'M17'],
    options: { hormone: 'adrenaline' },
    controls: ['bloodHormone'],
    hotspots: [
      H('h-bl-target', 'target', 'Target cell', 'Has receptors matching the hormone, so it responds.', { spec: ['4.5.3.1'], check: q('Why does a hormone affect some cells but not others?', ['Only target cells have matching receptors', 'The hormone is only carried to target cells', 'Non-target cells destroy the hormone', 'Hormones travel along nerves to target cells'], 0, 'All cells are exposed, but only target cells have receptors.', 'AO2') })
    ]
  },
  {
    id: 'c7-pituitary', cp: 'cp7', title: 'The master gland', env: 'body', view: 'head', scale: 'organism', length: 'core', level: 'core', spec: ['4.5.3.1', '4.5.3.7'],
    text: {
      gcse: 'The pituitary gland in the brain is a “master gland”. It secretes several hormones into the blood in response to body conditions. Some of these hormones act on other glands and stimulate them to release their own hormones — for example TSH stimulates the thyroid gland to release thyroxine, and FSH and LH act on the ovaries.',
      ks3: 'The pituitary gland is a small gland under the brain that controls many other glands.',
      higher: 'Higher Tier: thyroxine stimulates the basal metabolic rate. Its level is controlled by negative feedback: when thyroxine is low, the pituitary releases more TSH, which stimulates the thyroid to release more thyroxine; when thyroxine is high, TSH release is inhibited. (TRH from the hypothalamus is shown as extra context.)'
    },
    terms: ['pituitary', 'tsh', 'thyroxine'],
    options: { show: 'endocrine', hormone: 'tsh', axis: 'thyroid', focus: 'all' },
    controls: ['glandFocus', 'bodyHormone'],
    lab: 'thyroidSim',
    hotspots: [
      H('h-p-master', 'pituitary', 'Why “master gland”?', 'Many of its hormones control other glands: TSH → thyroid, FSH and LH → ovaries, and others.', { spec: ['4.5.3.1'], check: q('Why is the pituitary called the master gland?', ['Its hormones stimulate other glands to release hormones', 'It is the largest gland', 'It produces every hormone', 'It controls reflex actions'], 0, 'It controls other glands.', 'AO1') })
    ]
  },
  {
    id: 'c7-compare', cp: 'cp7', title: 'Nervous or hormonal?', env: 'body', view: 'overview', scale: 'organism', length: 'core', level: 'core', spec: ['4.5.3.1', '4.5.3.7'],
    text: {
      gcse: 'Compare the two systems. Nervous: electrical impulses along neurones; very fast; short-lasting; acts on a precise area. Hormonal: chemicals in the blood; slower; longer-lasting; can act on many organs around the body. Adrenaline is a good example of a hormone with a quick, widespread effect: produced by the adrenal glands in times of fear or stress, it increases heart rate and boosts the delivery of oxygen and glucose to the brain and muscles, preparing the body for “fight or flight”.',
      ks3: 'Nerves are fast and short-lived. Hormones are slower but last longer.'
    },
    terms: ['adrenaline'],
    misconceptions: ['M16', 'M22'],
    options: { show: 'all', signal: true, hormone: 'adrenaline' },
    controls: ['bodyHormone'],
    lab: 'compareSim',
    hotspots: [
      H('h-c-adrenaline', 'adrenal', 'Adrenaline: fight or flight', 'Heart rate and breathing rate increase; glycogen in the liver is converted to glucose. Adrenaline is not controlled by negative feedback: it is released in response to a stimulus (fear or stress) and is then broken down.', { level: 'higher', spec: ['4.5.3.7'], misconceptions: ['M22'], check: q('What effect does adrenaline have?', ['Increases heart rate', 'Slows breathing', 'Lowers blood glucose', 'Decreases blood flow to muscles'], 0, 'Adrenaline raises heart rate.', 'AO1') }),
      H('h-c-speed', 'heart', 'Speed and duration', 'Nervous: milliseconds, short-lived. Hormonal: seconds to hours or longer.', { spec: ['4.5.3.1'], check: q('Compared with nervous responses, hormonal responses are generally…', ['slower and longer-lasting', 'faster and shorter-lasting', 'faster and longer-lasting', 'slower and shorter-lasting'], 0, 'Hormones: slower, act for longer.', 'AO1') })
    ]
  },

  // ───────────────────────── CHECKPOINT 8 — homeostasis lab
  {
    id: 'c8-feedback', cp: 'cp8', title: 'Negative feedback', env: 'glucose', view: 'overview', scale: 'organ', length: 'express', level: 'core', spec: ['4.5.1', '4.5.3.2'],
    text: {
      gcse: 'Homeostasis works by negative feedback. If a level rises above normal, receptors detect the change and the coordination centre causes effectors to bring it back down. If it falls below normal, the response brings it back up. The level never stays exactly constant — it fluctuates around a normal value. In the lab, switch regulation off and on to see what negative feedback does.',
      ks3: 'If something goes too high, the body brings it down. If it goes too low, the body brings it back up. This keeps conditions steady.'
    },
    terms: ['negativeFeedback', 'homeostasis'],
    misconceptions: ['M18'],
    options: { glucose: 5, insulin: 0.25, glucagon: 0.25, diabetes: 'none' },
    controls: ['bodySim'],
    lab: 'feedbackSim',
    hotspots: [
      H('h-f-loop', 'vessel', 'The feedback loop', 'Change → detected by receptors → coordination centre → effectors → change reversed → back to normal.', { spec: ['4.5.1'], misconceptions: ['M18'], check: q('In negative feedback, if blood glucose rises above normal, the response will…', ['bring the level back down', 'raise it further', 'stop all glucose use', 'keep it permanently high'], 0, 'Negative feedback reverses the change.', 'AO1') })
    ]
  },
  {
    id: 'c8-glucose', cp: 'cp8', title: 'Controlling blood glucose', env: 'glucose', view: 'overview', scale: 'organ', length: 'core', level: 'core', spec: ['4.5.3.2'],
    text: {
      gcse: 'Blood glucose concentration is monitored and controlled by the pancreas. After a meal, glucose is absorbed into the blood and its concentration rises. The pancreas releases insulin. Insulin causes glucose to move from the blood into cells. In liver and muscle cells, excess glucose is converted to glycogen for storage. Blood glucose falls back to normal. Use the meal and exercise buttons; the shared body simulation drives the scene and the graphs.',
      ks3: 'After a meal, sugar in the blood rises. The pancreas releases insulin, which makes cells take in the sugar. The liver stores extra as glycogen.',
      higher: 'Higher Tier: if blood glucose falls (e.g. during exercise or between meals), the pancreas releases glucagon. Glucagon causes glycogen in the liver to be converted back into glucose, which is released into the blood. Insulin and glucagon act antagonistically in a negative feedback cycle.'
    },
    terms: ['insulin', 'glycogen', 'glucagon', 'pancreas'],
    misconceptions: ['M19', 'M20'],
    options: {},
    controls: ['bodySim'],
    lab: 'glucoseSim',
    hotspots: [
      H('h-gl-islet', 'islet', 'Pancreas cells', 'Groups of cells in the pancreas detect blood glucose and release insulin (β cells) or glucagon (α cells, HT).', { spec: ['4.5.3.2'] }),
      H('h-gl-glycogen', 'glycogen', 'Glycogen store', 'Excess glucose is stored as glycogen in liver and muscle cells — glycogen is not a hormone.', { spec: ['4.5.3.2'], misconceptions: ['M19'], check: q('What is glycogen?', ['A storage carbohydrate made from glucose in liver and muscle cells', 'A hormone made by the pancreas', 'An enzyme that breaks down insulin', 'The same as glucagon'], 0, 'Glycogen is the storage form; glucagon is the hormone.') }),
      H('h-gl-glucagon', 'liverCell', 'Glucagon (HT)', 'When glucose is low, glucagon causes glycogen → glucose in the liver.', { level: 'higher', spec: ['4.5.3.2'], misconceptions: ['M20'], check: q('What is the effect of glucagon?', ['Glycogen is converted to glucose and released into the blood', 'Glucose is converted to glycogen', 'Cells take up more glucose', 'The pancreas stops working'], 0, 'Glucagon raises blood glucose.', 'AO1') })
    ]
  },
  {
    id: 'c8-diabetes', cp: 'cp8', title: 'Diabetes', env: 'glucose', view: 'pancreas', scale: 'organ', length: 'core', level: 'core', spec: ['4.5.3.2'],
    text: {
      gcse: 'Type 1 diabetes is a disorder in which the pancreas fails to produce sufficient insulin. It is characterised by uncontrolled high blood glucose and is normally treated with insulin injections. In Type 2 diabetes the body cells no longer respond to insulin produced by the pancreas. A carbohydrate-controlled diet and an exercise regime are common treatments; obesity is a risk factor for Type 2 diabetes. Compare the graphs in the lab.',
      ks3: 'In diabetes, blood sugar is not controlled properly. In Type 1 the pancreas makes too little insulin; in Type 2 the body stops responding to insulin.'
    },
    terms: ['type1', 'type2'],
    misconceptions: ['M21'],
    options: {},
    controls: ['bodySim'],
    lab: 'glucoseData',
    hotspots: [
      H('h-d-t1', 'beta', 'Type 1', 'The insulin-producing cells do not make enough insulin (shown greyed). Treatment: insulin injections, timed with meals and exercise.', { spec: ['4.5.3.2'], check: q('What is the cause of Type 1 diabetes?', ['The pancreas does not produce enough insulin', 'Body cells stop responding to insulin', 'Too much glucagon', 'Eating too much sugar'], 0, 'Type 1: insufficient insulin.') }),
      H('h-d-t2', 'receptor', 'Type 2', 'Body cells no longer respond to insulin (fewer working receptors). Treatment: carbohydrate-controlled diet and exercise; sometimes medicines.', { spec: ['4.5.3.2'], misconceptions: ['M21'], check: q('Which is a common treatment for Type 2 diabetes?', ['A carbohydrate-controlled diet and exercise', 'Insulin is never used', 'A transplant of the liver', 'Glucagon injections'], 0, 'Diet and exercise.', 'AO1') })
    ]
  },
  {
    id: 'c8-temperature', cp: 'cp8', title: 'The thermoregulatory centre', env: 'skin', view: 'overview', scale: 'tissue', length: 'core', level: 'core', sep: true, spec: ['4.5.2.4'],
    text: {
      gcse: 'Body temperature is monitored and controlled by the thermoregulatory centre in the brain. It contains receptors sensitive to the temperature of the blood. The skin contains temperature receptors that send nervous impulses to the thermoregulatory centre. Then effectors in the skin and muscles respond.',
      ks3: 'Your brain checks the temperature of your blood. Sensors in your skin also send messages about the outside temperature.'
    },
    terms: ['thermoregulatoryCentre', 'receptor'],
    options: { preset: 'normal' },
    controls: ['bodySim', 'skinPreset'],
    lab: 'thermoSim',
    hotspots: [
      H('h-t-receptor', 'thermoreceptor', 'Temperature receptors in the skin', 'Send impulses along sensory neurones to the thermoregulatory centre. Impulse frequency changes with skin temperature.', { spec: ['4.5.2.4'], sep: true })
    ]
  },
  {
    id: 'c8-thermo-effectors', cp: 'cp8', title: 'Too hot, too cold', env: 'skin', view: 'vessels', scale: 'tissue', length: 'core', level: 'core', sep: true, spec: ['4.5.2.4'],
    text: {
      gcse: 'If body temperature is too high: blood vessels (arterioles) supplying the skin capillaries dilate (vasodilation), so more blood flows near the surface and more energy is transferred to the environment; sweat glands produce sweat, and evaporation of the water transfers energy from the skin. If body temperature is too low: these arterioles constrict (vasoconstriction), so less blood flows near the surface; sweating stops; and skeletal muscles contract rapidly (shivering) — respiration in the muscles releases heat. The vessels do not move: only their diameter changes.',
      ks3: 'When hot, blood vessels in the skin widen and you sweat, so you lose heat. When cold, they narrow and you shiver to make heat.',
      higher: 'Higher Tier (skills): explain these mechanisms in a context, e.g. why a runner on a humid day overheats more easily (sweat evaporates more slowly), or why someone in cold water loses heat quickly despite vasoconstriction.'
    },
    terms: ['vasodilation', 'vasoconstriction', 'sweat', 'shivering'],
    misconceptions: ['M23', 'M24', 'M25'],
    options: { preset: 'hot', settle: 1 },
    controls: ['skinPreset', 'skinSliders'],
    lab: 'thermoLab',
    hotspots: [
      H('h-t-arteriole', 'arteriole', 'Arterioles change diameter', 'Smooth muscle rings in the arteriole wall relax (vessel wider) or contract (vessel narrower). Capillaries do not move up or down in the skin.', { spec: ['4.5.2.4'], sep: true, misconceptions: ['M23'], check: q('During vasodilation, the blood vessels supplying the skin capillaries…', ['become wider, so more blood flows near the surface', 'move closer to the skin surface', 'become narrower', 'stop carrying blood'], 0, 'Diameter changes; vessels do not move.', 'AO1') }),
      H('h-t-sweat', 'sweat', 'Sweating', 'Water in sweat evaporates, transferring energy from the skin to the environment.', { spec: ['4.5.2.4'], sep: true, misconceptions: ['M24'], check: q('How does sweating cool the body?', ['Evaporation of water from sweat transfers energy from the skin', 'Sweat is cold', 'Sweat blocks heat from entering', 'Sweat reflects sunlight'], 0, 'Evaporation transfers energy.', 'AO1') }),
      H('h-t-shiver', 'muscle', 'Shivering', 'Rapid contraction of skeletal muscles. Respiration in the muscle cells releases energy, warming the blood.', { spec: ['4.5.2.4'], sep: true, misconceptions: ['M25'] }),
      H('h-t-hairs', 'arrectorPili', 'Hairs stand up (supporting context)', 'Supporting context, not required by the AQA specification. In the cold, tiny arrector pili muscles contract and pull the hairs more upright ("goose bumps"); when warm they relax and the hairs lie flatter. In furry mammals, upright hairs trap a thicker layer of air, which is a poor conductor, so less energy is transferred to the surroundings. Humans have so little body hair that this has very little effect. The main human responses are vasoconstriction and shivering.', { level: 'support' })
    ]
  },
  {
    id: 'c8-thyroxine', cp: 'cp8', title: 'Thyroxine and adrenaline (HT)', env: 'body', view: 'thyroidAxis', scale: 'organism', length: 'core', level: 'higher', spec: ['4.5.3.7'],
    text: {
      gcse: 'Higher Tier. Thyroxine from the thyroid gland stimulates the basal metabolic rate and plays an important role in growth and development. Thyroxine levels are controlled by negative feedback: low thyroxine → pituitary releases more TSH → thyroid releases more thyroxine; high thyroxine → less TSH. Adrenaline is different: it is released in times of fear or stress and is NOT controlled by negative feedback in this way.',
      ks3: 'Thyroxine controls how fast your body uses energy. The pituitary gland keeps its level steady.'
    },
    terms: ['thyroxine', 'tsh', 'metabolicRate'],
    misconceptions: ['M22'],
    options: { show: 'endocrine', hormone: 'none', axis: 'thyroid', focus: 'all' },
    controls: ['bodyHormone'],
    lab: 'thyroidSim',
    hotspots: [
      H('h-th-loop', 'thyroid', 'Thyroxine feedback loop', 'Pituitary → TSH → thyroid → thyroxine; thyroxine inhibits TSH release.', { level: 'higher', spec: ['4.5.3.7'], check: q('Thyroxine levels in the blood fall. What happens next?', ['The pituitary releases more TSH', 'The pituitary releases less TSH', 'The thyroid stops working', 'Adrenaline is released instead'], 0, 'Negative feedback: low thyroxine → more TSH.', 'AO2') }),
      H('h-th-adr', 'adrenal', 'Adrenaline is not a feedback loop', 'Adrenaline is a short-term response to a stimulus; it is then broken down.', { level: 'higher', spec: ['4.5.3.7'], misconceptions: ['M22'] })
    ]
  },
  {
    id: 'c8-water', cp: 'cp8', title: 'Water balance: ADH refresher', env: 'body', view: 'abdomen', scale: 'organism', length: 'full', level: 'higher', sep: true, spec: ['4.5.3.3'],
    text: {
      gcse: 'Higher Tier refresher (full detail in Renal Expedition). Water is lost in exhaled air and sweat (uncontrolled) and in urine (controlled by the kidneys). If the blood is too concentrated, the pituitary gland releases ADH. ADH causes the kidney tubules to reabsorb more water back into the blood, so less, more concentrated urine is produced. This is controlled by negative feedback.',
      ks3: 'When you are short of water, a hormone tells your kidneys to save water, so you make less urine.'
    },
    terms: ['adh'],
    options: { show: 'endocrine', hormone: 'adh' },
    controls: ['bodyHormone'],
    hotspots: [
      H('h-w-adh', 'kidney', 'ADH acts on the kidneys', 'More ADH → more water reabsorbed → less urine.', { level: 'higher', sep: true, spec: ['4.5.3.3'], check: q('A runner has sweated a lot. What happens to ADH release and urine volume?', ['More ADH, less urine', 'Less ADH, more urine', 'More ADH, more urine', 'No change'], 0, 'Concentrated blood → more ADH → more water reabsorbed.', 'AO2') })
    ]
  },

  // ───────────────────────── CHECKPOINT 9 — reproduction
  {
    id: 'c9-puberty', cp: 'cp9', title: 'Puberty and reproductive hormones', env: 'reproduction', view: 'overview', scale: 'organ', length: 'express', level: 'core', spec: ['4.5.3.4'],
    text: {
      gcse: 'During puberty, reproductive hormones cause secondary sex characteristics to develop. Oestrogen is the main female reproductive hormone, produced in the ovaries. At puberty eggs begin to mature and one is released approximately every 28 days (ovulation). Testosterone is the main male reproductive hormone, produced by the testes; it stimulates sperm production. Switch between the female and male systems.',
      ks3: 'At puberty, hormones make the body change. Oestrogen from the ovaries and testosterone from the testes are the main sex hormones.'
    },
    terms: ['oestrogen', 'testosterone', 'ovulation', 'puberty'],
    options: { sex: 'female', day: 8, playing: false, contraception: 'none', section: 'front' },
    controls: ['reproSex', 'reproSection'],
    hotspots: [
      H('h-rp-ovary', 'ovary', 'Ovary', 'Produces eggs and releases oestrogen and progesterone.', { spec: ['4.5.3.4'], check: q('Which hormone is the main female reproductive hormone?', ['Oestrogen', 'Testosterone', 'Insulin', 'Adrenaline'], 0, 'Oestrogen, made in the ovaries.') }),
      H('h-rp-testis', 'testis', 'Testes (male view)', 'Produce sperm and testosterone.', { spec: ['4.5.3.4'] })
    ]
  },
  {
    id: 'c9-cycle', cp: 'cp9', title: 'The menstrual cycle', env: 'reproduction', view: 'uterus', scale: 'organ', length: 'core', level: 'core', spec: ['4.5.3.4'],
    text: {
      gcse: 'Hormones control the menstrual cycle. FSH (from the pituitary gland) causes an egg to mature in the ovary. LH (from the pituitary) stimulates the release of the egg — ovulation, about day 14. Oestrogen and progesterone (from the ovaries) are involved in maintaining the uterus lining. If the egg is not fertilised, progesterone falls and the lining breaks down: menstruation (a period). Play the cycle: the graph, the anatomy and the text all use the same model. Real cycles vary in length (often about 21–35 days) and in the day of ovulation.',
      ks3: 'Each month an egg is released and the lining of the uterus thickens. If the egg is not fertilised, the lining breaks down — this is a period.',
      higher: 'Higher Tier: FSH stimulates the ovaries to produce oestrogen. Rising oestrogen inhibits FSH and stimulates LH release; the LH surge triggers ovulation (this mid-cycle effect of oestrogen on LH is positive feedback — beyond GCSE wording). After ovulation the empty follicle (corpus luteum) produces progesterone, which inhibits both FSH and LH and maintains the lining. When progesterone falls, the lining is lost and FSH can rise again.'
    },
    terms: ['fsh', 'lh', 'progesterone', 'menstruation'],
    misconceptions: ['M26', 'M27'],
    options: { sex: 'female', day: 1, playing: true, speed: 1.5, contraception: 'none', section: 'front' },
    controls: ['reproCycle', 'reproSection'],
    lab: 'cycleSim',
    hotspots: [
      H('h-cy-follicle', 'follicle', 'Follicle: egg maturing', 'FSH stimulates a follicle to develop around an egg. The follicle releases oestrogen.', { spec: ['4.5.3.4'], check: q('Which hormone causes an egg to mature in the ovary?', ['FSH', 'LH', 'Progesterone', 'Testosterone'], 0, 'FSH.') }),
      H('h-cy-lining', 'lining', 'Uterus lining', 'Thickens before ovulation (oestrogen) and is maintained after (progesterone). Lost during menstruation.', { spec: ['4.5.3.4'], check: q('Which hormone maintains the uterus lining after ovulation?', ['Progesterone', 'FSH', 'LH', 'Testosterone'], 0, 'Progesterone.') }),
      H('h-cy-lh', 'oviduct', 'LH and ovulation', 'A surge of LH triggers the release of an egg, which travels along the oviduct.', { spec: ['4.5.3.4'], check: q('Which hormone stimulates the release of an egg?', ['LH', 'FSH', 'Oestrogen', 'Insulin'], 0, 'LH.') }),
      H('h-cy-interact', 'ovary', 'Hormone interactions (HT)', 'Oestrogen inhibits FSH; progesterone inhibits FSH and LH. This stops more eggs maturing during the cycle.', { level: 'higher', spec: ['4.5.3.4'], check: q('Why does progesterone stop another egg maturing in the second half of the cycle?', ['It inhibits FSH release', 'It stimulates LH release', 'It breaks down the lining', 'It destroys the ovary'], 0, 'Progesterone inhibits FSH (and LH).', 'AO2') })
    ]
  },
  {
    id: 'c9-contraception', cp: 'cp9', title: 'The Contraception Laboratory', env: 'contraception', view: 'route', scale: 'organ', length: 'core', level: 'core', spec: ['4.5.3.5'],
    text: {
      gcse: 'Fertility can be controlled by hormonal and non-hormonal methods. Hormonal: oral contraceptives contain hormones that inhibit FSH so no eggs mature; injection, implant or skin patch of slow-release progesterone inhibit the maturation and release of eggs for months or years. Non-hormonal: barrier methods such as condoms and diaphragms prevent sperm reaching an egg; intrauterine devices prevent the implantation of an embryo or release a hormone; spermicidal agents kill or disable sperm; abstaining from intercourse when an egg may be in the oviduct; surgical sterilisation. In the laboratory, choose a method to see where it acts: hormonal methods do not all act in the same way, and barrier methods do not all give the same protection. Hormonal methods give no protection against sexually transmitted infections (STIs); condoms reduce the risk.',
      ks3: 'Contraception prevents pregnancy. Some methods use hormones; others, like condoms, are barriers. Condoms also reduce the risk of sexually transmitted infections; most other methods do not.'
    },
    terms: ['contraception', 'barrier', 'iud', 'sterilisation'],
    misconceptions: ['M28', 'M29', 'M30', 'M31'],
    options: { method: 'combinedPill' },
    controls: ['contraMethod'],
    lab: 'contraceptionCompare',
    hotspots: [
      H('h-ct-pill', 'ovary', 'Hormonal methods', 'The combined pill, patch, implant and injection stop ovulation: no egg matures in the ovary and none is released (the combined pill inhibits FSH). They also thicken cervical mucus and thin the lining. The progestogen-only pill and the hormonal IUS act mainly on the cervical mucus and the lining, and ovulation often continues, so hormonal methods do not all work in the same way.', { spec: ['4.5.3.5'], misconceptions: ['M28'], check: q('How does the combined pill prevent pregnancy?', ['It inhibits FSH so no eggs mature', 'It kills sperm', 'It blocks the oviducts', 'It increases LH'], 0, 'The hormones in it inhibit FSH, so no eggs mature and none are released.') }),
      H('h-ct-barrier', 'cervix', 'Barrier methods', 'An external condom collects the semen, so sperm cannot reach an egg, and it also reduces the risk of STIs. A diaphragm covers the cervix and is used with spermicide, but it does not reliably protect against STIs: barrier methods are not all equivalent.', { spec: ['4.5.3.5'], misconceptions: ['M29'], check: q('Which method also reduces the risk of sexually transmitted infections?', ['Condom', 'Contraceptive pill', 'Implant', 'Intrauterine device'], 0, 'Condoms are a barrier to the fluids that carry STIs; the other methods give no STI protection.', 'AO1') }),
      H('h-ct-iud', 'iud', 'Two kinds of intrauterine device', 'Choose the copper IUD, then the hormonal IUS. The copper IUD has no hormones: copper is toxic to sperm and eggs, so fertilisation is prevented (it may also stop implantation). The IUS releases progestogen, which thickens cervical mucus and thins the lining. Neither blocks the oviducts.', { spec: ['4.5.3.5'], misconceptions: ['M30'], check: q('How does a copper IUD mainly prevent pregnancy?', ['Copper is toxic to sperm and eggs, so fertilisation is prevented', 'It releases oestrogen into the blood', 'It blocks both oviducts', 'It stops the ovaries releasing eggs'], 0, 'Copper ions affect how sperm move and survive; there are no hormones in a copper IUD.', 'AO1') }),
      H('h-ct-ster', 'oviduct', 'Sterilisation', 'Female sterilisation closes both oviducts, so eggs and sperm cannot meet; the ovaries still release eggs and make hormones. A vasectomy cuts each sperm duct: the testes still make sperm (which are reabsorbed) and testosterone. Both are intended to be permanent.', { spec: ['4.5.3.5'], misconceptions: ['M31'], check: q('After a vasectomy, which statement is correct?', ['The testes still make sperm and testosterone', 'The testes stop working', 'No semen is produced', 'Testosterone can no longer be made'], 0, 'Only the sperm ducts are cut; the testes still work, so sperm are made but cannot reach the semen.', 'AO2') })
    ]
  },
  {
    id: 'c9-contra-compare', cp: 'cp9', title: 'Comparing contraceptive methods', env: 'contraception', view: 'uterus', scale: 'organ', length: 'full', level: 'core', spec: ['4.5.3.5'],
    text: {
      gcse: 'Evaluate methods using evidence. Compare how each works, whether it is hormonal, whether it is temporary or permanent, whether it protects against STIs, and how effective it is. Effectiveness depends on how a method is used: "perfect use" figures assume it is always used correctly, while "typical use" includes real-life mistakes such as missed pills or a condom slipping. Methods that need remembering each day or each time have the biggest gap between the two. The figures here are population figures for comparison, not personal advice.',
      ks3: 'Some methods work better than others in real life, because some are easy to forget or to use wrongly. Condoms also reduce the risk of infections.'
    },
    terms: ['contraception', 'iud'],
    misconceptions: ['M29', 'M30'],
    options: { method: 'copperIud' },
    controls: ['contraMethod'],
    lab: 'contraceptionCompare',
    hotspots: [
      H('h-cc-typical', 'cervix', 'Perfect use and typical use', 'The NHS gives the external condom as 98% effective with perfect use but around 82% with typical use, and the pill as over 99% with perfect use but around 91% with typical use. The implant and IUDs are over 99% with both, because there is nothing to remember.', { spec: ['4.5.3.5'], check: q('Why is the implant more effective than the pill with typical use?', ['It does not rely on the user remembering to take it', 'It contains a different hormone that kills sperm', 'It blocks the oviducts', 'It protects against STIs'], 0, 'Typical-use failures mostly come from missed or late pills; an implant works continuously once fitted.', 'AO3') }),
      H('h-cc-sti', 'vagina', 'Contraception and STIs', 'Only condoms (and not having intercourse) reduce the risk of sexually transmitted infections. People sometimes use a condom as well as another method for this reason.', { spec: ['4.5.3.5'], misconceptions: ['M29'] })
    ]
  },
  {
    id: 'c9-ivf', cp: 'cp9', title: 'IVF: treating infertility (HT)', env: 'ivf', view: 'overview', scale: 'cell', length: 'core', level: 'higher', spec: ['4.5.3.6'],
    text: {
      gcse: 'Higher Tier. Hormones are used to treat infertility. A “fertility drug” containing FSH and LH can help a woman whose own FSH level is too low to release eggs. In vitro fertilisation (IVF): the mother is given FSH and LH to stimulate several eggs to mature; the eggs are collected; they are fertilised by sperm from the father in the laboratory; the fertilised eggs develop into embryos; at the stage when they are tiny balls of cells, one or two embryos are inserted into the mother’s uterus. IVF is emotionally and physically stressful, success rates are not high, and it can lead to multiple births, which are a risk to both the babies and the mother.',
      ks3: 'IVF helps people who cannot have a baby naturally. Eggs are fertilised in a laboratory and then placed in the mother’s uterus.'
    },
    terms: ['ivf', 'embryo'],
    misconceptions: [],
    options: { stage: 0 },
    controls: ['ivfStage'],
    lab: 'ivfSequence',
    hotspots: [
      H('h-ivf-hormones', 'hormones', 'FSH and LH given', 'Several eggs mature at once, so more can be collected.', { level: 'higher', spec: ['4.5.3.6'], check: q('Why is the mother given FSH and LH in IVF?', ['To stimulate several eggs to mature', 'To stop the lining building up', 'To kill sperm', 'To prevent ovulation'], 0, 'Several eggs mature.') }),
      H('h-ivf-embryo', 'ball', 'Tiny balls of cells', 'AQA: one or two embryos are inserted into the uterus. In UK clinics a single embryo is now usually transferred, because twins or triplets carry higher risks for mothers and babies. Being inserted is not the same as implanting: many transferred embryos do not implant.', { level: 'higher', spec: ['4.5.3.6'], check: q('Give one disadvantage of IVF.', ['It can lead to multiple births', 'It always works first time', 'It needs no hormones', 'It is quick and cheap'], 0, 'Multiple births are risky; success rates are low; stressful.', 'AO3') })
    ]
  },
  {
    id: 'c9-debrief', cp: 'cp9', title: 'Expedition debrief', env: 'body', view: 'overview', scale: 'organism', length: 'express', level: 'core', spec: [],
    text: {
      gcse: 'You have followed signals from receptors to effectors, across synapses and through reflex arcs, into the brain and eye, and through the blood as hormones. Homeostasis links them all: receptors detect change, coordination centres respond, and effectors restore optimum conditions by negative feedback. Try the body simulator, complete the exam practice and collect your certificate.',
      ks3: 'Nerves and hormones work together to keep your body steady. Try the simulator, then collect your certificate!'
    },
    terms: [],
    options: { show: 'all', signal: true, hormone: 'insulin', axis: 'none' },
    lab: 'simulator',
    hotspots: [
      H('h-sim', 'brain', 'Body simulator', 'Change the environment, eat a meal or exercise, and watch glucose, temperature and hormones respond.', { lab: 'simulator' }),
      H('h-cert', 'heart', 'Certificate', 'Open your field journal to see badges and print your certificate.', { lab: 'journal' })
    ]
  }
];

/** Expedition length membership. */
export const LENGTH_RANK = { express: 0, core: 1, full: 2 };
export function stopsFor({ length = 'core', pathway = 'foundation' } = {}) {
  const rank = LENGTH_RANK[length] ?? 1;
  return STOPS.filter(s => (LENGTH_RANK[s.length] ?? 2) <= rank && levelVisible(s.level, pathway));
}

/** Which classification levels are shown in each pathway. */
export function levelVisible(level, pathway) {
  if (pathway === 'advanced') return true;
  if (level === 'beyond') return false;
  if (level === 'higher') return pathway === 'higher';
  return true; // core + support (support is labelled as context)
}

/** Mission routes (mission links work independently of saved progress). Higher Tier stops are kept in a mission route
 * whatever the pathway, so the mission is complete; they are labelled Higher Tier. */
export const MISSIONS = {
  nervous: ['c1-arrival', 'c1-control', 'c1-cns', 'c1-pathway'],
  neurones: ['c2-chain', 'c2-structure', 'c2-impulse'],
  synapses: ['c3-gap', 'c3-sequence', 'c3-removal'],
  reflexes: ['c4-arc', 'c4-cord', 'c4-muscle', 'c4-brain', 'c4-reaction'],
  brain: ['c5-regions', 'c5-section', 'c5-methods'],
  eye: ['c6-structure', 'c6-light', 'c6-accommodation', 'c6-pupil', 'c6-defects'],
  endocrine: ['c7-glands', 'c7-blood', 'c7-pituitary', 'c7-compare'],
  glucose: ['c8-feedback', 'c8-glucose', 'c8-diabetes'],
  temperature: ['c8-temperature', 'c8-thermo-effectors'],
  feedback: ['c8-feedback', 'c8-glucose', 'c8-temperature', 'c8-thermo-effectors', 'c8-thyroxine', 'c8-water'],
  reproduction: ['c9-puberty', 'c9-cycle', 'c9-contraception', 'c9-contra-compare'],
  contraception: ['c9-contraception', 'c9-contra-compare'],
  fertility: ['c9-cycle', 'c9-contraception', 'c9-ivf']
};
