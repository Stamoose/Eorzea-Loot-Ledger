import { ALL_REPLIC_PROJECTS, PlannerProject, ProjectRequirement } from './relicProjectsData';
import { RelicWeaponInfo } from '../utils/relicWeaponData';

export type ExpansionName =
  | 'Dawntrail'
  | 'Endwalker'
  | 'Shadowbringers'
  | 'Stormblood'
  | 'Heavensward'
  | 'A Realm Reborn';

export const EXPANSION_ORDER: ExpansionName[] = [
  'Dawntrail',
  'Endwalker',
  'Shadowbringers',
  'Stormblood',
  'Heavensward',
  'A Realm Reborn',
];

export type JobRole = 'Tank' | 'Healer' | 'Melee' | 'Ranged' | 'Caster';

export interface RelicJobEntry {
  code: string;
  name: string;
  role: JobRole;
  baseWeaponName: string;
  finalWeaponName: string;
}

export interface RelicStepDefinition {
  stepNumber: number;
  projectId: string;
  shortTitle: string;
  title: string;
  ilvl: string;
  npc: string;
  location: string;
  description: string;
  requirements: ProjectRequirement[];
}

export interface RelicOneTimePrereq {
  id: string;
  projectId: string;
  title: string;
  unlocksStep: number;
  questIds?: number[];
  description: string;
  requirements: ProjectRequirement[];
}

export interface RelicSeriesDefinition {
  id: 'dt-phantom' | 'ew-manderville' | 'shb-resistance' | 'sb-eureka' | 'hw-anima' | 'arr-zodiac';
  weaponSeriesKey: RelicWeaponInfo['series'];
  title: string;
  subtitle: string;
  expansion: ExpansionName;
  patchRange: string;
  ilvlRange: string;
  hubLocation: string;
  primaryNpc: string;
  totalSteps: number;
  jobs: RelicJobEntry[];
  steps: RelicStepDefinition[];
  oneTimePrereqs: RelicOneTimePrereq[];
}

const reqFromProject = (projectId: string, itemIds?: number[]): ProjectRequirement[] => {
  const proj = ALL_REPLIC_PROJECTS.find((p) => p.id === projectId);
  if (!proj) return [];
  if (!itemIds || itemIds.length === 0) return proj.requirements;
  return proj.requirements.filter((r) => itemIds.includes(r.itemId));
};

export const RELIC_SERIES_CATALOG: RelicSeriesDefinition[] = [
  // 1. DAWNTRAIL — PHANTOM WEAPONS (7.25–7.45)
  {
    id: 'dt-phantom',
    weaponSeriesKey: 'Phantom (DT)',
    title: 'Phantom Weapons',
    subtitle: 'Occult Crescent Relic Series (Penumbrae → Eclipticum)',
    expansion: 'Dawntrail',
    patchRange: '7.25 – 7.45',
    ilvlRange: 'ilvl 745 → 790',
    hubLocation: 'The Occult Crescent — Phantom Village (X: 6.9, Y: 7.3)',
    primaryNpc: 'Ermina & Dodokkuli',
    totalSteps: 4,
    jobs: [
      { code: 'PLD', name: 'Paladin', role: 'Tank', baseWeaponName: 'Phantom Sword & Kite Shield Penumbrae', finalWeaponName: 'Phantom Sword & Shield Eclipticum' },
      { code: 'WAR', name: 'Warrior', role: 'Tank', baseWeaponName: 'Phantom Bardiche Penumbrae', finalWeaponName: 'Phantom War Hammer Eclipticum' },
      { code: 'DRK', name: 'Dark Knight', role: 'Tank', baseWeaponName: 'Phantom Guillotine Penumbrae', finalWeaponName: 'Phantom Guillotine Eclipticum' },
      { code: 'GNB', name: 'Gunbreaker', role: 'Tank', baseWeaponName: 'Phantom Bayonet Penumbrae', finalWeaponName: 'Phantom Gunblade Eclipticum' },
      { code: 'WHM', name: 'White Mage', role: 'Healer', baseWeaponName: 'Phantom Crook Penumbrae', finalWeaponName: 'Phantom Cane Eclipticum' },
      { code: 'SCH', name: 'Scholar', role: 'Healer', baseWeaponName: 'Phantom Codex Penumbrae', finalWeaponName: 'Phantom Codex Eclipticum' },
      { code: 'AST', name: 'Astrologian', role: 'Healer', baseWeaponName: 'Phantom Star Globe Penumbrae', finalWeaponName: 'Phantom Star Globe Eclipticum' },
      { code: 'SGE', name: 'Sage', role: 'Healer', baseWeaponName: 'Phantom Pendulums Penumbrae', finalWeaponName: 'Phantom Pendulums Eclipticum' },
      { code: 'MNK', name: 'Monk', role: 'Melee', baseWeaponName: 'Phantom Knuckles Penumbrae', finalWeaponName: 'Phantom Tonfa Eclipticum' },
      { code: 'DRG', name: 'Dragoon', role: 'Melee', baseWeaponName: 'Phantom Spear Penumbrae', finalWeaponName: 'Phantom Spear Eclipticum' },
      { code: 'NIN', name: 'Ninja', role: 'Melee', baseWeaponName: 'Phantom Cleavers Penumbrae', finalWeaponName: 'Phantom Knives Eclipticum' },
      { code: 'SAM', name: 'Samurai', role: 'Melee', baseWeaponName: 'Phantom Blade Penumbrae', finalWeaponName: 'Phantom Blade Eclipticum' },
      { code: 'RPR', name: 'Reaper', role: 'Melee', baseWeaponName: 'Phantom War Scythe Penumbrae', finalWeaponName: 'Phantom War Scythe Eclipticum' },
      { code: 'VPR', name: 'Viper', role: 'Melee', baseWeaponName: 'Phantom Twinfangs Penumbrae', finalWeaponName: 'Phantom Twinfangs Eclipticum' },
      { code: 'BRD', name: 'Bard', role: 'Ranged', baseWeaponName: 'Phantom Harp Bow Penumbrae', finalWeaponName: 'Phantom Harp Bow Eclipticum' },
      { code: 'MCH', name: 'Machinist', role: 'Ranged', baseWeaponName: 'Phantom Arquebus Penumbrae', finalWeaponName: 'Phantom Revolver Eclipticum' },
      { code: 'DNC', name: 'Dancer', role: 'Ranged', baseWeaponName: 'Phantom Terpna Penumbrae', finalWeaponName: 'Phantom Fans Eclipticum' },
      { code: 'BLM', name: 'Black Mage', role: 'Caster', baseWeaponName: 'Phantom Staff Penumbrae', finalWeaponName: 'Phantom Staff Eclipticum' },
      { code: 'SMN', name: 'Summoner', role: 'Caster', baseWeaponName: 'Phantom Index Penumbrae', finalWeaponName: 'Phantom Index Eclipticum' },
      { code: 'RDM', name: 'Red Mage', role: 'Caster', baseWeaponName: 'Phantom Rapier Penumbrae', finalWeaponName: 'Phantom Degen Eclipticum' },
      { code: 'PCT', name: 'Pictomancer', role: 'Caster', baseWeaponName: 'Phantom Flat Brush Penumbrae', finalWeaponName: 'Phantom Round Brush Eclipticum' },
    ],
    oneTimePrereqs: [
      {
        id: 'dt-phantom-demiatma-unlock',
        projectId: 'dt-phantom-step1-penumbrae',
        title: 'One-Time Unlock: Occult Crescent Demiatma Collection (6x3 Crystals)',
        unlocksStep: 1,
        questIds: [70855],
        description:
          'Collect 3 of each of the 6 Demiatma crystals once per character to unlock repeatable Phantom Penumbrae forging with Arcanite.',
        requirements: reqFromProject('dt-phantom-step1-penumbrae', [47744, 47745, 47746, 47747, 47748, 47749]),
      },
    ],
    steps: [
      {
        stepNumber: 1,
        projectId: 'dt-phantom-step1-penumbrae',
        shortTitle: 'Penumbrae',
        title: 'Step 1 · Phantom Penumbrae',
        ilvl: 'ilvl 745',
        npc: 'Ermina & Dodokkuli',
        location: 'Phantom Village (X: 6.9, Y: 7.3)',
        description: 'Quest: "A Phantom First Step" • Base Phantom Penumbrae forging',
        requirements: reqFromProject('dt-phantom-step1-penumbrae', [47750]),
      },
      {
        stepNumber: 2,
        projectId: 'dt-phantom-step2-umbrae',
        shortTitle: 'Umbrae',
        title: 'Step 2 · Phantom Umbrae',
        ilvl: 'ilvl 760',
        npc: 'Ermina & Dodokkuli',
        location: 'Phantom Village (X: 6.9, Y: 7.3)',
        description: 'Phantom Village Upgrade • Penumbrae → Phantom Umbrae',
        requirements: reqFromProject('dt-phantom-step2-umbrae'),
      },
      {
        stepNumber: 3,
        projectId: 'dt-phantom-step3-obscurum',
        shortTitle: 'Obscurum',
        title: 'Step 3 · Phantom Obscurum',
        ilvl: 'ilvl 775',
        npc: 'Ermina & Dodokkuli',
        location: 'Phantom Village (X: 6.9, Y: 7.3)',
        description: 'Phantom Village Upgrade • Umbrae → Phantom Obscurum',
        requirements: reqFromProject('dt-phantom-step3-obscurum'),
      },
      {
        stepNumber: 4,
        projectId: 'dt-phantom-step4-eclipticum',
        shortTitle: 'Eclipticum',
        title: 'Step 4 · Phantom Eclipticum (Final)',
        ilvl: 'ilvl 790',
        npc: 'Ermina & Dodokkuli',
        location: 'Phantom Village (X: 6.9, Y: 7.3)',
        description: 'Phantom Village Upgrade • Final Phantom Eclipticum awakening',
        requirements: reqFromProject('dt-phantom-step4-eclipticum'),
      },
    ],
  },

  // 2. ENDWALKER — MANDERVILLE WEAPONS (6.25–6.55)
  {
    id: 'ew-manderville',
    weaponSeriesKey: 'Manderville (EW)',
    title: 'Manderville Weapons',
    subtitle: 'Hildibrand Relic Series (Manderville → Mandervillous)',
    expansion: 'Endwalker',
    patchRange: '6.25 – 6.55',
    ilvlRange: 'ilvl 615 → 665',
    hubLocation: 'Radz-at-Han (X: 12.0, Y: 7.1)',
    primaryNpc: 'Gerolt & Jubrunnah',
    totalSteps: 4,
    jobs: [
      { code: 'PLD', name: 'Paladin', role: 'Tank', baseWeaponName: 'Manderville Sword & Kite Shield', finalWeaponName: 'Mandervillous Sword & Kite Shield' },
      { code: 'WAR', name: 'Warrior', role: 'Tank', baseWeaponName: 'Manderville Axe', finalWeaponName: 'Mandervillous Battleaxe' },
      { code: 'DRK', name: 'Dark Knight', role: 'Tank', baseWeaponName: 'Manderville Greatsword', finalWeaponName: 'Mandervillous Zweihander' },
      { code: 'GNB', name: 'Gunbreaker', role: 'Tank', baseWeaponName: 'Manderville Gunblade', finalWeaponName: 'Mandervillous Bayonet' },
      { code: 'WHM', name: 'White Mage', role: 'Healer', baseWeaponName: 'Manderville Cane', finalWeaponName: 'Mandervillous Cane' },
      { code: 'SCH', name: 'Scholar', role: 'Healer', baseWeaponName: 'Manderville Codex', finalWeaponName: 'Mandervillous Codex' },
      { code: 'AST', name: 'Astrologian', role: 'Healer', baseWeaponName: 'Manderville Torquetum', finalWeaponName: 'Mandervillous Torquetum' },
      { code: 'SGE', name: 'Sage', role: 'Healer', baseWeaponName: 'Manderville Milpreves', finalWeaponName: 'Mandervillous Wings' },
      { code: 'MNK', name: 'Monk', role: 'Melee', baseWeaponName: 'Manderville Knuckles', finalWeaponName: 'Mandervillous Fists' },
      { code: 'DRG', name: 'Dragoon', role: 'Melee', baseWeaponName: 'Manderville Spear', finalWeaponName: 'Mandervillous Trident' },
      { code: 'NIN', name: 'Ninja', role: 'Melee', baseWeaponName: 'Manderville Knives', finalWeaponName: 'Mandervillous Cleavers' },
      { code: 'SAM', name: 'Samurai', role: 'Melee', baseWeaponName: 'Manderville Samurai Blade', finalWeaponName: 'Mandervillous Samurai Blade' },
      { code: 'RPR', name: 'Reaper', role: 'Melee', baseWeaponName: 'Manderville Scythe', finalWeaponName: 'Mandervillous Zaghnal' },
      { code: 'BRD', name: 'Bard', role: 'Ranged', baseWeaponName: 'Manderville Harp Bow', finalWeaponName: 'Mandervillous Harp Bow' },
      { code: 'MCH', name: 'Machinist', role: 'Ranged', baseWeaponName: 'Manderville Revolver', finalWeaponName: 'Mandervillous Revolver' },
      { code: 'DNC', name: 'Dancer', role: 'Ranged', baseWeaponName: 'Manderville Chakrams', finalWeaponName: 'Mandervillous Chakrams' },
      { code: 'BLM', name: 'Black Mage', role: 'Caster', baseWeaponName: 'Manderville Rod', finalWeaponName: 'Mandervillous Rod' },
      { code: 'SMN', name: 'Summoner', role: 'Caster', baseWeaponName: 'Manderville Index', finalWeaponName: 'Mandervillous Index' },
      { code: 'RDM', name: 'Red Mage', role: 'Caster', baseWeaponName: 'Manderville Rapier', finalWeaponName: 'Mandervillous Hanger' },
    ],
    oneTimePrereqs: [],
    steps: [
      {
        stepNumber: 1,
        projectId: 'ew-manderville-step1-base',
        shortTitle: 'Base',
        title: 'Step 1 · Base Manderville',
        ilvl: 'ilvl 615',
        npc: 'Gerolt & Jubrunnah',
        location: 'Radz-at-Han (X: 12.0, Y: 7.1)',
        description: 'Quest: "Make It a Manderville" • Base Manderville weapon forging',
        requirements: reqFromProject('ew-manderville-step1-base'),
      },
      {
        stepNumber: 2,
        projectId: 'ew-manderville-step2-amazing',
        shortTitle: 'Amazing',
        title: 'Step 2 · Amazing Manderville',
        ilvl: 'ilvl 630',
        npc: 'Gerolt & Jubrunnah',
        location: 'Radz-at-Han (X: 12.0, Y: 7.1)',
        description: 'Quest: "Well-oiled" • Amazing Manderville upgrade',
        requirements: reqFromProject('ew-manderville-step2-amazing'),
      },
      {
        stepNumber: 3,
        projectId: 'ew-manderville-step3-majestic',
        shortTitle: 'Majestic',
        title: 'Step 3 · Majestic Manderville',
        ilvl: 'ilvl 645',
        npc: 'Gerolt & Jubrunnah',
        location: 'Radz-at-Han (X: 12.0, Y: 7.1)',
        description: 'Quest: "Generational Bonding" • Majestic Manderville upgrade',
        requirements: reqFromProject('ew-manderville-step3-majestic'),
      },
      {
        stepNumber: 4,
        projectId: 'manderville-final-step',
        shortTitle: 'Mandervillous',
        title: 'Step 4 · Mandervillous (Final)',
        ilvl: 'ilvl 665',
        npc: 'Gerolt & Jubrunnah',
        location: 'Radz-at-Han (X: 12.0, Y: 7.1)',
        description: 'Quest: "By Design" • Final glowing Mandervillous upgrade',
        requirements: reqFromProject('manderville-final-step'),
      },
    ],
  },

  // 3. SHADOWBRINGERS — RESISTANCE WEAPONS (5.25–5.55)
  {
    id: 'shb-resistance',
    weaponSeriesKey: 'Resistance (ShB)',
    title: 'Resistance Weapons',
    subtitle: 'Save the Queen · Bozja & Zadnor (Base → Blade\'s Final)',
    expansion: 'Shadowbringers',
    patchRange: '5.25 – 5.55',
    ilvlRange: 'ilvl 485 → 535',
    hubLocation: 'Gangos (X: 6.1, Y: 4.9)',
    primaryNpc: 'Zlatan & Gerolt',
    totalSteps: 6,
    jobs: [
      { code: 'PLD', name: 'Paladin', role: 'Tank', baseWeaponName: 'Honorbound & Tenacity', finalWeaponName: "Blade's Honor & Fortitude" },
      { code: 'WAR', name: 'Warrior', role: 'Tank', baseWeaponName: 'Skullrender', finalWeaponName: "Blade's Justice" },
      { code: 'DRK', name: 'Dark Knight', role: 'Tank', baseWeaponName: 'Woeborn', finalWeaponName: "Blade's Resolve" },
      { code: 'GNB', name: 'Gunbreaker', role: 'Tank', baseWeaponName: 'Crownsblade', finalWeaponName: "Blade's Ingenuity" },
      { code: 'WHM', name: 'White Mage', role: 'Healer', baseWeaponName: 'Ingrimm', finalWeaponName: "Blade's Temperance" },
      { code: 'SCH', name: 'Scholar', role: 'Healer', baseWeaponName: 'Akademos', finalWeaponName: "Blade's Wisdom" },
      { code: 'AST', name: 'Astrologian', role: 'Healer', baseWeaponName: 'Solstice', finalWeaponName: "Blade's Serenity" },
      { code: 'MNK', name: 'Monk', role: 'Melee', baseWeaponName: 'Samsara', finalWeaponName: "Blade's Mercy" },
      { code: 'DRG', name: 'Dragoon', role: 'Melee', baseWeaponName: 'Dreizack', finalWeaponName: "Blade's Fealty" },
      { code: 'NIN', name: 'Ninja', role: 'Melee', baseWeaponName: 'Honeshirazu', finalWeaponName: "Blade's Subtlety" },
      { code: 'SAM', name: 'Samurai', role: 'Melee', baseWeaponName: 'Hoshikiri', finalWeaponName: "Blade's Breath" },
      { code: 'BRD', name: 'Bard', role: 'Ranged', baseWeaponName: 'Brilliance', finalWeaponName: "Blade's Muse" },
      { code: 'MCH', name: 'Machinist', role: 'Ranged', baseWeaponName: 'Lawman', finalWeaponName: "Blade's Voice" },
      { code: 'DNC', name: 'Dancer', role: 'Ranged', baseWeaponName: 'Enchufla', finalWeaponName: "Blade's Epiphany" },
      { code: 'BLM', name: 'Black Mage', role: 'Caster', baseWeaponName: 'Soulscourge', finalWeaponName: "Blade's Malice" },
      { code: 'SMN', name: 'Summoner', role: 'Caster', baseWeaponName: 'Espiritus', finalWeaponName: "Blade's Fury" },
      { code: 'RDM', name: 'Red Mage', role: 'Caster', baseWeaponName: 'Talekeeper', finalWeaponName: "Blade's Acuity" },
    ],
    oneTimePrereqs: [
      {
        id: 'shb-resistance-step4b-haunting-memories',
        projectId: 'shb-resistance-step4b-haunting-memories',
        title: 'One-Time Unlock (Step 5): "The Resistance Remembers"',
        unlocksStep: 5,
        questIds: [69575, 69576, 69581],
        description:
          'Completed once per character (18 Haunting + 18 Vexatious Memories) to unlock Augmented Law\'s Order upgrades for all 17 jobs.',
        requirements: reqFromProject('shb-resistance-step4b-haunting-memories'),
      },
      {
        id: 'shb-resistance-step6a-zadnor-prereq',
        projectId: 'shb-resistance-step6a-zadnor-prereq',
        title: 'One-Time Unlock (Step 6): Zadnor Spare Parts',
        unlocksStep: 6,
        questIds: [69633, 69634, 69635, 69636, 69637],
        description:
          'Completed once per character (30 Compact Axles & 30 Compact Springs) to unlock Blade\'s Final upgrades for all 17 jobs.',
        requirements: reqFromProject('shb-resistance-step6a-zadnor-prereq'),
      },
    ],
    steps: [
      {
        stepNumber: 1,
        projectId: 'shb-resistance-step1-base',
        shortTitle: 'Base',
        title: 'Step 1 · Base Resistance Weapon',
        ilvl: 'ilvl 485',
        npc: 'Zlatan & Gerolt',
        location: 'Gangos (X: 6.1, Y: 4.9)',
        description: 'Quest: "Resistance Is (Not) Futile" • Base Resistance forging',
        requirements: reqFromProject('shb-resistance-step1-base'),
      },
      {
        stepNumber: 2,
        projectId: 'shb-resistance-step2-augmented',
        shortTitle: 'Augmented',
        title: 'Step 2 · Augmented Resistance',
        ilvl: 'ilvl 500',
        npc: 'Zlatan',
        location: 'Gangos (X: 6.1, Y: 4.9)',
        description: 'Quest: "For Want of a Memory" • Augmented Resistance upgrade',
        requirements: reqFromProject('shb-resistance-step2-augmented'),
      },
      {
        stepNumber: 3,
        projectId: 'shb-resistance-step3-recollection',
        shortTitle: 'Recollection',
        title: 'Step 3 · Recollection (Glowing)',
        ilvl: 'ilvl 500',
        npc: 'Zlatan',
        location: 'Gangos (X: 6.1, Y: 4.9)',
        description: 'Quest: "The Will to Resist" • Glowing Recollection upgrade',
        requirements: reqFromProject('shb-resistance-step3-recollection'),
      },
      {
        stepNumber: 4,
        projectId: 'shb-resistance-step4-laws-order',
        shortTitle: "Law's Order",
        title: "Step 4 · Law's Order Weapon",
        ilvl: 'ilvl 510',
        npc: 'Zlatan',
        location: 'Gangos (X: 6.1, Y: 4.9)',
        description: 'Quest: "Change of Arms" / "The Will to Resist" • Law\'s Order weapon upgrade',
        requirements: reqFromProject('shb-resistance-step4-laws-order'),
      },
      {
        stepNumber: 5,
        projectId: 'resistance-timeworn-step',
        shortTitle: "Aug. Law's",
        title: "Step 5 · Augmented Law's Order",
        ilvl: 'ilvl 515',
        npc: 'Zlatan',
        location: 'Gangos (X: 6.1, Y: 4.9)',
        description: 'Quest: "A New Path of Resistance" • Augmented Law\'s Order upgrade',
        requirements: reqFromProject('resistance-timeworn-step'),
      },
      {
        stepNumber: 6,
        projectId: 'resistance-final-blades-step',
        shortTitle: "Blade's Final",
        title: "Step 6 · Blade's Weapon (Final)",
        ilvl: 'ilvl 535',
        npc: 'Gerolt & Zlatan',
        location: 'Gangos (X: 6.1, Y: 4.9)',
        description: 'Quest: "Irresistible" • Final Blade\'s weapon upgrade',
        requirements: reqFromProject('resistance-final-blades-step'),
      },
    ],
  },

  // 4. STORMBLOOD — EUREKA WEAPONS (4.25–4.55)
  {
    id: 'sb-eureka',
    weaponSeriesKey: 'Eureka (SB)',
    title: 'Eureka Weapons',
    subtitle: 'The Forbidden Land (Antiquated → Eureka Physeos)',
    expansion: 'Stormblood',
    patchRange: '4.25 – 4.55',
    ilvlRange: 'ilvl 290 → 405',
    hubLocation: 'Kugane Pier → Eureka (Anemos / Pagos / Pyros / Hydatos)',
    primaryNpc: 'Gerolt',
    totalSteps: 6,
    jobs: [
      { code: 'PLD', name: 'Paladin', role: 'Tank', baseWeaponName: 'Antiquated Galatyn & Evalach', finalWeaponName: 'Physeos Galatyn & Evalach' },
      { code: 'WAR', name: 'Warrior', role: 'Tank', baseWeaponName: 'Antiquated Farsha', finalWeaponName: 'Physeos Shamash' },
      { code: 'DRK', name: 'Dark Knight', role: 'Tank', baseWeaponName: 'Antiquated Caladbolg', finalWeaponName: 'Physeos Xiphos' },
      { code: 'WHM', name: 'White Mage', role: 'Healer', baseWeaponName: 'Antiquated Seraph Cane', finalWeaponName: 'Physeos Rose Couverte' },
      { code: 'SCH', name: 'Scholar', role: 'Healer', baseWeaponName: 'Antiquated Organum', finalWeaponName: 'Physeos Jebat' },
      { code: 'AST', name: 'Astrologian', role: 'Healer', baseWeaponName: 'Antiquated Pleiades', finalWeaponName: 'Physeos Albireo' },
      { code: 'MNK', name: 'Monk', role: 'Melee', baseWeaponName: 'Antiquated Sudarshana Chakra', finalWeaponName: 'Physeos Dumuzi' },
      { code: 'DRG', name: 'Dragoon', role: 'Melee', baseWeaponName: 'Antiquated Ryunohige', finalWeaponName: 'Physeos Daboya' },
      { code: 'NIN', name: 'Ninja', role: 'Melee', baseWeaponName: 'Antiquated Nagi', finalWeaponName: 'Physeos Kasasagi' },
      { code: 'SAM', name: 'Samurai', role: 'Melee', baseWeaponName: 'Antiquated Kiku-ichimonji', finalWeaponName: 'Physeos Torigashira' },
      { code: 'BRD', name: 'Bard', role: 'Ranged', baseWeaponName: 'Antiquated Failnaught', finalWeaponName: 'Physeos Circinae' },
      { code: 'MCH', name: 'Machinist', role: 'Ranged', baseWeaponName: 'Antiquated Outsider', finalWeaponName: 'Physeos Mollfrith' },
      { code: 'BLM', name: 'Black Mage', role: 'Caster', baseWeaponName: 'Antiquated Vanargand', finalWeaponName: 'Physeos Paikea' },
      { code: 'SMN', name: 'Summoner', role: 'Caster', baseWeaponName: 'Antiquated Lemegeton', finalWeaponName: 'Physeos Tuah' },
      { code: 'RDM', name: 'Red Mage', role: 'Caster', baseWeaponName: 'Antiquated Murgleis', finalWeaponName: 'Physeos Brunello' },
    ],
    oneTimePrereqs: [],
    steps: [
      {
        stepNumber: 1,
        projectId: 'sb-eureka-anemos',
        shortTitle: 'Antiquated',
        title: 'Step 1 · Antiquated Weapon (Starter)',
        ilvl: 'ilvl 290',
        npc: 'Calamity Salvager / Gerolt',
        location: 'Kugane / Starting Towns (AF3 Lv. 70)',
        description: 'Lv. 70 AF3 Job Quest starter • Base weapon for Eureka Anemos',
        requirements: [],
      },
      {
        stepNumber: 2,
        projectId: 'sb-eureka-anemos',
        shortTitle: 'Anemos',
        title: 'Step 2 · Eureka Anemos',
        ilvl: 'ilvl 355',
        npc: 'Gerolt',
        location: 'Eureka Anemos',
        description: 'Eureka Anemos • Upgrade Antiquated → +1 / +2 / Anemos',
        requirements: reqFromProject('sb-eureka-anemos'),
      },
      {
        stepNumber: 3,
        projectId: 'sb-eureka-pagos',
        shortTitle: 'Elemental',
        title: 'Step 3 · Pagos / Elemental Weapon',
        ilvl: 'ilvl 370',
        npc: 'Gerolt',
        location: 'Eureka Pagos',
        description: 'Eureka Pagos • Pagos & Kettle Light Elemental upgrade',
        requirements: reqFromProject('sb-eureka-pagos'),
      },
      {
        stepNumber: 4,
        projectId: 'sb-eureka-pyros-relic',
        shortTitle: 'Pyros',
        title: 'Step 4 · Pyros Elemental',
        ilvl: 'ilvl 385',
        npc: 'Gerolt',
        location: 'Eureka Pyros',
        description: 'Eureka Pyros • Pyros Elemental weapon upgrade',
        requirements: reqFromProject('sb-eureka-pyros-relic'),
      },
      {
        stepNumber: 5,
        projectId: 'sb-eureka-hydatos-physeos',
        shortTitle: 'Hydatos',
        title: 'Step 5 · Eureka Hydatos',
        ilvl: 'ilvl 405',
        npc: 'Gerolt',
        location: 'Eureka Hydatos',
        description: 'Eureka Hydatos • Hydatos → Complete Eureka Weapon upgrade',
        requirements: reqFromProject('sb-eureka-hydatos-physeos', [24807, 24806]),
      },
      {
        stepNumber: 6,
        projectId: 'sb-eureka-hydatos-physeos',
        shortTitle: 'Physeos',
        title: 'Step 6 · Physeos (Final · Baldesion)',
        ilvl: 'ilvl 405+',
        npc: 'Gerolt',
        location: 'Eureka Hydatos (Baldesion Arsenal)',
        description: 'The Baldesion Arsenal • Final Physeos Elemental Bonus upgrade',
        requirements: reqFromProject('sb-eureka-hydatos-physeos', [24808]),
      },
    ],
  },

  // 5. HEAVENSWARD — ANIMA WEAPONS (3.15–3.55)
  {
    id: 'hw-anima',
    weaponSeriesKey: 'Anima (HW)',
    title: 'Anima Weapons',
    subtitle: 'Azys Lla Relic Spirit (Animated → Anima Lux)',
    expansion: 'Heavensward',
    patchRange: '3.15 – 3.55',
    ilvlRange: 'ilvl 170 → 275',
    hubLocation: 'Azys Lla (X: 7.4, Y: 11.5) & Idyllshire (X: 6.4, Y: 4.7)',
    primaryNpc: 'Ardashir, Ulan & Syndony',
    totalSteps: 8,
    jobs: [
      { code: 'PLD', name: 'Paladin', role: 'Tank', baseWeaponName: 'Animated Hauteclaire & Prytwen', finalWeaponName: 'Aettir & Priwen Lux' },
      { code: 'WAR', name: 'Warrior', role: 'Tank', baseWeaponName: 'Animated Parashu', finalWeaponName: 'Minos Lux' },
      { code: 'DRK', name: 'Dark Knight', role: 'Tank', baseWeaponName: 'Animated Deathbringer', finalWeaponName: 'Cronus Lux' },
      { code: 'WHM', name: 'White Mage', role: 'Healer', baseWeaponName: 'Animated Seraph Cane', finalWeaponName: 'Sindri Lux' },
      { code: 'SCH', name: 'Scholar', role: 'Healer', baseWeaponName: 'Animated Elements', finalWeaponName: 'Anabasis Lux' },
      { code: 'AST', name: 'Astrologian', role: 'Healer', baseWeaponName: 'Animated Atlas', finalWeaponName: 'Canopus Lux' },
      { code: 'MNK', name: 'Monk', role: 'Melee', baseWeaponName: 'Animated Rising Suns', finalWeaponName: 'Nyepels Lux' },
      { code: 'DRG', name: 'Dragoon', role: 'Melee', baseWeaponName: 'Animated Brionac', finalWeaponName: 'Areadbhar Lux' },
      { code: 'NIN', name: 'Ninja', role: 'Melee', baseWeaponName: 'Animated Yukimitsu', finalWeaponName: 'Sandungs Lux' },
      { code: 'BRD', name: 'Bard', role: 'Ranged', baseWeaponName: 'Animated Berimbau', finalWeaponName: 'Terpander Lux' },
      { code: 'MCH', name: 'Machinist', role: 'Ranged', baseWeaponName: 'Animated Ferdinand', finalWeaponName: 'Deathlocke Lux' },
      { code: 'BLM', name: 'Black Mage', role: 'Caster', baseWeaponName: 'Animated Lunaris Rod', finalWeaponName: 'Kaladanda Lux' },
      { code: 'SMN', name: 'Summoner', role: 'Caster', baseWeaponName: 'Animated Almandal', finalWeaponName: 'Mimesis Lux' },
    ],
    oneTimePrereqs: [],
    steps: [
      {
        stepNumber: 1,
        projectId: 'hw-anima-step1-animated',
        shortTitle: 'Animated',
        title: 'Step 1 · Animated Weapon (Crystals / Nodules)',
        ilvl: 'ilvl 170',
        npc: 'Ardashir & Syndony',
        location: 'Azys Lla & Mor Dhona',
        description: 'Quest: "Soul without Life" • Animated weapon forging (or Zodiac Zeta turn-in)',
        requirements: reqFromProject('hw-anima-step1-animated'),
      },
      {
        stepNumber: 2,
        projectId: 'hw-anima-step1-animated',
        shortTitle: 'Awoken',
        title: 'Step 2 · Awoken Anima (10-Dungeon Run)',
        ilvl: 'ilvl 200',
        npc: 'Ardashir',
        location: 'Azys Lla (X: 7.4, Y: 11.5)',
        description: 'Quest: "Toughening Up" • Awoken Anima upgrade (10 ARR/HW dungeons)',
        requirements: [],
      },
      {
        stepNumber: 3,
        projectId: 'hw-anima-step3-anima',
        shortTitle: 'Anima',
        title: 'Step 3 · Anima Weapon (Unidentifiables)',
        ilvl: 'ilvl 210',
        npc: 'Cristiana & Ardashir',
        location: 'Mor Dhona / Azys Lla',
        description: 'Quest: "Coming into Its Own" • Anima weapon upgrade',
        requirements: reqFromProject('hw-anima-step3-anima'),
      },
      {
        stepNumber: 4,
        projectId: 'hw-anima-step4-hyperconductive',
        shortTitle: 'Hyperconductive',
        title: 'Step 4 · Hyperconductive Anima',
        ilvl: 'ilvl 230',
        npc: 'Ardashir',
        location: 'Azys Lla (X: 7.4, Y: 11.5)',
        description: 'Quest: "Finding Your Voice" • Hyperconductive Anima upgrade',
        requirements: reqFromProject('hw-anima-step4-hyperconductive'),
      },
      {
        stepNumber: 5,
        projectId: 'hw-anima-step5-reconditioned',
        shortTitle: 'Reconditioned',
        title: 'Step 5 · Reconditioned Anima',
        ilvl: 'ilvl 240',
        npc: 'Ulan & Ardashir',
        location: 'Idyllshire (X: 6.4, Y: 4.7)',
        description: 'Quest: "Future Proof" • Reconditioned Anima (240 stat allocation)',
        requirements: reqFromProject('hw-anima-step5-reconditioned'),
      },
      {
        stepNumber: 6,
        projectId: 'hw-anima-lux-final-step',
        shortTitle: 'Sharpened',
        title: 'Step 6 · Sharpened Anima',
        ilvl: 'ilvl 260',
        npc: 'Ulan & Ardashir',
        location: 'Idyllshire / Azys Lla',
        description: 'Quest: "A Dream Fulfilled" • Sharpened Anima upgrade',
        requirements: reqFromProject('hw-anima-lux-final-step', [16064]),
      },
      {
        stepNumber: 7,
        projectId: 'hw-anima-lux-final-step',
        shortTitle: 'Complete',
        title: 'Step 7 · Complete Anima',
        ilvl: 'ilvl 270',
        npc: 'Ardashir',
        location: 'Azys Lla (X: 7.4, Y: 11.5)',
        description: 'Quest: "Born Again Anima" • Complete Anima + Aetheric Density Light',
        requirements: reqFromProject('hw-anima-lux-final-step', [16933]),
      },
      {
        stepNumber: 8,
        projectId: 'hw-anima-lux-final-step',
        shortTitle: 'Anima Lux',
        title: 'Step 8 · Anima Lux (Final)',
        ilvl: 'ilvl 275',
        npc: 'Ardashir',
        location: 'Azys Lla (X: 7.4, Y: 11.5)',
        description: 'Quest: "Best Friends Forever" • Final Anima Lux upgrade & Trial Gauntlet',
        requirements: reqFromProject('hw-anima-lux-final-step', [16934]),
      },
    ],
  },

  // 6. A REALM REBORN — ZODIAC WEAPONS (2.0–2.51)
  {
    id: 'arr-zodiac',
    weaponSeriesKey: 'Zodiac (ARR)',
    title: 'Zodiac Weapons',
    subtitle: 'A Relic Reborn (Base → Zodiac Zeta)',
    expansion: 'A Realm Reborn',
    patchRange: '2.0 – 2.51',
    ilvlRange: 'ilvl 80 → 135',
    hubLocation: 'North Shroud — Hyrstmill (X: 29.5, Y: 19.6)',
    primaryNpc: 'Gerolt & Jalzahn',
    totalSteps: 8,
    jobs: [
      { code: 'PLD', name: 'Paladin', role: 'Tank', baseWeaponName: 'Curtana & Holy Shield', finalWeaponName: 'Excalibur Zeta & Aegis Shield Zeta' },
      { code: 'WAR', name: 'Warrior', role: 'Tank', baseWeaponName: 'Bravura', finalWeaponName: 'Ragnarok Zeta' },
      { code: 'WHM', name: 'White Mage', role: 'Healer', baseWeaponName: 'Thyrus', finalWeaponName: 'Nirvana Zeta' },
      { code: 'SCH', name: 'Scholar', role: 'Healer', baseWeaponName: 'Omnilex', finalWeaponName: 'Last Resort Zeta' },
      { code: 'MNK', name: 'Monk', role: 'Melee', baseWeaponName: 'Sphairai', finalWeaponName: 'Kaiser Knuckles Zeta' },
      { code: 'DRG', name: 'Dragoon', role: 'Melee', baseWeaponName: 'Gae Bolg', finalWeaponName: 'Longinus Zeta' },
      { code: 'NIN', name: 'Ninja', role: 'Melee', baseWeaponName: 'Yoshimitsu', finalWeaponName: "Sasuke's Blades Zeta" },
      { code: 'BRD', name: 'Bard', role: 'Ranged', baseWeaponName: 'Artemis Bow', finalWeaponName: 'Yoichi Bow Zeta' },
      { code: 'BLM', name: 'Black Mage', role: 'Caster', baseWeaponName: 'Stardust Rod', finalWeaponName: 'Lilith Rod Zeta' },
      { code: 'SMN', name: 'Summoner', role: 'Caster', baseWeaponName: 'The Veil of Wiyu', finalWeaponName: 'Apocalypse Zeta' },
    ],
    oneTimePrereqs: [],
    steps: [
      {
        stepNumber: 1,
        projectId: 'arr-zodiac-step2-zenith',
        shortTitle: 'Base',
        title: 'Step 1 · Base Relic Weapon',
        ilvl: 'ilvl 80',
        npc: 'Gerolt',
        location: 'Hyrstmill (X: 30.3, Y: 20.1)',
        description: 'Quest: "A Relic Reborn" • Base Relic weapon forging',
        requirements: [],
      },
      {
        stepNumber: 2,
        projectId: 'arr-zodiac-step2-zenith',
        shortTitle: 'Zenith',
        title: 'Step 2 · Relic Zenith',
        ilvl: 'ilvl 90',
        npc: 'Furnace & Gerolt',
        location: 'Hyrstmill (X: 30.3, Y: 20.1)',
        description: 'Hyrstmill Furnace Upgrade • Glowing Relic Zenith upgrade',
        requirements: reqFromProject('arr-zodiac-step2-zenith'),
      },
      {
        stepNumber: 3,
        projectId: 'arr-zodiac-step3-atma',
        shortTitle: 'Atma',
        title: 'Step 3 · Relic Atma',
        ilvl: 'ilvl 90',
        npc: 'Jalzahn',
        location: 'Hyrstmill (X: 29.5, Y: 19.6)',
        description: 'Quest: "Up in Arms" • Relic Atma upgrade (ARR FATEs with Zenith equipped)',
        requirements: reqFromProject('arr-zodiac-step3-atma'),
      },
      {
        stepNumber: 4,
        projectId: 'arr-zodiac-step5-novus',
        shortTitle: 'Animus',
        title: 'Step 4 · Relic Animus (Books)',
        ilvl: 'ilvl 100',
        npc: "G'jusana & Jalzahn",
        location: 'Mor Dhona / Hyrstmill',
        description: 'Quest: "Trials of the Braves" • Complete 9 Animus Books',
        requirements: [],
      },
      {
        stepNumber: 5,
        projectId: 'arr-zodiac-step5-novus',
        shortTitle: 'Novus',
        title: 'Step 5 · Relic Novus (Sphere Scroll)',
        ilvl: 'ilvl 110',
        npc: 'Hubairtien & Jalzahn',
        location: 'Central Thanalan / Hyrstmill',
        description: 'Quest: "Celestial Radiance" • Sphere Scroll Relic Novus upgrade',
        requirements: reqFromProject('arr-zodiac-step5-novus'),
      },
      {
        stepNumber: 6,
        projectId: 'arr-zodiac-zeta-step',
        shortTitle: 'Nexus',
        title: 'Step 6 · Relic Nexus (Light)',
        ilvl: 'ilvl 115',
        npc: 'Jalzahn',
        location: 'Hyrstmill (X: 29.5, Y: 19.6)',
        description: 'Quest: "Mmmmmm, Soulglazed Relics" • 2,000 Light points for Relic Nexus',
        requirements: [],
      },
      {
        stepNumber: 7,
        projectId: 'arr-zodiac-zeta-step',
        shortTitle: 'Zodiac Braves',
        title: 'Step 7 · Zodiac Braves Weapon',
        ilvl: 'ilvl 125',
        npc: 'Jalzahn & Ealdwine',
        location: 'Hyrstmill / Mor Dhona',
        description: 'Quest: "A Treasured Mother" / "Labor of Love" • Zodiac Braves upgrade',
        requirements: reqFromProject('arr-zodiac-zeta-step'),
      },
      {
        stepNumber: 8,
        projectId: 'arr-zodiac-zeta-step',
        shortTitle: 'Zodiac Zeta',
        title: 'Step 8 · Zodiac Zeta (Final)',
        ilvl: 'ilvl 135',
        npc: 'Remon & Jalzahn',
        location: 'Swiftperch / Hyrstmill',
        description: 'Quest: "His Dark Materia" • Awaken 12 Mahatmas for Final Zodiac Zeta',
        requirements: [],
      },
    ],
  },
];

/**
 * Lookup helper for relicProgressManager: given an itemId, returns all repeatable relic steps
 * AND one-time relic prereqs that consume that itemId.
 */
export function findRelicUsagesForItem(itemId: number): {
  repeatableSteps: { series: RelicSeriesDefinition; step: RelicStepDefinition; req: ProjectRequirement }[];
  oneTimePrereqs: { series: RelicSeriesDefinition; prereq: RelicOneTimePrereq; req: ProjectRequirement }[];
} {
  const repeatableSteps: { series: RelicSeriesDefinition; step: RelicStepDefinition; req: ProjectRequirement }[] = [];
  const oneTimePrereqs: { series: RelicSeriesDefinition; prereq: RelicOneTimePrereq; req: ProjectRequirement }[] = [];

  for (const series of RELIC_SERIES_CATALOG) {
    for (const step of series.steps) {
      const req = step.requirements.find((r) => r.itemId === itemId);
      if (req) {
        repeatableSteps.push({ series, step, req });
      }
    }
    for (const prereq of series.oneTimePrereqs) {
      const req = prereq.requirements.find((r) => r.itemId === itemId);
      if (req) {
        oneTimePrereqs.push({ series, prereq, req });
      }
    }
  }

  return { repeatableSteps, oneTimePrereqs };
}

/**
 * Helper: given a RelicStepDefinition or RelicOneTimePrereq, build a PlannerProject shape
 * compatible with buildInspectableRequirement in RelicAndQuestPlanner.
 */
export function stepToPlannerProject(series: RelicSeriesDefinition, step: RelicStepDefinition): PlannerProject {
  return {
    id: step.projectId,
    title: `${series.title} · ${step.title} (${step.ilvl})`,
    category:
      series.expansion === 'Dawntrail'
        ? 'Phantom Relic'
        : series.expansion === 'Endwalker'
        ? 'Manderville Relic'
        : series.expansion === 'Shadowbringers'
        ? 'Resistance Relic'
        : series.expansion === 'A Realm Reborn'
        ? 'Zodiac Relic'
        : 'Eureka & Anima Relic',
    expansion: series.expansion,
    patchVersion: series.patchRange,
    npc: step.npc,
    location: step.location,
    rewardName: `${step.shortTitle} (${step.ilvl})`,
    rewardType: 'Weapon',
    description: step.description,
    requirements: step.requirements,
  };
}
