/**
 * Interface strings (EAL-ready). All UI chrome text goes through t().
 * Educational content lives in js/data/*.js in plain, short sentences so it can be
 * translated file-by-file. To add a language, copy the `en` block, translate the
 * values and add ?lang=<code> to the URL.
 */
export const STRINGS = {
  en: {
    appTitle: 'Botanical Expedition',
    appSubtitle: 'The Secret Life of Plants',
    tagline: 'From root tip to leaf — discover how plants transport, photosynthesise, grow and survive.',
    series: 'Biology Expeditions · 7',
    start: 'Begin expedition', resume: 'Continue expedition', reset: 'Reset all progress',
    resetConfirm: 'Delete all saved progress, journal entries and badges on this device?',
    pathway: 'Pathway', length: 'Expedition length', mode: 'Mode',
    pathway_ks3: 'KS3 explorer', pathway_foundation: 'GCSE Foundation', pathway_higher: 'GCSE Higher', pathway_advanced: 'Advanced (beyond GCSE)',
    pathway_ks3_d: 'Simpler language, key ideas only.', pathway_foundation_d: 'All GCSE content for both tiers.', pathway_higher_d: 'Adds Higher Tier only content.', pathway_advanced_d: 'Higher Tier plus enrichment beyond GCSE.',
    length_express: 'Express', length_core: 'Core', length_full: 'Full',
    length_express_d: 'About 30 min · key stops', length_core_d: 'About 75 min · recommended', length_full_d: 'About 2 h · every stop',
    mode_guided: 'Guided', mode_free: 'Free explore',
    mode_guided_d: 'Follow the route stop by stop.', mode_free_d: 'Jump to any stop from the route map.',
    next: 'Next stop', prev: 'Previous stop', map: 'Route map', journal: 'Field journal', tools: 'Tools', settings: 'Settings',
    pause: 'Pause', play: 'Play', readAloud: 'Read aloud', stopReading: 'Stop reading', close: 'Close', help: 'Help',
    hotspots: 'Points of interest', labs: 'Activities', keyTerms: 'Key terms', checkpoint: 'Checkpoint', stop: 'Stop',
    challenge: 'Checkpoint challenge', open: 'Open', inspect: 'Inspect', addJournal: 'Add to journal', added: 'Added to journal',
    check: 'Check answer', correct: 'Correct', incorrect: 'Not quite', tryAgain: 'Try again', showAnswer: 'Show answer',
    scale: 'Scale', legend: 'Particle key', legendNote: 'Coloured particles are symbolic: each represents many molecules and is not to scale.',
    level_core: 'GCSE core', level_higher: 'Higher Tier only', level_support: 'Supporting context', level_beyond: 'Beyond GCSE', sep: 'Separate Biology only',
    noWebGL: '3D graphics are not available on this device or browser. All text, activities, investigations and assessments still work. Try another browser or turn on hardware acceleration to see the 3D environments.',
    loading: 'Loading environment…', skip: 'Skip intro', missionMode: 'Mission',
    simulated: 'Simulated data from a model — not real measurements.',
    settingsReduced: 'Reduce motion', settingsContrast: 'High contrast', settingsLarge: 'Large text', settingsDyslexia: 'Dyslexia-friendly font',
    settingsLow: 'Low graphics mode (reloads)', settingsLabels: 'Show 3D labels', settingsRate: 'Reading speed', settingsSyllables: 'Show syllable breakdowns',
    shortcuts: 'Keyboard shortcuts',
    certificate: 'Certificate', print: 'Print', export: 'Export (text file)', exportJson: 'Export progress (JSON)', importJson: 'Import progress',
    badges: 'Badges', progress: 'Progress', tracker: 'Substance tracker', simulator: 'Living plant simulator',
    curriculum: 'Curriculum filter', allSpec: 'All specification points', glossary: 'Glossary', misconceptions: 'Misconception checker', exam: 'Exam practice', maths: 'Maths skills', practicals: 'Investigations'
  }
};
let lang = 'en';
export function setLang(l) { if (STRINGS[l]) lang = l; document.documentElement.lang = lang; }
export function t(key, vars = {}) {
  let s = (STRINGS[lang] && STRINGS[lang][key]) ?? STRINGS.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll('{' + k + '}', v);
  return s;
}
