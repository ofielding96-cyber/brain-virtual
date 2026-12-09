/** Contraception methods and IVF stages (AQA 8461 4.5.3.5, 4.5.3.6). Pure data shared by scenes and labs. */
/**
 * Contraceptive methods for the Contraception Laboratory and the cycle scene (AQA 8461 4.5.3.5).
 * effects: ovulation 'stops' | 'sometimes' | 'no' (whether the method's usual action is to stop ovulation),
 *   mucus (thickens cervical mucus), lining (thins the endometrium), barrier (physically stops sperm),
 *   sperm (kills or impairs sperm), blocksDuct (oviducts or sperm ducts interrupted), avoid (no intercourse at some/all times).
 * eff: effectiveness at preventing pregnancy over one year, from the NHS overview "How effective is contraception at
 *   preventing pregnancy?" (nhs.uk). "Perfect use" = always used correctly; "typical use" = how people actually use it,
 *   including mistakes. These are population figures for comparison only, not personal advice: see docs/ATTRIBUTION.md.
 * aqa: the wording the AQA specification uses, where it differs from current clinical detail.
 */
const NHS = 'NHS: How effective is contraception at preventing pregnancy?';
export const CONTRACEPTION = {
  none: { name: 'No contraception', short: 'None', group: 'none', hormonal: false, sti: false, how: '', effects: {} },
  combinedPill: { name: 'Combined oral contraceptive pill', short: 'Combined pill', group: 'hormonal', hormonal: true, hormones: 'oestrogen and progestogen', route: 'Swallowed every day (usually 21 days, then a break): absorbed from the gut into the blood.', permanence: 'Short-acting, reversible', user: 'female', sti: false,
    effects: { ovulation: 'stops', mucus: true, lining: true },
    how: 'Contains oestrogen and progestogen. These inhibit FSH (and LH) release, so no eggs mature and none are released. It also thickens cervical mucus and thins the uterus lining.',
    aqa: 'Oral contraceptives contain hormones that inhibit FSH production so that no eggs mature.',
    pros: ['Does not interrupt sex', 'Periods often lighter and more regular', 'Fertility returns quickly after stopping'], cons: ['Must be taken correctly every day', 'Side effects in some people; not suitable for everyone', 'No protection against STIs'],
    eff: { perfect: 'over 99%', typical: 'around 91%', src: NHS } },
  pop: { name: 'Progestogen-only pill', short: 'Progestogen-only pill', group: 'hormonal', hormonal: true, hormones: 'progestogen only', route: 'Swallowed every day without a break: absorbed from the gut into the blood.', permanence: 'Short-acting, reversible', user: 'female', sti: false,
    effects: { ovulation: 'sometimes', mucus: true, lining: true },
    how: 'Contains progestogen only. It thickens cervical mucus so sperm cannot get through, and thins the lining; some types also usually stop ovulation. It does not work in exactly the same way as the combined pill.',
    pros: ['Can be used by some people who cannot take oestrogen', 'Fertility returns quickly after stopping'], cons: ['Must be taken at about the same time every day', 'Bleeding pattern may become irregular', 'No protection against STIs'],
    eff: { perfect: 'over 99%', typical: 'around 91%', src: NHS } },
  implant: { name: 'Contraceptive implant', short: 'Implant', group: 'hormonal', hormonal: true, hormones: 'progestogen only', route: 'A small flexible rod placed under the skin of the upper arm releases progestogen slowly into the blood for 3 years.', permanence: 'Long-acting, reversible (removed by a trained professional)', user: 'female', sti: false,
    effects: { ovulation: 'stops', mucus: true, lining: true },
    how: 'Slowly releases progestogen into the blood. This mainly stops ovulation (eggs are not released), and also thickens cervical mucus and thins the lining.',
    aqa: 'An implant of slow-release progesterone inhibits the maturation and release of eggs for months or years.',
    pros: ['Works for 3 years without needing to remember anything', 'Fertility returns quickly after removal'], cons: ['Needs a small procedure to fit and remove', 'Bleeding may become irregular', 'No protection against STIs'],
    eff: { perfect: 'over 99%', typical: 'over 99%', src: NHS } },
  injection: { name: 'Contraceptive injection', short: 'Injection', group: 'hormonal', hormonal: true, hormones: 'progestogen only', route: 'Injected into a muscle (buttock or upper arm) or under the skin; the hormone is released slowly into the blood for 8 to 13 weeks.', permanence: 'Long-acting, reversible', user: 'female', sti: false,
    effects: { ovulation: 'stops', mucus: true, lining: true },
    how: 'Slow release of progestogen into the blood. This stops ovulation, and also thickens cervical mucus and thins the lining.',
    aqa: 'An injection of slow-release progesterone inhibits the maturation and release of eggs for months.',
    pros: ['Lasts 8 to 13 weeks', 'Nothing to remember day to day'], cons: ['Must be repeated on time', 'It can take up to a year for fertility to return after stopping', 'No protection against STIs'],
    eff: { perfect: 'over 99%', typical: 'around 94%', src: NHS } },
  patch: { name: 'Contraceptive patch', short: 'Patch', group: 'hormonal', hormonal: true, hormones: 'oestrogen and progestogen', route: 'A sticky patch on the skin; hormones pass through the skin into the blood. A new patch each week for 3 weeks, then a patch-free week.', permanence: 'Short-acting, reversible', user: 'female', sti: false,
    effects: { ovulation: 'stops', mucus: true, lining: true },
    how: 'Releases hormones through the skin into the blood. Like the combined pill, it stops ovulation, thickens cervical mucus and thins the lining.',
    aqa: 'AQA groups the skin patch with slow-release progesterone methods that inhibit the maturation and release of eggs. (The patch used in the UK also contains an oestrogen.)',
    pros: ['Changed once a week rather than daily', 'Still works after vomiting'], cons: ['May be visible and can irritate the skin', 'Must be changed on time', 'No protection against STIs'],
    eff: { perfect: 'over 99%', typical: 'around 91%', src: NHS } },
  condom: { name: 'External (male) condom', short: 'External condom', group: 'barrier', hormonal: false, route: 'Worn over the erect penis during sex; used once.', permanence: 'Used each time, reversible', user: 'male', sti: true,
    effects: { barrier: true },
    how: 'A barrier: semen and sperm are collected in the condom, so sperm cannot reach an egg. Condoms also reduce the risk of sexually transmitted infections (STIs).',
    aqa: 'Barrier methods such as condoms prevent the sperm reaching an egg.',
    pros: ['Reduces the risk of STIs', 'No hormones', 'Easy to get'], cons: ['Must be used correctly every time', 'Can slip or split', 'Typical-use effectiveness is much lower than perfect use'],
    eff: { perfect: '98%', typical: 'around 82%', src: NHS } },
  diaphragm: { name: 'Diaphragm (with spermicide)', short: 'Diaphragm', group: 'barrier', hormonal: false, route: 'A soft silicone dome put into the vagina before sex so that it covers the cervix; used with spermicide and left in for at least 6 hours after sex.', permanence: 'Used each time, reversible', user: 'female', sti: false,
    effects: { barrier: true, sperm: true },
    how: 'A barrier over the cervix stops sperm entering the uterus; the spermicide used with it kills or disables sperm. It does not reliably protect against STIs, so it is not equivalent to a condom.',
    aqa: 'Barrier methods such as diaphragms prevent the sperm reaching an egg.',
    pros: ['No hormones', 'Only needed when having sex'], cons: ['Must be fitted correctly before sex', 'Less effective than many other methods', 'Does not reliably protect against STIs'],
    eff: { perfect: '92 to 96%', typical: '71 to 88%', src: NHS } },
  copperIud: { name: 'Copper intrauterine device (IUD)', short: 'Copper IUD', group: 'intrauterine', hormonal: false, route: 'A small T-shaped plastic and copper device fitted inside the uterus by a trained professional; lasts 5 to 10 years.', permanence: 'Long-acting, reversible', user: 'female', sti: false,
    effects: { sperm: true },
    how: 'Contains no hormones. Copper released into the uterus and oviducts is toxic to sperm and eggs: it stops sperm moving and surviving properly, so fertilisation is prevented. It may also stop a fertilised egg implanting. It does not block the oviducts.',
    aqa: 'Intrauterine devices prevent the implantation of an embryo or release a hormone.',
    pros: ['Works for 5 to 10 years', 'No hormones; fertility returns when removed'], cons: ['Needs fitting by a trained professional', 'Periods may become heavier or more painful', 'No protection against STIs'],
    eff: { perfect: 'over 99%', typical: 'over 99%', src: NHS } },
  ius: { name: 'Hormonal intrauterine system (IUS)', short: 'Hormonal IUS', group: 'intrauterine', hormonal: true, hormones: 'progestogen only (released into the uterus)', route: 'A small T-shaped plastic device fitted inside the uterus; it releases progestogen into the uterus for 3 to 8 years.', permanence: 'Long-acting, reversible', user: 'female', sti: false,
    effects: { ovulation: 'sometimes', mucus: true, lining: true },
    how: 'Releases progestogen mainly into the uterus. This thickens cervical mucus so sperm cannot get through, and thins the lining so an embryo is less likely to implant. Ovulation usually continues, although it stops in some people. It works differently from the copper IUD and does not block the oviducts.',
    aqa: 'Intrauterine devices prevent the implantation of an embryo or release a hormone.',
    pros: ['Works for several years', 'Periods often become lighter', 'Fertility returns when removed'], cons: ['Needs fitting by a trained professional', 'Irregular bleeding at first', 'No protection against STIs'],
    eff: { perfect: 'over 99%', typical: 'over 99%', src: NHS } },
  spermicide: { name: 'Spermicidal agent', short: 'Spermicide', group: 'chemical', hormonal: false, route: 'A gel or cream put into the vagina before sex; usually used with a diaphragm or cap.', permanence: 'Used each time, reversible', user: 'female', sti: false,
    effects: { sperm: true },
    how: 'Kills or disables sperm. On its own it is not reliable, so it is recommended only together with a barrier such as a diaphragm or cap.',
    aqa: 'Spermicidal agents kill or disable sperm.',
    pros: ['No hormones', 'Adds to the effect of a diaphragm or cap'], cons: ['Not reliable on its own', 'Can irritate the skin', 'No protection against STIs'],
    eff: { perfect: null, typical: null, note: 'not reliable on its own (no NHS figure is given for spermicide used alone)', src: NHS } },
  fertilityAwareness: { name: 'Fertility awareness (avoiding intercourse when an egg may be in the oviduct)', short: 'Fertility awareness', group: 'behavioural', hormonal: false, route: 'Daily records of body signs (such as temperature and cervical secretions) and cycle length are used to estimate the fertile days; intercourse is avoided then.', permanence: 'Reversible', user: 'either', sti: false,
    effects: { avoid: 'fertile days' },
    how: 'Intercourse is avoided on the days when an egg may be in the oviduct (and in the days before ovulation, because sperm can survive for several days). Cycles and the timing of ovulation vary, so it needs training and careful daily records.',
    aqa: 'Abstaining from intercourse when an egg may be in the oviduct.',
    pros: ['No hormones or devices', 'Acceptable to people who do not want other methods'], cons: ['Needs training and daily records; mistakes are common', 'Less effective with typical use', 'No protection against STIs'],
    eff: { perfect: 'up to 99%', typical: 'around 76%', src: NHS } },
  abstinence: { name: 'Not having intercourse (abstinence)', short: 'Abstinence', group: 'behavioural', hormonal: false, route: 'No sexual intercourse.', permanence: 'Reversible', user: 'either', sti: true,
    effects: { avoid: 'all days' },
    how: 'With no intercourse, sperm cannot reach an egg. It also prevents STIs that are passed on by intercourse.',
    pros: ['No hormones or devices'], cons: ['Relies on not having intercourse at all'],
    eff: { perfect: '100% if no intercourse', typical: null, src: NHS } },
  vasectomy: { name: 'Vasectomy (male sterilisation)', short: 'Vasectomy', group: 'surgical', hormonal: false, route: 'A minor operation: each sperm duct (vas deferens) is cut and sealed or tied.', permanence: 'Permanent (reversal is not guaranteed)', user: 'male', sti: false,
    effects: { blocksDuct: 'sperm ducts' },
    how: 'Sperm can no longer travel from the testes into the semen. The testes still work: they still make sperm (which are reabsorbed) and testosterone. It is not effective straight away: other contraception is needed until a test shows no sperm in the semen.',
    aqa: 'Surgical methods of male sterilisation, in which the sperm duct is cut and tied.',
    pros: ['Permanent; nothing to remember', 'Hormones and sex drive are not affected'], cons: ['Usually cannot be reversed', 'Not effective immediately', 'No protection against STIs'],
    eff: { perfect: 'over 99%', typical: 'over 99%', note: 'about 1 in 2,000 men become fertile again in their lifetime', src: NHS } },
  femaleSterilisation: { name: 'Female sterilisation', short: 'Female sterilisation', group: 'surgical', hormonal: false, route: 'An operation in which both oviducts are cut, sealed or blocked (for example with clips).', permanence: 'Permanent', user: 'female', sti: false,
    effects: { blocksDuct: 'oviducts' },
    how: 'Eggs cannot travel along the oviducts to meet sperm, and sperm cannot reach the egg. The ovaries still work, so eggs are still released and hormones are still made; periods continue.',
    aqa: 'Surgical methods of female sterilisation, in which the oviducts are cut and tied.',
    pros: ['Permanent; nothing to remember', 'Does not affect hormone levels'], cons: ['Usually cannot be reversed', 'Needs an operation', 'No protection against STIs'],
    eff: { perfect: 'over 99%', typical: 'over 99%', note: 'about 1 in 200 women become pregnant in their lifetime after sterilisation', src: NHS } }
};
/** Method groups in the order the laboratory lists them. */
export const METHOD_GROUPS = [
  ['hormonal', 'Hormonal methods', ['combinedPill', 'pop', 'implant', 'injection', 'patch']],
  ['barrier', 'Barrier methods', ['condom', 'diaphragm']],
  ['intrauterine', 'Intrauterine devices', ['copperIud', 'ius']],
  ['chemical', 'Spermicide', ['spermicide']],
  ['behavioural', 'Avoiding intercourse', ['fertilityAwareness', 'abstinence']],
  ['surgical', 'Surgical sterilisation', ['vasectomy', 'femaleSterilisation']]
];

/** Camera view of the Contraception Laboratory that shows each method best. */
export const METHOD_VIEW = { none: 'female', combinedPill: 'route', pop: 'route', implant: 'site', injection: 'site', patch: 'site', condom: 'male', diaphragm: 'cervix',
  copperIud: 'uterus', ius: 'uterus', spermicide: 'cervix', fertilityAwareness: 'female', abstinence: 'female', vasectomy: 'male', femaleSterilisation: 'female' };

/** Effectiveness wording for one method (NHS figures; perfect versus typical use). */
export function effText(c) {
  const e = c.eff || {}; if (!e.perfect && !e.note) return 'not applicable';
  const parts = []; if (e.perfect) parts.push(`perfect use ${e.perfect}`); if (e.typical) parts.push(`typical use ${e.typical}`); if (e.note) parts.push(e.note);
  return parts.join('; ');
}

export const IVF_STAGES = [
  { id: 'hormones', name: 'Hormones', text: 'The mother is given FSH and LH to stimulate the maturation of several eggs.' },
  { id: 'collect', name: 'Egg collection', text: 'The eggs are collected from the mother.' },
  { id: 'fertilise', name: 'Fertilisation', text: 'The eggs are fertilised by sperm from the father in the laboratory.' },
  { id: 'embryo', name: 'Embryos develop', text: 'The fertilised eggs develop into embryos (their cells divide).' },
  { id: 'transfer', name: 'Transfer', text: 'At the stage when they are tiny balls of cells, one or two embryos are inserted into the mother’s uterus (womb). Today a single embryo is usually transferred, to avoid the risks of multiple births. Transfer is not implantation: a pregnancy begins only if the embryo then implants in the uterus lining.' }
];
