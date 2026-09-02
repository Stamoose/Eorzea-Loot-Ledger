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

// Base names of all 17 Lv.80 Resistance Weapons (Step 1)
export const RESISTANCE_BASE_WEAPONS: Record<string, { job: string; isShield?: boolean }> = {
  'honorbound': { job: 'Paladin' },
  'tenacity': { job: 'Paladin', isShield: true },
  'skullrender': { job: 'Warrior' },
  'woeborn': { job: 'Dark Knight' },
  'crownsguard': { job: 'Gunbreaker' },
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
  'espiritus': { job: 'Summoner' },
  'talekeeper': { job: 'Red Mage' },
};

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

export function identifyRelicWeapon(itemName: string): RelicWeaponInfo | null {
  if (!itemName) return null;
  const lower = itemName.toLowerCase().trim();

  // 1. Resistance Weapons (Lv. 80 Shadowbringers - Bozja)
  // Step 6: Final Blade's weapon
  if (RESISTANCE_FINAL_WEAPONS[lower] || lower.startsWith("blade's ")) {
    const job = RESISTANCE_FINAL_WEAPONS[lower]?.job || 'Combat Job';
    return {
      series: 'Resistance (ShB)',
      step: 6,
      totalSteps: 6,
      stepName: "Blade's Weapon (Final Form i535)",
      isComplete: true,
      baseJob: job,
      badgeLabel: 'Resistance 6/6 (Complete)',
    };
  }

  // Step 5: Augmented Law's Order
  if (lower.startsWith("augmented law's order") || lower.includes("augmented law's order") || lower.startsWith("augmented laws' order") || lower.includes("augmented laws' order")) {
    return {
      series: 'Resistance (ShB)',
      step: 5,
      totalSteps: 6,
      stepName: "Augmented Law's Order (i515)",
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Resistance 5/6',
      nextStepName: "Blade's Final Form (i535)",
      nextMaterials: '15x Compact Axe / Bleak Springs / etc. & 30x Haunting/Vexing Memories',
    };
  }

  // Step 4: Law's Order
  if (lower.startsWith("law's order") || lower.includes("law's order") || lower.startsWith("laws' order") || lower.includes("laws' order")) {
    return {
      series: 'Resistance (ShB)',
      step: 4,
      totalSteps: 6,
      stepName: "Law's Order (i510)",
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Resistance 4/6',
      nextStepName: "Augmented Law's Order",
      nextMaterials: '15x Timeworn Artifacts (Delubrum Reginae / Palace of the Dead)',
    };
  }

  // Step 3: Recollection (i500 Glowing)
  if (lower.includes('recollection')) {
    const matchedBase = Object.keys(RESISTANCE_BASE_WEAPONS).find((b) => lower.includes(b));
    const job = matchedBase ? RESISTANCE_BASE_WEAPONS[matchedBase].job : 'Combat Job';
    return {
      series: 'Resistance (ShB)',
      step: 3,
      totalSteps: 6,
      stepName: 'Recollection (i500 Glowing)',
      isComplete: false,
      baseJob: job,
      badgeLabel: 'Resistance 3/6',
      nextStepName: "Law's Order",
      nextMaterials: '15x Loathsome Memories of the Dying (Castrum Lacus Litore / Crystal Tower)',
    };
  }

  // Step 2: Augmented Resistance (i500)
  if (lower.startsWith('augmented ')) {
    const unaugmented = lower.replace(/^augmented\s+/, '').trim();
    if (RESISTANCE_BASE_WEAPONS[unaugmented]) {
      const job = RESISTANCE_BASE_WEAPONS[unaugmented].job;
      return {
        series: 'Resistance (ShB)',
        step: 2,
        totalSteps: 6,
        stepName: 'Augmented Resistance (i500)',
        isComplete: false,
        baseJob: job,
        badgeLabel: 'Resistance 2/6',
        nextStepName: 'Recollection Form (i500 Glowing)',
        nextMaterials: '6x Bitter Memories of the Dying (Leveling Roulette / Bozjan Front)',
      };
    }
  }

  // Step 1: Base Resistance Weapons (i485) - Akademos, Skullrender, Woeborn, Crownsguard, etc.
  if (RESISTANCE_BASE_WEAPONS[lower]) {
    const job = RESISTANCE_BASE_WEAPONS[lower].job;
    return {
      series: 'Resistance (ShB)',
      step: 1,
      totalSteps: 6,
      stepName: 'Resistance Weapon (Base i485)',
      isComplete: false,
      baseJob: job,
      badgeLabel: 'Resistance 1/6 (Base)',
      nextStepName: 'Augmented Resistance Weapon',
      nextMaterials: '20x Tortured, 20x Sorrowful, & 20x Harrowing Memories of the Dying',
    };
  }

  // 2. Manderville Weapons (Endwalker Lv. 90)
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

  // 3. Anima Weapons (Heavensward Lv. 60)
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

  if (lower.startsWith('complete ') && (lower.includes('anima') || lower.includes('cane') || lower.includes('rod') || lower.includes('sword') || lower.includes('axe') || lower.includes('bow'))) {
    return {
      series: 'Anima (HW)',
      step: 7,
      totalSteps: 8,
      stepName: 'Complete Anima (i270)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Anima 7/8',
      nextStepName: 'Anima Lux (Final Form)',
      nextMaterials: '1x Archaic Enchanted Ink & Victory Light',
    };
  }

  if (lower.includes('sharpened ')) {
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

  if (lower.includes('reconditioned ')) {
    return {
      series: 'Anima (HW)',
      step: 5,
      totalSteps: 8,
      stepName: 'Reconditioned Anima (i240)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Anima 5/8',
      nextStepName: 'Sharpened Anima',
      nextMaterials: 'Crystal Sand & Umbrite (Treated Crystal Sand)',
    };
  }

  if (lower.includes('hyperconductive ')) {
    return {
      series: 'Anima (HW)',
      step: 4,
      totalSteps: 8,
      stepName: 'Hyperconductive Anima (i230)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Anima 4/8',
      nextStepName: 'Reconditioned Anima',
      nextMaterials: '5x Aether Oil (Gift of the Archmagus quest)',
    };
  }

  if (lower.includes('awoken')) {
    return {
      series: 'Anima (HW)',
      step: 2,
      totalSteps: 8,
      stepName: 'Awoken Anima (i200)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Anima 2/8',
      nextStepName: 'Anima Weapon (i210)',
      nextMaterials: '10x Unidentifiable Bone/Shell/Ore/Seeds & 4 Crafted items',
    };
  }

  if (lower.startsWith('animated ')) {
    return {
      series: 'Anima (HW)',
      step: 1,
      totalSteps: 8,
      stepName: 'Animated Anima (Base i170)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Anima 1/8',
      nextStepName: 'Awoken Anima',
      nextMaterials: 'Dungeon Clearing: Snowcloak, Sastasha (Hard), Qarn (Hard), etc.',
    };
  }

  // 4. Eureka Weapons (Stormblood Lv. 70)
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

  if (lower.includes('pyros')) {
    return {
      series: 'Eureka (SB)',
      step: 4,
      totalSteps: 6,
      stepName: 'Eureka Pyros (i385)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Eureka 4/6',
      nextStepName: 'Eureka Hydatos',
      nextMaterials: 'Hydatos Crystals & Crystalline Scales',
    };
  }

  if (lower.includes('elemental ') && !lower.includes('armor')) {
    return {
      series: 'Eureka (SB)',
      step: 3,
      totalSteps: 6,
      stepName: 'Elemental Weapon (i370)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Eureka 3/6',
      nextStepName: 'Eureka Pyros',
      nextMaterials: 'Pyros Crystals & Penthesilea\'s Flames',
    };
  }

  if (lower.includes('anemos')) {
    return {
      series: 'Eureka (SB)',
      step: 2,
      totalSteps: 6,
      stepName: 'Eureka Anemos (i355)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Eureka 2/6',
      nextStepName: 'Elemental Weapon',
      nextMaterials: 'Pagos Crystals & Louhi\'s Ice',
    };
  }

  // Eureka Antiquated starter weapons (i290) - All 15 combat jobs
  if (lower.startsWith('antiquated ')) {
    return {
      series: 'Eureka (SB)',
      step: 1,
      totalSteps: 6,
      stepName: 'Antiquated Weapon (Base i290)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Eureka 1/6 (Base)',
      nextStepName: 'Eureka Anemos',
      nextMaterials: "Anemos Crystals & Pazuzu's Feathers",
    };
  }

  // 5. Zodiac Weapons (ARR Lv. 50 - "A Relic Reborn")
  // Step 8: Final Zeta Form (i135)
  if (lower.endsWith(' zeta')) {
    return {
      series: 'Zodiac (ARR)',
      step: 8,
      totalSteps: 8,
      stepName: 'Zodiac Zeta (Final Form i135)',
      isComplete: true,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 8/8 (Complete)',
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
  };
  if (ZODIAC_BRAVES_WEAPONS[lower]) {
    return {
      series: 'Zodiac (ARR)',
      step: 7,
      totalSteps: 8,
      stepName: 'Zodiac Braves Weapon (i125)',
      isComplete: false,
      baseJob: ZODIAC_BRAVES_WEAPONS[lower],
      badgeLabel: 'Zodiac 7/8',
      nextStepName: 'Zodiac Zeta',
      nextMaterials: '12x Mahatma stones (Mahatma resonance light)',
    };
  }

  // Step 6: Relic Nexus (i115)
  if (lower.endsWith(' nexus')) {
    return {
      series: 'Zodiac (ARR)',
      step: 6,
      totalSteps: 8,
      stepName: 'Relic Nexus (i115)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 6/8',
      nextStepName: 'Zodiac Braves Form (i125)',
      nextMaterials: 'Dungeon Drop items & Bomb Core / Sacred Spring Water',
    };
  }

  // Step 5: Relic Novus (i110)
  if (lower.endsWith(' novus')) {
    return {
      series: 'Zodiac (ARR)',
      step: 5,
      totalSteps: 8,
      stepName: 'Relic Novus (i110)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 5/8',
      nextStepName: 'Relic Nexus',
      nextMaterials: '2,000 Light Points via Light Farming',
    };
  }

  // Step 4: Relic Animus (i100)
  if (lower.endsWith(' animus')) {
    return {
      series: 'Zodiac (ARR)',
      step: 4,
      totalSteps: 8,
      stepName: 'Relic Animus (i100)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 4/8',
      nextStepName: 'Relic Novus',
      nextMaterials: '75x Alexandrite & 75x Materia via Sphere Scroll',
    };
  }

  // Step 3: Relic Atma (i90)
  if (lower.endsWith(' atma')) {
    return {
      series: 'Zodiac (ARR)',
      step: 3,
      totalSteps: 8,
      stepName: 'Relic Atma (i90)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 3/8',
      nextStepName: 'Relic Animus',
      nextMaterials: '9x Trials of the Braves Books (100 Poetics each)',
    };
  }

  // Step 2: Relic Zenith (i90 glowing)
  if (lower.endsWith(' zenith')) {
    return {
      series: 'Zodiac (ARR)',
      step: 2,
      totalSteps: 8,
      stepName: 'Relic Zenith (i90)',
      isComplete: false,
      baseJob: 'Combat Job',
      badgeLabel: 'Zodiac 2/8',
      nextStepName: 'Relic Atma',
      nextMaterials: '12x Atma crystals from ARR FATEs',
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
      baseJob: job,
      badgeLabel: 'Zodiac 1/8 (Starter)',
      nextStepName: 'Completed Base Relic (i80)',
      nextMaterials: 'Defeat Chimera & Hydra, complete Amdapor Keep, defeat Ifrit/Garuda/Titan (Hard)',
    };
  }

  if (ZODIAC_BASE_WEAPONS[lower]) {
    return {
      series: 'Zodiac (ARR)',
      step: 1,
      totalSteps: 8,
      stepName: 'Base Relic Weapon (i80)',
      isComplete: false,
      baseJob: ZODIAC_BASE_WEAPONS[lower],
      badgeLabel: 'Zodiac 1/8 (Base)',
      nextStepName: 'Relic Zenith (i90)',
      nextMaterials: '3x Thavnairian Mist (Rowena / Gerolt furnace)',
    };
  }

  return null;
}

