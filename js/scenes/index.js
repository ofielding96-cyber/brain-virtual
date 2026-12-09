/** Environment registry: id → lazily loaded builder, HUD title, biological scale and scale bar. */
export const ENVIRONMENTS = {
  synapse: { module: './synapse.js', fn: 'buildSynapse', title: 'A synapse (cut-away): presynaptic terminal, cleft and postsynaptic neurone', scale: 'molecule', scaleBar: '0.5 µm', scaleUnits: 5 },
  reflex: { module: './reflex.js', fn: 'buildReflex', title: 'The withdrawal reflex: receptor → sensory → relay → motor neurone → effector', scale: 'organ', scaleBar: '5 cm (arm)', scaleUnits: 2 },
  eye: { module: './eye.js', fn: 'buildEye', title: 'The eye: structures, focusing and the pupil reflex', scale: 'organ', scaleBar: '10 mm', scaleUnits: 10 },
  brain: { module: './brain.js', fn: 'buildBrain', title: 'The brain: cerebral cortex, cerebellum and brain stem (medulla)', scale: 'organ', scaleBar: '5 cm', scaleUnits: 5 },
  body: { module: './body.js', fn: 'buildBody', title: 'The body\'s communication network: nervous and endocrine systems', scale: 'organism', scaleBar: '50 cm', scaleUnits: 5 },
  neurones: { module: './neurones.js', fn: 'buildNeurones', title: 'Sensory, relay and motor neurones in series', scale: 'cell', scaleBar: '50 µm (width; lengths not to scale)', scaleUnits: 5 },
  skin: { module: './skin.js', fn: 'buildSkin', title: 'Skin: thermoregulation in action', scale: 'tissue', scaleBar: '0.2 mm', scaleUnits: 2 },
  glucose: { module: './glucose.js', fn: 'buildGlucose', title: 'Controlling blood glucose', scale: 'organ', scaleBar: 'not to scale', scaleUnits: 0 },
  reproduction: { module: './reproduction.js', fn: 'buildReproduction', title: 'Reproductive systems and the menstrual cycle', scale: 'organ', scaleBar: '1 cm', scaleUnits: 1 },
  contraception: { module: './contraception.js', fn: 'buildContraception', title: 'Contraception Laboratory: how each method works', scale: 'organ', scaleBar: '1 cm (sperm and eggs enlarged)', scaleUnits: 1 },
  ivf: { module: './ivf.js', fn: 'buildIVF', title: 'IVF: treating infertility (HT)', scale: 'cell', scaleBar: 'not to scale', scaleUnits: 0 },
  reaction: { module: './reaction.js', fn: 'buildReaction', title: 'Required practical: the ruler-drop reaction test', scale: 'organism', scaleBar: '10 cm', scaleUnits: 10 },
  bloodstream: { module: './bloodstream.js', fn: 'buildBloodstream', title: 'Hormones in the blood: target cells', scale: 'cell', scaleBar: '10 µm', scaleUnits: 1 },
};
export async function loadEnvironment(id) {
  const e = ENVIRONMENTS[id]; if (!e) throw new Error('Unknown environment ' + id);
  const mod = await import(e.module); return mod[e.fn];
}
