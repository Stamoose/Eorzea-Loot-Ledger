// Comprehensive FFXIV Relic Weapon Dictionary and Step Helper
// Supports Zodiac (ARR), Anima (HW), Eureka (SB), Resistance (ShB), Manderville (EW)

export interface RelicWeaponInfo {
  series: 'Zodiac (ARR)' | 'Anima (HW)' | 'Eureka (SB)' | 'Resistance (ShB)' | 'Manderville (EW)' | 'Phantom (DT)';
  step: number;
  totalSteps: number;
  stepName: string;
  isComplete: boolean;
  isReplica?: boolean;
  baseJob: string;
  badgeLabel: string;
  expansion: 'A Realm Reborn' | 'Heavensward' | 'Stormblood' | 'Shadowbringers' | 'Endwalker' | 'Dawntrail';
  patchVersion: string;
  nextStepName?: string;
  nextMaterials?: string;
  nextProjectId?: string;
}

// Resistance Weapons (Shadowbringers Lv. 80 - Bozja / Zadnor)
// Total 6 Steps:
// 1. Base (i485) - 4x Thavnairian Scalepowder
// 2. Augmented (i500) - 20x Tortured/Sorrowful/Harrowing Memories
// 3. Recollection (i500 glowing) - 6x Bitter Memories of the Dying
// 4. Laws' Order (i510) - 15x Loathsome Memories of the Dying
// 5. Augmented Laws' Order (i515) - 15x Timeworn Artifacts
// 6. Blade's (i535 glowing complete) - 30x Haunting/Vexing & 15x Compact Axe/Bleak Springs/etc.

// Base names of all 17 Lv.80 Resistance Weapons (Step 1)
export const RESISTANCE_BASE_WEAPONS: Record<string, { job: string; isShield?: boolean }> = {
  'honorbound': { job: 'Paladin' },
  'tenacity': { job: 'Paladin', isShield: true },
  'skullrender': { job: 'Warrior' },
  'skull render': { job: 'Warrior' },
  'woeborn': { job: 'Dark Knight' },
  'woe born': { job: 'Dark Knight' },
  'crownsblade': { job: 'Gunbreaker' },
  'crowns blade': { job: 'Gunbreaker' },
  "crown's blade": { job: 'Gunbreaker' },
  'crown blade': { job: 'Gunbreaker' },
  'crownsguard': { job: 'Gunbreaker' },
  'crowns guard': { job: 'Gunbreaker' },
  "crown's guard": { job: 'Gunbreaker' },
  'ingrimm': { job: 'White Mage' },
  'akademos': { job: 'Scholar' },
  'solstice': { job: 'Astrologian' },
  'samsara': { job: 'Monk' },
  'dreizack': { job: 'Dragoon' },
  'honeshirazu': { job: 'Ninja' },
  'hoshikiri': { job: 'Samurai' },
  'brilliance': { job: 'Bard' },
  'lawman': { job: 'Machinist' },
  'enchufla': { job: 'Dancer' },
  'soulscourge': { job: 'Black Mage' },
  'soul scourge': { job: 'Black Mage' },
  'espiritus': { job: 'Summoner' },
  'talekeeper': { job: 'Red Mage' },
  'tale keeper': { job: 'Red Mage' },
};

const LAWS_ORDER_JOB_WEAPONS: Record<string, string> = {
  'bastard sword': 'Paladin',
  'kite shield': 'Paladin',
  'labrys': 'Warrior',
  'zweihander': 'Dark Knight',
  'manatrigger': 'Gunbreaker',
  'crownsblade': 'Gunbreaker',
  'cane': 'White Mage',
  'codex': 'Scholar',
  'astrometer': 'Astrologian',
  'knuckles': 'Monk',
  'spear': 'Dragoon',
  'knives': 'Ninja',
  'daggers': 'Ninja',
  'samurai blade': 'Samurai',
  'composite bow': 'Bard',
  'revolver': 'Machinist',
  'chakrams': 'Dancer',
  'rod': 'Black Mage',
  'index': 'Summoner',
  'rapier': 'Red Mage',
};

const RESISTANCE_FINAL_WEAPONS: Record<string, { job: string }> = {
  "blade's honor": { job: 'Paladin' },
  "blade's fortitude": { job: 'Paladin' },
  "blade's valor": { job: 'Warrior' },
  "blade's justice": { job: 'Dark Knight' },
  "blade's resolve": { job: 'Gunbreaker' },
  "blade's mercy": { job: 'White Mage' },
  "blade's wisdom": { job: 'Scholar' },
  "blade's providence": { job: 'Astrologian' },
  "blade's serenity": { job: 'Monk' },
  "blade's glory": { job: 'Dragoon' },
  "blade's subtlety": { job: 'Ninja' },
  "blade's fealty": { job: 'Samurai' },
  "blade's muse": { job: 'Bard' },
  "blade's ingenuity": { job: 'Machinist' },
  "blade's euphoria": { job: 'Dancer' },
  "blade's fury": { job: 'Black Mage' },
  "blade's acumen": { job: 'Summoner' },
  "blade's temperance": { job: 'Red Mage' },
  "blade's malice": { job: 'Black Mage' },
  "blade's epiphany": { job: 'Dancer' },
  "blade's voice": { job: 'Machinist' },
  "blade's breath": { job: 'Samurai' },
  "blade's acuity": { job: 'Red Mage' },
};

export const JOB_NAME_TO_CODE: Record<string, string> = {
  Paladin: 'PLD',
  Warrior: 'WAR',
  'Dark Knight': 'DRK',
  Gunbreaker: 'GNB',
  'White Mage': 'WHM',
  Scholar: 'SCH',
  Astrologian: 'AST',
  Sage: 'SGE',
  Monk: 'MNK',
  Dragoon: 'DRG',
  Ninja: 'NIN',
  Samurai: 'SAM',
  Reaper: 'RPR',
  Viper: 'VPR',
  Bard: 'BRD',
  Machinist: 'MCH',
  Dancer: 'DNC',
  'Black Mage': 'BLM',
  Summoner: 'SMN',
  'Red Mage': 'RDM',
  Pictomancer: 'PCT',
};

const WEAPON_TYPE_TO_JOB: [string, string][] = [
  ['kite shield', 'Paladin'],
  ['shield', 'Paladin'],
  ['bastard sword', 'Paladin'],
  ['broadsword', 'Paladin'],
  ['sword', 'Paladin'],
  ['curtana', 'Paladin'],
  ['almace', 'Paladin'],
  ['aettir', 'Paladin'],
  ['galatyn', 'Paladin'],
  ['battleaxe', 'Warrior'],
  ['labrys', 'Warrior'],
  ['bardiche', 'Warrior'],
  ['axe', 'Warrior'],
  ['bravura', 'Warrior'],
  ['ukonvasara', 'Warrior'],
  ['minos', 'Warrior'],
  ['farsha', 'Warrior'],
  ['greatsword', 'Dark Knight'],
  ['zweihander', 'Dark Knight'],
  ['guillotine', 'Dark Knight'],
  ['nothung', 'Dark Knight'],
  ['cronus', 'Dark Knight'],
  ['caladbolg', 'Dark Knight'],
  ['gunblade', 'Gunbreaker'],
  ['manatrigger', 'Gunbreaker'],
  ['bayonet', 'Gunbreaker'],
  ['white mage', 'White Mage'],
  ['twyrus', 'White Mage'],
  ['thyrus', 'White Mage'],
  ['majestas', 'White Mage'],
  ['sindri', 'White Mage'],
  ['seraph cane', 'White Mage'],
  ['cane', 'White Mage'],
  ['crozier', 'White Mage'],
  ['codex', 'Scholar'],
  ['omnilex', 'Scholar'],
  ['tetrabiblos', 'Scholar'],
  ['anabasis', 'Scholar'],
  ['organum', 'Scholar'],
  ['last resort', 'Scholar'],
  ['grimoire', 'Summoner'],
  ['index', 'Summoner'],
  ['veil of wiyu', 'Summoner'],
  ['draconomicon', 'Summoner'],
  ['mimesis', 'Summoner'],
  ['apocalypse', 'Summoner'],
  ['planisphere', 'Astrologian'],
  ['star globe', 'Astrologian'],
  ['astrometer', 'Astrologian'],
  ['orrery', 'Astrologian'],
  ['torquetum', 'Astrologian'],
  ['deneb', 'Astrologian'],
  ['canopus', 'Astrologian'],
  ['pleiades', 'Astrologian'],
  ['milpreves', 'Sage'],
  ['wings', 'Sage'],
  ['pendulums', 'Sage'],
  ['knuckles', 'Monk'],
  ['fists', 'Monk'],
  ['baghnakhs', 'Monk'],
  ['claws', 'Monk'],
  ['sphairai', 'Monk'],
  ['verethragna', 'Monk'],
  ['nyepels', 'Monk'],
  ['sudarshana', 'Monk'],
  ['kaiser', 'Monk'],
  ['trident', 'Dragoon'],
  ['lance', 'Dragoon'],
  ['spear', 'Dragoon'],
  ['halberd', 'Dragoon'],
  ['gae bolg', 'Dragoon'],
  ['rhongomiant', 'Dragoon'],
  ['areadbhar', 'Dragoon'],
  ['ryunohige', 'Dragoon'],
  ['longinus', 'Dragoon'],
  ['daggers', 'Ninja'],
  ['knives', 'Ninja'],
  ['cleavers', 'Ninja'],
  ['yoshimitsu', 'Ninja'],
  ['kannagi', 'Ninja'],
  ['sandungs', 'Ninja'],
  ['nagi', 'Ninja'],
  ['sasuke', 'Ninja'],
  ['samurai blade', 'Samurai'],
  ['katana', 'Samurai'],
  ['kiku-ichimonji', 'Samurai'],
  ['scythe', 'Reaper'],
  ['war scythe', 'Reaper'],
  ['zaghnal', 'Reaper'],
  ['twinfangs', 'Viper'],
  ['harp bow', 'Bard'],
  ['composite bow', 'Bard'],
  ['greatbow', 'Bard'],
  ['bow', 'Bard'],
  ['artemis', 'Bard'],
  ['gandiva', 'Bard'],
  ['terpander', 'Bard'],
  ['failnaught', 'Bard'],
  ['yoichi', 'Bard'],
  ['revolver', 'Machinist'],
  ['musketoon', 'Machinist'],
  ['arquebus', 'Machinist'],
  ['pistol', 'Machinist'],
  ['handgonne', 'Machinist'],
  ['armageddon', 'Machinist'],
  ['deathlocke', 'Machinist'],
  ['outsider', 'Machinist'],
  ['chakrams', 'Dancer'],
  ['tathlums', 'Dancer'],
  ['glaives', 'Dancer'],
  ['war quoits', 'Dancer'],
  ['black mage', 'Black Mage'],
  ['stardust', 'Black Mage'],
  ['hvergelmir', 'Black Mage'],
  ['kaladanda', 'Black Mage'],
  ['vanargand', 'Black Mage'],
  ['lilith', 'Black Mage'],
  ['rod', 'Black Mage'],
  ['staff', 'Black Mage'],
  ['rapier', 'Red Mage'],
  ['hanger', 'Red Mage'],
  ['degen', 'Red Mage'],
  ['tuck', 'Red Mage'],
  ['murgleis', 'Red Mage'],
  ['round brush', 'Pictomancer'],
  ['flat brush', 'Pictomancer'],
  ['brush', 'Pictomancer'],
  ['tonfa', 'Monk'],
  ['jamadhars', 'Monk'],
  ['war hammer', 'Warrior'],
  ['fork', 'Dragoon'],
  ['longpole', 'Black Mage'],
  ['khukuri', 'Ninja'],
  ['musketoon', 'Machinist'],
  ['star pendant', 'Astrologian'],
  ['terpna', 'Dancer'],
  ['fans', 'Dancer'],
];

function inferJobFromWeaponName(cleanName: string): string {
  for (const [token, job] of WEAPON_TYPE_TO_JOB) {
    if (cleanName.includes(token)) return job;
  }
  return 'Combat Job';
}

export function identifyRelicWeapon(itemName: string): RelicWeaponInfo | null {
  if (!itemName) return null;
  const lower = itemName.toLowerCase().trim();
  const compact = lower.replace(/[^a-z0-9]/g, '');
  const isReplica = lower.startsWith('replica ') || lower.endsWith(' replica');
  const cleanReplica = lower.replace(/^replica\s+/, '').replace(/\s+replica$/, '').trim();

  // Immediately exclude armor, accessories, tools, fragments, field notes, totems, coffers, attire sets, and role-suffixed gear
  if (
    lower.includes(' of fending') ||
    lower.includes(' of maiming') ||
    lower.includes(' of striking') ||
    lower.includes(' of aiming') ||
    lower.includes(' of scouting') ||
    lower.includes(' of healing') ||
    lower.includes(' of casting') ||
    lower.includes(' of slaying') ||
    lower.includes(' of crafting') ||
    lower.includes(' of gathering') ||
    lower.includes('forgotten fragment') ||
    lower.includes('field notes') ||
    lower.includes('coffer') ||
    lower.includes('totem') ||
    lower.includes('barding') ||
    lower.includes('earring') ||
    lower.includes('ear cuffs') ||
    lower.includes('choker') ||
    lower.includes('necklace') ||
    lower.includes('gorget') ||
    lower.includes('bracelet') ||
    lower.includes('bangle') ||
    lower.includes('wristband') ||
    lower.includes('wristlet') ||
    lower.includes('ring') ||
    lower.includes('helm') ||
    lower.includes('cuirass') ||
    lower.includes('mesail') ||
    lower.includes('elmo') ||
    lower.includes('blinder') ||
    lower.includes('visor') ||
    lower.includes('circlet') ||
    lower.includes('cap') ||
    lower.includes('hat') ||
    lower.includes('hood') ||
    lower.includes('mask') ||
    lower.includes('headgear') ||
    lower.includes('headband') ||
    lower.includes('bandana') ||
    lower.includes('tricorne') ||
    lower.includes('goggles') ||
    lower.includes('spectacles') ||
    lower.includes('kabuto') ||
    lower.includes('coat') ||
    lower.includes('jacket') ||
    lower.includes('tabard') ||
    lower.includes('armor') ||
    lower.includes('armour') ||
    lower.includes('corselet') ||
    lower.includes('gambison') ||
    lower.includes('tunic') ||
    lower.includes('robe') ||
    lower.includes('vest') ||
    lower.includes('mail') ||
    lower.includes('coatee') ||
    lower.includes('gloves') ||
    lower.includes('gauntlets') ||
    lower.includes('vambraces') ||
    lower.includes('armguards') ||
    lower.includes('halfgloves') ||
    lower.includes('clawtips') ||
    lower.includes('trousers') ||
    lower.includes('hose') ||
    lower.includes('breeches') ||
    lower.includes('chausses') ||
    lower.includes('gaskins') ||
    lower.includes('sarouel') ||
    lower.includes('brais') ||
    lower.includes('brayettes') ||
    lower.includes('cuisses') ||
    lower.includes('slops') ||
    lower.includes('chaps') ||
    lower.includes('suspenders') ||
    lower.includes('shirt') ||
    lower.includes('beret') ||
    lower.includes('bottoms') ||
    lower.includes('culottes') ||
    lower.includes('waistwrap') ||
    lower.includes('skirt') ||
    lower.includes('boots') ||
    lower.includes('thighboots') ||
    lower.includes('longboots') ||
    lower.includes('sollerets') ||
    lower.includes('sabatons') ||
    lower.includes('greaves') ||
    lower.includes('shoes') ||
    lower.includes('leggings') ||
    lower.includes('crakows') ||
    lower.includes('workboots') ||
    lower.includes('sandals') ||
    lower.includes('attire') ||
    lower.includes('outfit') ||
    lower.includes('lockbox') ||
    lower.includes('potion') ||
    lower.includes('potions') ||
    lower.includes('crystal') ||
    lower.includes('feather') ||
    lower.includes('crystalline scale') ||
    lower.includes('eureka fragment') ||
    lower.includes('logogram') ||
    lower.includes('magicite') ||
    lower.includes("louhi's ice") ||
    lower.includes("penthesilea's flame") ||
    lower.includes('orchestrion') ||
    lower.includes('scroll') ||
    lower.includes('furnishing')
  ) {
    return null;
  }

  // 0. Phantom Weapons (Dawntrail Lv. 100 - Occult Crescent)
  if (cleanReplica.startsWith('phantom ') && cleanReplica.endsWith(' occultum')) {
    return {
      series: 'Phantom (DT)',
      step: 5,
      totalSteps: 5,
      stepName: 'Phantom Occultum (Final Form i795)',
      isComplete: true,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Phantom 5/5 (Complete)',
      expansion: 'Dawntrail',
      patchVersion: '7.55',
    };
  }
  if (cleanReplica.startsWith('phantom ') && cleanReplica.endsWith(' eclipticum')) {
    return {
      series: 'Phantom (DT)',
      step: 4,
      totalSteps: 5,
      stepName: 'Phantom Eclipticum (i790)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Phantom 4/5',
      expansion: 'Dawntrail',
      patchVersion: '7.45',
      nextStepName: 'Phantom Occultum (Final Form i795)',
      nextMaterials: 'Occult Crescent Upgrades (Patch 7.55)',
      nextProjectId: 'dt-phantom-step4-eclipticum',
    };
  }
  if (cleanReplica.startsWith('phantom ') && cleanReplica.endsWith(' obscurum')) {
    return {
      series: 'Phantom (DT)',
      step: 3,
      totalSteps: 5,
      stepName: 'Phantom Obscurum (i775)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Phantom 3/5',
      expansion: 'Dawntrail',
      patchVersion: '7.4',
      nextStepName: 'Phantom Eclipticum (i790)',
      nextMaterials: '3x Ecliptic Arcanite (1,500 Tomestones of Mathematics)',
      nextProjectId: 'dt-phantom-step4-eclipticum',
    };
  }
  if (cleanReplica.startsWith('phantom ') && cleanReplica.endsWith(' umbrae')) {
    return {
      series: 'Phantom (DT)',
      step: 2,
      totalSteps: 5,
      stepName: 'Phantom Umbrae (i760)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Phantom 2/5',
      expansion: 'Dawntrail',
      patchVersion: '7.35',
      nextStepName: 'Phantom Obscurum (i775)',
      nextMaterials: '3x Waning Arcanite (1,500 Tomestones of Mathematics)',
      nextProjectId: 'dt-phantom-step3-obscurum',
    };
  }
  if (cleanReplica.startsWith('phantom ') && cleanReplica.endsWith(' penumbrae')) {
    return {
      series: 'Phantom (DT)',
      step: 1,
      totalSteps: 5,
      stepName: 'Phantom Penumbrae (Base i745)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Phantom 1/5',
      expansion: 'Dawntrail',
      patchVersion: '7.25',
      nextStepName: 'Phantom Umbrae (i760)',
      nextMaterials: '3x Waxing Arcanite (1,500 Tomestones of Mathematics)',
      nextProjectId: 'dt-phantom-step2-umbrae',
    };
  }

  // 1. Resistance Weapons (Lv. 80 Shadowbringers - Bozja)
  // Step 6: Final Blade's weapon (exact match against known 17 jobs' Blade's weapons or Replica)
  if (RESISTANCE_FINAL_WEAPONS[cleanReplica]) {
    const job = RESISTANCE_FINAL_WEAPONS[cleanReplica].job;
    return {
      series: 'Resistance (ShB)',
      step: 6,
      totalSteps: 6,
      stepName: "Blade's Weapon (Final Form i535)",
      isComplete: true,
      isReplica,
      baseJob: job,
      badgeLabel: 'Resistance 6/6 (Complete)',
      expansion: 'Shadowbringers',
      patchVersion: '5.55',
    };
  }

  // Step 5: Augmented Law's Order (must match a Law's Order weapon type)
  if (lower.startsWith("augmented law's order") || lower.startsWith("replica augmented law's order") || lower.startsWith("augmented laws' order")) {
    const matchedJobKey = Object.keys(LAWS_ORDER_JOB_WEAPONS).find((k) => lower.includes(k) || compact.includes(k.replace(/[^a-z0-9]/g, '')));
    if (matchedJobKey) {
      const job = LAWS_ORDER_JOB_WEAPONS[matchedJobKey];
      return {
        series: 'Resistance (ShB)',
        step: 5,
        totalSteps: 6,
        stepName: "Augmented Law's Order (i515)",
        isComplete: false,
        isReplica,
        baseJob: job,
        badgeLabel: 'Resistance 5/6',
        expansion: 'Shadowbringers',
        patchVersion: '5.45',
        nextStepName: "Blade's Final Form (i535)",
        nextMaterials: '15x Raw Emotion (Dalriada / Delubrum Reginae / Lv70 Dungeons)',
        nextProjectId: 'resistance-final-blades-step',
      };
    }
  }

  // Step 4: Law's Order (must match a Law's Order weapon type)
  if (cleanReplica.startsWith("law's order") || cleanReplica.startsWith("laws' order")) {
    const matchedJobKey = Object.keys(LAWS_ORDER_JOB_WEAPONS).find((k) => lower.includes(k) || compact.includes(k.replace(/[^a-z0-9]/g, '')));
    if (matchedJobKey) {
      const job = LAWS_ORDER_JOB_WEAPONS[matchedJobKey];
      return {
        series: 'Resistance (ShB)',
        step: 4,
        totalSteps: 6,
        stepName: "Law's Order (i510)",
        isComplete: false,
        isReplica,
        baseJob: job,
        badgeLabel: 'Resistance 4/6',
        expansion: 'Shadowbringers',
        patchVersion: '5.45',
        nextStepName: "Augmented Law's Order",
        nextMaterials: '15x Timeworn Artifacts (Delubrum Reginae / Palace of the Dead)',
        nextProjectId: 'resistance-timeworn-step',
      };
    }
  }

  // Step 3: Recollection (i500 Glowing) - "<Base Weapon> Recollection"
  if (cleanReplica.endsWith(' recollection')) {
    const baseCandidate = cleanReplica.replace(/\s+recollection$/, '').trim();
    const matchedBase = Object.keys(RESISTANCE_BASE_WEAPONS).find(
      (b) => baseCandidate === b || baseCandidate.replace(/[^a-z0-9]/g, '') === b.replace(/[^a-z0-9]/g, '')
    );
    if (matchedBase) {
      const job = RESISTANCE_BASE_WEAPONS[matchedBase].job;
      return {
        series: 'Resistance (ShB)',
        step: 3,
        totalSteps: 6,
        stepName: 'Recollection (i500 Glowing)',
        isComplete: false,
        isReplica,
        baseJob: job,
        badgeLabel: 'Resistance 3/6',
        expansion: 'Shadowbringers',
        patchVersion: '5.35',
        nextStepName: "Law's Order",
        nextMaterials: '15x Loathsome Memories of the Dying (Castrum Lacus Litore / Crystal Tower)',
        nextProjectId: 'shb-resistance-step4-laws-order',
      };
    }
  }

  // Step 2: Augmented Resistance (i500) - MUST be "Augmented <Resistance Base Weapon>"
  if (cleanReplica.startsWith('augmented ')) {
    const clean = cleanReplica.replace(/^augmented\s+/, '').trim();
    const cleanCompact = clean.replace(/[^a-z0-9]/g, '');
    const matchedBase = Object.keys(RESISTANCE_BASE_WEAPONS).find(
      (b) => clean === b || cleanCompact === b.replace(/[^a-z0-9]/g, '')
    );
    if (matchedBase) {
      const job = RESISTANCE_BASE_WEAPONS[matchedBase].job;
      return {
        series: 'Resistance (ShB)',
        step: 2,
        totalSteps: 6,
        stepName: 'Augmented Resistance (i500)',
        isComplete: false,
        isReplica,
        baseJob: job,
        badgeLabel: 'Resistance 2/6',
        expansion: 'Shadowbringers',
        patchVersion: '5.35',
        nextStepName: 'Recollection Form (i500 Glowing)',
        nextMaterials: '6x Bitter Memories of the Dying (Leveling Roulette / Bozjan Front)',
        nextProjectId: 'shb-resistance-step3-recollection',
      };
    }
  }

  // Step 1: Base Resistance Weapons (i485) - exact match on RESISTANCE_BASE_WEAPONS (or Replica)
  const matchedBaseKey = Object.keys(RESISTANCE_BASE_WEAPONS).find((b) => {
    const bCompact = b.replace(/[^a-z0-9]/g, '');
    const cleanReplicaCompact = cleanReplica.replace(/[^a-z0-9]/g, '');
    return cleanReplica === b || cleanReplicaCompact === bCompact;
  });
  if (matchedBaseKey) {
    const job = RESISTANCE_BASE_WEAPONS[matchedBaseKey].job;
    return {
      series: 'Resistance (ShB)',
      step: 1,
      totalSteps: 6,
      stepName: 'Resistance Weapon (Base i485)',
      isComplete: false,
      isReplica,
      baseJob: job,
      badgeLabel: 'Resistance 1/6 (Base)',
      expansion: 'Shadowbringers',
      patchVersion: '5.25',
      nextStepName: 'Augmented Resistance Weapon',
      nextMaterials: '20x Tortured, 20x Sorrowful, & 20x Harrowing Memories of the Dying',
      nextProjectId: 'shb-resistance-step2-augmented',
    };
  }

  // 2. Manderville Weapons (Endwalker Lv. 90)
  if (cleanReplica.startsWith('mandervillous ')) {
    return {
      series: 'Manderville (EW)',
      step: 4,
      totalSteps: 4,
      stepName: 'Mandervillous (Final Form i665)',
      isComplete: true,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Manderville 4/4 (Complete)',
      expansion: 'Endwalker',
      patchVersion: '6.55',
    };
  }

  if (cleanReplica.startsWith('majestic manderville ')) {
    return {
      series: 'Manderville (EW)',
      step: 3,
      totalSteps: 4,
      stepName: 'Majestic Manderville (i645)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Manderville 3/4',
      expansion: 'Endwalker',
      patchVersion: '6.45',
      nextStepName: 'Mandervillous Final Step',
      nextMaterials: '3x Cosmic Crystallite (1,500 Allagan Tomestones of Poetics)',
      nextProjectId: 'manderville-final-step',
    };
  }

  if (cleanReplica.startsWith('amazing manderville ')) {
    return {
      series: 'Manderville (EW)',
      step: 2,
      totalSteps: 4,
      stepName: 'Amazing Manderville (i630)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Manderville 2/4',
      expansion: 'Endwalker',
      patchVersion: '6.35',
      nextStepName: 'Majestic Manderville',
      nextMaterials: '3x Amplifying Achondrite (1,500 Poetics)',
      nextProjectId: 'ew-manderville-step3-majestic',
    };
  }

  if (cleanReplica.startsWith('manderville ') && !cleanReplica.includes('chocobo') && !cleanReplica.includes('barding') && !cleanReplica.includes('coatee') && !cleanReplica.includes('bottoms')) {
    return {
      series: 'Manderville (EW)',
      step: 1,
      totalSteps: 4,
      stepName: 'Base Manderville (i615)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Manderville 1/4',
      expansion: 'Endwalker',
      patchVersion: '6.25',
      nextStepName: 'Amazing Manderville',
      nextMaterials: '3x Complementary Chondrite (1,500 Poetics)',
      nextProjectId: 'ew-manderville-step2-amazing',
    };
  }

  // 3. Anima Weapons (Heavensward Lv. 60)
  if (cleanReplica.endsWith(' lux')) {
    return {
      series: 'Anima (HW)',
      step: 8,
      totalSteps: 8,
      stepName: 'Anima Lux (Final Form i275)',
      isComplete: true,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Anima 8/8 (Complete)',
      expansion: 'Heavensward',
      patchVersion: '3.55',
    };
  }

  const ANIMA_COMPLETE_WEAPONS: Record<string, string> = {
    aettir: 'Paladin',
    priwen: 'Paladin',
    nyepels: 'Monk',
    minos: 'Warrior',
    areadbhar: 'Dragoon',
    sandungs: 'Ninja',
    cronus: 'Dark Knight',
    terpander: 'Bard',
    deathlocke: 'Machinist',
    sindri: 'White Mage',
    kaladanda: 'Black Mage',
    mimesis: 'Summoner',
    anabasis: 'Scholar',
    canopus: 'Astrologian',
  };
  if (ANIMA_COMPLETE_WEAPONS[cleanReplica]) {
    return {
      series: 'Anima (HW)',
      step: 7,
      totalSteps: 8,
      stepName: 'Complete Anima (i270)',
      isComplete: false,
      isReplica,
      baseJob: ANIMA_COMPLETE_WEAPONS[cleanReplica],
      badgeLabel: 'Anima 7/8',
      expansion: 'Heavensward',
      patchVersion: '3.5',
      nextStepName: 'Anima Lux (Final Form i275)',
      nextMaterials: '1x Archaic Enchanted Ink & Primal Victory Light',
      nextProjectId: 'hw-anima-lux-final-step',
    };
  }

  const ANIMA_RECONDITIONED_WEAPONS: Record<string, string> = {
    'sword of the twin thegns': 'Paladin',
    'shield of the twin thegns': 'Paladin',
    "sultan's fists": 'Monk',
    'axe of the blood emperor': 'Warrior',
    'trident of the overlord': 'Dragoon',
    'bow of the autarch': 'Bard',
    'spurs of the thorn prince': 'Ninja',
    'guillotine of the tyrant': 'Dark Knight',
    'flame of the dynast': 'Machinist',
    'cane of the white tsar': 'White Mage',
    'rod of the black khan': 'Black Mage',
    'book of the mad queen': 'Summoner',
    'word of the magnate': 'Scholar',
    'sphere of the last heir': 'Astrologian',
  };
  if (cleanReplica.includes('sharpened ')) {
    const cleanSharpened = cleanReplica.replace(/^sharpened\s+/, '').trim();
    return {
      series: 'Anima (HW)',
      step: 6,
      totalSteps: 8,
      stepName: 'Sharpened Anima (i260)',
      isComplete: false,
      isReplica,
      baseJob: ANIMA_RECONDITIONED_WEAPONS[cleanSharpened] || inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Anima 6/8',
      expansion: 'Heavensward',
      patchVersion: '3.45',
      nextStepName: 'Complete Anima Weapon (i270)',
      nextMaterials: '15x Pneumite & Aetheric Density Light',
      nextProjectId: 'hw-anima-lux-final-step',
    };
  }

  if (ANIMA_RECONDITIONED_WEAPONS[cleanReplica] || cleanReplica.includes('reconditioned ')) {
    return {
      series: 'Anima (HW)',
      step: 5,
      totalSteps: 8,
      stepName: 'Reconditioned Anima (i240)',
      isComplete: false,
      isReplica,
      baseJob: ANIMA_RECONDITIONED_WEAPONS[cleanReplica] || inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Anima 5/8',
      expansion: 'Heavensward',
      patchVersion: '3.3',
      nextStepName: 'Sharpened Anima (i260)',
      nextMaterials: '50x Singing Clusters',
      nextProjectId: 'hw-anima-lux-final-step',
    };
  }

  if (cleanReplica.includes('hyperconductive ')) {
    return {
      series: 'Anima (HW)',
      step: 4,
      totalSteps: 8,
      stepName: 'Hyperconductive Anima (i230)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Anima 4/8',
      expansion: 'Heavensward',
      patchVersion: '3.25',
      nextStepName: 'Reconditioned Anima (i240)',
      nextMaterials: '60–80x Crystal Sand & 60–80x Umbrite',
      nextProjectId: 'hw-anima-step5-reconditioned',
    };
  }

  const ANIMA_I210_WEAPONS: Record<string, string> = {
    almace: 'Paladin',
    ancile: 'Paladin',
    verethragna: 'Monk',
    ukonvasara: 'Warrior',
    rhongomiant: 'Dragoon',
    kannagi: 'Ninja',
    nothung: 'Dark Knight',
    gandiva: 'Bard',
    armageddon: 'Machinist',
    majestas: 'White Mage',
    hvergelmir: 'Black Mage',
    draconomicon: 'Summoner',
    tetrabiblos: 'Scholar',
    deneb: 'Astrologian',
  };
  if (ANIMA_I210_WEAPONS[cleanReplica]) {
    return {
      series: 'Anima (HW)',
      step: 3,
      totalSteps: 8,
      stepName: 'Anima Weapon (i210)',
      isComplete: false,
      isReplica,
      baseJob: ANIMA_I210_WEAPONS[cleanReplica],
      badgeLabel: 'Anima 3/8',
      expansion: 'Heavensward',
      patchVersion: '3.15',
      nextStepName: 'Hyperconductive Anima (i230)',
      nextMaterials: '5x Aether Oil',
      nextProjectId: 'hw-anima-step4-hyperconductive',
    };
  }

  if (cleanReplica.endsWith(' awoken')) {
    return {
      series: 'Anima (HW)',
      step: 2,
      totalSteps: 8,
      stepName: 'Awoken Anima (i200)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Anima 2/8',
      expansion: 'Heavensward',
      patchVersion: '3.15',
      nextStepName: 'Anima Weapon (i210)',
      nextMaterials: '10x Unidentifiable Bone, Shell, Ore, & Seeds',
      nextProjectId: 'hw-anima-step3-anima',
    };
  }

  if (cleanReplica.startsWith('animated ')) {
    return {
      series: 'Anima (HW)',
      step: 1,
      totalSteps: 8,
      stepName: 'Animated Anima (Base i170)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Anima 1/8',
      expansion: 'Heavensward',
      patchVersion: '3.15',
      nextStepName: 'Awoken Anima (i200)',
      nextMaterials: 'Clear Heavensward/ARR Dungeons (Snowcloak → Vault)',
      nextProjectId: 'hw-anima-step1-animated',
    };
  }

  // 4. Eureka Weapons (Stormblood Lv. 70) - Strict weapon dictionary (never match Anemos glamour/lockboxes/potions/crystals)
  const EUREKA_BASE_WEAPONS: Record<string, string> = {
    'galatyn': 'Paladin',
    'evalach': 'Paladin',
    'sudarshana chakra': 'Monk',
    'farsha': 'Warrior',
    'ryunohige': 'Dragoon',
    'failnaught': 'Bard',
    'nagi': 'Ninja',
    'caladbolg': 'Dark Knight',
    'outsider': 'Machinist',
    'seraph cane': 'White Mage',
    'vanargand': 'Black Mage',
    'organum': 'Scholar',
    'lemegeton': 'Summoner',
    'pleiades': 'Astrologian',
    'kiku-ichimonji': 'Samurai',
    'murgleis': 'Red Mage',
  };

  const EUREKA_STAGE_WEAPON_TYPES: Record<string, string> = {
    'sword': 'Paladin',
    'shield': 'Paladin',
    'knuckles': 'Monk',
    'battleaxe': 'Warrior',
    'lance': 'Dragoon',
    'harp bow': 'Bard',
    'knives': 'Ninja',
    'guillotine': 'Dark Knight',
    'handgonne': 'Machinist',
    'cane': 'White Mage',
    'rod': 'Black Mage',
    'codex': 'Scholar',
    'grimoire': 'Summoner',
    'astrometer': 'Astrologian',
    'katana': 'Samurai',
    'tuck': 'Red Mage',
  };

  const EUREKA_FINAL_WEAPONS: Record<string, string> = {
    'antea': 'Paladin',
    'bellerophon': 'Paladin',
    'dumuzis': 'Monk',
    'dumuzi': 'Monk',
    'shamash': 'Warrior',
    'daboya': 'Dragoon',
    'circinae': 'Bard',
    'kasasagi': 'Ninja',
    'xiphias': 'Dark Knight',
    'xiphos': 'Dark Knight',
    'mollfrith': 'Machinist',
    'rose couverte': 'White Mage',
    'paikea': 'Black Mage',
    'jebat': 'Scholar',
    'tuah': 'Summoner',
    'albireo': 'Astrologian',
    'torigashira': 'Samurai',
    'brunello': 'Red Mage',
  };

  // Step 6: Physeos Final Form (<Final> Physeos)
  for (const [finalName, job] of Object.entries(EUREKA_FINAL_WEAPONS)) {
    if (
      cleanReplica === `${finalName} physeos` ||
      cleanReplica === `physeos ${finalName}`
    ) {
      return {
        series: 'Eureka (SB)',
        step: 6,
        totalSteps: 6,
        stepName: 'Eureka Physeos (Final Form i405 + Eureka Effect)',
        isComplete: true,
        isReplica,
        baseJob: job,
        badgeLabel: 'Eureka 6/6 (Complete)',
        expansion: 'Stormblood',
        patchVersion: '4.55',
      };
    }
  }
  for (const [baseName, job] of Object.entries(EUREKA_BASE_WEAPONS)) {
    if (
      cleanReplica === `${baseName} physeos` ||
      cleanReplica === `physeos ${baseName}`
    ) {
      return {
        series: 'Eureka (SB)',
        step: 6,
        totalSteps: 6,
        stepName: 'Eureka Physeos (Final Form i405 + Eureka Effect)',
        isComplete: true,
        isReplica,
        baseJob: job,
        badgeLabel: 'Eureka 6/6 (Complete)',
        expansion: 'Stormblood',
        patchVersion: '4.55',
      };
    }
  }

  // Step 5: Hydatos / Complete Eureka (i390–i405)
  for (const [finalName, job] of Object.entries(EUREKA_FINAL_WEAPONS)) {
    if (cleanReplica === finalName || cleanReplica === `${finalName} eureka`) {
      return {
        series: 'Eureka (SB)',
        step: 5,
        totalSteps: 6,
        stepName: 'Eureka Hydatos (i400–i405)',
        isComplete: false,
        isReplica,
        baseJob: job,
        badgeLabel: 'Eureka 5/6',
        expansion: 'Stormblood',
        patchVersion: '4.55',
        nextStepName: 'Physeos Final Form',
        nextMaterials: '100x Eureka Fragments (Baldesion Arsenal)',
        nextProjectId: 'sb-eureka-hydatos-physeos',
      };
    }
  }
  for (const [weaponType, job] of Object.entries(EUREKA_STAGE_WEAPON_TYPES)) {
    if (
      cleanReplica === `hydatos ${weaponType}` ||
      cleanReplica === `hydatos ${weaponType} +1`
    ) {
      return {
        series: 'Eureka (SB)',
        step: 5,
        totalSteps: 6,
        stepName: 'Eureka Hydatos (i390–i395)',
        isComplete: false,
        isReplica,
        baseJob: job,
        badgeLabel: 'Eureka 5/6',
        expansion: 'Stormblood',
        patchVersion: '4.55',
        nextStepName: 'Physeos Final Form',
        nextMaterials: '350x Hydatos Crystals, 5x Crystalline Scales & 100x Eureka Fragments',
        nextProjectId: 'sb-eureka-hydatos-physeos',
      };
    }
  }

  // Step 4: Pyros Weapon (i385)
  for (const [weaponType, job] of Object.entries(EUREKA_STAGE_WEAPON_TYPES)) {
    if (cleanReplica === `pyros ${weaponType}`) {
      return {
        series: 'Eureka (SB)',
        step: 4,
        totalSteps: 6,
        stepName: 'Eureka Pyros (i385)',
        isComplete: false,
        isReplica,
        baseJob: job,
        badgeLabel: 'Eureka 4/6',
        expansion: 'Stormblood',
        patchVersion: '4.45',
        nextStepName: 'Eureka Hydatos (i405)',
        nextMaterials: '350x Hydatos Crystals & 5x Crystalline Scales',
        nextProjectId: 'sb-eureka-hydatos-physeos',
      };
    }
  }

  // Step 3: Pagos & Elemental Weapon (i360–i380)
  for (const [weaponType, job] of Object.entries(EUREKA_STAGE_WEAPON_TYPES)) {
    if (
      cleanReplica === `elemental ${weaponType}` ||
      cleanReplica === `elemental ${weaponType} +1` ||
      cleanReplica === `elemental ${weaponType} +2`
    ) {
      return {
        series: 'Eureka (SB)',
        step: 3,
        totalSteps: 6,
        stepName: 'Elemental / Pagos Weapon (i370)',
        isComplete: false,
        isReplica,
        baseJob: job,
        badgeLabel: 'Eureka 3/6',
        expansion: 'Stormblood',
        patchVersion: '4.36',
        nextStepName: 'Eureka Pyros (i385)',
        nextMaterials: "650x Pyros Crystals & 5x Penthesilea's Flames",
        nextProjectId: 'sb-eureka-pyros-relic',
      };
    }
  }
  for (const [baseName, job] of Object.entries(EUREKA_BASE_WEAPONS)) {
    if (
      cleanReplica === `${baseName} pagos` ||
      cleanReplica === `${baseName} pagos +1`
    ) {
      return {
        series: 'Eureka (SB)',
        step: 3,
        totalSteps: 6,
        stepName: 'Elemental / Pagos Weapon (i360–i370)',
        isComplete: false,
        isReplica,
        baseJob: job,
        badgeLabel: 'Eureka 3/6',
        expansion: 'Stormblood',
        patchVersion: '4.36',
        nextStepName: 'Eureka Pyros (i385)',
        nextMaterials: "500x Pagos Crystals, 31x Frosted Protean Crystals & 5x Louhi's Ice → Pyros",
        nextProjectId: 'sb-eureka-pagos',
      };
    }
  }

  // Step 2: Eureka Anemos (<base> +1 / +2 / Anemos, i335–i355)
  for (const [baseName, job] of Object.entries(EUREKA_BASE_WEAPONS)) {
    if (
      cleanReplica === `${baseName} +1` ||
      cleanReplica === `${baseName} +2` ||
      cleanReplica === `${baseName} anemos`
    ) {
      return {
        series: 'Eureka (SB)',
        step: 2,
        totalSteps: 6,
        stepName: 'Eureka Anemos (i355)',
        isComplete: false,
        isReplica,
        baseJob: job,
        badgeLabel: 'Eureka 2/6',
        expansion: 'Stormblood',
        patchVersion: '4.25',
        nextStepName: 'Elemental Weapon (Pagos)',
        nextMaterials: "31x Frosted Protean Crystals, 500x Pagos Crystals & 5x Louhi's Ice",
        nextProjectId: 'sb-eureka-pagos',
      };
    }
  }

  // Step 1: Eureka Antiquated starter weapons (i290) - All 15 combat jobs (exclude Antiquated AF3 armor)
  if (cleanReplica.startsWith('antiquated ')) {
    const starterBase = cleanReplica.slice('antiquated '.length).trim();
    const starterJob = EUREKA_BASE_WEAPONS[starterBase];
    if (starterJob) {
      return {
        series: 'Eureka (SB)',
        step: 1,
        totalSteps: 6,
        stepName: 'Antiquated Weapon (Base i290)',
        isComplete: false,
        isReplica,
        baseJob: starterJob,
        badgeLabel: 'Eureka 1/6 (Base)',
        expansion: 'Stormblood',
        patchVersion: '4.25',
        nextStepName: 'Eureka Anemos (i355)',
        nextMaterials: "Protean/Anemos Crystals & 3x Pazuzu's Feathers",
        nextProjectId: 'sb-eureka-anemos',
      };
    }
  }

  // 5. Zodiac Weapons (ARR Lv. 50 - "A Relic Reborn")
  // Step 8: Final Zeta Form (i135)
  if (cleanReplica.endsWith(' zeta')) {
    return {
      series: 'Zodiac (ARR)',
      step: 8,
      totalSteps: 8,
      stepName: 'Zodiac Zeta (Final Form i135)',
      isComplete: true,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Zodiac 8/8 (Complete)',
      expansion: 'A Realm Reborn',
      patchVersion: '2.51',
    };
  }

  // Step 7: Zodiac Braves (i125) - Excalibur, Aegis Shield, Ragnarok, Longinus, Yoichi Bow, etc.
  const ZODIAC_BRAVES_WEAPONS: Record<string, string> = {
    'excalibur': 'Paladin',
    'aegis shield': 'Paladin',
    'kaiser knuckles': 'Monk',
    'ragnarok': 'Warrior',
    'longinus': 'Dragoon',
    'yoichi bow': 'Bard',
    'sasuke\'s blades': 'Ninja',
    'lilith rod': 'Black Mage',
    'apocalypse': 'Summoner',
    'last resort': 'Scholar',
    'nirvana': 'White Mage',
  };
  if (ZODIAC_BRAVES_WEAPONS[cleanReplica]) {
    return {
      series: 'Zodiac (ARR)',
      step: 7,
      totalSteps: 8,
      stepName: 'Zodiac Braves Weapon (i125)',
      isComplete: false,
      isReplica,
      baseJob: ZODIAC_BRAVES_WEAPONS[cleanReplica],
      badgeLabel: 'Zodiac 7/8',
      expansion: 'A Realm Reborn',
      patchVersion: '2.45',
      nextStepName: 'Zodiac Zeta (i135)',
      nextMaterials: '12x Mahatma soul resonances (50 Poetics each at Remon)',
      nextProjectId: 'arr-zodiac-zeta-step',
    };
  }

  // Step 6: Relic Nexus (i115)
  if (cleanReplica.endsWith(' nexus')) {
    return {
      series: 'Zodiac (ARR)',
      step: 6,
      totalSteps: 8,
      stepName: 'Relic Nexus (i115)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Zodiac 6/8',
      expansion: 'A Realm Reborn',
      patchVersion: '2.38',
      nextStepName: 'Zodiac Braves Form (i125)',
      nextMaterials: '4x Bombard Core, 4x Sacred Spring Water & Zodiac Dungeon drops',
      nextProjectId: 'arr-zodiac-zeta-step',
    };
  }

  // Step 5: Relic Novus (i110)
  if (cleanReplica.endsWith(' novus')) {
    return {
      series: 'Zodiac (ARR)',
      step: 5,
      totalSteps: 8,
      stepName: 'Relic Novus (i110)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Zodiac 5/8',
      expansion: 'A Realm Reborn',
      patchVersion: '2.28',
      nextStepName: 'Relic Nexus (i115)',
      nextMaterials: '2,000 Soulglazed Light Points',
      nextProjectId: 'arr-zodiac-zeta-step',
    };
  }

  // Step 4: Relic Animus (i100)
  if (cleanReplica.endsWith(' animus')) {
    return {
      series: 'Zodiac (ARR)',
      step: 4,
      totalSteps: 8,
      stepName: 'Relic Animus (i100)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Zodiac 4/8',
      expansion: 'A Realm Reborn',
      patchVersion: '2.25',
      nextStepName: 'Relic Novus (i110)',
      nextMaterials: '75x Alexandrite & 3x Superior Enchanted Ink',
      nextProjectId: 'arr-zodiac-step5-novus',
    };
  }

  // Step 3: Relic Atma (i90)
  if (cleanReplica.endsWith(' atma')) {
    return {
      series: 'Zodiac (ARR)',
      step: 3,
      totalSteps: 8,
      stepName: 'Relic Atma (i90)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Zodiac 3/8',
      expansion: 'A Realm Reborn',
      patchVersion: '2.2',
      nextStepName: 'Relic Animus (i100)',
      nextMaterials: '9x Trials of the Braves Books (100 Poetics each at G\'jusana)',
      nextProjectId: 'arr-zodiac-step5-novus',
    };
  }

  // Step 2: Relic Zenith (i90 glowing)
  if (cleanReplica.endsWith(' zenith')) {
    return {
      series: 'Zodiac (ARR)',
      step: 2,
      totalSteps: 8,
      stepName: 'Relic Zenith (i90)',
      isComplete: false,
      isReplica,
      baseJob: inferJobFromWeaponName(cleanReplica),
      badgeLabel: 'Zodiac 2/8',
      expansion: 'A Realm Reborn',
      patchVersion: '2.1',
      nextStepName: 'Relic Atma (i90)',
      nextMaterials: '12x Atma crystals from ARR FATEs',
      nextProjectId: 'arr-zodiac-step3-atma',
    };
  }

  // Step 1: Base Relic Weapon (i80) & Unfinished Relic Starter Weapons
  const ZODIAC_BASE_WEAPONS: Record<string, string> = {
    'curtana': 'Paladin',
    'holy shield': 'Paladin',
    'sphairai': 'Monk',
    'bravura': 'Warrior',
    'gae bolg': 'Dragoon',
    'artemis bow': 'Bard',
    'yoshimitsu': 'Ninja',
    'stardust rod': 'Black Mage',
    'the veil of wiyu': 'Summoner',
    'omnilex': 'Scholar',
    'thyrus': 'White Mage',
  };

  if (lower.startsWith('unfinished ')) {
    const baseName = lower.replace(/^unfinished\s+/, '').trim();
    const job = ZODIAC_BASE_WEAPONS[baseName] || 'Combat Job';
    return {
      series: 'Zodiac (ARR)',
      step: 1,
      totalSteps: 8,
      stepName: 'Unfinished Relic (Starter Quest)',
      isComplete: false,
      isReplica,
      baseJob: job,
      badgeLabel: 'Zodiac 1/8 (Starter)',
      expansion: 'A Realm Reborn',
      patchVersion: '2.0',
      nextStepName: 'Completed Base Relic (i80) → Zenith (i90)',
      nextMaterials: 'Defeat Chimera & Hydra, then 3x Thavnairian Mist',
      nextProjectId: 'arr-zodiac-step2-zenith',
    };
  }

  if (ZODIAC_BASE_WEAPONS[cleanReplica]) {
    return {
      series: 'Zodiac (ARR)',
      step: 1,
      totalSteps: 8,
      stepName: 'Base Relic Weapon (i80)',
      isComplete: false,
      isReplica,
      baseJob: ZODIAC_BASE_WEAPONS[cleanReplica],
      badgeLabel: 'Zodiac 1/8 (Base)',
      expansion: 'A Realm Reborn',
      patchVersion: '2.0',
      nextStepName: 'Relic Zenith (i90)',
      nextMaterials: '3x Thavnairian Mist (Rowena / Gerolt furnace)',
      nextProjectId: 'arr-zodiac-step2-zenith',
    };
  }

  return null;
}

// ============================================================================
// Crafter & Gatherer (DoH/DoL) Relic Tool Detection
// Skysteel (ShB), Splendorous (EW), Cosmic & Stellar (DT)
// ============================================================================

export interface RelicToolInfo {
  seriesId: 'dt-cosmic' | 'ew-splendorous' | 'shb-skysteel';
  seriesTitle: string;
  seriesShort: string;
  step: number;
  totalSteps: number;
  stepName: string;
  isComplete: boolean;
  isReplica?: boolean;
  jobCode: string;
  jobName: string;
  badgeLabel: string;
  expansion: 'Shadowbringers' | 'Endwalker' | 'Dawntrail';
  patchVersion: string;
  nextStepName?: string;
  nextMaterials?: string;
}

const DOH_DOL_TOOL_DEFINITIONS: {
  code: string;
  name: string;
  keywords: string[];
}[] = [
  { code: 'CRP', name: 'Carpenter', keywords: ['Saw'] },
  { code: 'BSM', name: 'Blacksmith', keywords: ['Cross-pein Hammer'] },
  { code: 'ARM', name: 'Armorer', keywords: ['Raising Hammer'] },
  { code: 'GSM', name: 'Goldsmith', keywords: ['Mallet', 'Lapidary Hammer'] },
  { code: 'LTW', name: 'Leatherworker', keywords: ['Round Knife', 'Knife'] },
  { code: 'WVR', name: 'Weaver', keywords: ['Needle'] },
  { code: 'ALC', name: 'Alchemist', keywords: ['Alembic'] },
  { code: 'CUL', name: 'Culinarian', keywords: ['Frypan', 'Skillet'] },
  { code: 'MIN', name: 'Miner', keywords: ['Pickaxe'] },
  { code: 'BTN', name: 'Botanist', keywords: ['Hatchet'] },
  { code: 'FSH', name: 'Fisher', keywords: ['Fishing Rod'] },
];

function matchDohDolJobFromToolName(cleanName: string): { code: string; name: string } | null {
  for (const job of DOH_DOL_TOOL_DEFINITIONS) {
    for (const kw of job.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(cleanName)) {
        return { code: job.code, name: job.name };
      }
    }
  }
  return null;
}

export function identifyRelicTool(itemName: string): RelicToolInfo | null {
  if (!itemName) return null;
  const normalized = itemName
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .trim();
  if (!normalized) return null;

  // Exclude coffers, components, materials, consumables, furnishings, scrolls
  if (
    /\b(coffer|component|crate|crystal|scale|potion|potions|tincture|draught|cordial|manual|prism|materia|demimateria|orchestrion|scroll|furnishing|furniture)\b/i.test(
      normalized
    )
  ) {
    return null;
  }

  const lower = normalized.toLowerCase();
  const isReplica = lower.startsWith('replica ') || lower.endsWith(' replica');
  const cleanReplica = normalized
    .replace(/^replica\s+/i, '')
    .replace(/\s+replica$/i, '')
    .trim();

  const job = matchDohDolJobFromToolName(cleanReplica);
  if (!job) return null;

  // 1. Cosmic & Stellar Tools (Dawntrail, 5 steps)
  if (/^Stellar /i.test(cleanReplica)) {
    const isFinal = /\bv1\.[1-4]\b/i.test(cleanReplica);
    if (isFinal) {
      return {
        seriesId: 'dt-cosmic',
        seriesTitle: 'Cosmic & Stellar Tools',
        seriesShort: 'Cosmic',
        step: 5,
        totalSteps: 5,
        stepName: 'Stellar Tool v1.1 / v1.2 (Final i750+)',
        isComplete: true,
        isReplica,
        jobCode: job.code,
        jobName: job.name,
        badgeLabel: 'Cosmic 5/5 (Complete)',
        expansion: 'Dawntrail',
        patchVersion: '7.41',
      };
    }
    return {
      seriesId: 'dt-cosmic',
      seriesTitle: 'Cosmic & Stellar Tools',
      seriesShort: 'Cosmic',
      step: 4,
      totalSteps: 5,
      stepName: 'Stellar Tool (i740)',
      isComplete: false,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Cosmic 4/5',
      expansion: 'Dawntrail',
      patchVersion: '7.31',
      nextStepName: 'Stellar Tool v1.1 / v1.2 (Final i750+)',
      nextMaterials: 'Cosmic Exploration Stellar Missions (7.41 Research Data)',
    };
  }

  if (/^Cosmic /i.test(cleanReplica)) {
    if (/Prototype v0\.[5-8]\b/i.test(cleanReplica)) {
      return {
        seriesId: 'dt-cosmic',
        seriesTitle: 'Cosmic & Stellar Tools',
        seriesShort: 'Cosmic',
        step: 2,
        totalSteps: 5,
        stepName: 'Cosmic Prototype v0.5–v0.8 (i290–i690)',
        isComplete: false,
        isReplica,
        jobCode: job.code,
        jobName: job.name,
        badgeLabel: 'Cosmic 2/5',
        expansion: 'Dawntrail',
        patchVersion: '7.21',
        nextStepName: 'Cosmic Tool (i730)',
        nextMaterials: 'Complete Sinus Ardorum Cosmic Research Data milestones',
      };
    }
    if (/Prototype v0\.[1-4]\b/i.test(cleanReplica)) {
      return {
        seriesId: 'dt-cosmic',
        seriesTitle: 'Cosmic & Stellar Tools',
        seriesShort: 'Cosmic',
        step: 1,
        totalSteps: 5,
        stepName: 'Cosmic Prototype v0.1–v0.4 (Base)',
        isComplete: false,
        isReplica,
        jobCode: job.code,
        jobName: job.name,
        badgeLabel: 'Cosmic 1/5',
        expansion: 'Dawntrail',
        patchVersion: '7.21',
        nextStepName: 'Cosmic Prototype v0.5–v0.8',
        nextMaterials: 'Cosmic Research Data I–IV (Sinus Ardorum Missions)',
      };
    }
    return {
      seriesId: 'dt-cosmic',
      seriesTitle: 'Cosmic & Stellar Tools',
      seriesShort: 'Cosmic',
      step: 3,
      totalSteps: 5,
      stepName: 'Cosmic Tool (i720–i740)',
      isComplete: false,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Cosmic 3/5',
      expansion: 'Dawntrail',
      patchVersion: '7.21',
      nextStepName: 'Stellar Tool (i740)',
      nextMaterials: 'Unlock Phaenna & gather Stellar Research Data',
    };
  }

  // 2. Splendorous Tools (Endwalker, 6 steps) — longest/most-specific prefixes first
  if (/^Lodestar /i.test(cleanReplica)) {
    return {
      seriesId: 'ew-splendorous',
      seriesTitle: 'Splendorous Tools',
      seriesShort: 'Splendorous',
      step: 6,
      totalSteps: 6,
      stepName: 'Lodestar Tool (Final i640)',
      isComplete: true,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Splendorous 6/6 (Complete)',
      expansion: 'Endwalker',
      patchVersion: '6.51',
    };
  }
  if (/^(Brilliant|Vrandtic Visionary's) /i.test(cleanReplica)) {
    return {
      seriesId: 'ew-splendorous',
      seriesTitle: 'Splendorous Tools',
      seriesShort: 'Splendorous',
      step: 5,
      totalSteps: 6,
      stepName: /^Vrandtic Visionary's /i.test(cleanReplica)
        ? "Vrandtic Visionary's Tool (i640)"
        : 'Brilliant Tool (i630)',
      isComplete: false,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Splendorous 5/6',
      expansion: 'Endwalker',
      patchVersion: '6.45',
      nextStepName: 'Lodestar Tool (Final i640)',
      nextMaterials: '90x Vrandtic / Lodestar Components via Quinnana collectables',
    };
  }
  if (/^Chora-Zoi's Crystalline /i.test(cleanReplica)) {
    return {
      seriesId: 'ew-splendorous',
      seriesTitle: 'Splendorous Tools',
      seriesShort: 'Splendorous',
      step: 4,
      totalSteps: 6,
      stepName: "Chora-Zoi's Crystalline Tool (i620)",
      isComplete: false,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Splendorous 4/6',
      expansion: 'Endwalker',
      patchVersion: '6.45',
      nextStepName: 'Brilliant Tool (i630)',
      nextMaterials: '60x Brilliant Components via Quinnana collectables',
    };
  }
  if (/^Crystalline /i.test(cleanReplica)) {
    return {
      seriesId: 'ew-splendorous',
      seriesTitle: 'Splendorous Tools',
      seriesShort: 'Splendorous',
      step: 3,
      totalSteps: 6,
      stepName: 'Crystalline Tool (i620)',
      isComplete: false,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Splendorous 3/6',
      expansion: 'Endwalker',
      patchVersion: '6.35',
      nextStepName: "Chora-Zoi's Crystalline Tool (i620)",
      nextMaterials: '60x Customized Components via Quinnana collectables',
    };
  }
  if (/^Augmented Splendorous /i.test(cleanReplica)) {
    return {
      seriesId: 'ew-splendorous',
      seriesTitle: 'Splendorous Tools',
      seriesShort: 'Splendorous',
      step: 2,
      totalSteps: 6,
      stepName: 'Augmented Splendorous Tool (i590)',
      isComplete: false,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Splendorous 2/6',
      expansion: 'Endwalker',
      patchVersion: '6.35',
      nextStepName: 'Crystalline Tool (i620)',
      nextMaterials: '30x Adaptive Components via Quinnana collectables',
    };
  }
  if (/^Splendorous /i.test(cleanReplica)) {
    return {
      seriesId: 'ew-splendorous',
      seriesTitle: 'Splendorous Tools',
      seriesShort: 'Splendorous',
      step: 1,
      totalSteps: 6,
      stepName: 'Splendorous Tool (Base i590)',
      isComplete: false,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Splendorous 1/6',
      expansion: 'Endwalker',
      patchVersion: '6.35',
      nextStepName: 'Augmented Splendorous Tool (i590)',
      nextMaterials: '30x Splendorous Components via Quinnana collectables',
    };
  }

  // 3. Skysteel Tools (Shadowbringers, 5 steps)
  if (/^Skybuilders' /i.test(cleanReplica)) {
    return {
      seriesId: 'shb-skysteel',
      seriesTitle: 'Skysteel Tools',
      seriesShort: 'Skysteel',
      step: 5,
      totalSteps: 5,
      stepName: "Skybuilders' Tool (Final i510)",
      isComplete: true,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Skysteel 5/5 (Complete)',
      expansion: 'Shadowbringers',
      patchVersion: '5.45',
    };
  }
  if (/^(Augmented Dragonsung|Skysung) /i.test(cleanReplica)) {
    return {
      seriesId: 'shb-skysteel',
      seriesTitle: 'Skysteel Tools',
      seriesShort: 'Skysteel',
      step: 4,
      totalSteps: 5,
      stepName: /^Skysung /i.test(cleanReplica)
        ? 'Skysung Tool (i500)'
        : 'Augmented Dragonsung Tool (i500)',
      isComplete: false,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Skysteel 4/5',
      expansion: 'Shadowbringers',
      patchVersion: '5.35',
      nextStepName: "Skybuilders' Tool (Final i510)",
      nextMaterials: '25x Oddly Specific Final Turn-Ins at Denys (Foundation)',
    };
  }
  if (/^Dragonsung /i.test(cleanReplica)) {
    return {
      seriesId: 'shb-skysteel',
      seriesTitle: 'Skysteel Tools',
      seriesShort: 'Skysteel',
      step: 3,
      totalSteps: 5,
      stepName: 'Dragonsung Tool (i485)',
      isComplete: false,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Skysteel 3/5',
      expansion: 'Shadowbringers',
      patchVersion: '5.25',
      nextStepName: 'Augmented Dragonsung Tool (i500)',
      nextMaterials: '21x Oddly Specific Expert Turn-Ins at Denys (Foundation)',
    };
  }
  if (/^Skysteel .+ \+1$/i.test(cleanReplica)) {
    return {
      seriesId: 'shb-skysteel',
      seriesTitle: 'Skysteel Tools',
      seriesShort: 'Skysteel',
      step: 2,
      totalSteps: 5,
      stepName: 'Skysteel Tool +1 (i475)',
      isComplete: false,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Skysteel 2/5',
      expansion: 'Shadowbringers',
      patchVersion: '5.25',
      nextStepName: 'Dragonsung Tool (i485)',
      nextMaterials: '30x Oddly Specific Dragonsung Materials at Denys (Foundation)',
    };
  }
  if (/^Skysteel /i.test(cleanReplica)) {
    return {
      seriesId: 'shb-skysteel',
      seriesTitle: 'Skysteel Tools',
      seriesShort: 'Skysteel',
      step: 1,
      totalSteps: 5,
      stepName: 'Skysteel Tool (Base i455)',
      isComplete: false,
      isReplica,
      jobCode: job.code,
      jobName: job.name,
      badgeLabel: 'Skysteel 1/5',
      expansion: 'Shadowbringers',
      patchVersion: '5.25',
      nextStepName: 'Skysteel Tool +1 (i475)',
      nextMaterials: '20x Oddly Specific Skysteel Materials at Denys (Foundation)',
    };
  }

  return null;
}

export { lookupRelicChainStage } from './relicChainData';
export type { RelicChainLookupResult, RelicChainStage } from './relicChainData';



