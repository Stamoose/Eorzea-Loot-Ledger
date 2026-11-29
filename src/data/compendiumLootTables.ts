import {
  CofferMatchRule,
  CompendiumCollectibleCategory,
  CompendiumDutyLootTable,
  CompendiumDutyType,
  CompendiumExpansion,
  CompendiumGearDrop,
  CompendiumGearRole,
  CompendiumRareDrop,
} from '../types/compendium';

const ROLES: CompendiumGearRole[] = [
  'Fending',
  'Maiming',
  'Striking',
  'Scouting',
  'Aiming',
  'Casting',
  'Healing',
];

function xivapiIcon(folder: string, file: string): string {
  return `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${file}_hr1.tex`)}&format=png`;
}

function makeRare(
  dutyId: string,
  dutyName: string,
  expansion: CompendiumExpansion,
  dutyType: CompendiumDutyType,
  entries: Array<{
    name: string;
    itemId?: number;
    icon?: string;
    category: CompendiumCollectibleCategory;
    dropSource: string;
    dropRateNote?: string;
    patch?: string;
  }>,
  defaultPatch?: string
): CompendiumRareDrop[] {
  return entries.map((e, idx) => ({
    id: `${dutyId}-rare-${idx}`,
    itemId: e.itemId,
    icon: e.icon,
    name: e.name,
    category: e.category,
    dropSource: e.dropSource,
    dropRateNote: e.dropRateNote,
    expansion,
    patch: e.patch ?? defaultPatch,
    dutyId,
    dutyName,
    dutyType,
  }));
}

function makeRoleGearSet(
  dutyId: string,
  itemLevel: number,
  dropSource: string,
  itemsByRole: Array<{
    role: CompendiumGearRole;
    slot: CompendiumGearDrop['slot'];
    name: string;
    itemId?: number;
    cofferMatch?: CofferMatchRule;
  }>
): CompendiumGearDrop[] {
  return itemsByRole.map((entry, idx) => ({
    id: `${dutyId}-gear-${idx}`,
    itemId: entry.itemId,
    name: entry.name,
    role: entry.role,
    slot: entry.slot,
    itemLevel,
    dropSource,
    cofferMatch: entry.cofferMatch,
  }));
}

function makeCofferGearDrops(
  dutyId: string,
  cofferPrefix: string,
  cofferType: string,
  itemLevel: number,
  dropSource: string,
  grantedPrefix: string,
  slotKind: CofferMatchRule['slotKind'],
  options?: { containsMatch?: string[]; grantedIdsByRole?: Partial<Record<CompendiumGearRole, number[]>> }
): CompendiumGearDrop[] {
  return ROLES.map((role, idx) => ({
    id: `${dutyId}-gear-${idx}`,
    name: `${cofferPrefix} ${cofferType} (${role})`,
    role,
    slot: 'Coffer',
    itemLevel,
    dropSource,
    cofferMatch: {
      prefixes: grantedPrefix ? [grantedPrefix] : undefined,
      contains: options?.containsMatch,
      itemIds: options?.grantedIdsByRole?.[role],
      roleFilter: role,
      slotKind,
    },
  }));
}

function makeRoleBodyGearDrops(
  dutyId: string,
  prefix: string,
  itemLevel: number,
  dropSource: string,
  customMap?: Partial<Record<CompendiumGearRole, { slotWord: string; itemId?: number }>>
): CompendiumGearDrop[] {
  return ROLES.map((role, idx) => {
    const custom = customMap?.[role];
    const slotWord = custom?.slotWord || (role === 'Casting' || role === 'Healing' ? 'Robe' : 'Coat');
    return {
      id: `${dutyId}-gear-${idx}`,
      itemId: custom?.itemId,
      name: `${prefix} ${slotWord} of ${role}`,
      role,
      slot: 'Body',
      itemLevel,
      dropSource,
    };
  });
}

function makeRoleRingGearDrops(
  dutyId: string,
  prefix: string,
  itemLevel: number,
  dropSource: string,
  customIds?: Partial<Record<CompendiumGearRole, number>>
): CompendiumGearDrop[] {
  return ROLES.map((role, idx) => ({
    id: `${dutyId}-gear-${idx}`,
    itemId: customIds?.[role],
    name: `${prefix} Ring of ${role}`,
    role,
    slot: 'Ring',
    itemLevel,
    dropSource,
  }));
}

function makeFullArmorGear(
  dutyId: string,
  prefix: string,
  itemLevel: number,
  dropSource: string
): CompendiumGearDrop[] {
  const result: CompendiumGearDrop[] = [];
  const pieces: Array<{ slot: CompendiumGearDrop['slot']; label: string }> = [
    { slot: 'Head', label: 'Headgear' },
    { slot: 'Body', label: 'Coat' },
    { slot: 'Hands', label: 'Gloves' },
    { slot: 'Legs', label: 'Trousers' },
    { slot: 'Feet', label: 'Boots' },
  ];
  let idx = 0;
  for (const role of ROLES) {
    for (const p of pieces) {
      result.push({
        id: `${dutyId}-gear-${idx++}`,
        name: `${prefix} ${p.label} of ${role}`,
        role,
        slot: p.slot,
        itemLevel,
        dropSource,
      });
    }
  }
  return result;
}

const LOOT_TABLE_MAP: Record<string, CompendiumDutyLootTable> = {
  // =========================================================================
  // DAWNTRAIL
  // =========================================================================
  'dt-ihuykatumu': {
    dutyId: 'dt-ihuykatumu',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('dt-ihuykatumu', 'Riversbreath', 650, 'Dungeon Boss Chests', {
      Fending: { slotWord: 'Jacket' },
      Maiming: { slotWord: 'Jacket' },
      Striking: { slotWord: 'Chestpiece' },
      Scouting: { slotWord: 'Chestpiece' },
      Aiming: { slotWord: 'Chestpiece' },
      Casting: { slotWord: 'Chestwrap' },
      Healing: { slotWord: 'Chestwrap' },
    }),
  },
  'dt-worqor-zormor': {
    dutyId: 'dt-worqor-zormor',
    rareDrops: [],
    gearDrops: makeRoleGearSet('dt-worqor-zormor', 660, 'Boss Coffers', [
      { role: 'Fending', slot: 'Weapon', name: 'Zormor Sword', itemId: 42067 },
      { role: 'Maiming', slot: 'Weapon', name: 'Zormor Spear' },
      { role: 'Striking', slot: 'Weapon', name: 'Zormor Tonfa' },
      { role: 'Scouting', slot: 'Weapon', name: 'Zormor Dzi' },
      { role: 'Aiming', slot: 'Weapon', name: 'Zormor Bow', itemId: 42071 },
      { role: 'Casting', slot: 'Weapon', name: 'Zormor Rod', itemId: 42073 },
      { role: 'Healing', slot: 'Weapon', name: 'Zormor Cane', itemId: 42072 },
    ]),
  },
  'dt-skydeep-cenote': {
    dutyId: 'dt-skydeep-cenote',
    rareDrops: [],
    gearDrops: makeRoleGearSet('dt-skydeep-cenote', 666, 'Boss Coffers', [
      { role: 'Fending', slot: 'Weapon', name: 'Skydeep Sword', itemId: 42221 },
      { role: 'Maiming', slot: 'Weapon', name: 'Skydeep Spear' },
      { role: 'Striking', slot: 'Weapon', name: 'Skydeep Claws', itemId: 42222 },
      { role: 'Scouting', slot: 'Weapon', name: 'Skydeep Twinfangs' },
      { role: 'Aiming', slot: 'Weapon', name: 'Skydeep Bow' },
      { role: 'Casting', slot: 'Weapon', name: 'Skydeep Rod', itemId: 42227 },
      { role: 'Healing', slot: 'Weapon', name: 'Skydeep Cane', itemId: 42226 },
    ]),
  },
  'dt-vanguard': {
    dutyId: 'dt-vanguard',
    rareDrops: [],
    gearDrops: makeRoleGearSet('dt-vanguard', 672, 'Boss Coffers & Treasure Chests', [
      { role: 'Fending', slot: 'Head', name: 'Vanguard Helm of Fending', itemId: 42397 },
      { role: 'Fending', slot: 'Body', name: 'Vanguard Armor of Fending' },
      { role: 'Maiming', slot: 'Weapon', name: 'Vanguard Spear', itemId: 42378 },
      { role: 'Striking', slot: 'Weapon', name: 'Vanguard Claws', itemId: 42376 },
      { role: 'Scouting', slot: 'Body', name: 'Vanguard Coat of Scouting' },
      { role: 'Aiming', slot: 'Body', name: 'Vanguard Coat of Aiming' },
      { role: 'Casting', slot: 'Weapon', name: 'Vanguard Rod', itemId: 42381 },
      { role: 'Healing', slot: 'Weapon', name: 'Vanguard Cane', itemId: 42380 },
    ]),
  },
  'dt-origenics': {
    dutyId: 'dt-origenics',
    rareDrops: [],
    gearDrops: makeRoleRingGearDrops('dt-origenics', 'Origenics', 678, 'Boss Chests', {
      Fending: 42544,
      Aiming: 42546,
    }),
  },
  'dt-alexandria': {
    dutyId: 'dt-alexandria',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('dt-alexandria', 'Alexandrian Kingdom', 690, 'Dungeon Boss Chests', {
      Fending: { slotWord: 'Mail' },
      Maiming: { slotWord: 'Mail' },
    }),
  },
  'dt-strayborough-deadwalk': {
    dutyId: 'dt-strayborough-deadwalk',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('dt-strayborough-deadwalk', 'Strayborough', 690, 'Boss Chests'),
  },
  'dt-tender-valley': {
    dutyId: 'dt-tender-valley',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('dt-tender-valley', 'Tender Valley', 690, 'Boss Chests'),
  },
  'dt-yuweyawata': {
    dutyId: 'dt-yuweyawata',
    rareDrops: [],
    gearDrops: makeRoleGearSet('dt-yuweyawata', 705, 'Boss Chests', [
      { role: 'Fending', slot: 'Head', name: 'Yuweyawata Helm of Fending' },
      { role: 'Maiming', slot: 'Head', name: 'Yuweyawata Cap of Maiming', itemId: 44555 },
      { role: 'Striking', slot: 'Body', name: 'Yuweyawata Coat of Striking' },
      { role: 'Scouting', slot: 'Body', name: 'Yuweyawata Coat of Scouting' },
      { role: 'Aiming', slot: 'Head', name: 'Yuweyawata Cap of Aiming', itemId: 44565 },
      { role: 'Casting', slot: 'Head', name: 'Yuweyawata Hat of Casting', itemId: 44580 },
      { role: 'Healing', slot: 'Head', name: 'Yuweyawata Hat of Healing', itemId: 44575 },
    ]),
  },
  'dt-worqor-lar-dor-ex': {
    dutyId: 'dt-worqor-lar-dor-ex',
    rareDrops: makeRare('dt-worqor-lar-dor-ex', 'Worqor Lar Dor (Extreme)', 'Dawntrail', 'trials', [
      { name: 'Wings of Resolve', itemId: 43594, category: 'Mounts', dropSource: 'Valigarmanda Chest', dropRateNote: 'Rare Mount Drop · Also 99 Totems' },
      { name: 'Valigarmanda Card', itemId: 43869, category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
    ]),
    gearDrops: makeCofferGearDrops(
      'dt-worqor-lar-dor-ex',
      'Skyruin',
      'Weapon Coffer',
      710,
      'Boss Coffer (Auto-matches any owned Skyruin weapon)',
      'Skyruin ',
      'weapon',
      { grantedIdsByRole: { Fending: [42786], Casting: [42779, 42780], Healing: [42778, 42781] } }
    ),
  },
  'dt-everkeep-ex': {
    dutyId: 'dt-everkeep-ex',
    rareDrops: makeRare('dt-everkeep-ex', 'Everkeep (Extreme)', 'Dawntrail', 'trials', [
      { name: 'Wings of Ruin', itemId: 43593, category: 'Mounts', dropSource: 'Zoraal Ja Chest', dropRateNote: 'Rare Mount Drop · Also 99 Totems' },
      { name: 'Zoraal Ja Card', itemId: 43870, category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
    ]),
    gearDrops: [],
  },
  'dt-interphos-ex': {
    dutyId: 'dt-interphos-ex',
    rareDrops: makeRare('dt-interphos-ex', "The Minstrel's Ballad: Sphene's Burden", 'Dawntrail', 'trials', [
      { name: 'Wings of Eternity', itemId: 44499, category: 'Mounts', dropSource: 'Queen Eternal Chest', dropRateNote: 'Rare Mount Drop · Also 99 Totems' },
      { name: 'Sphene Card', itemId: 43876, category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
    ]),
    gearDrops: makeCofferGearDrops(
      'dt-interphos-ex',
      'Queen Eternal',
      'Weapon Coffer',
      725,
      'Boss Weapon Chest (Auto-matches any owned Eternal weapon)',
      '',
      'weapon',
      { containsMatch: [' Eternal'] }
    ),
  },
  'dt-recollection-ex': {
    dutyId: 'dt-recollection-ex',
    rareDrops: makeRare('dt-recollection-ex', 'Recollection (Extreme)', 'Dawntrail', 'trials', [
      { name: 'Wings of the Knighthood', itemId: 47976, category: 'Mounts', dropSource: 'Zelenia Chest', dropRateNote: 'Rare Mount Drop · Also 99 Totems' },
      { name: 'Zelenia Card', itemId: 47998, category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
    ]),
    gearDrops: makeCofferGearDrops(
      'dt-recollection-ex',
      'Queensknight',
      'Weapon Coffer',
      745,
      'Boss Weapon Chest (Auto-matches any owned Queensknight weapon)',
      'Queensknight ',
      'weapon'
    ),
  },
  'dt-aac-light-heavyweight': {
    dutyId: 'dt-aac-light-heavyweight',
    rareDrops: makeRare('dt-aac-light-heavyweight', 'AAC Light-heavyweight Tier (M1–M4)', 'Dawntrail', 'raids', [
      { name: 'Monowheel S1 Identification Key', itemId: 43597, category: 'Mounts', dropSource: 'M4S Chest', dropRateNote: 'Guaranteed Savage Drop' },
      { name: 'Bee My Honey Orchestrion Roll', itemId: 44306, category: 'Orchestrion Rolls', dropSource: 'M2N / M2S Chest' },
    ]),
    gearDrops: makeCofferGearDrops(
      'dt-aac-light-heavyweight',
      "Dark Horse Champion's",
      'Chest Coffer',
      730,
      "M4S Coffer (Auto-matches any Dark Horse Champion piece)",
      "Dark Horse Champion's ",
      'armor'
    ),
  },
  'dt-aac-cruiserweight': {
    dutyId: 'dt-aac-cruiserweight',
    rareDrops: [],
    gearDrops: makeCofferGearDrops(
      'dt-aac-cruiserweight',
      'Cruiserweight',
      'Weapon Coffer',
      760,
      'M8S Savage Weapon Coffer',
      'Cruiserweight ',
      'weapon'
    ),
  },
  'dt-aac-heavyweight': {
    dutyId: 'dt-aac-heavyweight',
    rareDrops: [],
    gearDrops: makeCofferGearDrops(
      'dt-aac-heavyweight',
      'Heavyweight',
      'Weapon Coffer',
      790,
      'M12S Savage Weapon Coffer',
      'Heavyweight ',
      'weapon'
    ),
  },
  'dt-jeuno-first-walk': {
    dutyId: 'dt-jeuno-first-walk',
    rareDrops: makeRare('dt-jeuno-first-walk', 'Jeuno: The First Walk', 'Dawntrail', 'raids', [
      { name: 'Wind-up Gulool Ja Ja', itemId: 47963, category: 'Minions', dropSource: 'Shadow Lord Alliance Coffer' },
    ]),
    gearDrops: makeRoleBodyGearDrops('dt-jeuno-first-walk', "Ark Angel's", 720, 'Alliance Raid Chests', {
      Fending: { slotWord: 'Armor' },
      Maiming: { slotWord: 'Armor' },
      Striking: { slotWord: 'Armor' },
      Scouting: { slotWord: 'Armor' },
      Aiming: { slotWord: 'Armor' },
      Casting: { slotWord: 'Armor' },
      Healing: { slotWord: 'Armor' },
    }),
  },
  'dt-occult-crescent': {
    dutyId: 'dt-occult-crescent',
    rareDrops: [],
    gearDrops: makeCofferGearDrops(
      'dt-occult-crescent',
      'Arcanaut',
      'Armor Coffer',
      745,
      'South Horn Field Operation Exchange & Coffers',
      'Arcanaut ',
      'armor'
    ),
  },

  // =========================================================================
  // ENDWALKER
  // =========================================================================
  'ew-tower-of-zot': {
    dutyId: 'ew-tower-of-zot',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('ew-tower-of-zot', 'Imperial', 520, 'Boss Chests', {
      Fending: { slotWord: 'Coat', itemId: 34326 },
      Aiming: { slotWord: 'Coat', itemId: 34341 },
      Casting: { slotWord: 'Coat' },
      Healing: { slotWord: 'Coat' },
    }),
  },
  'ew-tower-of-babil': {
    dutyId: 'ew-tower-of-babil',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('ew-tower-of-babil', 'Imperial Shadow', 530, 'Boss Chests'),
  },
  'ew-vanaspati': {
    dutyId: 'ew-vanaspati',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('ew-vanaspati', 'Palaka', 536, 'Boss Chests', {
      Fending: { slotWord: 'Jacket', itemId: 34476 },
      Maiming: { slotWord: 'Vest' },
      Striking: { slotWord: 'Vest' },
      Scouting: { slotWord: 'Vest' },
      Aiming: { slotWord: 'Vest' },
      Casting: { slotWord: 'Vest' },
      Healing: { slotWord: 'Vest' },
    }),
  },
  'ew-ktisis-hyperboreia': {
    dutyId: 'ew-ktisis-hyperboreia',
    rareDrops: makeRare('ew-ktisis-hyperboreia', 'Ktisis Hyperboreia', 'Endwalker', 'dungeons', [
      { name: 'Caduceus', itemId: 35983, category: 'Minions', dropSource: 'Hermes Final Chest', dropRateNote: 'Rare Dungeon Minion' },
    ]),
    gearDrops: makeRoleBodyGearDrops('ew-ktisis-hyperboreia', 'Ktiseos', 542, 'Boss Chests', {
      Fending: { slotWord: 'Coat', itemId: 34626 },
      Casting: { slotWord: 'Robe' },
      Healing: { slotWord: 'Robe' },
    }),
  },
  'ew-the-dead-ends': {
    dutyId: 'ew-the-dead-ends',
    rareDrops: makeRare('ew-the-dead-ends', 'The Dead Ends', 'Endwalker', 'dungeons', [
      { name: 'Starbird', itemId: 35975, category: 'Minions', dropSource: 'Ra-la Final Boss Chest', dropRateNote: 'Rare Dungeon Minion' },
      { name: 'Endwalker – Footfalls Orchestrion Roll', itemId: 36370, category: 'Orchestrion Rolls', dropSource: 'Endwalker Finale / Chest' },
    ]),
    gearDrops: makeRoleRingGearDrops('ew-the-dead-ends', 'Ktema', 560, 'Boss & Treasure Chests'),
  },
  'ew-alzadaals-legacy': {
    dutyId: 'ew-alzadaals-legacy',
    rareDrops: [],
    gearDrops: makeRoleGearSet('ew-alzadaals-legacy', 575, 'Boss Chests', [
      { role: 'Fending', slot: 'Body', name: 'Darbar Jacket of Fending' },
      { role: 'Maiming', slot: 'Body', name: 'Darbar Jacket of Maiming' },
      { role: 'Striking', slot: 'Body', name: 'Darbar Doublet of Striking' },
      { role: 'Scouting', slot: 'Body', name: 'Darbar Doublet of Scouting' },
      { role: 'Aiming', slot: 'Body', name: 'Darbar Coat of Aiming', itemId: 37185 },
      { role: 'Casting', slot: 'Head', name: 'Darbar Hat of Casting', itemId: 37202 },
      { role: 'Healing', slot: 'Body', name: 'Darbar Coat of Healing', itemId: 37197 },
    ]),
  },
  'ew-fell-court-troia': {
    dutyId: 'ew-fell-court-troia',
    rareDrops: [],
    gearDrops: makeRoleGearSet('ew-fell-court-troia', 595, 'Boss Chests', [
      { role: 'Fending', slot: 'Legs', name: 'Troian Hose of Fending', itemId: 38159 },
      { role: 'Maiming', slot: 'Legs', name: 'Troian Hose of Maiming', itemId: 38164 },
      { role: 'Striking', slot: 'Body', name: 'Troian Top of Striking' },
      { role: 'Scouting', slot: 'Body', name: 'Troian Top of Scouting' },
      { role: 'Aiming', slot: 'Ring', name: 'Troian Ring of Aiming', itemId: 38208 },
      { role: 'Casting', slot: 'Head', name: 'Troian Hat of Casting', itemId: 38186 },
      { role: 'Healing', slot: 'Head', name: 'Troian Hat of Healing', itemId: 38181 },
    ]),
  },
  'ew-lapis-manalis': {
    dutyId: 'ew-lapis-manalis',
    rareDrops: [],
    gearDrops: makeRoleGearSet('ew-lapis-manalis', 605, 'Boss Chests', [
      { role: 'Fending', slot: 'Body', name: 'Manalis Mail of Fending', itemId: 38958 },
      { role: 'Maiming', slot: 'Body', name: 'Manalis Coat of Maiming' },
      { role: 'Striking', slot: 'Body', name: 'Manalis Mail of Striking' },
      { role: 'Scouting', slot: 'Body', name: 'Manalis Mail of Scouting' },
      { role: 'Aiming', slot: 'Ring', name: 'Manalis Ring of Aiming', itemId: 39009 },
      { role: 'Casting', slot: 'Head', name: 'Manalis Hat of Casting', itemId: 38987 },
      { role: 'Healing', slot: 'Head', name: 'Manalis Hat of Healing', itemId: 38982 },
    ]),
  },
  'ew-mothercrystal-ex': {
    dutyId: 'ew-mothercrystal-ex',
    rareDrops: makeRare('ew-mothercrystal-ex', 'The Dark Inside & The Mothercrystal (Extreme)', 'Endwalker', 'trials', [
      { name: 'Zodiark Card', itemId: 36282, category: 'Triple Triad Cards', dropSource: 'The Dark Inside' },
      { name: 'Hydaelyn Card', itemId: 36283, category: 'Triple Triad Cards', dropSource: 'The Mothercrystal' },
    ]),
    gearDrops: makeCofferGearDrops(
      'ew-mothercrystal-ex',
      'Divine Light',
      'Weapon Coffer',
      580,
      'Boss Weapon Chest (Auto-matches any Divine Light weapon)',
      'Divine Light ',
      'weapon'
    ),
  },
  'ew-final-day-ex': {
    dutyId: 'ew-final-day-ex',
    rareDrops: makeRare('ew-final-day-ex', "The Minstrel's Ballad: Endsinger's Aria", 'Endwalker', 'trials', [
      { name: 'Bluefeather Lynx Flute', itemId: 36912, category: 'Mounts', dropSource: 'Endsinger Chest', dropRateNote: 'Rare Mount · Also 99 Totems' },
      { name: 'Endsinger Card', itemId: 37343, category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
    ]),
    gearDrops: makeCofferGearDrops(
      'ew-final-day-ex',
      'Bluefeather',
      'Weapon Coffer',
      595,
      'Boss Weapon Chest (Auto-matches any owned Bluefeather weapon)',
      'Bluefeather ',
      'weapon',
      { grantedIdsByRole: { Fending: [36923, 36925], Striking: [36924], Casting: [36932], Healing: [36931] } }
    ),
  },
  'ew-storms-crown-ex': {
    dutyId: 'ew-storms-crown-ex',
    rareDrops: makeRare('ew-storms-crown-ex', "Storm's Crown (Extreme)", 'Endwalker', 'trials', [
      { name: 'Barbariccia Card', itemId: 38437, category: 'Triple Triad Cards', dropSource: "Storm's Crown Reward" },
      { name: 'Wind-up Barbariccia', itemId: 40380, category: 'Minions', dropSource: "Storm's Crown / Crafted" },
    ]),
    gearDrops: makeCofferGearDrops(
      'ew-storms-crown-ex',
      'Windswept',
      'Weapon Coffer',
      615,
      'Boss Weapon Chest (Auto-matches any owned Windswept weapon)',
      'Windswept ',
      'weapon',
      { grantedIdsByRole: { Maiming: [37859], Striking: [37857], Aiming: [37860], Casting: [37865], Healing: [37864] } }
    ),
  },
  'ew-mount-ordeals-ex': {
    dutyId: 'ew-mount-ordeals-ex',
    rareDrops: [],
    gearDrops: makeCofferGearDrops(
      'ew-mount-ordeals-ex',
      'Flamecloaked',
      'Weapon Coffer',
      625,
      'Boss Weapon Chest (Auto-matches any owned Flamecloaked weapon)',
      'Flamecloaked ',
      'weapon',
      { grantedIdsByRole: { Fending: [39137], Casting: [39133, 39134], Healing: [39132, 39135] } }
    ),
  },
  'ew-voidcast-dais-ex': {
    dutyId: 'ew-voidcast-dais-ex',
    rareDrops: makeRare('ew-voidcast-dais-ex', 'The Voidcast Dais (Extreme)', 'Endwalker', 'trials', [
      { name: 'Golbez Card', itemId: 40611, category: 'Triple Triad Cards', dropSource: 'Voidcast Dais Reward' },
      { name: 'Wind-up Golbez', itemId: 41477, category: 'Minions', dropSource: 'Voidcast Dais / Crafted' },
    ]),
    gearDrops: makeCofferGearDrops(
      'ew-voidcast-dais-ex',
      'Voidcast',
      'Weapon Coffer',
      645,
      'Boss Weapon Chest (Auto-matches any owned Voidcast weapon)',
      'Voidcast ',
      'weapon',
      { grantedIdsByRole: { Maiming: [39943], Striking: [39941], Casting: [39949, 39950], Healing: [39948] } }
    ),
  },
  'ew-abyssal-fracture-ex': {
    dutyId: 'ew-abyssal-fracture-ex',
    rareDrops: makeRare('ew-abyssal-fracture-ex', 'The Abyssal Fracture (Extreme)', 'Endwalker', 'trials', [
      { name: 'Zeromus Card', itemId: 41396, category: 'Triple Triad Cards', dropSource: 'Abyssal Fracture Reward' },
    ]),
    gearDrops: makeCofferGearDrops(
      'ew-abyssal-fracture-ex',
      'Voidvessel',
      'Weapon Coffer',
      655,
      'Boss Weapon Chest (Auto-matches any Voidvessel weapon)',
      'Voidvessel ',
      'weapon'
    ),
  },
  'ew-pandaemonium-asphodelos': {
    dutyId: 'ew-pandaemonium-asphodelos',
    rareDrops: [],
    gearDrops: [
      {
        id: 'ew-asph-direct',
        itemId: 35266,
        name: 'Asphodelos Chiton of Fending',
        role: 'Fending',
        slot: 'Body',
        itemLevel: 600,
        dropSource: 'P4S Boss Coffer',
      },
      ...makeCofferGearDrops(
        'ew-pandaemonium-asphodelos',
        'Asphodelos',
        'Armor Coffer',
        600,
        'Asphodelos Savage Coffer (Auto-matches any Asphodelos piece)',
        'Asphodelos ',
        'armor'
      ),
    ],
  },
  'ew-pandaemonium-abyssos': {
    dutyId: 'ew-pandaemonium-abyssos',
    rareDrops: makeRare('ew-pandaemonium-abyssos', 'Pandaemonium: Abyssos (P5–P8)', 'Endwalker', 'raids', [
      { name: 'Scream Orchestrion Roll', itemId: 38634, category: 'Orchestrion Rolls', dropSource: 'P6N / P7N Chest Drop' },
      { name: 'White Stone Black Orchestrion Roll', itemId: 38636, category: 'Orchestrion Rolls', dropSource: 'P8N / P8S Chest Drop' },
      { name: 'Wind-up Aidoneus', itemId: 39484, category: 'Minions', dropSource: 'P8S Guaranteed Drop' },
    ]),
    gearDrops: [
      {
        id: 'ew-aby-direct',
        itemId: 38102,
        name: 'Abyssos Cuirass of Fending',
        role: 'Fending',
        slot: 'Body',
        itemLevel: 630,
        dropSource: 'P8S Boss Coffer',
      },
      ...makeCofferGearDrops(
        'ew-pandaemonium-abyssos',
        'Abyssos',
        'Armor Coffer',
        630,
        'Abyssos Savage Coffer (Auto-matches any Abyssos piece)',
        'Abyssos ',
        'armor'
      ),
    ],
  },
  'ew-pandaemonium-anabaseios': {
    dutyId: 'ew-pandaemonium-anabaseios',
    rareDrops: [],
    gearDrops: [
      {
        id: 'ew-ana-direct',
        itemId: 39975,
        name: 'Anabaseios Hat of Aiming',
        role: 'Aiming',
        slot: 'Head',
        itemLevel: 640,
        dropSource: 'P10N–P12N / Savage',
      },
      ...makeCofferGearDrops(
        'ew-pandaemonium-anabaseios',
        'Ascension',
        'Weapon Coffer',
        665,
        'P12S Weapon Coffer (Auto-matches any "... of Ascension" weapon)',
        '',
        'weapon',
        { containsMatch: ['of Ascension'], grantedIdsByRole: { Casting: [40174], Healing: [40173] } }
      ),
    ],
  },
  'ew-myths-aglaia': {
    dutyId: 'ew-myths-aglaia',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('ew-myths-aglaia', 'Panthean', 590, 'Alliance Raid Boss Chests', {
      Fending: { slotWord: 'Mail' },
      Maiming: { slotWord: 'Mail' },
      Aiming: { slotWord: 'Mail', itemId: 37147 },
    }),
  },
  'ew-myths-euphrosyne': {
    dutyId: 'ew-myths-euphrosyne',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('ew-myths-euphrosyne', 'Hypostatic', 620, 'Alliance Raid Boss Chests', {
      Fending: { slotWord: 'Mail', itemId: 39090 },
      Maiming: { slotWord: 'Mail', itemId: 39095 },
      Aiming: { slotWord: 'Tunic', itemId: 39105 },
    }),
  },
  'ew-myths-thaleia': {
    dutyId: 'ew-myths-thaleia',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('ew-myths-thaleia', 'Theogonic', 650, 'Alliance Raid Boss Chests', {
      Fending: { slotWord: 'Mail', itemId: 40898 },
      Maiming: { slotWord: 'Mail', itemId: 40903 },
      Healing: { slotWord: 'Robe', itemId: 40923 },
    }),
  },
  'ew-sildihn-subterrane': {
    dutyId: 'ew-sildihn-subterrane',
    rareDrops: makeRare('ew-sildihn-subterrane', "The Sil'dihn Subterrane & Criterion", 'Endwalker', 'field_operations', [
      { name: 'Sponge Silkie', itemId: 38451, category: 'Minions', dropSource: 'Silkie Variant Chest' },
      { name: 'Silkie Whistle', itemId: 38462, icon: xivapiIcon('026000', '026039'), category: 'Mounts', dropSource: 'Trisassant Exchange / Criterion' },
    ], '6.25'),
    gearDrops: [],
  },
  'ew-mount-rokkon': {
    dutyId: 'ew-mount-rokkon',
    rareDrops: makeRare('ew-mount-rokkon', 'Mount Rokkon (Variant & Criterion)', 'Endwalker', 'field_operations', [
      { name: 'Rose-colored Glasses', itemId: 40364, icon: xivapiIcon('058000', '058033'), category: 'Fashion Accessories', dropSource: 'Rokkon Potsherd Exchange' },
      { name: 'Shishioji Whistle', itemId: 40388, icon: xivapiIcon('026000', '026039'), category: 'Mounts', dropSource: 'Criterion Clear / Potsherd Exchange' },
      { name: "Mount Rokkon Framer's Kit", itemId: 40509, icon: xivapiIcon('026000', '026625'), category: 'Fashion Accessories', dropSource: 'Variant Dungeon Reward' },
    ], '6.45'),
    gearDrops: [],
  },
  'ew-aloalo-island': {
    dutyId: 'ew-aloalo-island',
    rareDrops: makeRare('ew-aloalo-island', 'Aloalo Island (Variant & Criterion)', 'Endwalker', 'field_operations', [
      { name: 'Black-bordered Spectacles', itemId: 37487, icon: xivapiIcon('058000', '058026'), category: 'Fashion Accessories', dropSource: 'Aloalo Potsherd Exchange' },
      { name: 'Quetzalcoatl Whistle', itemId: 41495, icon: xivapiIcon('026000', '026039'), category: 'Mounts', dropSource: 'Aloalo Criterion Drop' },
    ], '6.51'),
    gearDrops: [],
  },

  // =========================================================================
  // SHADOWBRINGERS
  // =========================================================================
  'shb-holminster-switch': {
    dutyId: 'shb-holminster-switch',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('shb-holminster-switch', 'Lakeland', 390, 'Boss Chests', {
      Fending: { slotWord: 'Coat', itemId: 25727 },
      Aiming: { slotWord: 'Coat', itemId: 25745 },
      Casting: { slotWord: 'Coat' },
      Healing: { slotWord: 'Coat' },
    }),
  },
  'shb-qitana-ravel': {
    dutyId: 'shb-qitana-ravel',
    rareDrops: [],
    gearDrops: makeRoleGearSet('shb-qitana-ravel', 406, 'Boss Chests', [
      { role: 'Fending', slot: 'Weapon', name: "Ravel Keeper's Axe", itemId: 26030 },
      { role: 'Maiming', slot: 'Weapon', name: "Ravel Keeper's Halberd" },
      { role: 'Striking', slot: 'Weapon', name: "Ravel Keeper's Knuckles" },
      { role: 'Scouting', slot: 'Weapon', name: "Ravel Keeper's Knives" },
      { role: 'Aiming', slot: 'Weapon', name: "Ravel Keeper's Bow", itemId: 26032 },
      { role: 'Casting', slot: 'Weapon', name: "Ravel Keeper's Rod" },
      { role: 'Healing', slot: 'Weapon', name: "Ravel Keeper's Cane" },
    ]),
  },
  'shb-malikahs-well': {
    dutyId: 'shb-malikahs-well',
    rareDrops: [],
    gearDrops: makeRoleGearSet('shb-malikahs-well', 412, 'Boss Chests', [
      { role: 'Fending', slot: 'Weapon', name: 'Nabaath Axe', itemId: 26190 },
      { role: 'Maiming', slot: 'Weapon', name: 'Nabaath Lance' },
      { role: 'Striking', slot: 'Weapon', name: 'Nabaath Knuckles' },
      { role: 'Scouting', slot: 'Weapon', name: 'Nabaath Daggers' },
      { role: 'Aiming', slot: 'Weapon', name: 'Nabaath Bow', itemId: 26192 },
      { role: 'Casting', slot: 'Weapon', name: 'Nabaath Rod' },
      { role: 'Healing', slot: 'Weapon', name: 'Nabaath Cane' },
    ]),
  },
  'shb-grand-cosmos': {
    dutyId: 'shb-grand-cosmos',
    rareDrops: makeRare('shb-grand-cosmos', 'The Grand Cosmos', 'Shadowbringers', 'dungeons', [
      { name: 'Little Leannan', itemId: 28626, category: 'Minions', dropSource: 'Lugus Final Chest' },
    ]),
    gearDrops: makeFullArmorGear('shb-grand-cosmos', 'Warg', 445, 'Grand Cosmos Boss Chests'),
  },
  'shb-heroes-gauntlet': {
    dutyId: 'shb-heroes-gauntlet',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('shb-heroes-gauntlet', 'Shadowless', 475, 'Boss Chests', {
      Fending: { slotWord: 'Coat', itemId: 30617 },
      Maiming: { slotWord: 'Coat' },
      Striking: { slotWord: 'Coat' },
      Scouting: { slotWord: 'Coat' },
      Aiming: { slotWord: 'Coat' },
      Casting: { slotWord: 'Robe' },
      Healing: { slotWord: 'Robe' },
    }),
  },
  'shb-matoyas-relict': {
    dutyId: 'shb-matoyas-relict',
    rareDrops: [],
    gearDrops: makeRoleGearSet('shb-matoyas-relict', 485, 'Boss Chests', [
      { role: 'Fending', slot: 'Body', name: 'Heirloom Jacket of Fending' },
      { role: 'Maiming', slot: 'Body', name: 'Heirloom Jacket of Maiming' },
      { role: 'Striking', slot: 'Body', name: 'Heirloom Jacket of Striking' },
      { role: 'Scouting', slot: 'Body', name: 'Heirloom Jacket of Scouting' },
      { role: 'Aiming', slot: 'Head', name: 'Heirloom Beret of Aiming', itemId: 32596 },
      { role: 'Casting', slot: 'Head', name: 'Heirloom Hat of Casting', itemId: 32614 },
      { role: 'Healing', slot: 'Head', name: 'Heirloom Hat of Healing', itemId: 32608 },
    ]),
  },
  'shb-paglthan': {
    dutyId: 'shb-paglthan',
    rareDrops: [],
    gearDrops: makeRoleGearSet('shb-paglthan', 505, 'Boss Chests', [
      { role: 'Fending', slot: 'Body', name: "Paglth'an Jacket of Fending" },
      { role: 'Maiming', slot: 'Head', name: "Paglth'an Helm of Maiming", itemId: 33506 },
      { role: 'Striking', slot: 'Body', name: "Paglth'an Chestpiece of Striking" },
      { role: 'Scouting', slot: 'Body', name: "Paglth'an Chestpiece of Scouting" },
      { role: 'Aiming', slot: 'Feet', name: "Paglth'an Boots of Aiming", itemId: 33522 },
      { role: 'Casting', slot: 'Body', name: "Paglth'an Chestwrap of Casting" },
      { role: 'Healing', slot: 'Body', name: "Paglth'an Chestwrap of Healing" },
    ]),
  },
  'shb-hades-ex': {
    dutyId: 'shb-hades-ex',
    rareDrops: makeRare('shb-hades-ex', "The Minstrel's Ballad: Hades's Elegy", 'Shadowbringers', 'trials', [
      { name: 'Shadow Gwiber Trumpet', category: 'Mounts', dropSource: 'Hades Chest', dropRateNote: 'Rare Mount · Also 99 Totems' },
    ]),
    gearDrops: makeCofferGearDrops(
      'shb-hades-ex',
      'Hades',
      'Weapon Coffer',
      465,
      'Boss Weapon Chest (Auto-matches any Hades weapon)',
      'Hades ',
      'weapon'
    ),
  },
  'shb-seat-of-sacrifice-ex': {
    dutyId: 'shb-seat-of-sacrifice-ex',
    rareDrops: makeRare('shb-seat-of-sacrifice-ex', 'The Seat of Sacrifice (Extreme)', 'Shadowbringers', 'trials', [
      { name: 'Gwiber of Light Trumpet', itemId: 30863, category: 'Mounts', dropSource: 'Warrior of Light Chest', dropRateNote: 'Rare Mount · Also 99 Totems' },
      { name: "Shadowbringers Y'shtola Card", itemId: 26773, category: 'Triple Triad Cards', dropSource: 'Duty Reward' },
      { name: 'Shadowbringers Urianger Card', itemId: 26774, category: 'Triple Triad Cards', dropSource: 'Duty Reward' },
    ]),
    gearDrops: [],
  },
  'shb-sorrow-of-werlyt-ex': {
    dutyId: 'shb-sorrow-of-werlyt-ex',
    rareDrops: makeRare('shb-sorrow-of-werlyt-ex', 'Sorrow of Werlyt Trials (Ruby / Emerald / Diamond)', 'Shadowbringers', 'trials', [
      { name: 'Ruby Gwiber Trumpet', category: 'Mounts', dropSource: 'Cinder Drift (Extreme)' },
      { name: 'Emerald Gwiber Trumpet', category: 'Mounts', dropSource: 'Castrum Marinum (Extreme)' },
      { name: 'Diamond Gwiber Trumpet', category: 'Mounts', dropSource: 'The Cloud Deck (Extreme)' },
    ]),
    gearDrops: makeCofferGearDrops(
      'shb-sorrow-of-werlyt-ex',
      'Diamond',
      'Weapon Coffer',
      525,
      'The Cloud Deck Coffer (Auto-matches any Diamond weapon)',
      'Diamond ',
      'weapon'
    ),
  },
  'shb-eden-raids': {
    dutyId: 'shb-eden-raids',
    rareDrops: makeRare('shb-eden-raids', "Eden's Gate & Eden's Verse (E1–E8)", 'Shadowbringers', 'raids', [
      { name: 'A Long Fall Orchestrion Roll', itemId: 27912, category: 'Orchestrion Rolls', dropSource: 'E4N / E4S Chest Drop' },
      { name: 'Insatiable Orchestrion Roll', itemId: 27918, category: 'Orchestrion Rolls', dropSource: 'Eden Boss Chest Drop' },
      { name: 'Tomorrow and Tomorrow Orchestrion Roll', itemId: 27904, category: 'Orchestrion Rolls', dropSource: 'E1–E4 Quest & Chest' },
      { name: 'Return to Oblivion Orchestrion Roll', itemId: 30250, category: 'Orchestrion Rolls', dropSource: 'E8N / E8S Chest Drop' },
    ]),
    gearDrops: makeCofferGearDrops(
      'shb-eden-raids',
      'Edenchoir',
      'Gear Coffer',
      500,
      'Eden Savage Coffer (Auto-matches any Edenchoir armor piece)',
      'Edenchoir ',
      'armor'
    ),
  },
  'shb-edens-promise': {
    dutyId: 'shb-edens-promise',
    rareDrops: [],
    gearDrops: makeCofferGearDrops(
      'shb-edens-promise',
      'Edenmorn',
      'Weapon Coffer',
      535,
      'E12S Weapon Coffer (Auto-matches any owned Edenmorn weapon)',
      'Edenmorn ',
      'weapon',
      {
        grantedIdsByRole: {
          Fending: [32293],
          Striking: [32277],
          Aiming: [32283],
          Casting: [32285, 32286, 32290],
          Healing: [32284, 32287],
        },
      }
    ),
  },
  'shb-yorha-dark-apocalypse': {
    dutyId: 'shb-yorha-dark-apocalypse',
    rareDrops: makeRare('shb-yorha-dark-apocalypse', 'YoRHa: Dark Apocalypse (Copied / Bunker / Tower)', 'Shadowbringers', 'raids', [
      { name: 'Pod 054', itemId: 28629, category: 'Minions', dropSource: 'Copied Factory Final Coffer' },
      { name: 'Pod 316', itemId: 28630, category: 'Minions', dropSource: 'Copied Factory Final Coffer' },
      { name: '2B Automaton', itemId: 30881, category: 'Minions', dropSource: "The Puppets' Bunker Final Coffer" },
      { name: '2B Card', itemId: 33341, category: 'Triple Triad Cards', dropSource: "Paradigm's Breach Coffer" },
    ]),
    gearDrops: makeRoleBodyGearDrops('shb-yorha-dark-apocalypse', 'YoRHa Type-51', 520, 'Alliance Raid Chests', {
      Fending: { slotWord: 'Jacket' },
      Maiming: { slotWord: 'Jacket' },
      Striking: { slotWord: 'Jacket' },
      Scouting: { slotWord: 'Jacket' },
      Aiming: { slotWord: 'Jacket' },
    }),
  },
  'shb-bozja-zadnor': {
    dutyId: 'shb-bozja-zadnor',
    rareDrops: makeRare('shb-bozja-zadnor', 'The Bozjan Southern Front & Zadnor', 'Shadowbringers', 'field_operations', [
      { name: 'Gabriel α Identification Key', itemId: 30861, category: 'Mounts', dropSource: 'Bozjan Lockbox' },
      { name: 'Gabriel Mark III Identification Key', itemId: 32846, category: 'Mounts', dropSource: 'The Dalriada / Zadnor Lockbox' },
    ]),
    gearDrops: makeRoleBodyGearDrops('shb-bozja-zadnor', 'Bozjan', 525, 'Bozjan Coins & Castrum Lacus Litore', {
      Casting: { slotWord: 'Coat' },
      Healing: { slotWord: 'Coat' },
    }),
  },

  // =========================================================================
  // STORMBLOOD
  // =========================================================================
  'sb-ala-mhigo-kugane': {
    dutyId: 'sb-ala-mhigo-kugane',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('sb-ala-mhigo-kugane', 'Arhat', 300, 'Boss Chests', {
      Fending: { slotWord: 'Hara-ate' },
      Maiming: { slotWord: 'Hara-ate' },
      Striking: { slotWord: 'Togi' },
      Scouting: { slotWord: 'Togi' },
      Aiming: { slotWord: 'Togi' },
      Casting: { slotWord: 'Dogi' },
      Healing: { slotWord: 'Dogi' },
    }),
  },
  'sb-swallows-compass': {
    dutyId: 'sb-swallows-compass',
    rareDrops: [],
    gearDrops: makeRoleGearSet('sb-swallows-compass', 345, 'Boss Chests', [
      { role: 'Fending', slot: 'Body', name: "Bonewicca Protector's Coat" },
      { role: 'Maiming', slot: 'Body', name: "Bonewicca Skinner's Mail", itemId: 22755 },
      { role: 'Striking', slot: 'Body', name: "Bonewicca Wildling's Jacket" },
      { role: 'Scouting', slot: 'Body', name: "Bonewicca Shadow's Chestpiece" },
      { role: 'Aiming', slot: 'Body', name: "Bonewicca Tracker's Coat" },
      { role: 'Casting', slot: 'Body', name: "Bonewicca Whisperer's Jacket" },
      { role: 'Healing', slot: 'Body', name: "Bonewicca Soother's Chestpiece" },
    ]),
  },
  'sb-the-burn': {
    dutyId: 'sb-the-burn',
    rareDrops: [],
    gearDrops: makeRoleRingGearDrops('sb-the-burn', "Royal Volunteer's", 355, 'Boss Chests', { Aiming: 23765 }),
  },
  'sb-shinryu-ex': {
    dutyId: 'sb-shinryu-ex',
    rareDrops: makeRare('sb-shinryu-ex', "The Minstrel's Ballad: Shinryu's Domain", 'Stormblood', 'trials', [
      { name: 'Shinryu Card', itemId: 20254, category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
    ]),
    gearDrops: makeCofferGearDrops(
      'sb-shinryu-ex',
      "Shinryu's",
      'Weapon Coffer',
      335,
      "Boss Chest (Auto-matches any owned Shinryu's weapon)",
      "Shinryu's ",
      'weapon',
      { grantedIdsByRole: { Maiming: [20946], Striking: [20944], Casting: [20952], Healing: [20951, 20954] } }
    ),
  },
  'sb-byakko-ex': {
    dutyId: 'sb-byakko-ex',
    rareDrops: makeRare('sb-byakko-ex', 'The Jade Stoa (Byakko Extreme)', 'Stormblood', 'trials', [
      { name: 'Byakko Cub', itemId: 21920, category: 'Minions', dropSource: 'Byakko Drop / Crafted' },
      { name: 'Byakko Card', itemId: 22384, category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
    ]),
    gearDrops: makeCofferGearDrops(
      'sb-byakko-ex',
      "Byakko's",
      'Weapon Coffer',
      355,
      "Boss Chest (Auto-matches any owned Byakko's weapon)",
      "Byakko's ",
      'weapon',
      { grantedIdsByRole: { Striking: [21478], Casting: [21486], Healing: [21485] } }
    ),
  },
  'sb-tsukuyomi-ex': {
    dutyId: 'sb-tsukuyomi-ex',
    rareDrops: makeRare('sb-tsukuyomi-ex', "The Minstrel's Ballad: Tsukuyomi's Pain", 'Stormblood', 'trials', [
      { name: 'Tsukuyomi Card', itemId: 23051, category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
      { name: 'Wind-up Tsukuyomi', itemId: 23026, category: 'Minions', dropSource: 'Duty Drop / Crafted' },
    ]),
    gearDrops: makeCofferGearDrops(
      'sb-tsukuyomi-ex',
      "Tsukuyomi's",
      'Weapon Coffer',
      365,
      "Boss Chest (Auto-matches any owned Tsukuyomi's weapon)",
      "Tsukuyomi's ",
      'weapon',
      { grantedIdsByRole: { Maiming: [22855], Scouting: [22857], Casting: [22861], Healing: [22860, 22863] } }
    ),
  },
  'sb-suzaku-seiryu-ex': {
    dutyId: 'sb-suzaku-seiryu-ex',
    rareDrops: makeRare('sb-suzaku-seiryu-ex', "Hells' Kier & The Wreath of Snakes (Extreme)", 'Stormblood', 'trials', [
      { name: 'Suzaku Card', itemId: 23911, category: 'Triple Triad Cards', dropSource: "Hells' Kier" },
      { name: 'Seiryu Card', itemId: 24874, category: 'Triple Triad Cards', dropSource: 'The Wreath of Snakes' },
    ]),
    gearDrops: makeCofferGearDrops(
      'sb-suzaku-seiryu-ex',
      "Seiryu's",
      'Weapon Coffer',
      395,
      "Boss Chest (Auto-matches any owned Seiryu's weapon)",
      "Seiryu's ",
      'weapon',
      { grantedIdsByRole: { Maiming: [24475], Scouting: [24478], Casting: [24481], Healing: [24480, 24483] } }
    ),
  },
  'sb-omega-raids': {
    dutyId: 'sb-omega-raids',
    rareDrops: [],
    gearDrops: makeCofferGearDrops(
      'sb-omega-raids',
      'Omega',
      'Weapon Coffer',
      405,
      'Alphascape V4.0 Savage Coffer (Auto-matches any Omega weapon)',
      'Omega ',
      'weapon',
      { grantedIdsByRole: { Aiming: [23570] } }
    ),
  },
  'sb-return-to-ivalice': {
    dutyId: 'sb-return-to-ivalice',
    rareDrops: makeRare('sb-return-to-ivalice', 'Return to Ivalice (Rabanastre, Ridorana & Orbonne)', 'Stormblood', 'raids', [
      { name: 'Wind-up Ramza', itemId: 21061, category: 'Minions', dropSource: 'Rabanastre Final Coffer' },
      { name: 'Wind-up Mithra', itemId: 21917, category: 'Minions', dropSource: 'Ridorana Lighthouse Final Coffer' },
    ]),
    gearDrops: makeRoleGearSet('sb-return-to-ivalice', 390, 'Orbonne Monastery Boss Chests', [
      { role: 'Fending', slot: 'Body', name: "Ivalician Holy Knight's Armor" },
      { role: 'Maiming', slot: 'Body', name: "Ivalician Lancer's Armor" },
      { role: 'Striking', slot: 'Body', name: "Ivalician Brawler's Jacket" },
      { role: 'Scouting', slot: 'Body', name: "Ivalician Rogue's Jacket" },
      { role: 'Aiming', slot: 'Body', name: "Ivalician Archer's Jacket" },
      { role: 'Casting', slot: 'Body', name: "Ivalician Oracle's Coat" },
      { role: 'Healing', slot: 'Body', name: "Ivalician Astrologian's Coat" },
    ]),
  },
  'sb-eureka-hydatos': {
    dutyId: 'sb-eureka-hydatos',
    rareDrops: makeRare('sb-eureka-hydatos', 'The Forbidden Land, Eureka (Anemos – Baldesion Arsenal)', 'Stormblood', 'field_operations', [
      { name: 'Demi-Ozma', itemId: 24626, category: 'Mounts', dropSource: 'Baldesion Arsenal Clear' },
      { name: 'Eurekan Petrel Horn', itemId: 24630, category: 'Mounts', dropSource: 'Hydatos Bunny Chests' },
      { name: 'Wind-up Elvaan', itemId: 24000, category: 'Minions', dropSource: 'Pyros Lockbox / NM' },
      { name: 'Wailers and Waterwheels Orchestrion Roll', itemId: 14222, category: 'Orchestrion Rolls', dropSource: 'Eureka / Field Fate Drop' },
    ]),
    gearDrops: makeRoleBodyGearDrops('sb-eureka-hydatos', 'Elemental', 390, 'Eureka Expedition Artisan', {
      Fending: { slotWord: 'Armor' },
      Maiming: { slotWord: 'Armor' },
      Casting: { slotWord: 'Coat' },
      Healing: { slotWord: 'Coat' },
    }),
  },

  // =========================================================================
  // HEAVENSWARD
  // =========================================================================
  'hw-sohm-al-vault': {
    dutyId: 'hw-sohm-al-vault',
    rareDrops: makeRare('hw-sohm-al-vault', 'Sohm Al & The Vault', 'Heavensward', 'dungeons', [
      { name: 'Gaelikitten', itemId: 12054, category: 'Minions', dropSource: 'Sohm Al Final Chest' },
      { name: 'Unicolt', itemId: 12049, category: 'Minions', dropSource: 'The Vault Final Chest' },
    ]),
    gearDrops: makeRoleGearSet('hw-sohm-al-vault', 142, 'The Vault Boss Chests', [
      { role: 'Fending', slot: 'Head', name: "Halonic Friar's Helm", itemId: 11268 },
      { role: 'Healing', slot: 'Head', name: "Halonic Vicar's Helm", itemId: 11270 },
    ]),
  },
  'hw-gubal-neverreap': {
    dutyId: 'hw-gubal-neverreap',
    rareDrops: makeRare('hw-gubal-neverreap', 'The Great Gubal Library & Neverreap', 'Heavensward', 'dungeons', [
      { name: 'Demon Box', itemId: 8701, category: 'Minions', dropSource: 'Gubal / Aetherochemical Facility' },
      { name: 'Ugly Duckling', itemId: 12053, category: 'Minions', dropSource: 'Neverreap Final Chest' },
    ]),
    gearDrops: makeRoleBodyGearDrops('hw-gubal-neverreap', "Valkyrie's", 225, 'Gubal Hard Boss Chests', {
      Fending: { slotWord: 'Cuirass' },
      Maiming: { slotWord: 'Cuirass' },
      Aiming: { slotWord: 'Coat', itemId: 16208 },
      Casting: { slotWord: 'Coat' },
      Healing: { slotWord: 'Coat', itemId: 16220 },
    }),
  },
  'hw-hullbreaker-baelsar': {
    dutyId: 'hw-hullbreaker-baelsar',
    rareDrops: makeRare('hw-hullbreaker-baelsar', "Hullbreaker Isle (Hard) & Baelsar's Wall", 'Heavensward', 'dungeons', [
      { name: 'Calamari', itemId: 15440, category: 'Minions', dropSource: 'Hullbreaker Isle (Hard) Chest' },
    ]),
    gearDrops: makeRoleRingGearDrops('hw-hullbreaker-baelsar', "Filibuster's", 245, "Baelsar's Wall Boss Chests", {
      Aiming: 17438,
    }),
  },
  'hw-thordan-nidhogg-ex': {
    dutyId: 'hw-thordan-nidhogg-ex',
    rareDrops: makeRare('hw-thordan-nidhogg-ex', "The Minstrel's Ballad: Thordan & Nidhogg's Rage", 'Heavensward', 'trials', [
      { name: 'Round Lanner Whistle', category: 'Mounts', dropSource: "Thordan's Reign" },
      { name: 'Dark Lanner Whistle', category: 'Mounts', dropSource: "Nidhogg's Rage" },
    ]),
    gearDrops: makeCofferGearDrops(
      'hw-thordan-nidhogg-ex',
      'Horde',
      'Weapon Coffer',
      235,
      'Nidhogg Extreme (Auto-matches any "... of the Horde" weapon)',
      '',
      'weapon',
      { containsMatch: ['of the Horde'] }
    ),
  },
  'hw-warring-triad-ex': {
    dutyId: 'hw-warring-triad-ex',
    rareDrops: makeRare('hw-warring-triad-ex', 'The Warring Triad (Sephirot, Sophia & Zurvan Extreme)', 'Heavensward', 'trials', [
      { name: 'Demonic Lanner Whistle', itemId: 17007, category: 'Mounts', dropSource: 'Containment Bay Z1T9 (Zurvan)' },
      { name: 'Warring Lanner Whistle', category: 'Mounts', dropSource: 'Containment Bay S1T7 (Sephirot)' },
      { name: 'Sophic Lanner Whistle', category: 'Mounts', dropSource: 'Containment Bay P1T6 (Sophia)' },
    ]),
    gearDrops: [],
  },
  'hw-alexander-creator': {
    dutyId: 'hw-alexander-creator',
    rareDrops: makeRare('hw-alexander-creator', 'Alexander: Gordias, Midas & The Creator', 'Heavensward', 'raids', [
      { name: 'Morpho', itemId: 14100, category: 'Minions', dropSource: 'Lost City of Amdapor (Hard) / Raid' },
    ]),
    gearDrops: makeCofferGearDrops(
      'hw-alexander-creator',
      'Alexandrian',
      'Gear Coffer',
      270,
      'A9S–A12S Boss Chests (Auto-matches any Alexandrian gear)',
      'Alexandrian ',
      'armor'
    ),
  },
  'hw-shadows-of-mhach': {
    dutyId: 'hw-shadows-of-mhach',
    rareDrops: [],
    gearDrops: makeRoleBodyGearDrops('hw-shadows-of-mhach', 'Diabolic', 260, 'Dun Scaith Boss Chests', {
      Fending: { slotWord: 'Mail' },
      Maiming: { slotWord: 'Mail' },
      Striking: { slotWord: 'Dolman' },
      Scouting: { slotWord: 'Dolman' },
      Aiming: { slotWord: 'Coat', itemId: 17362 },
      Casting: { slotWord: 'Coat' },
      Healing: { slotWord: 'Coat', itemId: 17374 },
    }),
  },

  // =========================================================================
  // A REALM REBORN
  // =========================================================================
  'arr-amdapor-wanderer': {
    dutyId: 'arr-amdapor-wanderer',
    rareDrops: [],
    gearDrops: makeRoleGearSet('arr-amdapor-wanderer', 70, 'Dungeon Boss Chests', [
      { role: 'Fending', slot: 'Head', name: 'Darklight Helm', itemId: 2935 },
      { role: 'Fending', slot: 'Body', name: 'Darklight Cuirass', itemId: 3251 },
      { role: 'Maiming', slot: 'Weapon', name: 'Darklight Harpoon', itemId: 6273 },
      { role: 'Casting', slot: 'Weapon', name: 'Darklight Staff', itemId: 6276 },
      { role: 'Healing', slot: 'Weapon', name: 'Darklight Grimoire', itemId: 2188 },
    ]),
  },
  'arr-extreme-primals': {
    dutyId: 'arr-extreme-primals',
    rareDrops: makeRare('arr-extreme-primals', 'The Extreme Primals (Garuda / Titan / Ifrit / Shiva)', 'A Realm Reborn', 'trials', [
      { name: 'Nightmare Whistle', itemId: 6994, category: 'Mounts', dropSource: 'Garuda / Titan / Ifrit (Extreme)' },
      { name: 'Odin Card', itemId: 9823, category: 'Triple Triad Cards', dropSource: "Urth's Fount Reward" },
      { name: 'Wind-up Odin', itemId: 7561, category: 'Minions', dropSource: "Urth's Fount / Odin Exchange" },
    ]),
    gearDrops: [],
  },
  'arr-binding-coil': {
    dutyId: 'arr-binding-coil',
    rareDrops: makeRare('arr-binding-coil', 'The Binding Coil of Bahamut (First, Second & Final)', 'A Realm Reborn', 'raids', [
      { name: 'Wind-up Bahamut', itemId: 7563, category: 'Minions', dropSource: 'The Final Coil of Bahamut (T13)' },
    ]),
    gearDrops: makeCofferGearDrops(
      'arr-binding-coil',
      'Dreadwyrm',
      'Weapon Coffer',
      135,
      'T13 Boss Chest (Auto-matches any owned Dreadwyrm weapon)',
      'Dreadwyrm ',
      'weapon',
      {
        grantedIdsByRole: {
          Fending: [8999, 9000],
          Maiming: [9003],
          Striking: [9001],
          Casting: [9007],
          Healing: [9006, 9009],
        },
      }
    ),
  },
  'arr-world-of-darkness': {
    dutyId: 'arr-world-of-darkness',
    rareDrops: makeRare('arr-world-of-darkness', 'Crystal Tower (Labyrinth, Syrcus & World of Darkness)', 'A Realm Reborn', 'raids', [
      { name: 'Puff of Darkness', itemId: 10072, category: 'Minions', dropSource: 'Cloud of Darkness Final Coffer' },
      { name: 'Wind-up Onion Knight', itemId: 8197, category: 'Minions', dropSource: 'Syrcus Tower / WoD Coffer' },
      { name: 'Onion Knight Card', itemId: 9841, category: 'Triple Triad Cards', dropSource: 'World of Darkness Clear Drop' },
      { name: 'Cloud of Darkness Card', itemId: 14210, category: 'Triple Triad Cards', dropSource: 'World of Darkness Clear Drop' },
    ]),
    gearDrops: makeRoleBodyGearDrops('arr-world-of-darkness', 'Demon', 120, 'Alliance Boss Chests', {
      Fending: { slotWord: 'Armor' },
      Maiming: { slotWord: 'Armor' },
      Striking: { slotWord: 'Tabard' },
      Scouting: { slotWord: 'Tabard' },
      Aiming: { slotWord: 'Tabard' },
    }),
  },
};

export const EXTRA_CATEGORY_COLLECTIBLES: CompendiumRareDrop[] = [
  {
    id: 'extra-fashion-diadem',
    itemId: 33288,
    name: 'Diadem',
    category: 'Fashion Accessories',
    dropSource: 'The Firmament / Ishgardian Restoration',
    dropRateNote: 'Skybuilders Scrip / Kupo of Fortune',
    expansion: 'Shadowbringers',
    dutyId: 'shb-bozja-zadnor',
    dutyName: 'The Firmament / Field Activities',
    dutyType: 'field_operations',
  },
  {
    id: 'extra-fashion-parasol',
    itemId: 30058,
    name: 'Parasol',
    category: 'Fashion Accessories',
    dropSource: 'Gold Saucer / Ishgardian Restoration',
    dropRateNote: 'Fashion Accessory',
    expansion: 'Shadowbringers',
    dutyId: 'ew-sildihn-subterrane',
    dutyName: "The Sil'dihn Subterrane & Criterion",
    dutyType: 'field_operations',
  },
  {
    id: 'extra-mount-troll',
    itemId: 36904,
    name: 'Troll Horn',
    category: 'Mounts',
    dropSource: 'Khloe Gold Certificate of Commendation',
    dropRateNote: 'Wondrous Tails Gold Certificate',
    expansion: 'Endwalker',
    dutyId: 'ew-pandaemonium-abyssos',
    dutyName: 'Wondrous Tails / Endwalker',
    dutyType: 'raids',
  },
  {
    id: 'extra-minion-troll',
    itemId: 35982,
    name: 'Tiny Troll',
    category: 'Minions',
    dropSource: 'Labyrinthos FATEs / Material Containers',
    dropRateNote: 'Field Drop',
    expansion: 'Endwalker',
    dutyId: 'ew-the-dead-ends',
    dutyName: 'Endwalker Field & Duties',
    dutyType: 'dungeons',
  },
];

export function loadDutyLootTable(dutyId: string): CompendiumDutyLootTable {
  return (
    LOOT_TABLE_MAP[dutyId] || {
      dutyId,
      rareDrops: [],
      gearDrops: [],
    }
  );
}

export function getAllCategoryCollectibles(): CompendiumRareDrop[] {
  const all: CompendiumRareDrop[] = [];
  const seen = new Set<string>();
  for (const table of Object.values(LOOT_TABLE_MAP)) {
    for (const drop of table.rareDrops) {
      const k = drop.name.trim().toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        all.push(drop);
      }
    }
  }
  for (const extra of EXTRA_CATEGORY_COLLECTIBLES) {
    const k = extra.name.trim().toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      all.push(extra);
    }
  }
  return all;
}
