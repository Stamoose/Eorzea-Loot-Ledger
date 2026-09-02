// Comprehensive FFXIV Relic Weapon Dictionary and Step Helper
// Supports Zodiac (ARR), Anima (HW), Eureka (SB), Resistance (ShB), Manderville (EW)

export interface RelicWeaponInfo {
  series: 'Zodiac (ARR)' | 'Anima (HW)' | 'Eureka (SB)' | 'Resistance (ShB)' | 'Manderville (EW)';
  step: number;
  totalSteps: number;
  stepName: string;
  isComplete: boolean;
  baseJob: string;
  badgeLabel: string;
  nextStepName?: string;
  nextMaterials?: string;
}

// Resistance Weapons (Shadowbringers Lv. 80 - Bozja / Zadnor)
// Total 6 Steps:
// 1. Base (i485) - 4x Thavnairian Scalepowder
// 2. Augmented (i500) - 20x Tortured/Sorrowful/Harrowing Memories
// 3. Recollection (i500 glowing) - 6x Bitter Memories of the Dying
// 4. Laws' Order (i510) - 15x Loathsome Memories of the Dying
// 5. Augmented Laws' Order (i515) - 15x Timeworn Artifacts
// 6. Blade's (i535 glowing complete) - 30x Haunting/Vexing & 15x Compact Axe/Bleak Springs/etc.
const RESISTANCE_FINAL_WEAPONS: Record<string, { job: string }> = {
  "blade's honor": { job: 'Paladin' },
  "blade's fortitude": { job: 'Paladin' },
  "blade's justice": { job: 'Warrior' },
  "blade's resolve": { job: 'Dark Knight' },
  "blade's ingenuity": { job: 'Gunbreaker' },
  "blade's temperance": { job: 'White Mage' },
  "blade's wisdom": { job: 'Scholar' },
  "blade's serenity": { job: 'Astrologian' },
  "blade's mercy": { job: 'Monk' },
  "blade's fealty": { job: 'Dragoon' },
  "blade's subtlety": { job: 'Ninja' },
  "blade's breath": { job: 'Samurai' },
  "blade's finesse": { job: 'Reaper' },
  "blade's muse": { job: 'Bard' },
  "blade's voice": { job: 'Machinist' },
  "blade's epiphany": { job: 'Dancer' },
  "blade's malice": { job: 'Black Mage' },
  "blade's fury": { job: 'Summoner' },
  "blade's acuity": { job: 'Red Mage' },
};

// Manderville Weapons (Endwalker Lv. 90)
// Total 4 Steps: Manderville (i615) -> Amazing Manderville (i630) -> Majestic Manderville (i645) -> Mandervillous (i665)
const MANDERVILLE_WEAPONS = [
  'manderville',
  'amazing manderville',
  'majestic manderville',
  'mandervillous',
];

// Anima Weapons (Heavensward Lv. 60)
// Total 8 Steps: Animated -> Awoken -> Anima (i210) -> Hyperconductive -> Reconditioned -> Sharpened -> Complete Anima -> Lux
const ANIMA_KEYWORDS = [
  'animated',
  'awoken',
  'hyperconductive',
  'reconditioned',
  'sharpened',
  'lux',
];

// Eureka Weapons (Stormblood Lv. 70)
// Total 6 Steps: Antiquated -> Anemos -> Elemental -> Pyros -> Hydatos -> Physeos
const EUREKA_KEYWORDS = [
  'anemos',
  'elemental',
  'pyros',
  'hydatos',
  'physeos',
];

// Zodiac Weapons (ARR Lv. 50)
// Zenith -> Atma -> Animus -> Novus -> Nexus -> Zodiac -> Zeta
const ZODIAC_KEYWORDS = [
  'zenith',
  'atma',
  'animus',
  'novus',
  'nexus',
  'zeta',
  'curtana',
  'holy shield',
  'excalibur',
  'aegis shield',
  'stardust rod',
  'artemis bow',
  'thyrus',
  'bravura',
  'sphairai',
  'gae bolg',
  'yoshimitsu',
  'omnicodex',
  'veil of wiyu',
];

export function identifyRelicWeapon(itemName: string): RelicWeaponInfo | null {
  if (!itemName) return null;
  const lower = itemName.toLowerCase().trim();

  // 1. Resistance Weapons
  if (RESISTANCE_FINAL_WEAPONS[lower] || lower.startsWith("blade's ")) {
    const job = RESISTANCE_FINAL_WEAPONS[lower]?.job || 'Combat Job';
    return {
      series: 'Resistance (ShB)',
      step: 6,
      totalSteps: 6,
      stepName: "Blade's Weapon (Final Form)",
      isComplete: true,
      baseJob: job,
      badgeLabel: 'Resistance 6/6 (Complete)',
    };
  }

  if (lower.startsWith("augmented laws' order") || lower.includes("augmented laws' order")) {
    return {
      series: 'Resistance (ShB)',
      step: 5,
      totalSteps: 6,
      stepName: "Augmented Laws' Order (i515)",
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Resistance 5/6',
      nextStepName: "Blade's Final Form (i535)",
      nextMaterials: '15x Compact Axe / Bleak Springs / etc. & 30x Haunting/Vexing Memories',
    };
  }

  if (lower.startsWith("laws' order") || lower.includes("laws' order")) {
    return {
      series: 'Resistance (ShB)',
      step: 4,
      totalSteps: 6,
      stepName: "Laws' Order (i510)",
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Resistance 4/6',
      nextStepName: "Augmented Laws' Order",
      nextMaterials: '15x Timeworn Artifacts (Delubrum Reginae / Palace of the Dead)',
    };
  }

  if (lower.includes('recollection')) {
    return {
      series: 'Resistance (ShB)',
      step: 3,
      totalSteps: 6,
      stepName: 'Recollection (i500 Glowing)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Resistance 3/6',
      nextStepName: "Laws' Order",
      nextMaterials: '15x Loathsome Memories of the Dying (Castrum Lacus Litore / Crystal Tower)',
    };
  }

  if (lower.startsWith('augmented ') && (lower.includes('skullrender') || lower.includes('dreizack') || lower.includes('hoshikiri') || lower.includes('akashic') || lower.includes('ingenuity') || lower.includes('honor'))) {
    return {
      series: 'Resistance (ShB)',
      step: 2,
      totalSteps: 6,
      stepName: 'Augmented Resistance (i500)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Resistance 2/6',
      nextStepName: 'Recollection Form',
      nextMaterials: '6x Bitter Memories of the Dying (Leveling Roulette / Bozjan Front)',
    };
  }

  // 2. Manderville Weapons
  if (lower.startsWith('mandervillous')) {
    return {
      series: 'Manderville (EW)',
      step: 4,
      totalSteps: 4,
      stepName: 'Mandervillous (Final Form i665)',
      isComplete: true,
      baseJob: 'Combat Job',
      badgeLabel: 'Manderville 4/4 (Complete)',
    };
  }

  if (lower.startsWith('majestic manderville')) {
    return {
      series: 'Manderville (EW)',
      step: 3,
      totalSteps: 4,
      stepName: 'Majestic Manderville (i645)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Manderville 3/4',
      nextStepName: 'Mandervillous Final Step',
      nextMaterials: '3x Compact Axilite (1,500 Allagan Tomestones of Causality/Poetics)',
    };
  }

  if (lower.startsWith('amazing manderville')) {
    return {
      series: 'Manderville (EW)',
      step: 2,
      totalSteps: 4,
      stepName: 'Amazing Manderville (i630)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Manderville 2/4',
      nextStepName: 'Majestic Manderville',
      nextMaterials: '3x Amplifying Achondrite (1,500 Tomestones)',
    };
  }

  if (lower.startsWith('manderville ') && !lower.includes('chocobo') && !lower.includes('barding')) {
    return {
      series: 'Manderville (EW)',
      step: 1,
      totalSteps: 4,
      stepName: 'Base Manderville (i615)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Manderville 1/4',
      nextStepName: 'Amazing Manderville',
      nextMaterials: '3x Complementary Chondrite (1,500 Tomestones)',
    };
  }

  // 3. Anima Weapons
  if (lower.endsWith(' lux')) {
    return {
      series: 'Anima (HW)',
      step: 8,
      totalSteps: 8,
      stepName: 'Anima Lux (Final Form i275)',
      isComplete: true,
      baseJob: 'Combat Job',
      badgeLabel: 'Anima 8/8 (Complete)',
    };
  }

  if (lower.includes('sharpened ') && (lower.includes('anima') || lower.includes('cane') || lower.includes('rod') || lower.includes('sword') || lower.includes('axe') || lower.includes('bow'))) {
    return {
      series: 'Anima (HW)',
      step: 6,
      totalSteps: 8,
      stepName: 'Sharpened Anima (i260)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Anima 6/8',
      nextStepName: 'Complete Anima Weapon',
      nextMaterials: '50x Singing Clusters',
    };
  }

  // 4. Eureka Weapons
  if (lower.includes('physeos')) {
    return {
      series: 'Eureka (SB)',
      step: 6,
      totalSteps: 6,
      stepName: 'Eureka Physeos (Final Form i405 + Eureka Effect)',
      isComplete: true,
      baseJob: 'Combat Job',
      badgeLabel: 'Eureka 6/6 (Complete)',
    };
  }

  if (lower.includes('hydatos')) {
    return {
      series: 'Eureka (SB)',
      step: 5,
      totalSteps: 6,
      stepName: 'Eureka Hydatos (i400)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Eureka 5/6',
      nextStepName: 'Physeos Final Form',
      nextMaterials: '100x Eureka Fragments (Baldesion Arsenal)',
    };
  }

  // 5. Zodiac Weapons
  if (lower.endsWith(' zeta')) {
    return {
      series: 'Zodiac (ARR)',
      step: 7,
      totalSteps: 7,
      stepName: 'Zodiac Zeta (Final Form i135)',
      isComplete: true,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 7/7 (Complete)',
    };
  }

  if (lower.endsWith(' nexus')) {
    return {
      series: 'Zodiac (ARR)',
      step: 5,
      totalSteps: 7,
      stepName: 'Relic Nexus (i115)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 5/7',
      nextStepName: 'Zodiac Braves Weapon',
      nextMaterials: 'Dungeon Drop items & Bomb Core / Sacred Spring Water',
    };
  }

  if (lower.endsWith(' novus')) {
    return {
      series: 'Zodiac (ARR)',
      step: 4,
      totalSteps: 7,
      stepName: 'Relic Novus (i110)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 4/7',
      nextStepName: 'Relic Nexus',
      nextMaterials: '2,000 Light Points via Light Farming',
    };
  }

  if (lower.endsWith(' animus')) {
    return {
      series: 'Zodiac (ARR)',
      step: 3,
      totalSteps: 7,
      stepName: 'Relic Animus (i100)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 3/7',
      nextStepName: 'Relic Novus',
      nextMaterials: '75x Alexandrite & 75x Materia via Sphere Scroll',
    };
  }

  if (lower.endsWith(' atma')) {
    return {
      series: 'Zodiac (ARR)',
      step: 2,
      totalSteps: 7,
      stepName: 'Relic Atma (i90)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 2/7',
      nextStepName: 'Relic Animus',
      nextMaterials: '9x Trials of the Braves Books (100 Poetics each)',
    };
  }

  if (lower.endsWith(' zenith')) {
    return {
      series: 'Zodiac (ARR)',
      step: 1,
      totalSteps: 7,
      stepName: 'Relic Zenith (i90)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 1/7',
      nextStepName: 'Relic Atma',
      nextMaterials: '12x Atma crystals from ARR FATEs',
    };
  }

  return null;
}
