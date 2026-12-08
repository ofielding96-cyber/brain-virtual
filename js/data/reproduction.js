/** Contraception methods and IVF stages (AQA 8461 4.5.3.5, 4.5.3.6). Pure data shared by scenes and labs. */
export const CONTRACEPTION = {
  none: { name: 'No contraception', hormonal: false, sti: false, how: '' },
  pill: { name: 'Oral contraceptive pill (combined)', hormonal: true, sti: false, how: 'Contains oestrogen and progesterone: inhibits FSH production so no eggs mature.' },
  progesterone: { name: 'Progesterone-only methods (injection, patch)', hormonal: true, sti: false, how: 'Slow release of progesterone: inhibits the maturation and release of eggs (for months or years); thickens cervical mucus.' },
  implant: { name: 'Implant (under the skin of the arm)', hormonal: true, sti: false, how: 'Slowly releases progesterone for months or years: inhibits the maturation and release of eggs.' },
  condom: { name: 'Condom (barrier)', hormonal: false, sti: true, how: 'Barrier: prevents sperm reaching an egg. Condoms also protect against sexually transmitted infections (STIs).' },
  femaleCondom: { name: 'Female condom (barrier)', hormonal: false, sti: true, how: 'Barrier inside the vagina: prevents sperm reaching an egg; also protects against STIs.' },
  diaphragm: { name: 'Diaphragm (barrier)', hormonal: false, sti: false, how: 'A dome over the cervix: stops sperm entering the uterus. Usually used with spermicide.' },
  iud: { name: 'Intrauterine device (IUD)', hormonal: false, sti: false, how: 'Placed in the uterus: prevents an embryo implanting (some IUDs also release hormones).' },
  spermicide: { name: 'Spermicidal agent', hormonal: false, sti: false, how: 'Kills or disables sperm. Not very effective on its own.' },
  sterilisation: { name: 'Surgical sterilisation', hormonal: false, sti: false, how: 'Oviducts (female) or sperm ducts (male) are cut or tied: eggs or sperm cannot pass. Usually permanent.' },
  abstinence: { name: 'Abstaining from intercourse', hormonal: false, sti: true, how: 'No intercourse at all prevents both pregnancy and STIs. (Avoiding intercourse only when an egg may be in the oviduct — fertility awareness — is less reliable and gives no STI protection.)' }
};

export const IVF_STAGES = [
  { id: 'hormones', name: 'Hormones', text: 'The mother is given FSH and LH to stimulate the maturation of several eggs.' },
  { id: 'collect', name: 'Egg collection', text: 'The eggs are collected from the mother.' },
  { id: 'fertilise', name: 'Fertilisation', text: 'The eggs are fertilised by sperm from the father in the laboratory.' },
  { id: 'embryo', name: 'Embryos develop', text: 'The fertilised eggs develop into embryos (their cells divide).' },
  { id: 'transfer', name: 'Transfer', text: 'At the stage when they are tiny balls of cells, one or two embryos are inserted into the mother’s uterus (womb).' }
];
