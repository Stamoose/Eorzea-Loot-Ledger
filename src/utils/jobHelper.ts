// Utility helper for FFXIV Job formatting, role resolution, and stat categorization

export type JobRole =
  | 'tank'
  | 'healer'
  | 'melee'
  | 'phys_ranged'
  | 'magic_ranged'
  | 'crafter'
  | 'gatherer';

export type JobStatCategory =
  | 'tank'
  | 'healer'
  | 'caster'
  | 'phys_ranged'
  | 'melee_dex'
  | 'melee_str'
  | 'crafter'
  | 'gatherer';

export interface JobProfile {
  name: string;
  abbr: string;
  role: JobRole;
  statCategory: JobStatCategory;
}

const JOB_PROFILES: Record<string, JobProfile> = {
  // Tanks
  pld: { name: 'Paladin', abbr: 'PLD', role: 'tank', statCategory: 'tank' },
  paladin: { name: 'Paladin', abbr: 'PLD', role: 'tank', statCategory: 'tank' },
  gla: { name: 'Gladiator', abbr: 'GLA', role: 'tank', statCategory: 'tank' },
  gladiator: { name: 'Gladiator', abbr: 'GLA', role: 'tank', statCategory: 'tank' },
  war: { name: 'Warrior', abbr: 'WAR', role: 'tank', statCategory: 'tank' },
  warrior: { name: 'Warrior', abbr: 'WAR', role: 'tank', statCategory: 'tank' },
  mrd: { name: 'Marauder', abbr: 'MRD', role: 'tank', statCategory: 'tank' },
  marauder: { name: 'Marauder', abbr: 'MRD', role: 'tank', statCategory: 'tank' },
  drk: { name: 'Dark Knight', abbr: 'DRK', role: 'tank', statCategory: 'tank' },
  'dark knight': { name: 'Dark Knight', abbr: 'DRK', role: 'tank', statCategory: 'tank' },
  gnb: { name: 'Gunbreaker', abbr: 'GNB', role: 'tank', statCategory: 'tank' },
  gunbreaker: { name: 'Gunbreaker', abbr: 'GNB', role: 'tank', statCategory: 'tank' },

  // Healers
  whm: { name: 'White Mage', abbr: 'WHM', role: 'healer', statCategory: 'healer' },
  'white mage': { name: 'White Mage', abbr: 'WHM', role: 'healer', statCategory: 'healer' },
  cnj: { name: 'Conjurer', abbr: 'CNJ', role: 'healer', statCategory: 'healer' },
  conjurer: { name: 'Conjurer', abbr: 'CNJ', role: 'healer', statCategory: 'healer' },
  sch: { name: 'Scholar', abbr: 'SCH', role: 'healer', statCategory: 'healer' },
  scholar: { name: 'Scholar', abbr: 'SCH', role: 'healer', statCategory: 'healer' },
  ast: { name: 'Astrologian', abbr: 'AST', role: 'healer', statCategory: 'healer' },
  astrologian: { name: 'Astrologian', abbr: 'AST', role: 'healer', statCategory: 'healer' },
  sge: { name: 'Sage', abbr: 'SGE', role: 'healer', statCategory: 'healer' },
  sage: { name: 'Sage', abbr: 'SGE', role: 'healer', statCategory: 'healer' },

  // Melee DPS (STR)
  mnk: { name: 'Monk', abbr: 'MNK', role: 'melee', statCategory: 'melee_str' },
  monk: { name: 'Monk', abbr: 'MNK', role: 'melee', statCategory: 'melee_str' },
  pgl: { name: 'Pugilist', abbr: 'PGL', role: 'melee', statCategory: 'melee_str' },
  pugilist: { name: 'Pugilist', abbr: 'PGL', role: 'melee', statCategory: 'melee_str' },
  drg: { name: 'Dragoon', abbr: 'DRG', role: 'melee', statCategory: 'melee_str' },
  dragoon: { name: 'Dragoon', abbr: 'DRG', role: 'melee', statCategory: 'melee_str' },
  lnc: { name: 'Lancer', abbr: 'LNC', role: 'melee', statCategory: 'melee_str' },
  lancer: { name: 'Lancer', abbr: 'LNC', role: 'melee', statCategory: 'melee_str' },
  sam: { name: 'Samurai', abbr: 'SAM', role: 'melee', statCategory: 'melee_str' },
  samurai: { name: 'Samurai', abbr: 'SAM', role: 'melee', statCategory: 'melee_str' },
  rpr: { name: 'Reaper', abbr: 'RPR', role: 'melee', statCategory: 'melee_str' },
  reaper: { name: 'Reaper', abbr: 'RPR', role: 'melee', statCategory: 'melee_str' },

  // Melee DPS (DEX)
  nin: { name: 'Ninja', abbr: 'NIN', role: 'melee', statCategory: 'melee_dex' },
  ninja: { name: 'Ninja', abbr: 'NIN', role: 'melee', statCategory: 'melee_dex' },
  rog: { name: 'Rogue', abbr: 'ROG', role: 'melee', statCategory: 'melee_dex' },
  rogue: { name: 'Rogue', abbr: 'ROG', role: 'melee', statCategory: 'melee_dex' },
  vpr: { name: 'Viper', abbr: 'VPR', role: 'melee', statCategory: 'melee_dex' },
  viper: { name: 'Viper', abbr: 'VPR', role: 'melee', statCategory: 'melee_dex' },

  // Physical Ranged DPS (DEX)
  brd: { name: 'Bard', abbr: 'BRD', role: 'phys_ranged', statCategory: 'phys_ranged' },
  bard: { name: 'Bard', abbr: 'BRD', role: 'phys_ranged', statCategory: 'phys_ranged' },
  arc: { name: 'Archer', abbr: 'ARC', role: 'phys_ranged', statCategory: 'phys_ranged' },
  archer: { name: 'Archer', abbr: 'ARC', role: 'phys_ranged', statCategory: 'phys_ranged' },
  mch: { name: 'Machinist', abbr: 'MCH', role: 'phys_ranged', statCategory: 'phys_ranged' },
  machinist: { name: 'Machinist', abbr: 'MCH', role: 'phys_ranged', statCategory: 'phys_ranged' },
  dnc: { name: 'Dancer', abbr: 'DNC', role: 'phys_ranged', statCategory: 'phys_ranged' },
  dancer: { name: 'Dancer', abbr: 'DNC', role: 'phys_ranged', statCategory: 'phys_ranged' },

  // Magical Ranged DPS / Casters (INT)
  blm: { name: 'Black Mage', abbr: 'BLM', role: 'magic_ranged', statCategory: 'caster' },
  'black mage': { name: 'Black Mage', abbr: 'BLM', role: 'magic_ranged', statCategory: 'caster' },
  thm: { name: 'Thaumaturge', abbr: 'THM', role: 'magic_ranged', statCategory: 'caster' },
  thaumaturge: { name: 'Thaumaturge', abbr: 'THM', role: 'magic_ranged', statCategory: 'caster' },
  smn: { name: 'Summoner', abbr: 'SMN', role: 'magic_ranged', statCategory: 'caster' },
  summoner: { name: 'Summoner', abbr: 'SMN', role: 'magic_ranged', statCategory: 'caster' },
  acn: { name: 'Arcanist', abbr: 'ACN', role: 'magic_ranged', statCategory: 'caster' },
  arcanist: { name: 'Arcanist', abbr: 'ACN', role: 'magic_ranged', statCategory: 'caster' },
  rdm: { name: 'Red Mage', abbr: 'RDM', role: 'magic_ranged', statCategory: 'caster' },
  'red mage': { name: 'Red Mage', abbr: 'RDM', role: 'magic_ranged', statCategory: 'caster' },
  pct: { name: 'Pictomancer', abbr: 'PCT', role: 'magic_ranged', statCategory: 'caster' },
  pictomancer: { name: 'Pictomancer', abbr: 'PCT', role: 'magic_ranged', statCategory: 'caster' },
  blu: { name: 'Blue Mage', abbr: 'BLU', role: 'magic_ranged', statCategory: 'caster' },
  'blue mage': { name: 'Blue Mage', abbr: 'BLU', role: 'magic_ranged', statCategory: 'caster' },

  // Crafters (DoH)
  crp: { name: 'Carpenter', abbr: 'CRP', role: 'crafter', statCategory: 'crafter' },
  carpenter: { name: 'Carpenter', abbr: 'CRP', role: 'crafter', statCategory: 'crafter' },
  bsm: { name: 'Blacksmith', abbr: 'BSM', role: 'crafter', statCategory: 'crafter' },
  blacksmith: { name: 'Blacksmith', abbr: 'BSM', role: 'crafter', statCategory: 'crafter' },
  arm: { name: 'Armorer', abbr: 'ARM', role: 'crafter', statCategory: 'crafter' },
  armorer: { name: 'Armorer', abbr: 'ARM', role: 'crafter', statCategory: 'crafter' },
  gsm: { name: 'Goldsmith', abbr: 'GSM', role: 'crafter', statCategory: 'crafter' },
  goldsmith: { name: 'Goldsmith', abbr: 'GSM', role: 'crafter', statCategory: 'crafter' },
  ltw: { name: 'Leatherworker', abbr: 'LTW', role: 'crafter', statCategory: 'crafter' },
  leatherworker: { name: 'Leatherworker', abbr: 'LTW', role: 'crafter', statCategory: 'crafter' },
  wvr: { name: 'Weaver', abbr: 'WVR', role: 'crafter', statCategory: 'crafter' },
  weaver: { name: 'Weaver', abbr: 'WVR', role: 'crafter', statCategory: 'crafter' },
  alc: { name: 'Alchemist', abbr: 'ALC', role: 'crafter', statCategory: 'crafter' },
  alchemist: { name: 'Alchemist', abbr: 'ALC', role: 'crafter', statCategory: 'crafter' },
  cul: { name: 'Culinarian', abbr: 'CUL', role: 'crafter', statCategory: 'crafter' },
  culinarian: { name: 'Culinarian', abbr: 'CUL', role: 'crafter', statCategory: 'crafter' },

  // Gatherers (DoL)
  min: { name: 'Miner', abbr: 'MIN', role: 'gatherer', statCategory: 'gatherer' },
  miner: { name: 'Miner', abbr: 'MIN', role: 'gatherer', statCategory: 'gatherer' },
  btn: { name: 'Botanist', abbr: 'BTN', role: 'gatherer', statCategory: 'gatherer' },
  botanist: { name: 'Botanist', abbr: 'BTN', role: 'gatherer', statCategory: 'gatherer' },
  fsh: { name: 'Fisher', abbr: 'FSH', role: 'gatherer', statCategory: 'gatherer' },
  fisher: { name: 'Fisher', abbr: 'FSH', role: 'gatherer', statCategory: 'gatherer' },
};

function matchJobProfileFromText(text?: string | null): JobProfile | null {
  if (!text) return null;
  const trimmed = text.trim().toLowerCase();
  if (!trimmed) return null;

  if (JOB_PROFILES[trimmed]) {
    return JOB_PROFILES[trimmed];
  }

  // Handle "Class / Job" strings like "Thaumaturge / Black Mage" by checking later segments first
  if (trimmed.includes('/')) {
    const parts = trimmed
      .split('/')
      .map((p) => p.trim())
      .filter(Boolean)
      .reverse();
    for (const part of parts) {
      const matched = matchJobProfileFromText(part);
      if (matched) return matched;
    }
  }

  // Handle Soul Crystal names like "Soul of the Black Mage"
  const soulMatch = trimmed.match(/^soul of (?:the )?(.+)$/i);
  if (soulMatch && soulMatch[1]) {
    const matched = matchJobProfileFromText(soulMatch[1]);
    if (matched) return matched;
  }

  // Fallback substring match for longer canonical job names (avoid 3-letter false positives)
  for (const [key, profile] of Object.entries(JOB_PROFILES)) {
    if (key.length > 3 && trimmed.includes(key)) {
      return profile;
    }
  }

  // Word-boundary match for 3-letter abbreviations
  const tokens = trimmed.split(/[^a-z]+/).filter(Boolean);
  for (const token of tokens) {
    if (JOB_PROFILES[token]) {
      return JOB_PROFILES[token];
    }
  }

  return null;
}

const CRAFTER_TOOL_REGEX =
  /\b(saw|cross-pein hammer|raising hammer|claw hammer|lapidary hammer|chaser hammer|mallet|pliers|file|grinding wheel|round knife|head knife|awl|needle|spinning wheel|alembic|mortar|frypan|skillet|culinary knife)\b/i;

const GATHERER_TOOL_REGEX =
  /\b(pickaxe|dolabra|hatchet|fishing rod|tacklekeep)\b/i;

export function matchToolOrWeaponToJobProfile(mainHandName?: string | null, uiCategory?: string | null): JobProfile | null {
  const combined = `${uiCategory || ''} ${mainHandName || ''}`.trim().toLowerCase();
  if (!combined) return null;

  // Check explicit "'s Arm" or UI category job labels first
  const direct = matchJobProfileFromText(uiCategory);
  if (direct) return direct;

  const mh = (mainHandName || '').trim().toLowerCase();
  if (!mh) return null;

  // Gatherer tools
  if (/\b(fishing rod|tacklekeep)\b/.test(mh)) return JOB_PROFILES.fsh;
  if (/\bhatchet\b/.test(mh)) return JOB_PROFILES.btn;
  if (/\b(pickaxe|dolabra)\b/.test(mh)) return JOB_PROFILES.min;

  // Crafter tools
  if (/\b(frypan|skillet|culinary knife)\b/.test(mh)) return JOB_PROFILES.cul;
  if (/\b(alembic|mortar)\b/.test(mh)) return JOB_PROFILES.alc;
  if (/\b(needle|spinning wheel)\b/.test(mh)) return JOB_PROFILES.wvr;
  if (/\b(round knife|head knife|awl)\b/.test(mh)) return JOB_PROFILES.ltw;
  if (/\b(mallet|pliers|grinding wheel|chaser hammer)\b/.test(mh)) return JOB_PROFILES.gsm;
  if (/\b(raising hammer|claw hammer|lapidary hammer)\b/.test(mh)) return JOB_PROFILES.arm;
  if (/\b(cross-pein hammer|file)\b/.test(mh)) return JOB_PROFILES.bsm;
  if (/\bsaw\b/.test(mh)) return JOB_PROFILES.crp;

  // Specific combat weapon families
  if (/\b(nouliths|milpreves|millepreves|pendulums|wings)\b/.test(mh)) return JOB_PROFILES.sge;
  if (/\b(planisphere|star globe|astrometer|orrery|torquetum)\b/.test(mh)) return JOB_PROFILES.ast;
  if (/\b(codex|book of )\b/.test(mh)) return JOB_PROFILES.sch;
  if (/\b(grimoire|index|picatrix)\b/.test(mh)) return JOB_PROFILES.smn;
  if (/\b(cane|crook|wand)\b/.test(mh)) return JOB_PROFILES.whm;
  if (/\b(brush|round brush|flat brush|filbert brush)\b/.test(mh)) return JOB_PROFILES.pct;
  if (/\b(rapier|foil|epee|smallsword|fencing|hanger|degen|estoc|tuck)\b/.test(mh)) return JOB_PROFILES.rdm;
  if (/\b(longpole|rod|staff|scepter|stave|cudgel)\b/.test(mh)) return JOB_PROFILES.blm;
  if (/\b(gunblade|revolver|manatrigger|bayonet|sawback)\b/.test(mh)) return JOB_PROFILES.gnb;
  if (/\b(greatsword|claymore|zweihander|guillotine)\b/.test(mh)) return JOB_PROFILES.drk;
  if (/\b(greataxe|battleaxe|labrys|bardiche|bhuj|voulge|axe)\b/.test(mh)) return JOB_PROFILES.war;
  if (/\b(knuckles|claws|cesti|baghnakhs|patas|hora|fists|tonfa|sainti|jamadhars)\b/.test(mh)) return JOB_PROFILES.mnk;
  if (/\b(spear|lance|halberd|partizan|partisan|pike|trident|harpoon)\b/.test(mh)) return JOB_PROFILES.drg;
  if (/\b(twinfangs|twinblades)\b/.test(mh)) return JOB_PROFILES.vpr;
  if (/\b(daggers|knives|dirks|kris|stilettos|cleavers|main gauches|cinquedea)\b/.test(mh)) return JOB_PROFILES.nin;
  if (/\b(katana|uchigatana|tachi|odachi|samurai blade|blade of )\b/.test(mh)) return JOB_PROFILES.sam;
  if (/\b(war scythe|scythe|zaghnal)\b/.test(mh)) return JOB_PROFILES.rpr;
  if (/\b(bow|greatbow|longbow|shortbow|composite bow|harp bow)\b/.test(mh)) return JOB_PROFILES.brd;
  if (/\b(pistol|musket|musketoon|culverin|firearm|carbine|handgonne|arquebus|blunderbuss|rimfire)\b/.test(mh)) return JOB_PROFILES.mch;
  if (/\b(chakram|chakrams|war quoits|tathlum|tathlums|glaives|pinwheels)\b/.test(mh)) return JOB_PROFILES.dnc;
  if (/\b(sword|longsword|blade|scimitar|sabre|falchion|spatha|shamshir|macuahuitl|katzbalger|anelace|burtgang)\b/.test(mh)) return JOB_PROFILES.pld;

  return null;
}

export function formatJobName(jobName?: string | null): string {
  if (!jobName) return '';
  const trimmed = jobName.trim();
  if (!trimmed) return '';
  const matched = matchJobProfileFromText(trimmed);
  if (matched) {
    return matched.name;
  }

  // Generic Title Casing for multi-word or custom job names
  return trimmed
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function resolveJobRole(jobName?: string | null, fallbackRole: JobRole = 'melee'): JobRole {
  const matched = matchJobProfileFromText(jobName);
  return matched ? matched.role : fallbackRole;
}

export function resolveJobProfile(options: {
  jobName?: string | null;
  soulCrystalName?: string | null;
  mainHandName?: string | null;
  mainHandClassJobCategory?: string | null;
  fallbackRole?: JobRole;
}): JobProfile {
  const {
    jobName,
    soulCrystalName,
    mainHandName,
    mainHandClassJobCategory,
    fallbackRole = 'melee',
  } = options;

  const fromMainHandCategory = matchJobProfileFromText(mainHandClassJobCategory);
  if (
    fromMainHandCategory &&
    (fromMainHandCategory.role === 'crafter' || fromMainHandCategory.role === 'gatherer')
  ) {
    return fromMainHandCategory;
  }

  const fromSoul = matchJobProfileFromText(soulCrystalName);
  const fromJob = matchJobProfileFromText(jobName);

  // If no Soul Crystal is equipped and a DoH/DoL tool is explicitly equipped in main hand, prioritize tool detection
  if (!soulCrystalName && mainHandName) {
    if (GATHERER_TOOL_REGEX.test(mainHandName)) {
      if (fromJob && fromJob.role === 'gatherer') return fromJob;
      const lowerMH = mainHandName.toLowerCase();
      if (lowerMH.includes('fishing rod') || lowerMH.includes('tacklekeep')) {
        return JOB_PROFILES.fsh;
      }
      if (lowerMH.includes('hatchet')) {
        return JOB_PROFILES.btn;
      }
      return JOB_PROFILES.min;
    }
    if (CRAFTER_TOOL_REGEX.test(mainHandName)) {
      if (fromJob && fromJob.role === 'crafter') return fromJob;
      return JOB_PROFILES.crp;
    }
  }

  if (fromJob) return fromJob;
  if (fromSoul) return fromSoul;

  const cleanFallbackName = formatJobName(jobName);
  const role = fallbackRole;
  const statCategory: JobStatCategory =
    role === 'tank'
      ? 'tank'
      : role === 'healer'
      ? 'healer'
      : role === 'magic_ranged'
      ? 'caster'
      : role === 'phys_ranged'
      ? 'phys_ranged'
      : role === 'crafter'
      ? 'crafter'
      : role === 'gatherer'
      ? 'gatherer'
      : 'melee_str';

  return {
    name: cleanFallbackName,
    abbr: cleanFallbackName.substring(0, 3).toUpperCase(),
    role,
    statCategory,
  };
}

export function resolveRetainerJobProfile(options: {
  jobName?: string | null;
  soulCrystalName?: string | null;
  mainHandName?: string | null;
  mainHandUiCategory?: string | null;
  mainHandClassJobCategory?: string | null;
}): JobProfile | null {
  const {
    jobName,
    soulCrystalName,
    mainHandName,
    mainHandUiCategory,
    mainHandClassJobCategory,
  } = options;

  const fromExplicitJob = matchJobProfileFromText(jobName);
  if (fromExplicitJob) return fromExplicitJob;

  const fromSoul = matchJobProfileFromText(soulCrystalName);
  if (fromSoul) return fromSoul;

  const fromUiCat = matchJobProfileFromText(mainHandUiCategory);
  if (fromUiCat) return fromUiCat;

  const fromJobCat = matchJobProfileFromText(mainHandClassJobCategory);
  if (fromJobCat) return fromJobCat;

  const fromWeaponOrTool = matchToolOrWeaponToJobProfile(mainHandName, mainHandUiCategory);
  if (fromWeaponOrTool) return fromWeaponOrTool;

  return null;
}
