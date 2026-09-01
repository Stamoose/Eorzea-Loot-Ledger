// Utility helper for FFXIV Job formatting and capitalization

const JOB_CANONICAL_NAMES: Record<string, string> = {
  pld: 'Paladin',
  paladin: 'Paladin',
  war: 'Warrior',
  warrior: 'Warrior',
  drk: 'Dark Knight',
  'dark knight': 'Dark Knight',
  gnb: 'Gunbreaker',
  gunbreaker: 'Gunbreaker',
  whm: 'White Mage',
  'white mage': 'White Mage',
  sch: 'Scholar',
  scholar: 'Scholar',
  ast: 'Astrologian',
  astrologian: 'Astrologian',
  sge: 'Sage',
  sage: 'Sage',
  mnk: 'Monk',
  monk: 'Monk',
  drg: 'Dragoon',
  dragoon: 'Dragoon',
  nin: 'Ninja',
  ninja: 'Ninja',
  sam: 'Samurai',
  samurai: 'Samurai',
  rpr: 'Reaper',
  reaper: 'Reaper',
  vpr: 'Viper',
  viper: 'Viper',
  brd: 'Bard',
  bard: 'Bard',
  mch: 'Machinist',
  machinist: 'Machinist',
  dnc: 'Dancer',
  dancer: 'Dancer',
  blm: 'Black Mage',
  'black mage': 'Black Mage',
  smn: 'Summoner',
  summoner: 'Summoner',
  rdm: 'Red Mage',
  'red mage': 'Red Mage',
  pct: 'Pictomancer',
  pictomancer: 'Pictomancer',
  blu: 'Blue Mage',
  'blue mage': 'Blue Mage',
  crp: 'Carpenter',
  carpenter: 'Carpenter',
  bsm: 'Blacksmith',
  blacksmith: 'Blacksmith',
  arm: 'Armorer',
  armorer: 'Armorer',
  gsm: 'Goldsmith',
  goldsmith: 'Goldsmith',
  ltw: 'Leatherworker',
  leatherworker: 'Leatherworker',
  wvr: 'Weaver',
  weaver: 'Weaver',
  alc: 'Alchemist',
  alchemist: 'Alchemist',
  cul: 'Culinarian',
  culinarian: 'Culinarian',
  min: 'Miner',
  miner: 'Miner',
  btn: 'Botanist',
  botanist: 'Botanist',
  fsh: 'Fisher',
  fisher: 'Fisher',
};

export function formatJobName(jobName?: string | null): string {
  if (!jobName) return 'Paladin';
  const trimmed = jobName.trim();
  const lower = trimmed.toLowerCase();
  
  if (JOB_CANONICAL_NAMES[lower]) {
    return JOB_CANONICAL_NAMES[lower];
  }

  // Generic Title Casing for multi-word or custom job names
  return trimmed
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
