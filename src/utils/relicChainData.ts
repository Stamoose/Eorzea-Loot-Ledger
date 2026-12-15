// Exact per-job progression chains across all 6 FFXIV Combat Relic series
// and all 3 Crafter/Gatherer (DoH/DoL) Relic Tool series.

export interface RelicChainStage {
  name: string;
  ilvl: number;
  stepLabel: string;
  stepNumber: number;
}

export interface RelicChainLookupResult {
  series: string;
  jobName: string;
  isTool: boolean;
  totalSteps: number;
  currentStage: RelicChainStage;
  previousStage: RelicChainStage | null;
  nextStage: RelicChainStage | null;
}

interface ChainEntryInput {
  series: string;
  jobName: string;
  isTool: boolean;
  stages: RelicChainStage[];
}

const normalizeChainKey = (name: string): string =>
  (name || '')
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .trim()
    .toLowerCase()
    .replace(/^replica\s+/, '')
    .replace(/\s+replica$/, '')
    .trim();

const CHAINS: ChainEntryInput[] = [];

// 1. Phantom Weapons (Dawntrail Lv. 100 — 5 Stages: Penumbrae -> Umbrae -> Obscurum -> Eclipticum -> Occultum)
const PHANTOM_JOBS: [string, string, string, string, string, string][] = [
  ['Paladin', 'Phantom Sword Penumbrae', 'Phantom Sword Umbrae', 'Phantom Sword Obscurum', 'Phantom Sword Eclipticum', 'Phantom Sword Occultum'],
  ['Paladin', 'Phantom Kite Shield Penumbrae', 'Phantom Kite Shield Umbrae', 'Phantom Shield Obscurum', 'Phantom Shield Eclipticum', 'Phantom Shield Occultum'],
  ['Monk', 'Phantom Knuckles Penumbrae', 'Phantom Knuckles Umbrae', 'Phantom Jamadhars Obscurum', 'Phantom Tonfa Eclipticum', 'Phantom Tonfa Occultum'],
  ['Warrior', 'Phantom Bardiche Penumbrae', 'Phantom Bardiche Umbrae', 'Phantom Bardiche Obscurum', 'Phantom War Hammer Eclipticum', 'Phantom War Hammer Occultum'],
  ['Dragoon', 'Phantom Spear Penumbrae', 'Phantom Spear Umbrae', 'Phantom Fork Obscurum', 'Phantom Spear Eclipticum', 'Phantom Spear Occultum'],
  ['Bard', 'Phantom Harp Bow Penumbrae', 'Phantom Harp Bow Umbrae', 'Phantom Longbow Obscurum', 'Phantom Harp Bow Eclipticum', 'Phantom Harp Bow Occultum'],
  ['White Mage', 'Phantom Crook Penumbrae', 'Phantom Crook Umbrae', 'Phantom Cane Obscurum', 'Phantom Cane Eclipticum', 'Phantom Cane Occultum'],
  ['Black Mage', 'Phantom Staff Penumbrae', 'Phantom Staff Umbrae', 'Phantom Longpole Obscurum', 'Phantom Staff Eclipticum', 'Phantom Staff Occultum'],
  ['Summoner', 'Phantom Index Penumbrae', 'Phantom Index Umbrae', 'Phantom Index Obscurum', 'Phantom Index Eclipticum', 'Phantom Index Occultum'],
  ['Scholar', 'Phantom Codex Penumbrae', 'Phantom Codex Umbrae', 'Phantom Codex Obscurum', 'Phantom Codex Eclipticum', 'Phantom Codex Occultum'],
  ['Ninja', 'Phantom Cleavers Penumbrae', 'Phantom Cleavers Umbrae', 'Phantom Khukuri Obscurum', 'Phantom Knives Eclipticum', 'Phantom Knives Occultum'],
  ['Dark Knight', 'Phantom Guillotine Penumbrae', 'Phantom Guillotine Umbrae', 'Phantom Guillotine Obscurum', 'Phantom Guillotine Eclipticum', 'Phantom Guillotine Occultum'],
  ['Machinist', 'Phantom Arquebus Penumbrae', 'Phantom Arquebus Umbrae', 'Phantom Musketoon Obscurum', 'Phantom Revolver Eclipticum', 'Phantom Revolver Occultum'],
  ['Astrologian', 'Phantom Star Globe Penumbrae', 'Phantom Star Globe Umbrae', 'Phantom Star Pendant Obscurum', 'Phantom Star Globe Eclipticum', 'Phantom Star Globe Occultum'],
  ['Samurai', 'Phantom Blade Penumbrae', 'Phantom Blade Umbrae', 'Phantom Blade Obscurum', 'Phantom Blade Eclipticum', 'Phantom Blade Occultum'],
  ['Red Mage', 'Phantom Rapier Penumbrae', 'Phantom Rapier Umbrae', 'Phantom Hanger Obscurum', 'Phantom Degen Eclipticum', 'Phantom Degen Occultum'],
  ['Gunbreaker', 'Phantom Bayonet Penumbrae', 'Phantom Bayonet Umbrae', 'Phantom Gunblade Obscurum', 'Phantom Gunblade Eclipticum', 'Phantom Gunblade Occultum'],
  ['Dancer', 'Phantom Terpna Penumbrae', 'Phantom Terpna Umbrae', 'Phantom Tathlums Obscurum', 'Phantom Fans Eclipticum', 'Phantom Fans Occultum'],
  ['Reaper', 'Phantom War Scythe Penumbrae', 'Phantom War Scythe Umbrae', 'Phantom War Scythe Obscurum', 'Phantom War Scythe Eclipticum', 'Phantom War Scythe Occultum'],
  ['Sage', 'Phantom Pendulums Penumbrae', 'Phantom Pendulums Umbrae', 'Phantom Wings Obscurum', 'Phantom Pendulums Eclipticum', 'Phantom Pendulums Occultum'],
  ['Viper', 'Phantom Twinfangs Penumbrae', 'Phantom Twinfangs Umbrae', 'Phantom Twinfangs Obscurum', 'Phantom Twinfangs Eclipticum', 'Phantom Twinfangs Occultum'],
  ['Pictomancer', 'Phantom Flat Brush Penumbrae', 'Phantom Flat Brush Umbrae', 'Phantom Round Brush Obscurum', 'Phantom Round Brush Eclipticum', 'Phantom Round Brush Occultum'],
];

for (const [jobName, s1, s2, s3, s4, s5] of PHANTOM_JOBS) {
  CHAINS.push({
    series: 'Phantom (DT)',
    jobName,
    isTool: false,
    stages: [
      { name: s1, ilvl: 745, stepLabel: 'Phantom Penumbrae', stepNumber: 1 },
      { name: s2, ilvl: 760, stepLabel: 'Phantom Umbrae', stepNumber: 2 },
      { name: s3, ilvl: 775, stepLabel: 'Phantom Obscurum', stepNumber: 3 },
      { name: s4, ilvl: 790, stepLabel: 'Phantom Eclipticum', stepNumber: 4 },
      { name: s5, ilvl: 795, stepLabel: 'Phantom Occultum', stepNumber: 5 },
    ],
  });
}

// 2. Manderville Weapons (Endwalker Lv. 90 — 4 Stages)
const MANDERVILLE_JOBS: [string, string, string, string, string][] = [
  ['Paladin', 'Manderville Sword', 'Amazing Manderville Sword', 'Majestic Manderville Sword', 'Mandervillous Falchion'],
  ['Paladin', 'Manderville Kite Shield', 'Amazing Manderville Kite Shield', 'Majestic Manderville Shield', 'Mandervillous Kite Shield'],
  ['Monk', 'Manderville Knuckles', 'Amazing Manderville Knuckles', 'Majestic Manderville Fists', 'Mandervillous Fists'],
  ['Warrior', 'Manderville Axe', 'Amazing Manderville Axe', 'Majestic Manderville Bardiche', 'Mandervillous Battleaxe'],
  ['Dragoon', 'Manderville Spear', 'Amazing Manderville Spear', 'Majestic Manderville Spear', 'Mandervillous Trident'],
  ['Bard', 'Manderville Harp Bow', 'Amazing Manderville Harp Bow', 'Majestic Manderville Harp Bow', 'Mandervillous Compound Bow'],
  ['White Mage', 'Manderville Cane', 'Amazing Manderville Cane', 'Majestic Manderville Wand', 'Mandervillous Cane'],
  ['Black Mage', 'Manderville Rod', 'Amazing Manderville Rod', 'Majestic Manderville Staff', 'Mandervillous Rod'],
  ['Summoner', 'Manderville Index', 'Amazing Manderville Index', 'Majestic Manderville Index', 'Mandervillous Index'],
  ['Scholar', 'Manderville Codex', 'Amazing Manderville Codex', 'Majestic Manderville Codex', 'Mandervillous Codex'],
  ['Ninja', 'Manderville Knives', 'Amazing Manderville Knives', 'Majestic Manderville Knives', 'Mandervillous Knives'],
  ['Dark Knight', 'Manderville Zweihander', 'Amazing Manderville Zweihander', 'Majestic Manderville Greatsword', 'Mandervillous Greatsword'],
  ['Machinist', 'Manderville Revolver', 'Amazing Manderville Revolver', 'Majestic Manderville Pistol', 'Mandervillous Revolver'],
  ['Astrologian', 'Manderville Torquetum', 'Amazing Manderville Torquetum', 'Majestic Manderville Orrery', 'Mandervillous Torquetum'],
  ['Samurai', 'Manderville Samurai Blade', 'Amazing Manderville Samurai Blade', 'Majestic Manderville Samurai Blade', 'Mandervillous Samurai Blade'],
  ['Red Mage', 'Manderville Rapier', 'Amazing Manderville Rapier', 'Majestic Manderville Degen', 'Mandervillous Rapier'],
  ['Gunbreaker', 'Manderville Gunblade', 'Amazing Manderville Gunblade', 'Majestic Manderville Bayonet', 'Mandervillous Gunblade'],
  ['Dancer', 'Manderville Chakrams', 'Amazing Manderville Chakrams', 'Majestic Manderville Chakrams', 'Mandervillous Chakrams'],
  ['Sage', 'Manderville Milpreves', 'Amazing Manderville Milpreves', 'Majestic Manderville Wings', 'Mandervillous Wings'],
  ['Reaper', 'Manderville Scythe', 'Amazing Manderville Scythe', 'Majestic Manderville War Scythe', 'Mandervillous Zaghnal'],
];

for (const [jobName, s1, s2, s3, s4] of MANDERVILLE_JOBS) {
  CHAINS.push({
    series: 'Manderville (EW)',
    jobName,
    isTool: false,
    stages: [
      { name: s1, ilvl: 615, stepLabel: 'Base Manderville', stepNumber: 1 },
      { name: s2, ilvl: 630, stepLabel: 'Amazing Manderville', stepNumber: 2 },
      { name: s3, ilvl: 645, stepLabel: 'Majestic Manderville', stepNumber: 3 },
      { name: s4, ilvl: 665, stepLabel: 'Mandervillous', stepNumber: 4 },
    ],
  });
}

// 3. Resistance Weapons (Shadowbringers Lv. 80 — 6 Stages)
const RESISTANCE_JOBS: [string, string, string, string][] = [
  ['Paladin', 'Honorbound', 'Bastard Sword', "Blade's Honor"],
  ['Paladin', 'Tenacity', 'Kite Shield', "Blade's Fortitude"],
  ['Monk', 'Samsara', 'Knuckles', "Blade's Serenity"],
  ['Warrior', 'Skullrender', 'Labrys', "Blade's Valor"],
  ['Dragoon', 'Dreizack', 'Spear', "Blade's Glory"],
  ['Bard', 'Brilliance', 'Composite Bow', "Blade's Muse"],
  ['White Mage', 'Ingrimm', 'Cane', "Blade's Mercy"],
  ['Black Mage', 'Soulscourge', 'Rod', "Blade's Fury"],
  ['Summoner', 'Espiritus', 'Index', "Blade's Acumen"],
  ['Scholar', 'Akademos', 'Codex', "Blade's Wisdom"],
  ['Ninja', 'Honeshirazu', 'Knives', "Blade's Subtlety"],
  ['Dark Knight', 'Woeborn', 'Zweihander', "Blade's Justice"],
  ['Machinist', 'Lawman', 'Revolver', "Blade's Ingenuity"],
  ['Astrologian', 'Solstice', 'Astrometer', "Blade's Providence"],
  ['Samurai', 'Hoshikiri', 'Samurai Blade', "Blade's Fealty"],
  ['Red Mage', 'Talekeeper', 'Rapier', "Blade's Temperance"],
  ['Gunbreaker', 'Crownsblade', 'Manatrigger', "Blade's Resolve"],
  ['Dancer', 'Enchufla', 'Chakrams', "Blade's Euphoria"],
];

for (const [jobName, baseName, lawType, bladesFinal] of RESISTANCE_JOBS) {
  CHAINS.push({
    series: 'Resistance (ShB)',
    jobName,
    isTool: false,
    stages: [
      { name: baseName, ilvl: 485, stepLabel: 'Base Resistance', stepNumber: 1 },
      { name: `Augmented ${baseName}`, ilvl: 500, stepLabel: 'Augmented Resistance', stepNumber: 2 },
      { name: `${baseName} Recollection`, ilvl: 500, stepLabel: 'Recollection', stepNumber: 3 },
      { name: `Law's Order ${lawType}`, ilvl: 510, stepLabel: "Law's Order", stepNumber: 4 },
      { name: `Augmented Law's Order ${lawType}`, ilvl: 515, stepLabel: "Augmented Law's Order", stepNumber: 5 },
      { name: bladesFinal, ilvl: 535, stepLabel: "Blade's Final Form", stepNumber: 6 },
    ],
  });
}

// 4. Eureka Weapons (Stormblood Lv. 70 — Complete sub-step progression)
const EUREKA_JOBS: [string, string, string, string][] = [
  ['Paladin', 'Galatyn', 'Sword', 'Antea'],
  ['Paladin', 'Evalach', 'Shield', 'Bellerophon'],
  ['Monk', 'Sudarshana Chakra', 'Knuckles', 'Dumuzis'],
  ['Warrior', 'Farsha', 'Battleaxe', 'Shamash'],
  ['Dragoon', 'Ryunohige', 'Lance', 'Daboya'],
  ['Bard', 'Failnaught', 'Harp Bow', 'Circinae'],
  ['White Mage', 'Seraph Cane', 'Cane', 'Rose Couverte'],
  ['Black Mage', 'Vanargand', 'Rod', 'Paikea'],
  ['Summoner', 'Lemegeton', 'Grimoire', 'Tuah'],
  ['Scholar', 'Organum', 'Codex', 'Jebat'],
  ['Ninja', 'Nagi', 'Knives', 'Kasasagi'],
  ['Dark Knight', 'Caladbolg', 'Guillotine', 'Xiphias'],
  ['Machinist', 'Outsider', 'Handgonne', 'Mollfrith'],
  ['Astrologian', 'Pleiades', 'Astrometer', 'Albireo'],
  ['Samurai', 'Kiku-ichimonji', 'Katana', 'Torigashira'],
  ['Red Mage', 'Murgleis', 'Tuck', 'Brunello'],
];

for (const [jobName, baseName, stageType, finalName] of EUREKA_JOBS) {
  const isAntea = finalName === 'Antea';
  const stages: RelicChainStage[] = [
    { name: `Antiquated ${baseName}`, ilvl: 290, stepLabel: 'Antiquated Starter', stepNumber: 1 },
    { name: `${baseName} +1`, ilvl: 335, stepLabel: 'Anemos +1', stepNumber: 2 },
    { name: `${baseName} +2`, ilvl: 340, stepLabel: 'Anemos +2', stepNumber: 2 },
    { name: `${baseName} Anemos`, ilvl: 355, stepLabel: 'Eureka Anemos', stepNumber: 2 },
    { name: `${baseName} Pagos`, ilvl: 360, stepLabel: 'Pagos', stepNumber: 3 },
    { name: `${baseName} Pagos +1`, ilvl: 365, stepLabel: 'Pagos +1', stepNumber: 3 },
    { name: `Elemental ${stageType}`, ilvl: 370, stepLabel: 'Elemental', stepNumber: 3 },
    { name: `Elemental ${stageType} +1`, ilvl: 375, stepLabel: 'Elemental +1', stepNumber: 3 },
    { name: `Elemental ${stageType} +2`, ilvl: 380, stepLabel: 'Elemental +2', stepNumber: 3 },
    { name: `Pyros ${stageType}`, ilvl: 385, stepLabel: 'Eureka Pyros', stepNumber: 4 },
    { name: `Hydatos ${stageType}`, ilvl: 390, stepLabel: 'Eureka Hydatos', stepNumber: 5 },
    { name: `Hydatos ${stageType} +1`, ilvl: 395, stepLabel: 'Hydatos +1', stepNumber: 5 },
    { name: finalName, ilvl: 400, stepLabel: 'Hydatos (Completed)', stepNumber: 5 },
    ...(isAntea
      ? []
      : [{ name: `${finalName} Eureka`, ilvl: 405, stepLabel: 'Eureka Complete', stepNumber: 5 }]),
    { name: `${finalName} Physeos`, ilvl: 405, stepLabel: 'Eureka Physeos', stepNumber: 6 },
  ];
  CHAINS.push({
    series: 'Eureka (SB)',
    jobName,
    isTool: false,
    stages,
  });
}

// 5. Anima Weapons (Heavensward Lv. 60 — 8 Stages)
const ANIMA_JOBS: [string, string, string, string, string][] = [
  ['Paladin', 'Hauteclaire', 'Almace', 'Sword of the Twin Thegns', 'Aettir'],
  ['Paladin', 'Prytwen', 'Ancile', 'Shield of the Twin Thegns', 'Priwen'],
  ['Monk', 'Rising Suns', 'Verethragna', "Sultan's Fists", 'Nyepels'],
  ['Warrior', 'Parashu', 'Ukonvasara', 'Axe of the Blood Emperor', 'Minos'],
  ['Dragoon', 'Brionac', 'Rhongomiant', 'Trident of the Overlord', 'Areadbhar'],
  ['Bard', 'Berimbau', 'Gandiva', 'Bow of the Autarch', 'Terpander'],
  ['Ninja', 'Yukimitsu', 'Kannagi', 'Spurs of the Thorn Prince', 'Sandungs'],
  ['Dark Knight', 'Deathbringer', 'Nothung', 'Guillotine of the Tyrant', 'Cronus'],
  ['Machinist', 'Ferdinand', 'Armageddon', 'Flame of the Dynast', 'Deathlocke'],
  ['White Mage', 'Seraph Cane', 'Majestas', 'Cane of the White Tsar', 'Sindri'],
  ['Black Mage', 'Lunaris Rod', 'Hvergelmir', 'Rod of the Black Khan', 'Kaladanda'],
  ['Summoner', 'Almandal', 'Draconomicon', 'Book of the Mad Queen', 'Mimesis'],
  ['Scholar', 'Elements', 'Tetrabiblos', 'Word of the Magnate', 'Anabasis'],
  ['Astrologian', 'Atlas', 'Deneb', 'Sphere of the Last Heir', 'Canopus'],
];

for (const [jobName, starter, i210, i240Title, final270] of ANIMA_JOBS) {
  CHAINS.push({
    series: 'Anima (HW)',
    jobName,
    isTool: false,
    stages: [
      { name: `Animated ${starter}`, ilvl: 170, stepLabel: 'Animated', stepNumber: 1 },
      { name: `${starter} Awoken`, ilvl: 200, stepLabel: 'Awoken', stepNumber: 2 },
      { name: i210, ilvl: 210, stepLabel: 'Anima', stepNumber: 3 },
      { name: `Hyperconductive ${i210}`, ilvl: 230, stepLabel: 'Hyperconductive', stepNumber: 4 },
      { name: i240Title, ilvl: 240, stepLabel: 'Reconditioned', stepNumber: 5 },
      { name: `Sharpened ${i240Title}`, ilvl: 260, stepLabel: 'Sharpened', stepNumber: 6 },
      { name: final270, ilvl: 270, stepLabel: 'Complete Anima', stepNumber: 7 },
      { name: `${final270} Lux`, ilvl: 275, stepLabel: 'Anima Lux', stepNumber: 8 },
    ],
  });
}

// 6. Zodiac Weapons (A Realm Reborn Lv. 50 — 8 Stages)
const ZODIAC_JOBS: [string, string, string][] = [
  ['Paladin', 'Curtana', 'Excalibur'],
  ['Paladin', 'Holy Shield', 'Aegis Shield'],
  ['Monk', 'Sphairai', 'Kaiser Knuckles'],
  ['Warrior', 'Bravura', 'Ragnarok'],
  ['Dragoon', 'Gae Bolg', 'Longinus'],
  ['Bard', 'Artemis Bow', 'Yoichi Bow'],
  ['Ninja', 'Yoshimitsu', "Sasuke's Blades"],
  ['Black Mage', 'Stardust Rod', 'Lilith Rod'],
  ['Summoner', 'The Veil of Wiyu', 'Apocalypse'],
  ['Scholar', 'Omnilex', 'Last Resort'],
  ['White Mage', 'Thyrus', 'Nirvana'],
];

for (const [jobName, baseName, zodiacBraves] of ZODIAC_JOBS) {
  CHAINS.push({
    series: 'Zodiac (ARR)',
    jobName,
    isTool: false,
    stages: [
      { name: baseName, ilvl: 80, stepLabel: 'Base Relic', stepNumber: 1 },
      { name: `${baseName} Zenith`, ilvl: 90, stepLabel: 'Relic Zenith', stepNumber: 2 },
      { name: `${baseName} Atma`, ilvl: 90, stepLabel: 'Relic Atma', stepNumber: 3 },
      { name: `${baseName} Animus`, ilvl: 100, stepLabel: 'Relic Animus', stepNumber: 4 },
      { name: `${baseName} Novus`, ilvl: 110, stepLabel: 'Relic Novus', stepNumber: 5 },
      { name: `${baseName} Nexus`, ilvl: 115, stepLabel: 'Relic Nexus', stepNumber: 6 },
      { name: zodiacBraves, ilvl: 125, stepLabel: 'Zodiac Braves', stepNumber: 7 },
      { name: `${zodiacBraves} Zeta`, ilvl: 135, stepLabel: 'Zodiac Zeta', stepNumber: 8 },
    ],
  });
}

// 7. DoH / DoL Relic Tool Chains (11 Crafter/Gatherer Jobs)
const TOOL_JOBS: {
  jobName: string;
  skysteelNoun: string;
  modernNoun: string; // Splendorous & Cosmic/Stellar
}[] = [
  { jobName: 'Carpenter', skysteelNoun: 'Saw', modernNoun: 'Saw' },
  { jobName: 'Blacksmith', skysteelNoun: 'Cross-pein Hammer', modernNoun: 'Cross-pein Hammer' },
  { jobName: 'Armorer', skysteelNoun: 'Raising Hammer', modernNoun: 'Raising Hammer' },
  { jobName: 'Goldsmith', skysteelNoun: 'Lapidary Hammer', modernNoun: 'Mallet' },
  { jobName: 'Leatherworker', skysteelNoun: 'Round Knife', modernNoun: 'Round Knife' },
  { jobName: 'Weaver', skysteelNoun: 'Needle', modernNoun: 'Needle' },
  { jobName: 'Alchemist', skysteelNoun: 'Alembic', modernNoun: 'Alembic' },
  { jobName: 'Culinarian', skysteelNoun: 'Frypan', modernNoun: 'Frypan' },
  { jobName: 'Miner', skysteelNoun: 'Pickaxe', modernNoun: 'Pickaxe' },
  { jobName: 'Botanist', skysteelNoun: 'Hatchet', modernNoun: 'Hatchet' },
  { jobName: 'Fisher', skysteelNoun: 'Fishing Rod', modernNoun: 'Fishing Rod' },
];

for (const t of TOOL_JOBS) {
  // Skysteel Tools (Shadowbringers — 5 Stages)
  CHAINS.push({
    series: 'Skysteel (ShB)',
    jobName: t.jobName,
    isTool: true,
    stages: [
      { name: `Skysteel ${t.skysteelNoun}`, ilvl: 440, stepLabel: 'Base Skysteel', stepNumber: 1 },
      { name: `Skysteel ${t.skysteelNoun} +1`, ilvl: 455, stepLabel: 'Skysteel +1', stepNumber: 2 },
      { name: `Dragonsung ${t.skysteelNoun}`, ilvl: 475, stepLabel: 'Dragonsung', stepNumber: 3 },
      { name: `Skysung ${t.skysteelNoun}`, ilvl: 500, stepLabel: 'Skysung', stepNumber: 4 },
      { name: `Skybuilders' ${t.skysteelNoun}`, ilvl: 510, stepLabel: "Skybuilders' Final", stepNumber: 5 },
    ],
  });

  // Splendorous Tools (Endwalker — 7 Stages across 6 steps)
  CHAINS.push({
    series: 'Splendorous (EW)',
    jobName: t.jobName,
    isTool: true,
    stages: [
      { name: `Splendorous ${t.modernNoun}`, ilvl: 570, stepLabel: 'Base Splendorous', stepNumber: 1 },
      { name: `Augmented Splendorous ${t.modernNoun}`, ilvl: 590, stepLabel: 'Augmented Splendorous', stepNumber: 2 },
      { name: `Crystalline ${t.modernNoun}`, ilvl: 620, stepLabel: 'Crystalline', stepNumber: 3 },
      { name: `Chora-Zoi's Crystalline ${t.modernNoun}`, ilvl: 625, stepLabel: "Chora-Zoi's Crystalline", stepNumber: 4 },
      { name: `Brilliant ${t.modernNoun}`, ilvl: 630, stepLabel: 'Brilliant', stepNumber: 5 },
      { name: `Vrandtic Visionary's ${t.modernNoun}`, ilvl: 635, stepLabel: "Vrandtic Visionary's", stepNumber: 6 },
      { name: `Lodestar ${t.modernNoun}`, ilvl: 640, stepLabel: 'Lodestar Final', stepNumber: 6 },
    ],
  });

  // Cosmic & Stellar Tools (Dawntrail — full version progression)
  CHAINS.push({
    series: 'Cosmic & Stellar (DT)',
    jobName: t.jobName,
    isTool: true,
    stages: [
      { name: `Cosmic ${t.modernNoun} Prototype v0.1`, ilvl: 10, stepLabel: 'Prototype v0.1', stepNumber: 1 },
      { name: `Cosmic ${t.modernNoun} Prototype v0.2`, ilvl: 30, stepLabel: 'Prototype v0.2', stepNumber: 1 },
      { name: `Cosmic ${t.modernNoun} Prototype v0.3`, ilvl: 55, stepLabel: 'Prototype v0.3', stepNumber: 1 },
      { name: `Cosmic ${t.modernNoun} Prototype v0.4`, ilvl: 150, stepLabel: 'Prototype v0.4', stepNumber: 1 },
      { name: `Cosmic ${t.modernNoun} Prototype v0.5`, ilvl: 290, stepLabel: 'Prototype v0.5', stepNumber: 2 },
      { name: `Cosmic ${t.modernNoun} Prototype v0.6`, ilvl: 430, stepLabel: 'Prototype v0.6', stepNumber: 2 },
      { name: `Cosmic ${t.modernNoun} Prototype v0.7`, ilvl: 560, stepLabel: 'Prototype v0.7', stepNumber: 2 },
      { name: `Cosmic ${t.modernNoun} Prototype v0.8`, ilvl: 690, stepLabel: 'Prototype v0.8', stepNumber: 2 },
      { name: `Cosmic ${t.modernNoun}`, ilvl: 720, stepLabel: 'Cosmic Base', stepNumber: 3 },
      { name: `Cosmic ${t.modernNoun} v1.1`, ilvl: 725, stepLabel: 'Cosmic v1.1', stepNumber: 3 },
      { name: `Cosmic ${t.modernNoun} v1.2`, ilvl: 730, stepLabel: 'Cosmic v1.2', stepNumber: 3 },
      { name: `Cosmic ${t.modernNoun} v1.3`, ilvl: 735, stepLabel: 'Cosmic v1.3', stepNumber: 3 },
      { name: `Cosmic ${t.modernNoun} v1.4`, ilvl: 740, stepLabel: 'Cosmic v1.4', stepNumber: 3 },
      { name: `Stellar ${t.modernNoun}`, ilvl: 750, stepLabel: 'Stellar Base', stepNumber: 4 },
      { name: `Stellar ${t.modernNoun} v1.1`, ilvl: 755, stepLabel: 'Stellar v1.1', stepNumber: 5 },
      { name: `Stellar ${t.modernNoun} v1.2`, ilvl: 760, stepLabel: 'Stellar v1.2', stepNumber: 5 },
    ],
  });
}

// Build fast case-insensitive index
const CHAIN_LOOKUP_MAP = new Map<string, { chain: ChainEntryInput; index: number }>();
for (const chain of CHAINS) {
  chain.stages.forEach((stage, idx) => {
    CHAIN_LOOKUP_MAP.set(normalizeChainKey(stage.name), { chain, index: idx });
  });
}

export function lookupRelicChainStage(itemName: string): RelicChainLookupResult | null {
  const key = normalizeChainKey(itemName);
  if (!key) return null;

  // Handle "Unfinished <Zodiac Base>" gracefully by pointing to Step 1 completed base
  if (key.startsWith('unfinished ')) {
    const baseKey = key.replace(/^unfinished\s+/, '').trim();
    const baseHit = CHAIN_LOOKUP_MAP.get(baseKey);
    if (baseHit) {
      const firstStage = baseHit.chain.stages[0];
      return {
        series: baseHit.chain.series,
        jobName: baseHit.chain.jobName,
        isTool: false,
        totalSteps: baseHit.chain.stages[baseHit.chain.stages.length - 1]?.stepNumber || 8,
        currentStage: {
          name: itemName.trim(),
          ilvl: 55,
          stepLabel: 'Unfinished Relic',
          stepNumber: 1,
        },
        previousStage: null,
        nextStage: firstStage,
      };
    }
  }

  // Handle legacy "Augmented Dragonsung <Tool>" alias as Skysung
  const normalizedAliasKey = key.startsWith('augmented dragonsung ')
    ? key.replace(/^augmented dragonsung /, 'skysung ')
    : key;

  const hit = CHAIN_LOOKUP_MAP.get(normalizedAliasKey);
  if (!hit) return null;

  const { chain, index } = hit;
  const maxStep = chain.stages[chain.stages.length - 1]?.stepNumber || chain.stages.length;
  return {
    series: chain.series,
    jobName: chain.jobName,
    isTool: chain.isTool,
    totalSteps: maxStep,
    currentStage: chain.stages[index],
    previousStage: index > 0 ? chain.stages[index - 1] : null,
    nextStage: index < chain.stages.length - 1 ? chain.stages[index + 1] : null,
  };
}

/**
 * Returns the exact relic weapon or tool name(s) for a given series, job name, and step number.
 * For Paladin (main hand + shield), combines the primary and off-hand names cleanly.
 */
export function getRelicStageDisplayName(
  seriesKey: string,
  jobName: string,
  stepNumber: number
): string | null {
  const matchingChains = CHAINS.filter(
    (c) => c.series === seriesKey && c.jobName === jobName
  );
  if (matchingChains.length === 0) return null;

  const names = matchingChains
    .map((chain) => {
      const exactStages = chain.stages.filter((s) => s.stepNumber === stepNumber);
      if (exactStages.length > 0) {
        return exactStages[exactStages.length - 1].name;
      }
      // Fallback to nearest stage <= stepNumber
      const fallback = chain.stages.filter((s) => s.stepNumber <= stepNumber);
      return fallback.length > 0
        ? fallback[fallback.length - 1].name
        : chain.stages[0]?.name || '';
    })
    .filter(Boolean);

  if (names.length === 0) return null;
  if (names.length === 2) {
    return `${names[0]} & ${names[1]}`;
  }
  return names[0];
}

