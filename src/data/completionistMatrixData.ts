import { ExpansionName, JobRole } from './relicSeriesData';
import { ProjectRequirement } from './relicProjectsData';

const xivIcon = (folder: string, file: string): string =>
  `https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F${folder}%2F${file}_hr1.tex&format=png`;

// ============================================================================
// 1. EXTREME TRIAL TOTEM CATALOG (99-Totem Mount Guarantee Radar)
// ============================================================================

export interface ExTrialTotemDefinition {
  id: string;
  itemId: number;
  totemName: string;
  icon: string;
  trialName: string;
  mountName: string;
  mountId?: number;
  whistleItemId?: number;
  whistleItemName?: string;
  mountAliases?: string[];
  expansion: ExpansionName;
  patch: string;
  vendorNpc: string;
  vendorLocation: string;
  totemsNeededForMount: number;
  totemDropPerClear?: number;
}

export const EX_TRIAL_TOTEMS: ExTrialTotemDefinition[] = [
  // Dawntrail (7.x)
  {
    id: 'ex-dt-valigarmanda',
    itemId: 43540,
    totemName: 'Resilient Totem',
    icon: xivIcon('026000', '026663'),
    trialName: 'Worqor Lar Dor (Valigarmanda)',
    mountName: 'Wings of Resolve',
    mountId: 346,
    whistleItemId: 43594,
    whistleItemName: 'Wings of Resolve',
    expansion: 'Dawntrail',
    patch: '7.0',
    vendorNpc: 'Uahuka',
    vendorLocation: 'Solution Nine (X: 8.6, Y: 13.5)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-dt-zoraalja',
    itemId: 43539,
    totemName: 'Skyruin Totem',
    icon: xivIcon('026000', '026662'),
    trialName: 'Everkeep (Zoraal Ja)',
    mountName: 'Wings of Ruin',
    mountId: 345,
    whistleItemId: 43593,
    whistleItemName: 'Wings of Ruin',
    expansion: 'Dawntrail',
    patch: '7.0',
    vendorNpc: 'Uahuka',
    vendorLocation: 'Solution Nine (X: 8.6, Y: 13.5)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-dt-queen-eternal',
    itemId: 44718,
    totemName: 'Totem Eternal',
    icon: xivIcon('026000', '026671'),
    trialName: "The Minstrel's Ballad: Sphene's Burden",
    mountName: 'Wings of Eternity',
    mountId: 363,
    whistleItemId: 44499,
    whistleItemName: 'Wings of Eternity',
    expansion: 'Dawntrail',
    patch: '7.1',
    vendorNpc: 'Uahuka',
    vendorLocation: 'Solution Nine (X: 8.6, Y: 13.5)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-dt-zelenia',
    itemId: 46720,
    totemName: 'Knight Totem',
    icon: xivIcon('026000', '026680'),
    trialName: 'Recollection (Zelenia)',
    mountName: 'Wings of the Knighthood',
    mountId: 389,
    whistleItemId: 47976,
    whistleItemName: 'Wings of the Knighthood',
    mountAliases: ['Wings of Knighthood'],
    expansion: 'Dawntrail',
    patch: '7.2',
    vendorNpc: 'Uahuka',
    vendorLocation: 'Solution Nine (X: 8.6, Y: 13.5)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-dt-necron',
    itemId: 46982,
    totemName: 'Grave Totem',
    icon: xivIcon('026000', '026682'),
    trialName: "The Minstrel's Ballad: Necron's Embrace",
    mountName: 'Wings of Death',
    mountId: 407,
    whistleItemId: 46826,
    whistleItemName: 'Wings of Death',
    expansion: 'Dawntrail',
    patch: '7.3',
    vendorNpc: 'Uahuka',
    vendorLocation: 'Solution Nine (X: 8.6, Y: 13.5)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-dt-doomtrain',
    itemId: 49748,
    totemName: 'Runaway Totem',
    icon: xivIcon('026000', '026684'),
    trialName: 'Hell on Rails (Doomtrain)',
    mountName: 'Wings of Mist',
    mountId: 422,
    whistleItemId: 50444,
    whistleItemName: 'Wings of Mist',
    mountAliases: ['Wings of the Rails'],
    expansion: 'Dawntrail',
    patch: '7.4',
    vendorNpc: 'Uahuka',
    vendorLocation: 'Solution Nine (X: 8.6, Y: 13.5)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-dt-naught',
    itemId: 50892,
    totemName: 'Totem of Naught',
    icon: xivIcon('026000', '026696'),
    trialName: 'Dawntrail 7.5 Extreme Trial',
    mountName: 'Wings of Nihility',
    mountId: 444,
    whistleItemId: 52270,
    whistleItemName: 'Wings of Nihility',
    expansion: 'Dawntrail',
    patch: '7.5',
    vendorNpc: 'Uahuka',
    vendorLocation: 'Solution Nine (X: 8.6, Y: 13.5)',
    totemsNeededForMount: 99,
  },

  // Endwalker (6.x)
  {
    id: 'ex-ew-hydaelyn',
    itemId: 35815,
    totemName: 'Astral Totem',
    icon: xivIcon('026000', '026619'),
    trialName: "The Minstrel's Ballad: Hydaelyn's Call",
    mountName: 'Lynx of Divine Light',
    mountId: 262,
    whistleItemId: 36001,
    whistleItemName: 'Lynx of Divine Light Flute',
    expansion: 'Endwalker',
    patch: '6.0',
    vendorNpc: 'Nesvaaz',
    vendorLocation: 'Radz-at-Han (X: 10.6, Y: 10.0)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-ew-zodiark',
    itemId: 35816,
    totemName: 'Umbral Totem',
    icon: xivIcon('026000', '026620'),
    trialName: "The Minstrel's Ballad: Zodiark's Fall",
    mountName: 'Lynx of Eternal Darkness',
    mountId: 261,
    whistleItemId: 36000,
    whistleItemName: 'Lynx of Eternal Darkness Flute',
    expansion: 'Endwalker',
    patch: '6.0',
    vendorNpc: 'Nesvaaz',
    vendorLocation: 'Radz-at-Han (X: 10.6, Y: 10.0)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-ew-endsinger',
    itemId: 36809,
    totemName: 'Ultimatum Totem',
    icon: xivIcon('026000', '026626'),
    trialName: "The Minstrel's Ballad: Endsinger's Aria",
    mountName: 'Bluefeather Lynx',
    mountId: 293,
    whistleItemId: 36912,
    whistleItemName: 'Bluefeather Lynx Flute',
    expansion: 'Endwalker',
    patch: '6.1',
    vendorNpc: 'Nesvaaz',
    vendorLocation: 'Radz-at-Han (X: 10.6, Y: 10.0)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-ew-barbariccia',
    itemId: 38374,
    totemName: 'Windswept Archfiend Totem',
    icon: xivIcon('026000', '026629'),
    trialName: "Storm's Crown (Barbariccia)",
    mountName: 'Lynx of Imperious Wind',
    mountId: 306,
    whistleItemId: 38464,
    whistleItemName: 'Lynx of Imperious Wind Flute',
    expansion: 'Endwalker',
    patch: '6.2',
    vendorNpc: 'Nesvaaz',
    vendorLocation: 'Radz-at-Han (X: 10.6, Y: 10.0)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-ew-rubicante',
    itemId: 38949,
    totemName: 'Flamecloaked Archfiend Totem',
    icon: xivIcon('026000', '026638'),
    trialName: 'Mount Ordeals (Rubicante)',
    mountName: 'Lynx of Righteous Fire',
    mountId: 315,
    whistleItemId: 39492,
    whistleItemName: 'Lynx of Righteous Fire Flute',
    expansion: 'Endwalker',
    patch: '6.3',
    vendorNpc: 'Nesvaaz',
    vendorLocation: 'Radz-at-Han (X: 10.6, Y: 10.0)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-ew-golbez',
    itemId: 40295,
    totemName: 'Voidcast Archfiend Totem',
    icon: xivIcon('026000', '026644'),
    trialName: 'The Voidcast Dais (Golbez)',
    mountName: 'Lynx of Fallen Shadow',
    mountId: 325,
    whistleItemId: 40391,
    whistleItemName: 'Lynx of Fallen Shadow Flute',
    expansion: 'Endwalker',
    patch: '6.4',
    vendorNpc: 'Nesvaaz',
    vendorLocation: 'Radz-at-Han (X: 10.6, Y: 10.0)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-ew-zeromus',
    itemId: 41053,
    totemName: 'Voidvessel Totem',
    icon: xivIcon('026000', '026646'),
    trialName: 'The Abyssal Fracture (Zeromus)',
    mountName: 'Lynx of Abyssal Grief',
    mountId: 332,
    whistleItemId: 41493,
    whistleItemName: 'Lynx of Abyssal Grief Flute',
    expansion: 'Endwalker',
    patch: '6.5',
    vendorNpc: 'Nesvaaz',
    vendorLocation: 'Radz-at-Han (X: 10.6, Y: 10.0)',
    totemsNeededForMount: 99,
  },

  // Shadowbringers (5.x)
  {
    id: 'ex-shb-titania',
    itemId: 27391,
    totemName: 'King Totem',
    icon: xivIcon('026000', '026555'),
    trialName: 'The Dancing Plague (Titania)',
    mountName: 'Fae Gwiber',
    mountId: 189,
    whistleItemId: 26778,
    whistleItemName: 'Fae Gwiber Trumpet',
    expansion: 'Shadowbringers',
    patch: '5.0',
    vendorNpc: 'Fathard',
    vendorLocation: 'Eulmore (X: 10.2, Y: 11.7)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-shb-innocence',
    itemId: 27392,
    totemName: 'Immaculate Totem',
    icon: xivIcon('026000', '026556'),
    trialName: 'The Crown of the Immaculate (Innocence)',
    mountName: 'Innocent Gwiber',
    mountId: 192,
    whistleItemId: 26783,
    whistleItemName: 'Innocent Gwiber Trumpet',
    expansion: 'Shadowbringers',
    patch: '5.0',
    vendorNpc: 'Fathard',
    vendorLocation: 'Eulmore (X: 10.2, Y: 11.7)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-shb-hades',
    itemId: 28708,
    totemName: 'Hades Totem',
    icon: xivIcon('026000', '026587'),
    trialName: "The Minstrel's Ballad: Hades's Elegy",
    mountName: 'Shadow Gwiber',
    mountId: 205,
    whistleItemId: 28121,
    whistleItemName: 'Shadow Gwiber Trumpet',
    expansion: 'Shadowbringers',
    patch: '5.1',
    vendorNpc: 'Fathard',
    vendorLocation: 'Eulmore (X: 10.2, Y: 11.7)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-shb-ruby',
    itemId: 29001,
    totemName: 'Ruby Totem',
    icon: xivIcon('026000', '026601'),
    trialName: 'Cinder Drift (The Ruby Weapon)',
    mountName: 'Ruby Gwiber',
    mountId: 217,
    whistleItemId: 30105,
    whistleItemName: 'Ruby Gwiber Trumpet',
    expansion: 'Shadowbringers',
    patch: '5.2',
    vendorNpc: "C'intana",
    vendorLocation: 'Mor Dhona (X: 22.7, Y: 6.7)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-shb-wol',
    itemId: 30596,
    totemName: 'Totem of Light',
    icon: xivIcon('026000', '026606'),
    trialName: 'The Seat of Sacrifice (Warrior of Light)',
    mountName: 'Gwiber of Light',
    mountId: 226,
    whistleItemId: 30863,
    whistleItemName: 'Gwiber of Light Trumpet',
    expansion: 'Shadowbringers',
    patch: '5.3',
    vendorNpc: 'Fathard',
    vendorLocation: 'Eulmore (X: 10.2, Y: 11.7)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-shb-emerald',
    itemId: 32132,
    totemName: 'Emerald Totem',
    icon: xivIcon('026000', '026611'),
    trialName: 'Castrum Marinum (The Emerald Weapon)',
    mountName: 'Emerald Gwiber',
    mountId: 238,
    whistleItemId: 32843,
    whistleItemName: 'Emerald Gwiber Trumpet',
    expansion: 'Shadowbringers',
    patch: '5.4',
    vendorNpc: "C'intana",
    vendorLocation: 'Mor Dhona (X: 22.7, Y: 6.7)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-shb-diamond',
    itemId: 33480,
    totemName: 'Diamond Totem',
    icon: xivIcon('026000', '026614'),
    trialName: 'The Cloud Deck (The Diamond Weapon)',
    mountName: 'Diamond Gwiber',
    mountId: 249,
    whistleItemId: 33685,
    whistleItemName: 'Diamond Gwiber Trumpet',
    expansion: 'Shadowbringers',
    patch: '5.5',
    vendorNpc: "C'intana",
    vendorLocation: 'Mor Dhona (X: 22.7, Y: 6.7)',
    totemsNeededForMount: 99,
  },

  // Stormblood (4.x)
  {
    id: 'ex-sb-susano',
    itemId: 19109,
    totemName: 'Revel Totem',
    icon: xivIcon('026000', '026510'),
    trialName: 'The Pool of Tribute (Susano)',
    mountName: 'Reveling Kamuy',
    mountId: 116,
    whistleItemId: 20550,
    whistleItemName: 'Reveling Kamuy Fife',
    mountAliases: ['Blissful / Revel Kamuy'],
    expansion: 'Stormblood',
    patch: '4.0',
    vendorNpc: 'Eschina',
    vendorLocation: "Rhalgr's Reach (X: 13.8, Y: 11.8)",
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-sb-lakshmi',
    itemId: 19110,
    totemName: 'Bliss Totem',
    icon: xivIcon('026000', '026511'),
    trialName: 'Emanation (Lakshmi)',
    mountName: 'Blissful Kamuy',
    mountId: 115,
    whistleItemId: 20549,
    whistleItemName: 'Blissful Kamuy Fife',
    expansion: 'Stormblood',
    patch: '4.0',
    vendorNpc: 'Eschina',
    vendorLocation: "Rhalgr's Reach (X: 13.8, Y: 11.8)",
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-sb-shinryu',
    itemId: 21196,
    totemName: 'Shinryu Totem',
    icon: xivIcon('026000', '026521'),
    trialName: "The Minstrel's Ballad: Shinryu's Domain",
    mountName: 'Legendary Kamuy',
    mountId: 133,
    whistleItemId: 21047,
    whistleItemName: 'Legendary Kamuy Fife',
    expansion: 'Stormblood',
    patch: '4.1',
    vendorNpc: 'Eschina',
    vendorLocation: "Rhalgr's Reach (X: 13.8, Y: 11.8)",
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-sb-byakko',
    itemId: 21773,
    totemName: 'Byakko Totem',
    icon: xivIcon('026000', '026529'),
    trialName: 'The Jade Stoa (Byakko)',
    mountName: 'Auspicious Kamuy',
    mountId: 144,
    whistleItemId: 21903,
    whistleItemName: 'Auspicious Kamuy Fife',
    expansion: 'Stormblood',
    patch: '4.2',
    vendorNpc: 'Eschina',
    vendorLocation: "Rhalgr's Reach (X: 13.8, Y: 11.8)",
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-sb-tsukuyomi',
    itemId: 23043,
    totemName: 'Lunar Totem',
    icon: xivIcon('026000', '026533'),
    trialName: "The Minstrel's Ballad: Tsukuyomi's Pain",
    mountName: 'Lunar Kamuy',
    mountId: 158,
    whistleItemId: 23020,
    whistleItemName: 'Lunar Kamuy Fife',
    expansion: 'Stormblood',
    patch: '4.3',
    vendorNpc: 'Eschina',
    vendorLocation: "Rhalgr's Reach (X: 13.8, Y: 11.8)",
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-sb-suzaku',
    itemId: 23962,
    totemName: 'Suzaku Totem',
    icon: xivIcon('026000', '026541'),
    trialName: "Hells' Kier (Suzaku)",
    mountName: 'Euphonious Kamuy',
    mountId: 172,
    whistleItemId: 23984,
    whistleItemName: 'Euphonious Kamuy Fife',
    expansion: 'Stormblood',
    patch: '4.4',
    vendorNpc: 'Eschina',
    vendorLocation: "Rhalgr's Reach (X: 13.8, Y: 11.8)",
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-sb-seiryu',
    itemId: 24797,
    totemName: 'Seiryu Totem',
    icon: xivIcon('026000', '026545'),
    trialName: 'The Wreath of Snakes (Seiryu)',
    mountName: 'Hallowed Kamuy',
    mountId: 182,
    whistleItemId: 24623,
    whistleItemName: 'Hallowed Kamuy Fife',
    expansion: 'Stormblood',
    patch: '4.5',
    vendorNpc: 'Eschina',
    vendorLocation: "Rhalgr's Reach (X: 13.8, Y: 11.8)",
    totemsNeededForMount: 99,
  },

  // Heavensward (3.x)
  {
    id: 'ex-hw-bismarck',
    itemId: 12672,
    totemName: 'Expanse Totem',
    icon: xivIcon('021000', '021002'),
    trialName: 'The Limitless Blue (Bismarck)',
    mountName: 'White Lanner',
    mountId: 75,
    whistleItemId: 14085,
    whistleItemName: 'White Lanner Whistle',
    expansion: 'Heavensward',
    patch: '3.0',
    vendorNpc: 'Bertana',
    vendorLocation: 'Idyllshire (X: 5.9, Y: 5.2)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-hw-ravana',
    itemId: 12673,
    totemName: 'Hive Totem',
    icon: xivIcon('021000', '021002'),
    trialName: 'Thok ast Thok (Ravana)',
    mountName: 'Rose Lanner',
    mountId: 76,
    whistleItemId: 14086,
    whistleItemName: 'Rose Lanner Whistle',
    expansion: 'Heavensward',
    patch: '3.0',
    vendorNpc: 'Bertana',
    vendorLocation: 'Idyllshire (X: 5.9, Y: 5.2)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-hw-sephirot',
    itemId: 14300,
    totemName: 'Fiend Totem',
    icon: xivIcon('021000', '021002'),
    trialName: 'Containment Bay S1T7 (Sephirot)',
    mountName: 'Warring Lanner',
    mountId: 78,
    whistleItemId: 14088,
    whistleItemName: 'Warring Lanner Whistle',
    expansion: 'Heavensward',
    patch: '3.2',
    vendorNpc: 'Bertana',
    vendorLocation: 'Idyllshire (X: 5.9, Y: 5.2)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-hw-nidhogg',
    itemId: 15421,
    totemName: 'Horde Totem',
    icon: xivIcon('021000', '021002'),
    trialName: "The Minstrel's Ballad: Nidhogg's Rage",
    mountName: 'Dark Lanner',
    mountId: 90,
    whistleItemId: 15432,
    whistleItemName: 'Dark Lanner Whistle',
    expansion: 'Heavensward',
    patch: '3.3',
    vendorNpc: 'Bertana',
    vendorLocation: 'Idyllshire (X: 5.9, Y: 5.2)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-hw-sophia',
    itemId: 16188,
    totemName: 'Goddess Totem',
    icon: xivIcon('021000', '021002'),
    trialName: 'Containment Bay P1T6 (Sophia)',
    mountName: 'Sophic Lanner',
    mountId: 98,
    whistleItemId: 16562,
    whistleItemName: 'Sophic Lanner Whistle',
    expansion: 'Heavensward',
    patch: '3.4',
    vendorNpc: 'Bertana',
    vendorLocation: 'Idyllshire (X: 5.9, Y: 5.2)',
    totemsNeededForMount: 99,
  },
  {
    id: 'ex-hw-zurvan',
    itemId: 17461,
    totemName: 'Demon Totem',
    icon: xivIcon('021000', '021002'),
    trialName: 'Containment Bay Z1T9 (Zurvan)',
    mountName: 'Demonic Lanner',
    mountId: 104,
    whistleItemId: 17007,
    whistleItemName: 'Demonic Lanner Whistle',
    expansion: 'Heavensward',
    patch: '3.5',
    vendorNpc: 'Bertana',
    vendorLocation: 'Idyllshire (X: 5.9, Y: 5.2)',
    totemsNeededForMount: 99,
  },
];

// Totem names/IDs that belong to Blue Mage spells or Ultimate weapons rather than 99-totem EX mounts
export const NON_EX_MOUNT_TOTEM_IDS = new Set<number>([
  23310, 23311, 23312, 23313, 23314, 25012, 28643, 28644, 32867, 32868, 32869, 40477, 40478, // Whalaqee BLU totems
  21197, // Dreadwyrm Totem (UCoB)
  23175, // Ultima Totem (UWU)
  36810, // Dragonsong Totem (DSR)
  38951, // Omega Totem (TOP)
  44743, // Oracle Totem (FRU)
  5909,  // Inferno Totem (ARR)
  5910,  // Vortex Totem (ARR)
  28633, // Colossus Totem (Memoria Misera)
  52321, // Mad Harlequin's Totem
]);

// ============================================================================
// 2. CRAFTER & GATHERER RELIC TOOL MATRIX (11 DoH/DoL JOBS)
// ============================================================================

export type DohDolRole = 'Crafter' | 'Gatherer';

export interface DohDolJobEntry {
  code: string;
  name: string;
  role: DohDolRole;
  toolLabel: string;
}

export const DOH_DOL_JOBS: DohDolJobEntry[] = [
  { code: 'CRP', name: 'Carpenter', role: 'Crafter', toolLabel: 'Saw' },
  { code: 'BSM', name: 'Blacksmith', role: 'Crafter', toolLabel: 'Cross-pein Hammer' },
  { code: 'ARM', name: 'Armorer', role: 'Crafter', toolLabel: 'Raising Hammer' },
  { code: 'GSM', name: 'Goldsmith', role: 'Crafter', toolLabel: 'Mallet' },
  { code: 'LTW', name: 'Leatherworker', role: 'Crafter', toolLabel: 'Round Knife' },
  { code: 'WVR', name: 'Weaver', role: 'Crafter', toolLabel: 'Needle' },
  { code: 'ALC', name: 'Alchemist', role: 'Crafter', toolLabel: 'Alembic' },
  { code: 'CUL', name: 'Culinarian', role: 'Crafter', toolLabel: 'Frypan' },
  { code: 'MIN', name: 'Miner', role: 'Gatherer', toolLabel: 'Pickaxe' },
  { code: 'BTN', name: 'Botanist', role: 'Gatherer', toolLabel: 'Hatchet' },
  { code: 'FSH', name: 'Fisher', role: 'Gatherer', toolLabel: 'Fishing Rod' },
];

export interface DohDolStepRequirement extends ProjectRequirement {
  // Optional list of all 11 job-specific item IDs/names so storage counting aggregates across any job component owned
  aggregateItemIds?: number[];
  aggregateNameRegex?: string;
}

export interface DohDolRelicStep {
  stepNumber: number;
  shortTitle: string;
  title: string;
  ilvl: string;
  npc: string;
  location: string;
  description: string;
  matchPrefixes: string[];
  matchSuffixes?: string[];
  requirements: DohDolStepRequirement[];
}

export interface DohDolRelicSeriesDefinition {
  id: 'dt-cosmic' | 'ew-splendorous' | 'shb-skysteel';
  title: string;
  subtitle: string;
  expansion: ExpansionName;
  patchRange: string;
  ilvlRange: string;
  hubLocation: string;
  primaryNpc: string;
  totalSteps: number;
  steps: DohDolRelicStep[];
}

// Job-specific tool names for matching in storage across CRP..FSH
export const TOOL_KEYWORDS_BY_JOB: Record<string, string[]> = {
  CRP: ['Saw'],
  BSM: ['Cross-pein Hammer'],
  ARM: ['Raising Hammer'],
  GSM: ['Mallet', 'Lapidary Hammer'],
  LTW: ['Round Knife', 'Knife'],
  WVR: ['Needle'],
  ALC: ['Alembic'],
  CUL: ['Frypan', 'Skillet'],
  MIN: ['Pickaxe'],
  BTN: ['Hatchet'],
  FSH: ['Fishing Rod'],
};

export const DOH_DOL_RELIC_SERIES: DohDolRelicSeriesDefinition[] = [
  // 1. Dawntrail Cosmic & Stellar Tools (7.21 - 7.41)
  {
    id: 'dt-cosmic',
    title: 'Cosmic & Stellar Tools',
    subtitle: 'Cosmic Exploration Crafter & Gatherer Relic Tools',
    expansion: 'Dawntrail',
    patchRange: '7.21 – 7.41',
    ilvlRange: 'ilvl 720 → 750+',
    hubLocation: 'Sinus Ardorum / Phaenna (Cosmic Exploration)',
    primaryNpc: 'Researchingway',
    totalSteps: 5,
    steps: [
      {
        stepNumber: 1,
        shortTitle: 'Proto v0.1–0.4',
        title: 'Step 1 · Cosmic Prototype (v0.1 – v0.4)',
        ilvl: 'ilvl 720',
        npc: 'Researchingway',
        location: 'Sinus Ardorum (Base Camp)',
        description: 'Quest: "A Cosmic Homecoming" • Initial Cosmic Prototype data collection',
        matchPrefixes: ['Cosmic '],
        matchSuffixes: ['Prototype v0.1', 'Prototype v0.2', 'Prototype v0.3', 'Prototype v0.4'],
        requirements: [
          {
            itemId: 0,
            aggregateNameRegex: 'cosmocredit',
            name: 'Cosmocredit',
            icon: xivIcon('065000', '065088'),
            needed: 100,
            purpose: 'Earned from Sinus Ardorum Stellar Missions while calibrating Cosmic Prototype v0.1–v0.4',
            description: 'Universal Cosmic Exploration currency tracked live from bags/retainers when present.',
            howToObtain: ['Complete DoH/DoL Stellar Missions in Sinus Ardorum'],
          },
          {
            itemId: 0,
            aggregateNameRegex: 'cosmic research|achondrite|chondrite',
            name: 'Cosmic Research Data I–IV / Materials',
            icon: xivIcon('026000', '026125'),
            needed: 1,
            purpose: 'Fill Exotablet research gauges v0.1–v0.4 with the Cosmic Tool equipped',
            description: 'Stellar missions grant Type I–IV Research Data automatically; achondrite/chondrite mats count live from storage.',
            howToObtain: ['Complete DoH/DoL Cosmic Exploration missions in Sinus Ardorum'],
          },
        ],
      },
      {
        stepNumber: 2,
        shortTitle: 'Proto v0.5–0.8',
        title: 'Step 2 · Cosmic Prototype (v0.5 – v0.8)',
        ilvl: 'ilvl 720',
        npc: 'Researchingway',
        location: 'Sinus Ardorum (Base Camp)',
        description: 'Cosmic Tool Research Upgrade • Prototypes v0.5 through v0.8',
        matchPrefixes: ['Cosmic '],
        matchSuffixes: ['Prototype v0.5', 'Prototype v0.6', 'Prototype v0.7', 'Prototype v0.8'],
        requirements: [
          {
            itemId: 0,
            aggregateNameRegex: 'lunar credit',
            name: 'Lunar Credit',
            icon: xivIcon('065000', '065122'),
            needed: 500,
            purpose: 'Zone credit earned alongside Class C/B Stellar Missions during v0.5–v0.8 calibration',
            description: 'Sinus Ardorum currency tracked live from bags/retainers when stored as items.',
            howToObtain: ['Complete Class C/B Stellar Missions & Mech Ops in Sinus Ardorum'],
          },
        ],
      },
      {
        stepNumber: 3,
        shortTitle: 'Cosmic Tool',
        title: 'Step 3 · Cosmic Tool',
        ilvl: 'ilvl 730',
        npc: 'Researchingway',
        location: 'Sinus Ardorum (Base Camp)',
        description: 'Sinus Ardorum Completion • Full Cosmic Tool model',
        matchPrefixes: ['Cosmic '],
        requirements: [
          {
            itemId: 0,
            aggregateNameRegex: 'lunar credit',
            name: 'Lunar Credit',
            icon: xivIcon('065000', '065122'),
            needed: 1000,
            purpose: 'Completing Sinus Ardorum Stellar Research milestone for the full Cosmic Tool',
            description: 'Sinus Ardorum credit earned during final moon-base calibration missions.',
            howToObtain: ['Complete Class A/Red Alert Stellar Missions in Sinus Ardorum'],
          },
        ],
      },
      {
        stepNumber: 4,
        shortTitle: 'Stellar Tool',
        title: 'Step 4 · Stellar Tool',
        ilvl: 'ilvl 740',
        npc: 'Researchingway',
        location: 'Phaenna / Cosmic Exploration',
        description: 'Patch 7.31 Upgrade • Cosmic Tool → Stellar Tool',
        matchPrefixes: ['Stellar '],
        requirements: [
          {
            itemId: 0,
            aggregateNameRegex: 'phaenna credit',
            name: 'Phaenna Credit',
            icon: xivIcon('065000', '065137'),
            needed: 1000,
            purpose: 'Earned alongside Phaenna Stellar Research required to evolve into the Stellar Tool',
            description: 'Zone-specific credit for Phaenna (Glass Star) Cosmic Exploration.',
            howToObtain: ['Complete Stellar Missions in Phaenna'],
          },
        ],
      },
      {
        stepNumber: 5,
        shortTitle: 'Stellar v1.2',
        title: 'Step 5 · Stellar Tool v1.1 / v1.2 (Final)',
        ilvl: 'ilvl 750+',
        npc: 'Researchingway',
        location: 'Oizys / Cosmic Exploration (7.41)',
        description: 'Final Patch 7.41 Cosmic Tool evolution • Stellar v1.2',
        matchPrefixes: ['Stellar '],
        matchSuffixes: ['v1.1', 'v1.2'],
        requirements: [
          {
            itemId: 0,
            aggregateNameRegex: 'oizys credit',
            name: 'Oizys Credit',
            icon: xivIcon('065000', '065109'),
            needed: 1500,
            purpose: 'Final Oizys Stellar Research & credit milestone for Stellar Tool v1.1 / v1.2',
            description: 'Outer-sector Cosmic Exploration credit earned during final tool calibration.',
            howToObtain: ['Complete high-tier Stellar Missions in Oizys'],
          },
        ],
      },
    ],
  },

  // 2. Endwalker Splendorous Tools (6.35 - 6.51)
  {
    id: 'ew-splendorous',
    title: 'Splendorous Tools',
    subtitle: 'Crystalline Mean DoH/DoL Relic Series (Splendorous → Lodestar)',
    expansion: 'Endwalker',
    patchRange: '6.35 – 6.51',
    ilvlRange: 'ilvl 590 → 640',
    hubLocation: 'The Crystarium — Crystalline Mean (X: 10.7, Y: 7.8)',
    primaryNpc: 'Chora-Zoi & Quinnana',
    totalSteps: 6,
    steps: [
      {
        stepNumber: 1,
        shortTitle: 'Splendorous',
        title: 'Step 1 · Base Splendorous Tool',
        ilvl: 'ilvl 590',
        npc: 'Quinnana',
        location: 'The Crystarium (X: 10.4, Y: 7.7)',
        description: 'Quest: "An Inspiring Tool" • Base Splendorous tool purchase',
        matchPrefixes: ['Splendorous '],
        requirements: [
          {
            itemId: 33913,
            name: "Purple Crafters' / Gatherers' Scrip (1,500 per tool)",
            icon: xivIcon('065000', '065088'),
            needed: 1500,
            purpose: 'Exchange 1,500 Purple Scrips (3x Splendorous Tool Component) at Quinnana for 1x Splendorous Tool Coffer / Base Tool',
            description: 'First Splendorous tool is free via quest; additional jobs cost 1,500 Purple Scrips.',
            howToObtain: ['Custom Deliveries & Level 90 Collectable turn-ins'],
          },
        ],
      },
      {
        stepNumber: 2,
        shortTitle: 'Augmented',
        title: 'Step 2 · Augmented Splendorous Tool',
        ilvl: 'ilvl 590',
        npc: 'Chora-Zoi',
        location: 'The Crystarium (X: 10.7, Y: 7.8)',
        description: 'Crystalline Mean Upgrade • Augmented Splendorous Tool',
        matchPrefixes: ['Augmented Splendorous '],
        requirements: [
          {
            itemId: 38772,
            aggregateItemIds: [38772, 38773, 38774, 38775, 38776, 38777, 38778, 38779, 38800, 38801, 38802, 38803],
            aggregateNameRegex: '^Splendorous .+ Component$',
            name: 'Splendorous Job Components (Any Job)',
            icon: xivIcon('026000', '026125'),
            needed: 30,
            purpose: '30x job-specific Splendorous Components from collectable turn-ins at Quinnana',
            description: 'Craft or gather Splendorous collectables using the base Splendorous tool equipped (1–3 components per max collectable).',
            howToObtain: ['Craft/gather Splendorous Tier-1 collectables and turn in to Quinnana'],
          },
        ],
      },
      {
        stepNumber: 3,
        shortTitle: 'Crystalline',
        title: 'Step 3 · Crystalline Tool',
        ilvl: 'ilvl 620',
        npc: 'Chora-Zoi',
        location: 'The Crystarium (X: 10.7, Y: 7.8)',
        description: 'Crystalline Mean Upgrade • Augmented → Crystalline Tool',
        matchPrefixes: ['Crystalline '],
        requirements: [
          {
            itemId: 38780,
            aggregateItemIds: [38780, 38781, 38782, 38783, 38784, 38785, 38786, 38787, 38804, 38805, 38806, 38807],
            aggregateNameRegex: '^Adaptive .+ Component$',
            name: 'Adaptive Job Components (Any Job)',
            icon: xivIcon('026000', '026126'),
            needed: 30,
            purpose: '30x job-specific Adaptive Components for Crystalline upgrade',
            description: 'Earned by handing in Tier-2 Splendorous collectables to Quinnana.',
            howToObtain: ['Craft/gather Adaptive collectables with Augmented Splendorous tool equipped'],
          },
        ],
      },
      {
        stepNumber: 4,
        shortTitle: "Chora-Zoi's",
        title: "Step 4 · Chora-Zoi's Crystalline Tool",
        ilvl: 'ilvl 620',
        npc: 'Chora-Zoi',
        location: 'The Crystarium (X: 10.7, Y: 7.8)',
        description: "Patch 6.45 Upgrade • Chora-Zoi's Crystalline Tool",
        matchPrefixes: ["Chora-Zoi's Crystalline "],
        requirements: [
          {
            itemId: 39789,
            aggregateItemIds: [39789, 39790, 39791, 39792, 39793, 39794, 39795, 39796, 39817, 39818, 39819, 39820],
            aggregateNameRegex: '^Customized .+ Component$',
            name: 'Customized Job Components (Any Job)',
            icon: xivIcon('026000', '026125'),
            needed: 60,
            purpose: '60x job-specific Customized Components at Quinnana',
            description: 'Turn in Connoisseur / Customized collectables with Crystalline tool equipped.',
            howToObtain: ['Turn in Customized collectables to Quinnana in The Crystarium'],
          },
        ],
      },
      {
        stepNumber: 5,
        shortTitle: 'Brilliant',
        title: 'Step 5 · Brilliant Tool',
        ilvl: 'ilvl 630',
        npc: 'Chora-Zoi',
        location: 'The Crystarium (X: 10.7, Y: 7.8)',
        description: 'Patch 6.45 Upgrade • Glowing Brilliant Tool',
        matchPrefixes: ['Brilliant '],
        requirements: [
          {
            itemId: 39797,
            aggregateItemIds: [39797, 39798, 39799, 39800, 39801, 39802, 39803, 39804, 39821, 39822, 39823, 39824],
            aggregateNameRegex: '^Brilliant .+ Component$',
            name: 'Brilliant Job Components (Any Job)',
            icon: xivIcon('026000', '026126'),
            needed: 60,
            purpose: '60x job-specific Brilliant Components for ilvl 630 Brilliant Tool',
            description: 'Earned via Tier-4 collectable turn-ins at Quinnana.',
            howToObtain: ["Equip Chora-Zoi's Crystalline tool and turn in Brilliant collectables"],
          },
        ],
      },
      {
        stepNumber: 6,
        shortTitle: 'Lodestar',
        title: 'Step 6 · Vrandtic Visionary / Lodestar Tool (Final)',
        ilvl: 'ilvl 640',
        npc: 'Chora-Zoi',
        location: 'The Crystarium (X: 10.7, Y: 7.8)',
        description: 'Patch 6.51 Final Evolution • Vrandtic Visionary → Lodestar Tool',
        matchPrefixes: ['Lodestar ', "Vrandtic Visionary's "],
        requirements: [
          {
            itemId: 0,
            aggregateNameRegex: "^(Vrandtic|Lodestar) .+ Component$",
            name: 'Vrandtic / Lodestar Components (90 per job)',
            icon: xivIcon('026000', '026126'),
            needed: 90,
            purpose: '90x final-tier components across Vrandtic (30) & Lodestar (60) steps',
            description: 'Completes the glowing ilvl 640 Lodestar Crafter/Gatherer Relic Tool.',
            howToObtain: ['Turn in Patch 6.51 Splendorous collectables to Quinnana'],
          },
        ],
      },
    ],
  },

  // 3. Shadowbringers Skysteel Tools (5.25 - 5.45)
  {
    id: 'shb-skysteel',
    title: 'Skysteel Tools',
    subtitle: 'Ishgardian Firmament Relic Tools (Skysteel → Skybuilders)',
    expansion: 'Shadowbringers',
    patchRange: '5.25 – 5.45',
    ilvlRange: 'ilvl 455 → 510',
    hubLocation: 'Foundation — The Brume (X: 8.0, Y: 10.1)',
    primaryNpc: 'Denys & Neillemard',
    totalSteps: 5,
    steps: [
      {
        stepNumber: 1,
        shortTitle: 'Skysteel',
        title: 'Step 1 · Base Skysteel Tool',
        ilvl: 'ilvl 455',
        npc: 'Denys',
        location: 'Foundation — The Brume (X: 8.0, Y: 10.1)',
        description: 'Quest: "Mislaid Plans" • Base Skysteel tool from Denys',
        matchPrefixes: ['Skysteel '],
        requirements: [],
      },
      {
        stepNumber: 2,
        shortTitle: 'Skysteel +1',
        title: 'Step 2 · Skysteel Tool +1',
        ilvl: 'ilvl 475',
        npc: 'Denys',
        location: 'Foundation — The Brume (X: 8.0, Y: 10.1)',
        description: 'First Skysteel Upgrade • Skysteel → Skysteel +1',
        matchPrefixes: ['Skysteel '],
        matchSuffixes: [' +1'],
        requirements: [
          {
            itemId: 29653,
            aggregateNameRegex: '^Oddly Specific ',
            name: 'Oddly Specific Skysteel Materials (Any Job)',
            icon: xivIcon('020000', '020826'),
            needed: 20,
            purpose: '20x Oddly Specific refined items/gatherables per DoH/DoL job',
            description: 'Purchased from Emeny in Foundation (Yellow/White Scrip materials) and HQ-crafted/gathered with Skysteel tool equipped.',
            howToObtain: ['Gather/craft Oddly Specific materials in Diadem or with Emeny scrip mats'],
          },
        ],
      },
      {
        stepNumber: 3,
        shortTitle: 'Dragonsung',
        title: 'Step 3 · Dragonsung Tool',
        ilvl: 'ilvl 485',
        npc: 'Denys',
        location: 'Foundation — The Brume (X: 8.0, Y: 10.1)',
        description: 'Second Skysteel Upgrade • Skysteel +1 → Dragonsung Tool',
        matchPrefixes: ['Dragonsung '],
        requirements: [
          {
            itemId: 29659,
            aggregateNameRegex: '^Oddly Specific ',
            name: 'Oddly Specific Dragonsung Materials (Any Job)',
            icon: xivIcon('022000', '022651'),
            needed: 30,
            purpose: '30x Dragonsung-tier Oddly Specific materials per job',
            description: 'Required to temper Skysteel +1 into Dragonsung Tool.',
            howToObtain: ['Equip Skysteel +1 and craft/gather Tier-2 Oddly Specific materials'],
          },
        ],
      },
      {
        stepNumber: 4,
        shortTitle: 'Aug. Dragonsung',
        title: 'Step 4 · Augmented Dragonsung Tool',
        ilvl: 'ilvl 500',
        npc: 'Denys',
        location: 'Foundation — The Brume (X: 8.0, Y: 10.1)',
        description: 'Patch 5.35 Upgrade • Augmented Dragonsung Tool',
        matchPrefixes: ['Augmented Dragonsung '],
        requirements: [
          {
            itemId: 31101,
            aggregateNameRegex: '^Oddly Specific ',
            name: 'Oddly Specific Expert Turn-Ins (Any Job)',
            icon: xivIcon('022000', '022467'),
            needed: 21,
            purpose: 'Collectable turn-ins for Dragonsung gobbiegoo / augmented reagents',
            description: 'Turn in high-collectability Oddly Specific items to Denys.',
            howToObtain: ['Craft/gather Tier-3 Oddly Specific collectables for Denys'],
          },
        ],
      },
      {
        stepNumber: 5,
        shortTitle: "Skybuilders'",
        title: "Step 5 · Skybuilders' Tool (Final)",
        ilvl: 'ilvl 510',
        npc: 'Denys',
        location: 'Foundation — The Brume (X: 8.0, Y: 10.1)',
        description: "Patch 5.45 Final Evolution • Glowing Skybuilders' Relic Tool",
        matchPrefixes: ["Skybuilders' "],
        requirements: [
          {
            itemId: 31112,
            aggregateNameRegex: '^Oddly Specific ',
            name: 'Oddly Specific Final Turn-Ins (Any Job)',
            icon: xivIcon('020000', '020826'),
            needed: 25,
            purpose: "Final Firmament collectable turn-ins for glowing Skybuilders' Tool",
            description: "Unlocks the final glowing Skybuilders' Crafter/Gatherer Relic Tool.",
            howToObtain: ['Craft/gather Tier-4 Oddly Specific collectables for Denys'],
          },
        ],
      },
    ],
  },
];

// ============================================================================
// 3. ROLE-BASED RAID & TOMESTONE SET COMPLETION (7 ROLES)
// ============================================================================

export type GearRoleId =
  | 'fending'
  | 'maiming'
  | 'striking'
  | 'scouting'
  | 'aiming'
  | 'casting'
  | 'healing';

export type AccessorySuffixKey = 'Fending' | 'Slaying' | 'Aiming' | 'Casting' | 'Healing';

export type GearSlotTypeKey =
  | 'head'
  | 'body'
  | 'hands'
  | 'legs'
  | 'feet'
  | 'ears'
  | 'neck'
  | 'wrists'
  | 'ring';

export interface RoleGearSlotSpec {
  slotKey: GearSlotTypeKey;
  label: string;
  shortLabel: string;
  isAccessory: boolean;
  tomeCost: number;
  savageBookEdition?: 1 | 2 | 3 | 4;
  savageBookCost?: number;
}

export const ROLE_GEAR_SLOTS: RoleGearSlotSpec[] = [
  { slotKey: 'head', label: 'Head', shortLabel: 'Head', isAccessory: false, tomeCost: 495, savageBookEdition: 2, savageBookCost: 4 },
  { slotKey: 'body', label: 'Body', shortLabel: 'Body', isAccessory: false, tomeCost: 825, savageBookEdition: 4, savageBookCost: 6 },
  { slotKey: 'hands', label: 'Hands', shortLabel: 'Hands', isAccessory: false, tomeCost: 495, savageBookEdition: 2, savageBookCost: 4 },
  { slotKey: 'legs', label: 'Legs', shortLabel: 'Legs', isAccessory: false, tomeCost: 825, savageBookEdition: 3, savageBookCost: 6 },
  { slotKey: 'feet', label: 'Feet', shortLabel: 'Feet', isAccessory: false, tomeCost: 495, savageBookEdition: 2, savageBookCost: 4 },
  { slotKey: 'ears', label: 'Earrings', shortLabel: 'Ear', isAccessory: true, tomeCost: 375, savageBookEdition: 1, savageBookCost: 3 },
  { slotKey: 'neck', label: 'Necklace', shortLabel: 'Neck', isAccessory: true, tomeCost: 375, savageBookEdition: 1, savageBookCost: 3 },
  { slotKey: 'wrists', label: 'Bracelet', shortLabel: 'Wrist', isAccessory: true, tomeCost: 375, savageBookEdition: 1, savageBookCost: 3 },
  { slotKey: 'ring', label: 'Ring', shortLabel: 'Ring', isAccessory: true, tomeCost: 375, savageBookEdition: 1, savageBookCost: 3 },
];

export interface RoleGearDefinition {
  id: GearRoleId;
  name: string;
  armorSuffix: string;
  accessorySuffix: AccessorySuffixKey;
  jobs: string;
  accentClass: string;
}

export const SEVEN_GEAR_ROLES: RoleGearDefinition[] = [
  { id: 'fending', name: 'Fending', armorSuffix: 'Fending', accessorySuffix: 'Fending', jobs: 'PLD · WAR · DRK · GNB', accentClass: 'text-sky-400' },
  { id: 'maiming', name: 'Maiming', armorSuffix: 'Maiming', accessorySuffix: 'Slaying', jobs: 'DRG · RPR', accentClass: 'text-rose-400' },
  { id: 'striking', name: 'Striking', armorSuffix: 'Striking', accessorySuffix: 'Slaying', jobs: 'MNK · SAM', accentClass: 'text-amber-400' },
  { id: 'scouting', name: 'Scouting', armorSuffix: 'Scouting', accessorySuffix: 'Aiming', jobs: 'NIN · VPR', accentClass: 'text-purple-400' },
  { id: 'aiming', name: 'Aiming', armorSuffix: 'Aiming', accessorySuffix: 'Aiming', jobs: 'BRD · MCH · DNC', accentClass: 'text-orange-400' },
  { id: 'casting', name: 'Casting', armorSuffix: 'Casting', accessorySuffix: 'Casting', jobs: 'BLM · SMN · RDM · PCT', accentClass: 'text-fuchsia-400' },
  { id: 'healing', name: 'Healing', armorSuffix: 'Healing', accessorySuffix: 'Healing', jobs: 'WHM · SCH · AST · SGE', accentClass: 'text-emerald-400' },
];

export type RoleGearTierId = 'bygone_brass' | 'grand_champion' | 'historia';

export interface RoleGearTierDefinition {
  id: RoleGearTierId;
  name: string;
  ilvlLabel: string;
  currencyType: 'tomestone' | 'savage_books';
  currencyName: string;
  prefixes: string[];
  vendorNote: string;
  savageBookIds?: { 1: number; 2: number; 3: number; 4: number };
}

export const ROLE_GEAR_TIERS: RoleGearTierDefinition[] = [
  {
    id: 'bygone_brass',
    name: 'Bygone Brass (Tomestone)',
    ilvlLabel: 'ilvl 780 / 790 Aug.',
    currencyType: 'tomestone',
    currencyName: 'Tomestones of Mnemonics',
    prefixes: ['Augmented Bygone Brass ', 'Bygone Brass '],
    vendorNote: "Uah'shepya · Solution Nine (450/wk cap)",
  },
  {
    id: 'grand_champion',
    name: "Grand Champion's (AAC Heavyweight Savage)",
    ilvlLabel: 'ilvl 790 BiS',
    currencyType: 'savage_books',
    currencyName: 'AAC Illustrated: HW Edition I–IV',
    prefixes: ["Grand Champion's "],
    vendorNote: 'Hhihwi · Solution Nine (M9S–M12S Books)',
    savageBookIds: {
      1: 49760,
      2: 49761,
      3: 49762,
      4: 49763,
    },
  },
  {
    id: 'historia',
    name: 'Historia (Uncapped Tomestone)',
    ilvlLabel: 'ilvl 750 / 760 Aug.',
    currencyType: 'tomestone',
    currencyName: 'Tomestones of Mathematics',
    prefixes: ['Augmented Historia ', 'Historia '],
    vendorNote: "Uah'shepya · Solution Nine (Uncapped)",
  },
];

// Keep Role mapping helper clean and import-safe
export const ROLE_DISPLAY_LABEL: Record<JobRole, string> = {
  Tank: 'Tank',
  Healer: 'Healer',
  Melee: 'Melee',
  Ranged: 'Ranged',
  Caster: 'Caster',
};
