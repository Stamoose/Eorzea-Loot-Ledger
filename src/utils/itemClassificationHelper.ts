import { FFXIVItem, ItemCategory } from '../types/ffxiv';
import { identifyRelicWeapon, identifyRelicTool, RelicWeaponInfo, RelicToolInfo } from './relicWeaponData';
import { getExpansionAndPatchForItem } from '../services/ffxivApiService';

export interface FFXIVClassification {
  // Corrected authentic ItemCategory
  authenticCategory: ItemCategory;

  // Expansion and Patch Version
  expansion?: 'A Realm Reborn' | 'Heavensward' | 'Stormblood' | 'Shadowbringers' | 'Endwalker' | 'Dawntrail';
  patchVersion?: string;
  relicInfo?: RelicWeaponInfo | null;
  relicToolInfo?: RelicToolInfo | null;

  // Origin & Source ("Where did it come from?")
  sourceOrigin: string; // Full descriptive origin: e.g. "Tomestone Gear (Poetics / Aesthetics)", "Raid Token (Omega: Alphascape)", "Housing (Painting / Wall-mounted)", "Grand Company Squadron Mission"
  sourceBadge: string; // Short chip label: e.g. "Tomestone Gear", "Alphascape Raid", "Housing: Painting", "GC Squadron", "Leather Craft", "Moogle Event", "Anima Relic", "Dungeon Drop"
  sourceCategory: 'tomestone' | 'raid' | 'dungeon' | 'relic' | 'housing' | 'music' | 'squadron' | 'crafting' | 'gathering' | 'event' | 'dye' | 'materia' | 'food' | 'miscellany' | 'special' | 'glamour';

  // Action & Usage ("What should I do with it?")
  actionLabel: string; // Action pill button text: e.g. "Trade at Rhalgr's Reach", "Place in House / Apartment", "Use: +15% MGP Buff", "Crafting Recipe / Market", "Equip / Expert Delivery"
  actionDetail: string; // Detailed sentence explaining what to do
  actionType: 'equip' | 'exchange' | 'craft' | 'use' | 'furnish' | 'relic' | 'market' | 'vendor' | 'meld' | 'glamour';

  // Authentic FFXIV item properties
  isUnique: boolean; // FFXIV "RARE" = Unique (can hold only 1 of this item)
  isUntradable: boolean; // FFXIV "EX" = Untradable on Market Board
  isGlamourEligible: boolean; // Wearable equipment eligible for Glamour Dresser
  isArmoireEligible: boolean; // Armoire eligible (AF gear, seasonal events, achievements)

  // Curated or enhanced authentic in-game description
  enhancedDescription: string;

  // Visual styling classes
  badgeClass: string;
  cardBorderClass: string;
  glowClass: string;
}

// Curated accurate descriptions for specific FFXIV items
const ITEM_CURATED_DESCRIPTIONS: Record<string, string> = {
  'enquire within':
    'A high-quality canvas painting depicting Urianger Augult and Moenbryda Wilfsun. Suitable for display inside a picture frame mounted on walls in private chambers, apartments, or estate walls.',
  'tabletop make it rain campaign marker':
    'A celebratory miniature tabletop standee commemorating the Gold Saucer Make It Rain Campaign. Can be placed on desks, counters, or tables in private chambers and housing.',
  'hard hippogryph leather':
    'Thick, resilient leather tanned from the hide of a mature hippogryph using black alumen. Highly valued by Leatherworkers for durable armor, boots, and accessory recipes.',
  'rosewood lumber':
    'A squared plank of aromatic rosewood lumber, planed by Carpenters for use in high-end furnishings, bows, and wooden armaments.',
  'gold saucer vip card':
    'A prestigious pass earned through Grand Company squadron priority missions. Increases all MGP earned in the Manderville Gold Saucer by 15% for 2 hours.',
  'squadron spiritbonding manual':
    'A tactical training treatise awarded from squadron priority assignments. Increases the rate at which all equipped gear accumulates spiritbond by +3 for 2 hours.',
  'squadron gear maintenance manual':
    'A military maintenance handbook awarded from squadron priority missions. Reduces the rate of gear condition wear and tear by 30% for 2 hours.',
  'squadron rationing manual':
    'A field ration survival guide awarded from squadron missions. Extends the duration of food and meal buffs by 15 minutes for 2 hours.',
  'squadron survival manual':
    'A tactical gathering manual awarded from squadron missions. Increases EXP earned through gathering by 20% for 2 hours.',
  'squadron engineering manual':
    'A workshop tactical treatise awarded from squadron missions. Increases EXP earned through crafting by 20% for 2 hours.',
  'magicked prism (petals)':
    'A celebratory alchemical device that projects an enchanting burst of radiant flower petals into the air upon ignition.',
  'meteor shower':
    'A festive firework that launches a cascade of sparkling miniature shooting stars across the night sky to delight onlookers.',
  'alphascape datalog v1.0':
    "A classified encrypted data log retrieved from the Omega: Alphascape (Savage) simulation. Exchanged with Gelfradus in Rhalgr's Reach (X: 13.7, Y: 12.0) for Omega raid gear.",
  'alphascape datalog v2.0':
    "An encrypted data log from Omega: Alphascape (Savage). Exchanged with Gelfradus in Rhalgr's Reach (X: 13.7, Y: 12.0) for raid accessories and gear.",
  'alphascape datalog v3.0':
    "An encrypted data log from Omega: Alphascape (Savage). Exchanged with Gelfradus in Rhalgr's Reach (X: 13.7, Y: 12.0) for raid head, hands, and feet gear.",
  'alphascape datalog v4.0':
    "An encrypted data log from Omega: Alphascape (Savage). Exchanged with Gelfradus in Rhalgr's Reach (X: 13.7, Y: 12.0) for Omega raid weapons and chestpieces.",
  'thavnairian scalepowder':
    'Finely milled powder made from rare Thavnairian dragon scales, purchased with Allagan Tomestones of Poetics. Turned in to Zlatan — Gangos (X: 6.1, Y: 5.0) for Resistance relic weapons.',
  'luminous fire crystal':
    'A radiant elemental crystal obtained from FATEs in the Dravanian Foothills. Traded to Syndony — Mor Dhona (X: 22.7, Y: 5.9) to craft an Astral Nodule for Anima weapons.',
  'luminous wind crystal':
    'A buoyant wind-infused crystal obtained from FATEs in the Sea of Clouds. Traded to Syndony — Mor Dhona (X: 22.7, Y: 5.9) to craft an Astral Nodule for Anima weapons.',
  'luminous earth crystal':
    'A dense earth-infused crystal obtained from FATEs in the Dravanian Forelands. Traded to Syndony — Mor Dhona (X: 22.7, Y: 5.9) to craft an Astral Nodule for Anima weapons.',
  'luminous water crystal':
    'A fluid water-infused crystal obtained from FATEs in the Churning Mists. Traded to Syndony — Mor Dhona (X: 22.7, Y: 5.9) to craft an Umbral Nodule for Anima weapons.',
  'luminous lightning crystal':
    'A crackling lightning-infused crystal obtained from FATEs in the Churning Mists. Traded to Syndony — Mor Dhona (X: 22.7, Y: 5.9) to craft an Umbral Nodule for Anima weapons.',
  'luminous ice crystal':
    'A frozen elemental crystal obtained from FATEs in the Coerthas Western Highlands. Traded to Syndony — Mor Dhona (X: 22.7, Y: 5.9) to craft an Umbral Nodule for Anima weapons.',
  'irregular tomestone of allegory':
    "A time-lost Allagan memory stone circulating during Moogle Treasure Trove campaigns. Exchanged with the Itinerant Moogle in Limsa Lominsa (X: 9.4, Y: 11.6), New Gridania (X: 12.4, Y: 12.1), or Ul'dah (X: 9.6, Y: 9.1).",
  'merlthor goby':
    'A common saltwater fish native to the shores of La Noscea, frequently used in Lominsan cooking recipes or desynthesized for water shards.',
  'malm kelp':
    'Deep-sea kelp harvested along coastal ocean waters. Prized in alchemical distillations, desynthesis, and savory seafood broths.',
  'general-purpose dark blue dye':
    'A specialized vial of dark blue pigment used to dye wearable gear and glamour equipment. Can be traded on the Market Board.',
  'general-purpose pastel blue dye':
    'A soft sky-colored pigment used to dye equipment and glamour items. Market tradable.',
  'general-purpose metallic orange dye':
    'A shimmering metallic orange enamel used to tint armor and glamour items. Market tradable.',
  'wide spectrum #1 dye':
    'A cosmetic dye pigment used to customize equipment color schemes.',
  'make it rain campaign mmxxiv advertisement':
    'Housing item. Commemorative Make It Rain Campaign advertisement poster. Place inside an apartment, personal house, or Free Company estate.',
  'make it rain campaign mmxxv advertisement':
    'Housing item. Commemorative Make It Rain Campaign advertisement poster. Place inside an apartment, personal house, or Free Company estate.',
  'historia gilet of striking':
    'Dawntrail Allagan Tomestones of Mathematics body armor (ilvl 750) purchased in Solution Nine. Untradable; cannot be sold on the Market Board. Equip or turn in for Grand Company seals.',
  'historia helm of fending':
    'Dawntrail Allagan Tomestones of Mathematics head armor (ilvl 750) purchased in Solution Nine. Untradable; cannot be sold on the Market Board.',
  'historia cuirass of fending':
    'Dawntrail Allagan Tomestones of Mathematics chest armor (ilvl 750) purchased in Solution Nine. Untradable; cannot be sold on the Market Board.',
  'courtly lover\'s sword':
    'Dawntrail Patch 7.4 mastercraft paladin sword (ilvl 770). Can be equipped, pentamelded with materia, or traded on the Market Board.',
  'courtly lover\'s shield':
    'Dawntrail Patch 7.4 mastercraft paladin shield (ilvl 770). Can be equipped, pentamelded with materia, or traded on the Market Board.',
  'courtly lover\'s twinfangs':
    'Dawntrail Patch 7.4 mastercraft viper twinfangs (ilvl 770). Can be equipped, pentamelded with materia, or traded on the Market Board.',
  'bygone brass cap of scouting':
    'Dawntrail Patch 7.4 Allagan Tomestones of Mnemonics head armor (ilvl 780) purchased in Solution Nine. Upgradable to ilvl 790 Augmented Bygone Brass.',
  'bygone brass jacket of scouting':
    'Dawntrail Patch 7.4 Allagan Tomestones of Mnemonics body armor (ilvl 780) purchased in Solution Nine. Upgradable to ilvl 790 Augmented Bygone Brass.',
  'neo kingdom tabard of fending':
    'Dawntrail level 100 endgame body armor (ilvl 700) purchased with Allagan Tomestones of Aesthetics in Solution Nine.',
  'neo kingdom tulwar':
    'Dawntrail level 100 paladin one-handed sword (ilvl 700) purchased with Allagan Tomestones of Aesthetics in Solution Nine.',
  'espiritus':
    'Shadowbringers level 80 Summoner Resistance Relic Weapon (ilvl 485) forged through Bozjan relic progression.',
  'jikki kai':
    'Stormblood level 70 Augmented Mendacity samurai katana (ilvl 370) purchased with Allagan Tomestones of Poetics in Rhalgr\'s Reach or Kugane.',
  'bomb ash':
    'Mineral-rich ash harvested from explosive bomb cores. Essential Blacksmith and Armorer material used with Iron Ore to smelt Steel Ingots and alchemical compounds.',
  'phoenix down':
    'A sacred tuft of sun-warmed plumage shed by the immortal Phoenix. Restores a KO\'d party member to life in dungeons, deep dungeons, and field operations.',
  'prune ponzecake':
    'A moist Dawntrail sponge cake infused with tangy ponze juice and sweet dried prunes. Grants a 30-minute combat/crafting attribute boost and +3% EXP bonus.',
  'prune-packed fruitcake':
    'A dense, richly spiced Dawntrail artisan fruitcake brimming with candied prunes. Grants a 30-minute attribute enhancement and +3% EXP bonus.',
  'goldentail pie':
    'A flaky golden-crusted Dawntrail hand pie baked with savory Turali fillings. Grants a 30-minute attribute enhancement and +3% EXP bonus.',
  'banana ponzecake':
    'A fragrant sponge cake glazed with citrus ponze and ripe bananas. Grants a 30-minute attribute enhancement and +3% EXP bonus.',
  'boiled egg':
    'A simple hard-boiled chicken egg seasoned with a pinch of table salt. Grants a 30-minute +3% EXP bonus when consumed.',
  'faded copy of equilibrium':
    'A worn, damaged sheet of musical notation dropped from Containment Bay P1T6 (Sophia). Used by Alchemists to craft the Equilibrium Orchestrion Roll.',
  'faded copy of the worm\'s tail':
    'A worn sheet of musical notation dropped from The Royal Menagerie (Shinryu). Used by Alchemists to craft The Worm\'s Tail Orchestrion Roll.',
  'durability draught':
    'An alchemical draught that temporarily reinforces equipment bindings, reducing gear durability wear during combat and synthesis.',
  'commercial survival manual':
    'A comprehensive field treatise issued by the Grand Companies that increases EXP earned from gathering activities for 18 hours.',
  'rroneek au gratin':
    'A rich Dawntrail culinary dish of popotoes gently simmered in rroneek milk with garlic and onion. Grants Well Fed (+3% EXP) and Determination/Vitality buffs for 30 minutes (stacks up to 60m).',
  'blade of revelry':
    'A shimmering blade fragment claimed from The Pool of Tribute (Susano Extreme). Used by Armorer/Goldsmith/Carpenter recipes to craft the Revelry Barding and Lord of the Revel housing furnishings.',
  'titan mythrilshield':
    'A stamped piece of flattened mythril used as Beast Tribe currency by the Kobolds of 789th Order at Outer La Noscea.',
  'titan electrumshield':
    'A high-denomination piece of stamped electrum used as Beast Tribe currency by the Kobolds of 789th Order.',
  'coral armband':
    'A carved coral token awarded by the Novv Clutch Sahagin Beast Tribe in Western La Noscea for vendor exchanges.',
  'nightworld silver piece':
    'An ancient First-world silver coin of no combat use whose sole purpose is exchange with merchants for Gil.',
  'allagan silver piece':
    'An ancient Allagan silver coin prized by collectors. Sell directly to any NPC vendor for 500 Gil.',
  'clear prism':
    'An uncolored crystal prism reagent used in Alchemy/Crafting recipes to synthesize Glamour Prisms.',
  'anemos crystal':
    'An elemental crystal harvested in The Forbidden Land, Eureka Anemos. Exchanged with Gerolt or converted into Protean Crystals for Eureka relic progression.',
  'protean crystal':
    'An unstable elemental crystal from Eureka Anemos used directly by Gerolt to forge and upgrade Level 70 Eureka Relic weapons and armor.',
  'maritime mirrored sunglasses':
    'Cosmetic Dawntrail eyewear / facewear glamour accessory with reflective lenses. Equip or register in your Facewear / Glamour Dresser.',
};

/**
 * Helper to check if an item is genuinely a Materia or Catalyst (and NEVER a 'Crafting Material' or 'Relic Weapon Material').
 */
export function isGenuineMateriaOrCatalyst(name: string, rawCategory?: string | number): boolean {
  const n = (name || '').trim().toLowerCase();
  if (!n) return false;

  // Allagan Catalyst is a Crystal Tower relic/quest item, not a materia catalyst
  if (n.includes('allagan catalyst')) return false;

  if (
    /\b(materia|demimateria)\b/i.test(n) ||
    n.includes('dark matter') ||
    n.includes('carbonized matter') ||
    n.includes('glamour prism') ||
    n.includes('glamour dispeller') ||
    (n.includes('cracked ') && (n.includes('cluster') || n.includes('crystal'))) ||
    n.includes('mhachi matter') ||
    n.includes('mhachi demimatter')
  ) {
    return true;
  }

  const numCat =
    typeof rawCategory === 'number'
      ? rawCategory
      : typeof rawCategory === 'string' && /^\d+$/.test(rawCategory.trim())
      ? parseInt(rawCategory.trim(), 10)
      : NaN;

  if (numCat === 58 || numCat === 59 || numCat === 60) {
    return true;
  }

  return false;
}

/**
 * Helper to check if an item is a Raid Token, Savage Book, Boss Totem, or Raid Exchange Part.
 */
function isBozjanFieldCurrency(nameLower: string): boolean {
  if (!nameLower) return false;
  return (
    nameLower === 'bozjan cluster' ||
    /\bbozjan\s+(?:silver\s+|gold\s+|mythril\s+|platinum\s+)?coin\b/i.test(nameLower)
  );
}

function isFieldLockboxItem(nameLower: string): boolean {
  if (!nameLower) return false;
  return /\b(?:anemos|pagos|pyros|hydatos|southern front|bozjan|zadnor|eastern|damaged|unidentified)\s+lockbox\b/i.test(nameLower);
}

export function isRaidTokenOrTotemByName(name: string): boolean {
  const n = (name || '').trim().toLowerCase();
  if (!n) return false;
  if (isBozjanFieldCurrency(n) || isFieldLockboxItem(n)) return false;
  // Exclude actual gear pieces like Gordian Musketoon, Gordian Shield, Gordian Blade, Alexandrian Metal Cannon/Buckler, or wearable Raid Gear (e.g. Asphodelos Necklace of Casting, Edengate Bracelet of Casting)
  if (
    n.includes('gordian musketoon') ||
    n.includes('gordian shield') ||
    n.includes('gordian blade') ||
    n.includes('alexandrian metal ')
  ) {
    return false;
  }
  if (
    !n.startsWith('unsung ') &&
    (n.includes(' of fending') ||
      n.includes(' of maiming') ||
      n.includes(' of striking') ||
      n.includes(' of aiming') ||
      n.includes(' of scouting') ||
      n.includes(' of healing') ||
      n.includes(' of casting') ||
      n.includes(' of slaying'))
  ) {
    return false;
  }
  return (
    n.startsWith('unsung ') ||
    n.includes('aac illustrated') ||
    n.includes('datalog') ||
    n.includes('manifesto') ||
    n.includes('mythos') ||
    n.includes('holosleeve') ||
    n.includes('universal tomestone') ||
    /\b(light-heavy|cruiser|heavy)\s+holo(blade|saber|helm|armor|surcoat|gauntlets|trousers|chausses|greaves|sabatons|earring|brooch|ring|choker|bracelet)\b/i.test(n) ||
    /\bholo(blade|saber|helm|armor|surcoat|gauntlets|trousers|chausses|greaves|sabatons|earring|brooch|ring|choker|bracelet)\b/i.test(n) ||
    /\bbook of (resurrection|descent|inundation|sepulture|fulmination|furor|iconoclasm|refulgence|umbra|litany|anamorphosis|eternity)\b/i.test(n) ||
    /\b(helm|armor|gauntlets|chausses|greaves|belt|bangle|blade) of (early|golden|lost) antiquity\b/i.test(n) ||
    n.includes('recording') ||
    n.includes('alphascape') ||
    n.includes('sigmascape') ||
    n.includes('deltascape') ||
    n.includes('asphodelos') ||
    n.includes('abyssos') ||
    n.includes('anabaseios') ||
    n.includes('edengate') ||
    n.includes('edengrace') ||
    n.includes('edenmorn') ||
    n.includes('edenpromise') ||
    n.includes('tarnished gordian') ||
    n.includes('precision gordian') ||
    n.includes('tarnished midan') ||
    n.includes('precision midan') ||
    n.includes('tarnished alexandrian') ||
    n.includes('precision alexandrian') ||
    n === 'midan gear' ||
    n === 'alexandrian gear' ||
    n.includes('compact axle') ||
    n.includes('compact spring') ||
    n.startsWith('a day in the life:') ||
    n.includes('proto ultima heat shielding') ||
    n.includes('totem') ||
    n.includes('rathalos scale') ||
    n.includes('ttokrrone scale') ||
    n.includes("daivadipa's bead") ||
    n.includes('ixion horn') ||
    n.includes('coeurlregina horn') ||
    n.includes('behemoth horn') ||
    n.includes('diamond dust') ||
    n.includes('mhachi farthing') ||
    n.includes('mhachi penny') ||
    n.includes('mhachi shilling') ||
    n.includes('rabanastran coin') ||
    n.includes('gougan coin') ||
    n.includes('mullondeis coin') ||
    n.includes('manufactured coin') ||
    n.includes("puppet's coin") ||
    n.includes('copied coin') ||
    n.includes('breach coin') ||
    n.includes('aglaia coin') ||
    n.includes('euphrosyne coin') ||
    n.includes('thaleia coin') ||
    n.includes('ordelle coin') ||
    n.includes('montiont coin') ||
    n.includes('ranperre coin')
  );
}

/**
 * Helper to check if an item is a Relic Weapon Material.
 */
/**
 * Helper to check if an item is a Relic Weapon Material.
 */
export function isRelicMaterialByName(name: string): boolean {
  const n = (name || '').trim().toLowerCase();
  if (!n) return false;
  return (
    n.includes('scalepowder') ||
    (n.includes('luminous') && (n.includes('crystal') || n.includes('fire') || n.includes('wind') || n.includes('earth') || n.includes('water') || n.includes('lightning') || n.includes('ice'))) ||
    n.includes('singing cluster') ||
    n.includes('crystal sand') ||
    n.includes('umbrite') ||
    n.includes('aether oil') ||
    n.includes('thavnairian mist') ||
    n.includes('superior enchanted ink') ||
    n.includes('allagan catalyst') ||
    n.includes('encrypted tomestone') ||
    n.includes('unidentifiable bone') ||
    n.includes('unidentifiable shell') ||
    n.includes('unidentifiable ore') ||
    n.includes('unidentifiable seeds') ||
    n.includes('raw emotion') ||
    n.includes('memory of the dying') ||
    n.includes('timeworn artifact') ||
    n.includes('compact axilite') ||
    n.includes('amplifying achondrite') ||
    n.includes('complementary chondrite') ||
    n.includes('manderville meteorite') ||
    n.includes('pneumite') ||
    n.includes('newborn soulstone') ||
    n.includes('demiatma') ||
    n.includes('cosmic crystal') ||
    n.includes('anemos crystal') ||
    n.includes('pagos crystal') ||
    n.includes('pyros crystal') ||
    n.includes('hydatos crystal') ||
    n.includes('protean crystal') ||
    n.includes("pazuzu's feather") ||
    n.includes('pazuzu feather') ||
    n.includes("louhi's ice") ||
    n.includes('louhi ice') ||
    n.includes("penthesilea's flame") ||
    n.includes('penthesilea flame') ||
    n.includes('crystalline scale') ||
    n.includes('eureka fragment') ||
    n.includes('arcanite') ||
    n.includes('alexandrite') ||
    n.includes('mahatma')
  );
}

/**
 * Helper to check if an FFXIV ItemUICategory string represents wearable gear, weapons, tools, or soul crystals.
 */
function isWearableUICategory(rawCat: string): boolean {
  const c = (rawCat || '').trim().toLowerCase();
  if (!c) return false;
  return (
    c === 'body' ||
    c === 'head' ||
    c === 'hands' ||
    c === 'legs' ||
    c === 'feet' ||
    c === 'waist' ||
    c === 'necklace' ||
    c === 'earrings' ||
    c === 'bracelets' ||
    c === 'ring' ||
    c === 'shield' ||
    c === 'soul crystal' ||
    c === 'outfits' ||
    c === 'outfit' ||
    c === 'facewear' ||
    c.endsWith("'s arm") ||
    c.endsWith(' arm') ||
    c.includes('primary tool') ||
    c.includes('secondary tool')
  );
}

/**
 * Helper to check if an ItemUICategory explicitly identifies a non-wearable item type.
 */
function isExplicitNonGearUICategory(rawCat: string): boolean {
  const c = (rawCat || '').trim().toLowerCase();
  if (!c) return false;
  return (
    c === 'meal' ||
    c === 'medicine' ||
    c === 'ingredient' ||
    c === 'seafood' ||
    c === 'stone' ||
    c === 'metal' ||
    c === 'lumber' ||
    c === 'cloth' ||
    c === 'leather' ||
    c === 'bone' ||
    c === 'reagent' ||
    c === 'dye' ||
    c === 'crystal' ||
    c === 'catalyst' ||
    c === 'miscellany' ||
    c === 'other' ||
    c === 'minion' ||
    c === 'mount' ||
    c === 'seasonal miscellany' ||
    c === 'triple triad card' ||
    c === 'registrable miscellany' ||
    c === 'fashion accessories' ||
    c === 'part' ||
    c.startsWith('airship ') ||
    c.startsWith('submersible ')
  );
}

/**
 * Helper to check if an item is a Food, Meal, Beverage, Potion, Medicine, or Combat Tincture
 * using strict word-boundary checks (never matching substrings like 'pie' inside 'piece' or 'tea' inside 'protean').
 */
export function isFoodOrMedicineItem(
  name: string,
  categoryInput?: string,
  description?: string
): boolean {
  const n = (name || '').trim().toLowerCase();
  const cat = (categoryInput || '').trim().toLowerCase();
  const desc = (description || '').trim().toLowerCase();

  if (!n) return false;
  if (n.includes('alkahest')) return false;
  if (n.includes('manual') || n.startsWith('faded copy of ')) return false;

  if (
    cat === 'food & tincture' ||
    cat === 'meal' ||
    cat === 'medicine' ||
    cat.includes('food') ||
    cat.includes('meal') ||
    cat.includes('potion') ||
    cat.includes('tincture') ||
    cat.includes('medicine') ||
    cat.includes('drink')
  ) {
    return true;
  }

  // Authentic XIVAPI description signals for Meals & Tinctures/Potions
  if (
    !n.includes('helm of light') &&
    !n.includes('earring') &&
    !n.includes('ring') &&
    !n.includes('circlet') &&
    (desc.includes('consuming multiple servings') ||
      desc.includes('duration can be extended to 60m') ||
      (desc.includes('exp bonus:') && desc.includes('duration:')) ||
      desc.includes('restores hp') ||
      desc.includes('restores mp') ||
      desc.includes('restores up to') ||
      desc.includes('cures a single detrimental effect') ||
      (desc.includes('recast:') && (desc.includes('duration: 30s') || desc.includes('duration: 15s') || desc.includes('temporarily increases'))))
  ) {
    return true;
  }

  return (
    n === 'phoenix down' ||
    n.includes('company-issue tonic') ||
    /\b(tincture|gemdraught|draught|potion|potions|elixir|elixirs|cordial)\b/i.test(n) ||
    /\b(hi-ether|mega-ether|x-ether|super-ether|hyper-ether|ether|ethers)\b/i.test(n) ||
    /\b(ponzecake|fruitcake|cupcake|cheesecake|pancake|pancakes|shortcake|cake|cakes)\b/i.test(n) ||
    /\b(pie|pies|tart|tarts|tartlet|tartlets|pastry|pastries|cookie|cookies|brownie|macaron|macarons|croissant|brioche|baguette|focaccia|pretzel|waffle|waffles|muffin|muffins|scone|scones|strudel|baklava|donuts?|doughnuts?|churros?)\b/i.test(n) ||
    /\b(gratin|risotto|pasta|spaghetti|fettuccine|ravioli|lasagna|gnocchi|noodle|noodles|ramen|udon|soba|pho|taco|tacos|ceviche|moqueca|churrasco|tamale|tamales|empanada|empanadas|arepa|arepas|feijoada|biryani|pilaf|paella|curry|bavarois|crepe|crepes|galette|panini|sandwich|burger|omelette|quiche|frittata|casserole|bisque|chowder|broth|consomme|compote|pudding|gelato|sorbet|sherbet|mousse|tiramisu|parfait|sundae|flan|custard|fondue|ragout|goulash|potage|porridge|oatmeal|sushi|sashimi|nigiri|tempura|teriyaki|yakitori|takoyaki|okonomiyaki|onigiri|mochi|dango|taiyaki|gyoza|dumpling|dumplings|wonton|kimchi|bibimbap|bulgogi|falafel|hummus|enchilada|quesadilla|burrito|canape|canapes|caviar|platter|kebab|skewer|cutlet|jerky|sausage)\b/i.test(n) ||
    /\b(boiled egg|deviled eggs|egg foo young|chocolate|soup|stew|salad|steak|steaks|roast|bread|flatbread|cornbread|gingerbread|toast|mashed popotoes|baked popoto|popotoes|horchata|chicha morada)\b/i.test(n) ||
    /\b(tea|iced tea|matcha|chai|tisane|tsai|coffee|latte|espresso|juice|cider|mead|lemonade|smoothie)\b/i.test(n)
  );
}

/**
 * Helper to check if an item is an Orchestrion Roll (playable music sheet),
 * strictly excluding "Faded Copy of ..." which is an Alchemy crafting material.
 */
export function isOrchestrionRollItem(
  name: string,
  categoryInput?: string,
  description?: string
): boolean {
  const n = (name || '').trim().toLowerCase();
  if (!n || n.startsWith('faded copy of ')) return false;
  const cat = (categoryInput || '').trim().toLowerCase();
  const desc = (description || '').trim().toLowerCase();
  return (
    cat === 'music & orchestrion' ||
    cat === 'orchestrion roll' ||
    cat.includes('orchestrion') ||
    n.includes('orchestrion roll') ||
    desc.includes('add to your orchestrion list') ||
    desc.includes('music roll for ')
  );
}

/**
 * Helper to check if an item is Housing & Furnishing based on ItemUICategory, name, or description.
 */
export function isHousingFurnishingItem(
  name: string,
  categoryInput?: string,
  description?: string
): boolean {
  const n = (name || '').trim().toLowerCase();
  const cat = (categoryInput || '').trim().toLowerCase();
  const desc = (description || '').trim().toLowerCase();

  // Explicit housing UI categories from Lumina / XIVAPI
  if (
    cat.includes('furnishing') ||
    cat.includes('housing') ||
    cat.includes('painting') ||
    cat.includes('tabletop') ||
    cat.includes('wall-mounted') ||
    cat === 'rug' ||
    cat === 'ceiling light' ||
    cat === 'interior wall' ||
    cat === 'flooring' ||
    cat === 'gardening' ||
    cat === 'construction permit' ||
    cat === 'roof' ||
    cat === 'exterior wall' ||
    cat === 'window' ||
    cat === 'door' ||
    cat === 'roof decoration' ||
    cat === 'exterior wall decoration' ||
    cat === 'placard' ||
    cat === 'signboard' ||
    cat === 'yard object'
  ) {
    return true;
  }

  // Name keywords (exclude faded copy / orchestrion rolls which have their own music category)
  if (!n || n.startsWith('faded copy of ') || n.includes('orchestrion roll')) return false;

  if (
    n.includes('enquire within') ||
    n.includes('make it rain') ||
    n.includes('advertisement') ||
    n.includes('poster') ||
    n.includes('standee') ||
    n.includes('flyer') ||
    n.includes('painting') ||
    n.includes('portrait') ||
    n.includes('tabletop') ||
    n.includes('mannequin') ||
    n.includes('chandelier') ||
    n.includes('candelabra') ||
    n.includes('table orchestrion') ||
    n.includes('occult table') ||
    n.includes('lawn bomb raft') ||
    n.includes('lawn chocobo raft') ||
    n.includes('lawn mograft') ||
    /\b(table|chair|couch|bed|wallpaper|flooring|cushion|sofa|desk|counter|partition|lamp|planter|flowerpot|aquarium|rug|furnishing)\b/i.test(n)
  ) {
    return true;
  }

  // Authentic FFXIV housing description cues (covers named paintings like "Legends of Ivalice")
  if (
    desc.includes('oil depiction') ||
    desc.includes('painting depicting') ||
    desc.includes('mounted on walls') ||
    desc.includes('placed in a yard') ||
    desc.includes('private chambers') ||
    desc.includes('free company estate') ||
    desc.includes('estate furnishing') ||
    desc.includes('place inside an apartment')
  ) {
    return true;
  }

  return false;
}

/**
 * Helper to check if an item is Wearable Gear, Weapon, Tool, Coffer, or Glamour.
 * Note: XIVAPI v2 sets equipLevel=1 on nearly all non-equippable items, so equipLevel === 1 is NOT treated as gear.
 */
export function isGearOrWeaponByName(
  name: string,
  itemLevel: number = 1,
  equipLevel: number = 0,
  categoryInput: string = '',
  description: string = ''
): boolean {
  const n = (name || '').trim().toLowerCase();
  const desc = (description || '').trim().toLowerCase();
  if (!n) return false;
  if (
    isRaidTokenOrTotemByName(n) ||
    isRelicMaterialByName(n) ||
    isGenuineMateriaOrCatalyst(n, categoryInput) ||
    isOrchestrionRollItem(n, categoryInput, description) ||
    isHousingFurnishingItem(n, categoryInput, description)
  ) {
    return false;
  }
  if (isWearableUICategory(categoryInput)) return true;

  // Gear Coffers & Soul Crystals always belong to Gear & Glamour even if ItemUICategory is Miscellany
  const isGearCofferOrSoulCrystal =
    n.startsWith('soul of the ') ||
    n.includes('weapon coffer') ||
    n.includes('gear coffer') ||
    n.includes('attire coffer') ||
    n.includes('coffer (il ');
  if (isGearCofferOrSoulCrystal) return true;

  // Explicit non-gear Lumina ItemUICategory or description guarantees this is NOT wearable equipment
  if (
    isExplicitNonGearUICategory(categoryInput) ||
    isFoodOrMedicineItem(n, categoryInput, description) ||
    desc.includes('denomination currency') ||
    desc.includes('currency minted') ||
    desc.includes('adds the ') && desc.includes(' to your') ||
    desc.includes('summon and dismiss') ||
    desc.includes('processed bait')
  ) {
    return false;
  }

  // Exclude known non-gear items that share words with gear
  if (
    n.startsWith('forgotten fragment of ') ||
    n.startsWith('field notes on ') ||
    n.includes('helm fragment') ||
    n.includes('heat shielding') ||
    n.includes('brass rings') ||
    n.includes('mythril rings') ||
    n.includes('iron rings') ||
    n.includes('steel rings') ||
    n.includes('silver rings') ||
    n.includes('electrum rings') ||
    n.includes('cobalt rings') ||
    n.includes('darksteel rings') ||
    n.includes('titanium rings') ||
    n.includes('rainbow thread') ||
    n.includes('rainbow cloth') ||
    n.includes('rainbow cotton') ||
    n.includes("shinryu's scale") ||
    n.includes('titan mythrilshield') ||
    n.includes('titan electrumshield') ||
    n.includes('coral armband') ||
    n.includes('blade of revelry') ||
    n.includes('clear prism') ||
    n.includes('aetherpool grip') ||
    n.startsWith('contemporary warfare:') ||
    /\b(allagan|nightworld)\s+(tin|bronze|silver|gold|platinum)\s+piece\b/i.test(n) ||
    n.includes('flooring') ||
    n.includes('wakeshroom') ||
    n.includes('wakesoul') ||
    n.includes('icarus wing') ||
    n === 'stem borer' ||
    n === 'honey worm' ||
    n === 'spoon worm' ||
    n === 'bass ball' ||
    n === 'rat tail' ||
    n === 'little worm' ||
    /\b(worm|leech|maggot|lugworm|krill|minnow|jig|lure|bait)\b/i.test(n) ||
    n.includes('brushwood') ||
    n.includes('sagebrush')
  ) {
    return false;
  }

  return (
    n.startsWith('augmented ') ||
    n.includes(' of fending') ||
    n.includes(' of maiming') ||
    n.includes(' of striking') ||
    n.includes(' of aiming') ||
    n.includes(' of scouting') ||
    n.includes(' of healing') ||
    n.includes(' of casting') ||
    n.includes(' of slaying') ||
    n.includes(' of crafting') ||
    n.includes(' of gathering') ||
    n.startsWith('ivalician ') ||
    n.startsWith('sophic ') ||
    n.startsWith('zurvanite ') ||
    n.startsWith("byakko's ") ||
    (n.startsWith("shinryu's ") && !n.includes('scale')) ||
    n.startsWith('palaka ') ||
    n.startsWith('ceremonial ') ||
    n.startsWith('valerian ') ||
    n.startsWith('halonic ') ||
    n.startsWith('omega ') ||
    n.startsWith('alexandrian metal ') ||
    /\bkai$/i.test(n) ||
    n.includes('milpreves') ||
    n.includes('sledgehammer') ||
    n.includes('dolabra') ||
    n.includes('head knife') ||
    n.includes('alembic') ||
    n.includes('skillet') ||
    n.includes('culinary knife') ||
    n.includes('spinning wheel') ||
    n.includes('grinding wheel') ||
    n.includes('chaser hammer') ||
    n.includes('doming hammer') ||
    n.includes('claw hammer') ||
    n.includes('lapidary hammer') ||
    n.includes('bump hammer') ||
    /\bfile\b/i.test(n) ||
    n.includes('pliers') ||
    /\bawl\b/i.test(n) ||
    /\bmortar\b/i.test(n) ||
    n.includes('pickaxe') ||
    n.includes('hatchet') ||
    n.includes('fishing rod') ||
    n.includes('tabard') ||
    n.includes('tulwar') ||
    n.includes('shamshir') ||
    n.includes('saberfangs') ||
    n.includes('twinfangs') ||
    n.includes('manatrigger') ||
    n.includes('repeater') ||
    n.includes('musketoon') ||
    n.includes('handgonne') ||
    n.includes('culverin') ||
    n.includes('planisphere') ||
    n.includes('orrery') ||
    n.includes('astrometer') ||
    n.includes('astroglobe') ||
    n.includes('jamadhars') ||
    n.includes('patas') ||
    n.includes('sainti') ||
    n.includes('baghnakhs') ||
    /\bfists\b/i.test(n) ||
    n.includes('hive claws') ||
    n.includes('claws of the ') ||
    n.includes('maws of the ') ||
    n.includes('degen') ||
    n.includes('tathlums') ||
    n.includes('war quoits') ||
    n.includes('labrys') ||
    /\bindex\b/i.test(n) ||
    n.includes('pelta') ||
    n.includes('kote') ||
    n.includes('hachimaki') ||
    n.includes('dogi') ||
    n.includes('kyahan') ||
    n.includes('tekko') ||
    n.includes('acton') ||
    n.includes('gilet') ||
    n.includes('longkilt') ||
    n.includes('breastguard') ||
    n.includes('gown') ||
    n.includes('corsage') ||
    n.includes('cutoffs') ||
    n.includes('tights') ||
    n.includes('pumps') ||
    n.includes('highboots') ||
    n.includes('surcoat') ||
    n.includes('skirt') ||
    n.includes('scarf') ||
    n.includes('armband') ||
    /\b(mail|chainmail|scalemail|ringmail|platemail|hauberk|haubergeon|lorica)\b/i.test(n) ||
    /\bcoat\b/i.test(n) ||
    n.includes('jacket') ||
    n.includes('cuirass') ||
    n.includes('corselet') ||
    n.includes('gambison') ||
    n.includes('tunic') ||
    /\brobe\b/i.test(n) ||
    n.includes('halfrobe') ||
    /\bvest\b/i.test(n) ||
    n.includes('coatee') ||
    n.includes('breeches') ||
    n.includes('trousers') ||
    /\bhose\b/i.test(n) ||
    n.includes('brais') ||
    n.includes('brayettes') ||
    n.includes('cuisses') ||
    n.includes('sarouel') ||
    n.includes('gaskins') ||
    n.includes('chausses') ||
    n.includes('slops') ||
    n.includes('culottes') ||
    n.includes('bottoms') ||
    n.includes('waistwrap') ||
    n.includes('wristwraps') ||
    n.includes('boots') ||
    n.includes('thighboots') ||
    n.includes('longboots') ||
    n.includes('sollerets') ||
    n.includes('sabatons') ||
    n.includes('greaves') ||
    n.includes('shoes') ||
    n.includes('leggings') ||
    n.includes('crakows') ||
    n.includes('sandals') ||
    n.includes('gloves') ||
    n.includes('gauntlets') ||
    n.includes('vambraces') ||
    n.includes('armguards') ||
    n.includes('halfgloves') ||
    n.includes('clawtips') ||
    /\bhelm\b/i.test(n) ||
    n.includes('helmet') ||
    n.includes('mesail') ||
    n.includes('elmo') ||
    n.includes('blinder') ||
    n.includes('visor') ||
    n.includes('circlet') ||
    (/\bcap\b/i.test(n) && !n.includes('mushroom') && !n.includes('fungus')) ||
    /\bhat\b/i.test(n) ||
    /\bhood\b/i.test(n) ||
    /\bmask\b/i.test(n) ||
    n.includes('headgear') ||
    n.includes('headband') ||
    n.includes('bandana') ||
    n.includes('tricorne') ||
    n.includes('goggles') ||
    n.includes('spectacles') ||
    n.includes('sunglasses') ||
    /\bglasses\b/i.test(n) ||
    n.includes('monocle') ||
    n.includes('pince-nez') ||
    n.includes('eyepatch') ||
    n.includes('earring') ||
    n.includes('ear cuff') ||
    n.includes('choker') ||
    n.includes('necklace') ||
    n.includes('gorget') ||
    n.includes('bracelet') ||
    n.includes('bangle') ||
    n.includes('wristband') ||
    n.includes('wristlet') ||
    /\bring\b/i.test(n) ||
    n.includes('sword') ||
    n.includes('smallsword') ||
    n.includes('greatsword') ||
    n.includes('claymore') ||
    /\b(blade|knives|pistol|hanger|kunai|slicer|burtgang|glanzfaust|conqueror|liberator|rosenbogen|yagrush|laevateinn|vajra|vajras|chastiefol|gastraphetes|serenity|aeneas|tenacity|honorbound|fail-not|mammon|gavel|omnitome|mogtome|mogblade|mogbow|mogknives|torquetum|heavensmeter|talekeeper)\b/i.test(n) ||
    n.includes('star globe') ||
    n.includes('ona ramuhda') ||
    n.includes('true ice brand') ||
    n.includes('thunderstrike') ||
    n.includes('thunderstone') ||
    n.includes('thundercrack') ||
    n.includes('dual haken') ||
    n.includes('book of spades') ||
    n.includes('book of diamonds') ||
    n.includes('fire of the goddess') ||
    n === 'herklaedi' ||
    n === 'sirius' ||
    n.includes('hell light') ||
    n.includes('the fanged wolf') ||
    n.includes('the white night') ||
    n === 'darkness' ||
    n === "garuda's tail" ||
    n.includes('proto ultima mesh') ||
    n.includes('points of the ') ||
    n.includes('song of the ') ||
    n.includes('blood of the ') ||
    n.includes('plumes of the ') ||
    n.startsWith("blade's ") ||
    n === 'crosscut saw' ||
    n === 'wrapped crowsbeak hammer' ||
    n === "initiate's needle" ||
    n.includes('heavy darklight armor') ||
    n.includes('onion armor') ||
    n.includes('armor of light') ||
    /^replica\b.*\barmor\b/i.test(n) ||
    n.includes('angelic wings') ||
    n.includes('angelic chaplets') ||
    /\b(crown|tiara|coronet|burgeonet|shirt|sleeves|kecks|chasuble|koromo|loincloth|cyclas|flanchard|subligar|hakama|gantai|jackcoat|chaps|beret|neckerchief|poulaines|bliaud|jerkin|doublet)\b/i.test(n) ||
    /\b(bow|shortbow|longbow|greatbow)\b/i.test(n) ||
    n.includes('katana') ||
    /\b(axe|battleaxe|bardiche|halberd|partisan|trident|spear|lance|harpoon|longpole|pole)\b/i.test(n) ||
    /\b(staff|crook|rod|cane|wand)\b/i.test(n) ||
    n.includes('daggers') ||
    n.includes('dagger') ||
    n.includes('cleavers') ||
    n.includes('knuckles') ||
    n.includes('cesti') ||
    n.includes('tonfa') ||
    n.includes('grimoire') ||
    n.includes('codex') ||
    n.includes('gunblade') ||
    n.includes('blunderbuss') ||
    n.includes('chakrams') ||
    n.includes('scythe') ||
    n.includes('guillotine') ||
    n.includes('nouliths') ||
    n.includes('pendulums') ||
    n.includes('sawback') ||
    n.includes('lakeland wings') ||
    /\bbrush\b/i.test(n) ||
    n.includes('rapier') ||
    /\b(shield|buckler|hoplon|scutum|targe|aegis|aspis|parma)\b/i.test(n) ||
    n.includes('wall of crags') ||
    n.includes('law of levin') ||
    n.includes('thunderhead') ||
    n.includes('thundersparks') ||
    n.includes('thunderdart') ||
    n.includes('machetes') ||
    /\bkris\b/i.test(n) ||
    n.includes('neo kingdom') ||
    n.includes('jikki') ||
    n.includes('espiritus') ||
    n === 'himeros' ||
    n === 'mistilteinn' ||
    n === 'thunderhead' ||
    n === 'naigama of the crimson lotus' ||
    n === 'edge of the demon' ||
    n === 'globe of thaliak' ||
    n === 'horn of the last unicorn' ||
    n === 'shirt of the divine hero' ||
    n === 'arch demon horns' ||
    n === 'catoblepas horns' ||
    /\b(crop|halter|tank|swim|tube|bikini|summer|hooded|beach)\s+top\b/i.test(n) ||
    (/\btop\b/i.test(n) && equipLevel > 1)
  );
}

const CURRENCY_NAME_REGEX =
  /\b(wolf marks?|trophy crystals?|commendation crystals?|allied seals?|centurio seals?|grand company seals?|storm seals?|serpent seals?|flame seals?|sacks? of nuts|nuts of eld|bicolor gemstones?|allagan tomestones?|irregular tomestones?|moogle treasure|bozjan clusters?|bozjan coins?|ventures?|rising tokens?|potsherds?|vouchers?|certificate of commendation|certificate of collaboration|manderville gold saucer points?|pelu pelplumes?|yok huy wards?|mamool ja nanooks?|arkasodara panas?|omicron omnitokens?|loporrit carats?|fae fanc(?:y|ies)|hammered frogments?|qitari compliments?|kojin sango|ananta dreamstaffs?|namazu kobans?|vanu whitebones?|black copper gil|carved kupo nuts?|ixali oaknots?|sylphic goldleaf|titan cobaltpieces?|titan mythrilshields?|titan electrumshields?|coral armbands?|rainbowtide psashp|steel amalj'ok|amalj'ok|steel gil)\b/i;

/**
 * Returns true if the given item name/description represents an in-game currency,
 * scrip, hunt seal, PvP currency, tomestone, or Allied Society token.
 */
export function isCurrencyItemByName(name?: string, description?: string): boolean {
  const n = (name || '').trim().toLowerCase();
  if (!n) return false;
  if (n === 'mgp' || n === 'gil' || n === 'venture' || n === 'ventures') return true;
  if (isBozjanFieldCurrency(n)) return true;
  if (/\bscrips?\b/i.test(n) && !n.includes('description') && !n.includes('manuscript')) return true;
  if (n.includes('poetics')) return true;
  if (CURRENCY_NAME_REGEX.test(n)) return true;
  const desc = (description || '').trim().toLowerCase();
  if (
    desc.includes('denomination currency') ||
    desc.includes('beast tribe currency') ||
    desc.includes('allied society currency') ||
    desc.includes('currency printed and distributed') ||
    desc.includes('exchange currency')
  ) {
    return true;
  }
  return false;
}

/**
 * Returns true if an item is an actual equippable gear piece eligible to appear
 * as an "Upgraded From" base item in the Upgrade / Augmentation Path section.
 */
export function isEquippableUpgradeBaseItem(
  item?: {
    id?: number;
    name?: string;
    category?: string;
    uiCategory?: string;
    description?: string;
    equipSlotCategory?: number;
    itemLevel?: number;
  } | null
): boolean {
  if (!item || !item.name) return false;
  if (typeof item.equipSlotCategory === 'number' && item.equipSlotCategory <= 0) {
    return false;
  }
  if (isCurrencyItemByName(item.name, item.description)) {
    return false;
  }
  const cat = getAuthenticCategory(
    item.name,
    item.uiCategory || item.category,
    item.itemLevel || 1,
    0,
    item.description,
    item.equipSlotCategory
  );
  return cat === 'Gear & Glamour';
}

function detectPvpVendorGear(
  lowerName: string,
  itemLevel: number
): { currency: 'Wolf Marks' | 'Trophy Crystals' | 'Commendation Crystals' } | null {
  if (lowerName.includes('augmented hellhound')) {
    return { currency: 'Commendation Crystals' };
  }
  if (
    lowerName.includes('tropaios') ||
    lowerName.startsWith('virtu ') ||
    lowerName.includes('archfiend') ||
    lowerName.includes('fierce tyrant') ||
    lowerName.includes('false monarchy') ||
    lowerName.includes('hellhound') ||
    lowerName.includes('shadowstalker') ||
    /^tactical\s+[a-c]\d/i.test(lowerName) ||
    /^model\s+[a-c]-\d/i.test(lowerName)
  ) {
    return { currency: 'Trophy Crystals' };
  }
  if (
    lowerName.includes('behemoth king') ||
    lowerName.includes('behemoth queen') ||
    (lowerName.startsWith('halonic ') && itemLevel === 180) ||
    lowerName.startsWith('wolf ') ||
    lowerName.startsWith('wolfsliege ') ||
    lowerName.startsWith('direwolf ') ||
    lowerName.startsWith('warwolf ') ||
    lowerName.startsWith('beastlord ') ||
    lowerName.startsWith('lionliege ') ||
    lowerName.startsWith('lionmane ') ||
    lowerName.startsWith('lynxliege ') ||
    lowerName.startsWith('lynxfang ') ||
    lowerName.startsWith('swanliege ') ||
    lowerName.startsWith('swangrace ') ||
    lowerName.startsWith('hawkliege ') ||
    lowerName.startsWith('hawkwing ') ||
    lowerName.startsWith('snakeliege ') ||
    lowerName.startsWith('snaketongue ') ||
    lowerName.startsWith('bearliege ') ||
    lowerName.startsWith('bearmaw ') ||
    lowerName.startsWith('boarliege ') ||
    lowerName.startsWith('tigersliege ') ||
    lowerName.startsWith('crowliege ') ||
    lowerName.startsWith('batliege ') ||
    lowerName.startsWith('houndliege ') ||
    lowerName.startsWith('owlliege ') ||
    lowerName.startsWith('owlsight ') ||
    lowerName.startsWith('elkliege ') ||
    lowerName.startsWith('elkhorn ') ||
    lowerName.startsWith('elk ') ||
    lowerName.startsWith('foxglove ') ||
    lowerName.startsWith('late allagan ') ||
    lowerName.startsWith('republican ') ||
    lowerName.startsWith('makai ') ||
    lowerName.startsWith('garo ') ||
    lowerName.startsWith('disreputable ') ||
    lowerName.startsWith('lone wolf ') ||
    lowerName.startsWith('field commander') ||
    lowerName.startsWith("paragon's ") ||
    lowerName.startsWith('pack ')
  ) {
    return { currency: 'Wolf Marks' };
  }
  return null;
}

/**
 * Determines the authentic FFXIV Item Category for an item, correctly distinguishing
 * Music/Orchestrion rolls, Housing items (paintings, furnishings), Relic catalysts, Raid tokens,
 * Tomestone gear, Crafting materials, etc., without generic misclassifications.
 */
export function getAuthenticCategory(
  name: string,
  categoryInput?: string,
  itemLevel: number = 1,
  equipLevel: number = 0,
  description?: string,
  equipSlotCategory?: number
): ItemCategory {
  const n = (name || '').trim().toLowerCase();
  const cat = (categoryInput || '').toLowerCase();
  const desc = (description || '').trim().toLowerCase();
  const hasNonEquipSlotCategory = typeof equipSlotCategory === 'number' && equipSlotCategory <= 0;

  // 0. Bozjan / Zadnor Coins & Clusters (route before generic coin/cluster rules)
  if (isBozjanFieldCurrency(n)) {
    return 'Currency & Scrip';
  }

  // 0b. Field Operation Lockboxes (Eureka / Bozja / Zadnor)
  if (isFieldLockboxItem(n)) {
    return 'Miscellany & Salvage';
  }

  // 1. Relic Materials (check before Relic Weapons so crystals/components like "Anemos Crystal" aren't matched as weapons)
  if (isRelicMaterialByName(n)) {
    return 'Relic Weapon Material';
  }

  // 1b. Bozja / Zadnor Forgotten Fragments & Field Notes (must precede weapon/gear word checks such as "Tenacity")
  if (n.startsWith('forgotten fragment of ') || n.startsWith('field notes on ')) {
    return 'Miscellany & Salvage';
  }

  // 2. Relic Weapons & DoH/DoL Relic Tools
  if (!hasNonEquipSlotCategory && (identifyRelicWeapon(name) || identifyRelicTool(name))) return 'Gear & Glamour';

  // 3. Raid Tokens & Datalogs & Boss Totems (check before Gear/Housing)
  if (isRaidTokenOrTotemByName(n) || cat.includes('raid') || cat.includes('totem')) {
    return 'Raid Totem & Token';
  }

  // 4. Currency & Scrip / PvP Marks / Hunt Seals / Tomestones / Beast Tribe Tokens / Moogle Event Tokens / Potsherds / Vouchers / Certificates
  if (
    cat.includes('currency') ||
    cat.includes('scrip') ||
    isCurrencyItemByName(name, description)
  ) {
    return 'Currency & Scrip';
  }

  // 5. Genuine Materia & Catalysts (strictly materia, demimateria, dark matter, glamour prisms/dispellers, cracked clusters)
  if (isGenuineMateriaOrCatalyst(n, categoryInput)) {
    return 'Materia & Catalyst';
  }

  // 6. Music & Orchestrion Rolls (check BEFORE Gear & Housing; excludes 'Faded Copy of ...' crafting mats)
  if (isOrchestrionRollItem(n, categoryInput, description)) {
    return 'Music & Orchestrion';
  }

  // 7. Housing & Furnishing checked BEFORE generic gear when explicit housing UI category or housing keywords/description match
  if (
    (cat.includes('furnishing') ||
      cat.includes('housing') ||
      cat.includes('painting') ||
      cat.includes('tabletop') ||
      cat.includes('wall-mounted') ||
      cat === 'rug' ||
      cat === 'ceiling light' ||
      cat === 'interior wall' ||
      cat === 'flooring' ||
      cat === 'gardening') ||
    (!isGearOrWeaponByName(n, itemLevel, equipLevel, categoryInput, description) &&
      isHousingFurnishingItem(n, categoryInput, description))
  ) {
    return 'Housing & Furnishing';
  }

  // 8. Explicit Wearable Gear via Lumina ItemUICategory or Known Gear / Weapon / Tool / Coffer Name
  if (!hasNonEquipSlotCategory && (isWearableUICategory(cat) || isGearOrWeaponByName(n, itemLevel, equipLevel, categoryInput, description))) {
    return 'Gear & Glamour';
  }

  // 9. GC Squadron, Manuals, Gil Pieces, Teleport Tickets, Bozja Notes/Fragments, Deep Dungeon Sacks/Grips, Fishing Bait, Minions & Fireworks
  if (
    !n.startsWith('faded copy of ') &&
    (cat === 'minion' ||
      cat === 'mount' ||
      cat === 'triple triad card' ||
      cat === 'seasonal miscellany' ||
      cat === 'fashion accessories' ||
      n.includes('squadron') ||
      n.startsWith('contemporary warfare:') ||
      /\b(allagan|nightworld)\s+(tin|bronze|silver|gold|platinum)\s+piece\b/i.test(n) ||
      n.includes('aetherpool grip') ||
      n.includes('survival manual') ||
      n.includes('engineering manual') ||
      n.includes('vip card') ||
      n.includes('aetheryte ticket') ||
      n.startsWith('field notes on ') ||
      n.startsWith('forgotten fragment of ') ||
      n.includes('-trimmed sack') ||
      n.includes('-haloed sack') ||
      n.includes('gysahl greens') ||
      n.includes('wakesoul buggy') ||
      n.includes('wakeshroom') ||
      n.includes('magicked prism') ||
      n.includes('meteor shower') ||
      n.includes('firework') ||
      n === 'stem borer' ||
      n === 'honey worm' ||
      n === 'spoon worm' ||
      n === 'bass ball' ||
      n === 'rat tail' ||
      n === 'little worm' ||
      /\b(worm|leech|maggot|lugworm|krill|minnow|jig|lure|bait)\b/i.test(n) ||
      desc.includes('summon and dismiss') ||
      desc.includes('processed bait'))
  ) {
    return 'Miscellany & Salvage';
  }

  // 10. Food, Meals, Potions, Tinctures & Consumable Medicines (checked BEFORE generic equipLevel fallback!)
  if (isFoodOrMedicineItem(n, categoryInput, description)) {
    return 'Food & Tincture';
  }

  // 11. Crafting Materials, Reagents, Seafood, Dyes, Raw Hides/Fleece/Flesh & Faded Copies
  if (
    cat.includes('material') ||
    cat.includes('craft') ||
    cat.includes('seafood') ||
    cat.includes('part') ||
    cat.includes('ingredient') ||
    cat.includes('reagent') ||
    cat === 'stone' ||
    cat === 'metal' ||
    cat === 'lumber' ||
    cat === 'cloth' ||
    cat === 'leather' ||
    cat === 'bone' ||
    cat === 'crystal' ||
    cat === 'dye' ||
    n.startsWith('faded copy of ') ||
    n.includes('alkahest') ||
    n === 'clear prism' ||
    n.includes('blade of revelry') ||
    n.includes('bomb ash') ||
    n.includes('silex') ||
    n.includes('cinnabar') ||
    n.includes('obsidian') ||
    n.includes('whetstone') ||
    n.includes('iron nails') ||
    n.includes('flax') ||
    n.includes('morbol vine') ||
    n.includes('acidic secretions') ||
    n.includes('sandworm fang') ||
    n.includes('black pepper') ||
    n.includes('sagolii sage') ||
    n.includes('nutmeg') ||
    n.includes('moko grass') ||
    n.includes('bird of elpis breast') ||
    n.includes('sunrise tellin') ||
    n.includes('black eel') ||
    n.includes('clear glass lens') ||
    n.includes('eye of wind') ||
    n.includes('marbled eye') ||
    n.includes('chocobo feather') ||
    n.includes('animal sinew') ||
    n.includes('wolfram square') ||
    n.includes('brass rings') ||
    n.includes('eikon mythrite') ||
    n.includes("shinryu's scale") ||
    n.includes('barb of the whorl') ||
    n.includes('helm fragment') ||
    n.includes('enchanted ') ||
    n.includes('glue') ||
    n.includes('leather') ||
    /\b(skin|hide|fleece|flesh|scale|carapace|sinew|bone|fang|tallow|beeswax|resin|sap|latex)\b/i.test(n) ||
    n.includes('lumber') ||
    /\blog\b/i.test(n) ||
    n.includes('ingot') ||
    n.includes('nugget') ||
    /\bore\b/i.test(n) ||
    /\bsand\b/i.test(n) ||
    n.includes('aethersand') ||
    n.includes('cloth') ||
    n.includes('thread') ||
    n.includes('yarn') ||
    n.includes('silk') ||
    (n.includes('dye') && !n.includes('undyed')) ||
    n.includes('goby') ||
    n.includes('kelp') ||
    n.includes('salmon') ||
    n.includes('quartz') ||
    n.includes('ametrine') ||
    n.includes('aquamarine') ||
    n.includes('heliodor') ||
    n.includes('garnet') ||
    n.includes('jade') ||
    n.includes('zircon') ||
    n.includes('goshenite') ||
    n.includes('amethyst') ||
    n.includes('peridot') ||
    n.includes('rubellite') ||
    n.includes('amber') ||
    n.includes('danburite') ||
    n.includes('sunstone') ||
    n.includes('malachite') ||
    n.includes('sphene') ||
    n.includes('fluorite') ||
    n.includes('lapis lazuli') ||
    n.includes('granite') ||
    /\b(rock|stone|shard|crystal|cluster)\b/i.test(n)
  ) {
    return 'Crafting Material';
  }

  // 12. EquipLevel > 1 fallback for true wearable gear not matched by any non-gear rule above
  if (!hasNonEquipSlotCategory && equipLevel > 1 && itemLevel > 1 && !isExplicitNonGearUICategory(cat)) {
    return 'Gear & Glamour';
  }

  // Never allow a poisoned 'Materia & Catalyst' fallback when isGenuineMateriaOrCatalyst is false
  if (cat.includes('materia') || cat.includes('catalyst')) {
    return 'Miscellany & Salvage';
  }

  // Only preserve pre-tagged Gear & Glamour if equipLevel > 1 and equipSlotCategory isn't 0; otherwise do not perpetuate poisoned Gear caches
  if (categoryInput === 'Gear & Glamour') {
    return !hasNonEquipSlotCategory && equipLevel > 1 ? 'Gear & Glamour' : 'Miscellany & Salvage';
  }

  if (
    categoryInput === 'Food & Tincture' ||
    categoryInput === 'Crafting Material' ||
    categoryInput === 'Housing & Furnishing' ||
    categoryInput === 'Music & Orchestrion' ||
    categoryInput === 'Relic Weapon Material' ||
    categoryInput === 'Raid Totem & Token' ||
    categoryInput === 'Currency & Scrip' ||
    categoryInput === 'Miscellany & Salvage'
  ) {
    return categoryInput;
  }

  return 'Miscellany & Salvage';
}

function internalClassifyFFXIVItem(
  name: string,
  authenticCategory: ItemCategory,
  itemLevel: number = 1,
  equipLevel: number = 0,
  rawTradable?: boolean,
  isHQ: boolean = false,
  isDarkMode: boolean = true
): Omit<FFXIVClassification, 'authenticCategory'> {
  const n = (name || '').trim().toLowerCase();
  const cat = (authenticCategory || '').toLowerCase();
  const relicInfo = !isRelicMaterialByName(n) ? identifyRelicWeapon(name) : null;
  const relicToolInfo = !relicInfo && !isRelicMaterialByName(n) ? identifyRelicTool(name) : null;

  // 1. RELIC WEAPON OR DOH/DOL RELIC TOOL
  if (relicInfo) {
    const seriesShort = relicInfo.series.replace(/ \([^)]*\)/, '');
    return {
      sourceOrigin: `${relicInfo.series} Questline`,
      sourceBadge: `${seriesShort} Relic`,
      sourceCategory: 'relic',
      actionLabel: relicInfo.isComplete ? '★ Complete (Glamour)' : `Relic Step ${relicInfo.step}/${relicInfo.totalSteps}`,
      actionDetail: relicInfo.isComplete
        ? 'Relic weapon fully perfected! Store in Glamour Dresser or equip for vanity glamour.'
        : `Active relic stage: ${relicInfo.stepName}. Continue questline progression.`,
      actionType: 'relic',
      isUnique: true,
      isUntradable: true,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `${relicInfo.series} stage ${relicInfo.step} weapon (${relicInfo.stepName}). Unique progression weapon.`,
      badgeClass: isDarkMode
        ? 'bg-purple-950/80 text-purple-300 border border-purple-500/50 shadow-[0_0_10px_rgba(168,85,247,0.3)]'
        : 'bg-purple-100 text-purple-900 border border-purple-300 shadow-xs',
      cardBorderClass: isDarkMode ? 'border-purple-500/50 hover:border-purple-400' : 'border-purple-300 hover:border-purple-400',
      glowClass: isDarkMode ? 'shadow-[0_0_16px_rgba(168,85,247,0.15)]' : 'shadow-sm',
    };
  }

  if (relicToolInfo) {
    return {
      sourceOrigin: `${relicToolInfo.seriesTitle} Questline`,
      sourceBadge: `${relicToolInfo.seriesShort} Relic Tool`,
      sourceCategory: 'relic',
      actionLabel: relicToolInfo.isComplete ? '★ Complete (Relic Tool)' : `Tool Step ${relicToolInfo.step}/${relicToolInfo.totalSteps}`,
      actionDetail: relicToolInfo.isComplete
        ? 'Crafter/Gatherer relic tool perfected! Store in Glamour Dresser or equip for high-tier synthesis/gathering.'
        : `Active relic tool stage: ${relicToolInfo.stepName}. Continue ${relicToolInfo.seriesTitle} progression.`,
      actionType: 'relic',
      isUnique: true,
      isUntradable: true,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription:
        ITEM_CURATED_DESCRIPTIONS[n] ||
        `${relicToolInfo.seriesTitle} stage ${relicToolInfo.step} ${relicToolInfo.jobName} tool (${relicToolInfo.stepName}).`,
      badgeClass: isDarkMode
        ? 'bg-purple-950/80 text-purple-300 border border-purple-500/50 shadow-[0_0_10px_rgba(168,85,247,0.3)]'
        : 'bg-purple-100 text-purple-900 border border-purple-300 shadow-xs',
      cardBorderClass: isDarkMode ? 'border-purple-500/50 hover:border-purple-400' : 'border-purple-300 hover:border-purple-400',
      glowClass: isDarkMode ? 'shadow-[0_0_16px_rgba(168,85,247,0.15)]' : 'shadow-sm',
    };
  }

  // 2. RELIC WEAPON MATERIAL (Anima, Resistance, Manderville, Zodiac, Phantom)
  if (authenticCategory === 'Relic Weapon Material' || isRelicMaterialByName(n)) {
    let specificSource = 'Relic Quest Material';
    let specificAction = 'Turn in for Relic Step';
    let detail = 'Essential quest item for FFXIV Relic Weapon forging.';

    if (n.includes('scalepowder')) {
      specificSource = 'Resistance Relic (Poetics)';
      specificAction = 'Turn in to Zlatan — Gangos (X: 6.1, Y: 5.0)';
      detail = 'Purchased with Poetics; trade 4 to Zlatan in Gangos (X: 6.1, Y: 5.0) for Resistance weapon stage 1.';
    } else if (n.includes('luminous')) {
      specificSource = 'Anima Relic (HW FATEs)';
      specificAction = 'Trade to Syndony — Mor Dhona (X: 22.7, Y: 5.9)';
      detail = "Obtained from Heavensward FATEs; trade to Syndony at Revenant's Toll (Mor Dhona X: 22.7, Y: 5.9) for Astral/Umbral Nodules.";
    } else if (n.includes('singing cluster') || n.includes('crystal sand') || n.includes('umbrite') || n.includes('aether oil') || n.includes('unidentifiable ') || n.includes('pneumite')) {
      specificSource = 'Anima Relic Material';
      specificAction = 'Turn in to Ardashir & Ulan — Azys Lla (X: 7.4, Y: 11.5) / Idyllshire (X: 6.4, Y: 4.7)';
      detail = 'Used with Ardashir in Azys Lla (X: 7.4, Y: 11.5) and Ulan in Idyllshire (X: 6.4, Y: 4.7) to forge Heavensward Anima Relic weapons.';
    } else if (n.includes('thavnairian mist') || n.includes('superior enchanted ink') || n.includes('alexandrite') || n.includes('mahatma')) {
      specificSource = 'Zodiac Relic Material';
      specificAction = 'Turn in to Jalzahn & Gerolt — North Shroud (X: 29.6, Y: 19.7)';
      detail = 'Used by Jalzahn and Gerolt in Hyrstmill (North Shroud X: 29.6, Y: 19.7) to upgrade A Realm Reborn Zodiac weapons.';
    } else if (n.includes('allagan catalyst') || n.includes('encrypted tomestone')) {
      specificSource = 'Crystal Tower / Poetics Catalyst';
      specificAction = 'Exchange with Auriana — Mor Dhona (X: 22.7, Y: 6.7)';
      detail = "Obtained from Crystal Tower raids or Poetics; exchanged with Auriana at Revenant's Toll (Mor Dhona X: 22.7, Y: 6.7).";
    } else if (n.includes('meteorite') || n.includes('chondrite') || n.includes('achondrite') || n.includes('axilite') || n.includes('cosmic crystal')) {
      specificSource = 'Manderville Relic (Poetics)';
      specificAction = 'Turn in to Gerolt — Radz-at-Han (X: 12.0, Y: 7.1)';
      detail = 'Purchased with Poetics from Jubrunnah in Radz-at-Han (X: 12.2, Y: 10.9); trade 3 to Gerolt in Radz-at-Han (X: 12.0, Y: 7.1) for Manderville weapons.';
    } else if (n.includes('memory of the dying') || n.includes('timeworn artifact') || n.includes('raw emotion')) {
      specificSource = 'Resistance Relic (Bozja / Raids)';
      specificAction = 'Turn in to Zlatan — Gangos (X: 6.1, Y: 5.0)';
      detail = 'Gathered from Bozjan Southern Front, Zadnor, or Alliance Raids; turn in to Zlatan in Gangos (X: 6.1, Y: 5.0) for Resistance relic steps.';
    } else if (n.includes('demiatma') || n.includes('arcanite')) {
      specificSource = 'Phantom Relic (Occult Crescent)';
      specificAction = 'Turn in to Ermina & Dodokkuli — Phantom Village (X: 6.9, Y: 7.3)';
      detail = 'Gathered in the Occult Crescent or Dawntrail FATEs; turn in to Ermina & Dodokkuli in Phantom Village (X: 6.9, Y: 7.3) for Phantom Relic weapons.';
    } else if (
      n.includes('anemos crystal') ||
      n.includes('pagos crystal') ||
      n.includes('pyros crystal') ||
      n.includes('hydatos crystal') ||
      n.includes('protean crystal') ||
      n.includes("louhi's ice") ||
      n.includes('louhi ice') ||
      n.includes("pazuzu's feather") ||
      n.includes('pazuzu feather') ||
      n.includes("penthesilea's flame") ||
      n.includes('penthesilea flame') ||
      n.includes('crystalline scale') ||
      n.includes('eureka fragment')
    ) {
      specificSource = 'Eureka Relic (Level 70)';
      specificAction = 'Exchange with Gerolt — Kugane (X: 8.6, Y: 14.1) or Forbidden Land, Eureka';
      detail = 'Harvested in The Forbidden Land, Eureka to forge and upgrade Level 70 Eureka Relic weapons and armor with Gerolt.';
    }

    return {
      sourceOrigin: specificSource,
      sourceBadge: specificSource,
      sourceCategory: 'relic',
      actionLabel: specificAction,
      actionDetail: detail,
      actionType: 'relic',
      isUnique: false,
      isUntradable: !n.includes('allagan catalyst'),
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || detail,
      badgeClass: isDarkMode
        ? 'bg-purple-950/70 text-purple-300 border border-purple-500/40'
        : 'bg-purple-50 text-purple-800 border border-purple-200',
      cardBorderClass: isDarkMode ? 'border-purple-500/40 hover:border-purple-300' : 'border-purple-200 hover:border-purple-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(168,85,247,0.12)]' : 'shadow-xs',
    };
  }

  // 3. MUSIC & ORCHESTRION ROLLS
  if (authenticCategory === 'Music & Orchestrion') {
    return {
      sourceOrigin: 'Orchestrion Music Collection',
      sourceBadge: 'Music Roll',
      sourceCategory: 'music',
      actionLabel: 'Use to Add to Orchestrion List',
      actionDetail: 'Collectible music sheet. Use from inventory to permanently register this track in your Orchestrion List (Inn / Estate Orchestrion).',
      actionType: 'use',
      isUnique: false,
      isUntradable: rawTradable === false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription:
        ITEM_CURATED_DESCRIPTIONS[n] ||
        `Music roll (${name}). Use from inventory to unlock this track on your Orchestrion List.`,
      badgeClass: isDarkMode
        ? 'bg-violet-950/75 text-violet-300 border border-violet-500/45'
        : 'bg-violet-50 text-violet-800 border border-violet-200',
      cardBorderClass: isDarkMode ? 'border-violet-500/40 hover:border-violet-400' : 'border-violet-200 hover:border-violet-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(139,92,246,0.14)]' : 'shadow-xs',
    };
  }

  // 4. HOUSING & FURNISHINGS (Paintings, Tabletop, Wall-mounted, Outdoor, Indoor, Posters, Advertisements)
  if (authenticCategory === 'Housing & Furnishing') {
    const houseBadge = 'Housing Item';
    const action = 'Place in House / Apartment';

    return {
      sourceOrigin: 'Housing & Estate Decor',
      sourceBadge: houseBadge,
      sourceCategory: 'housing',
      actionLabel: action,
      actionDetail: 'Housing item. Place inside an apartment, personal house, or Free Company estate, or store in your Housing Storeroom.',
      actionType: 'furnish',
      isUnique: false,
      isUntradable: rawTradable === false || n.includes('untradable') || n.includes('marker') || n.includes('advertisement'),
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Housing item (${name}). Place inside an apartment, personal house, or Free Company estate.`,
      badgeClass: isDarkMode
        ? 'bg-rose-950/70 text-rose-300 border border-rose-500/40'
        : 'bg-rose-50 text-rose-800 border border-rose-200',
      cardBorderClass: isDarkMode ? 'border-rose-500/40 hover:border-rose-400' : 'border-rose-200 hover:border-rose-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(244,63,94,0.12)]' : 'shadow-xs',
    };
  }

  // 4. GRAND COMPANY, SQUADRON, EXP MANUALS & TELEPORT TICKETS
  if (
    n.includes('squadron') ||
    n.startsWith('contemporary warfare:') ||
    n.includes('gold saucer vip card') ||
    n.includes('company-issue') ||
    n.includes('survival manual') ||
    n.includes('engineering manual') ||
    n.includes('aetheryte ticket') ||
    n.includes('priority mission')
  ) {
    let badge = 'GC Squadron';
    let origin = 'GC Squadron Priority Mission';
    let action = 'Use for 2-Hour Buff';
    if (n.startsWith('contemporary warfare:')) {
      badge = 'Squadron Manual';
      origin = 'Grand Company Barracks';
      action = 'Use to Change Squadron Class';
    } else if (n.includes('vip card')) action = 'Use: +15% MGP Boost';
    else if (n.includes('spiritbonding')) action = 'Use: +3 Spiritbond Rate';
    else if (n.includes('gear maintenance')) action = 'Use: -30% Gear Wear';
    else if (n.includes('rationing')) action = 'Use: +15m Meal Buff';
    else if (n.includes('commercial survival manual')) {
      badge = 'Gathering Manual';
      origin = 'Grand Company / Scrip Exchange';
      action = 'Use: +150% Gathering EXP';
    } else if (n.includes('commercial engineering manual')) {
      badge = 'Crafting Manual';
      origin = 'Grand Company / Scrip Exchange';
      action = 'Use: +150% Crafting EXP';
    } else if (n.includes('survival')) action = 'Use: +20% Gathering EXP';
    else if (n.includes('engineering')) action = 'Use: +20% Crafting EXP';
    else if (n.includes('aetheryte ticket')) {
      badge = 'Teleport Ticket';
      origin = 'Grand Company / Hunt Seals';
      action = 'Use for Free Teleport';
    }

    return {
      sourceOrigin: origin,
      sourceBadge: badge,
      sourceCategory: 'squadron',
      actionLabel: action,
      actionDetail: 'Utility consumable or manual from Grand Company exchanges or Squadron priority missions.',
      actionType: 'use',
      isUnique: false,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Grand Company utility item (${name}). Use from inventory to activate its bonus.`,
      badgeClass: isDarkMode
        ? 'bg-amber-950/70 text-amber-300 border border-amber-500/40'
        : 'bg-amber-50 text-amber-800 border border-amber-200',
      cardBorderClass: isDarkMode ? 'border-amber-500/40 hover:border-amber-400' : 'border-amber-200 hover:border-amber-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(245,158,11,0.12)]' : 'shadow-xs',
    };
  }

  // 5. MOOGLE TREASURE TROVE / SPECIAL EVENT TOKENS
  if (n.includes('irregular tomestone') || n.includes('moogle treasure')) {
    return {
      sourceOrigin: 'Moogle Treasure Trove Event',
      sourceBadge: 'Moogle Event',
      sourceCategory: 'event',
      actionLabel: "Exchange with Itinerant Moogle — Limsa (X: 9.4, Y: 11.6) / Gridania (X: 12.4, Y: 12.1) / Ul'dah (X: 9.6, Y: 9.1)",
      actionDetail: "Limited-time event currency. Barter with the Itinerant Moogle in Limsa Lominsa (X: 9.4, Y: 11.6), New Gridania (X: 12.4, Y: 12.1), or Ul'dah (X: 9.6, Y: 9.1).",
      actionType: 'exchange',
      isUnique: false,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || 'Special limited-time event token exchangeable with the Itinerant Moogle.',
      badgeClass: isDarkMode
        ? 'bg-pink-950/70 text-pink-300 border border-pink-500/40'
        : 'bg-pink-50 text-pink-800 border border-pink-200',
      cardBorderClass: isDarkMode ? 'border-pink-500/40 hover:border-pink-300' : 'border-pink-200 hover:border-pink-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(236,72,153,0.12)]' : 'shadow-xs',
    };
  }

  // 6. SEASONAL / FIREWORKS & TOYS
  if (
    n.includes('magicked prism') ||
    n.includes('meteor shower') ||
    n.includes('sparkler') ||
    n.includes('popper') ||
    n.includes('firework') ||
    n.includes('bomb dance')
  ) {
    return {
      sourceOrigin: 'Seasonal Event / Firework',
      sourceBadge: 'Firework / Event',
      sourceCategory: 'event',
      actionLabel: 'Celebration Firework',
      actionDetail: 'Single-use pyrotechnic celebration item. Use to trigger spectacular visual effects.',
      actionType: 'use',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || 'A celebratory firework that releases colorful pyrotechnic effects upon ignition.',
      badgeClass: isDarkMode
        ? 'bg-fuchsia-950/60 text-fuchsia-300 border border-fuchsia-500/40'
        : 'bg-fuchsia-50 text-fuchsia-800 border border-fuchsia-200',
      cardBorderClass: isDarkMode ? 'border-fuchsia-500/30' : 'border-fuchsia-200',
      glowClass: '',
    };
  }

  // 7. DYES (excluding 'undyed' cloths and 'glamour prism')
  if (n.includes('dye') && !n.includes('undyed')) {
    return {
      sourceOrigin: 'Dye & Glamour Pigment',
      sourceBadge: 'Dye',
      sourceCategory: 'dye',
      actionLabel: 'Dye Gear / Market Board',
      actionDetail: 'Used to dye weapons and wearable gear, or listed on the Market Board for Gil.',
      actionType: 'craft',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || 'Pigment used to alter the color scheme of equippable gear and costumes.',
      badgeClass: isDarkMode
        ? 'bg-sky-950/60 text-sky-300 border border-sky-500/40'
        : 'bg-sky-50 text-sky-800 border border-sky-200',
      cardBorderClass: isDarkMode ? 'border-sky-500/30' : 'border-sky-200',
      glowClass: '',
    };
  }

  // 8. RAID LOOT & RAID TOKENS (Arcadion, Pandæmonium, Eden, Omega, Alexander, Trial Totems, Coins)
  if (authenticCategory === 'Raid Totem & Token' || isRaidTokenOrTotemByName(n)) {
    let raidName = 'Raid Token';
    let exchangeLocation = 'Exchange at Regional Raid Vendor';
    if (n.includes('alphascape') || n.includes('sigmascape') || n.includes('deltascape')) {
      raidName = 'Omega Raid Token';
      exchangeLocation = "Exchange with Gelfradus — Rhalgr's Reach (X: 13.7, Y: 12.0)";
    } else if (n.includes('asphodelos') || n.includes('abyssos') || n.includes('anabaseios')) {
      raidName = 'Pandæmonium Token';
      exchangeLocation = 'Exchange with Djole / Mylenie — Radz-at-Han (X: 10.3, Y: 9.7)';
    } else if (
      n.includes('aac illustrated') ||
      n.includes('holosleeve') ||
      /\bholo(blade|saber|helm|armor|surcoat|gauntlets|trousers|chausses|greaves|sabatons|earring|brooch|ring|choker|bracelet)\b/i.test(n) ||
      n.includes('heavyweight manifesto') ||
      n.includes('cruiserweight manifesto') ||
      n.includes('light-heavyweight')
    ) {
      raidName = 'Arcadion Raid Token';
      exchangeLocation = 'Exchange with Hhihwi — Solution Nine (X: 8.7, Y: 13.4)';
    } else if (n.includes('eden') || n.includes('compact axle') || n.includes('compact spring') || n.startsWith('a day in the life:')) {
      raidName = 'Eden Raid Token';
      exchangeLocation = 'Exchange with Yhal Yal — Eulmore (X: 10.0, Y: 11.5)';
    } else if (n.includes('gordian') || n.includes('midan') || n.includes('alexandrian') || n.includes('proto ultima')) {
      raidName = 'Alexander Raid Token';
      exchangeLocation = 'Exchange with Sabina — Idyllshire (X: 5.7, Y: 5.3)';
    } else if (n.includes('totem') || n.includes('rathalos') || n.includes('ttokrrone') || n.includes('daivadipa') || n.includes('ixion') || n.includes('coeurlregina') || n.includes('behemoth') || n.includes('diamond dust')) {
      raidName = 'Trial / FATE Totem';
      if (n.includes('resilient') || n.includes('skyruin') || n.includes('eternal') || n.includes('zelenia') || n.includes('recollection') || n.includes('ttokrrone')) {
        exchangeLocation = 'Exchange with Uahuka — Solution Nine (X: 8.6, Y: 13.5)';
      } else if (n.includes('astral') || n.includes('umbral') || n.includes('ultimatum') || n.includes('wind-swept') || n.includes('flame-cloaked') || n.includes('voidcast') || n.includes('abyssal') || n.includes('daivadipa')) {
        exchangeLocation = 'Exchange with Nesvaaz — Radz-at-Han (X: 10.6, Y: 10.0)';
      } else if (n.includes('immaculate') || n.includes('hades') || n.includes('titania') || n.includes('fae') || n.includes('ruby') || n.includes('emerald') || n.includes('diamond') || n.includes('mourning')) {
        exchangeLocation = 'Exchange with Fhilsfath — Eulmore (X: 10.2, Y: 11.7)';
      } else if (n.includes('byakko') || n.includes('lunar') || n.includes('suzaku') || n.includes('seiryu') || n.includes('revelry') || n.includes('bliss') || n.includes('crimson') || n.includes('rathalos')) {
        exchangeLocation = "Exchange with Eschina — Rhalgr's Reach (X: 13.8, Y: 11.8)";
      } else if (n.includes('goddess') || n.includes('expanse') || n.includes('hive') || n.includes('thordan') || n.includes('sephirot') || n.includes('niddhogg') || n.includes('zurvan') || n.includes('fiend') || n.includes('demon')) {
        exchangeLocation = 'Exchange with Bertana — Idyllshire (X: 5.9, Y: 5.2)';
      } else {
        exchangeLocation = 'Exchange with Uahuka — Solution Nine (X: 8.6, Y: 13.5) / Nesvaaz — Radz-at-Han (X: 10.6, Y: 10.0)';
      }
    } else if (n.includes('coin')) {
      raidName = 'Alliance Raid Coin';
      if (n.includes('ordelle') || n.includes('montiont') || n.includes('ranperre')) {
        exchangeLocation = 'Exchange with Uahuka — Solution Nine (X: 8.6, Y: 13.5)';
      } else if (n.includes('aglaia') || n.includes('euphrosyne') || n.includes('thaleia')) {
        exchangeLocation = 'Exchange with Nesvaaz — Radz-at-Han (X: 10.6, Y: 10.0)';
      } else if (n.includes('manufactured') || n.includes('puppet') || n.includes('breach') || n.includes('copied')) {
        exchangeLocation = 'Exchange with Fathard — Eulmore (X: 10.2, Y: 11.7)';
      } else if (n.includes('rabanastran') || n.includes('gougan') || n.includes('mullondeis')) {
        exchangeLocation = "Exchange with Eschina — Rhalgr's Reach (X: 13.8, Y: 11.8)";
      } else if (n.includes('mhachi')) {
        exchangeLocation = 'Exchange with Bertana — Idyllshire (X: 5.9, Y: 5.2)';
      } else {
        exchangeLocation = 'Exchange at Regional Alliance Raid Vendor';
      }
    }

    return {
      sourceOrigin: raidName,
      sourceBadge: raidName,
      sourceCategory: 'raid',
      actionLabel: exchangeLocation,
      actionDetail: `High-end raid or trial token. Can be bartered with the exchange vendor for weapons, mounts, armor, or upgrade materials.`,
      actionType: 'exchange',
      isUnique: false,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Token dropped from raid or trial encounters (${name}). Exchangeable at the regional vendor.`,
      badgeClass: isDarkMode
        ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-500/40'
        : 'bg-cyan-50 text-cyan-800 border border-cyan-200',
      cardBorderClass: isDarkMode ? 'border-cyan-500/40 hover:border-cyan-400' : 'border-cyan-200 hover:border-cyan-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(6,182,212,0.12)]' : 'shadow-xs',
    };
  }

  // 8b. WEAPON & GEAR COFFERS
  if (n.includes('weapon coffer') || n.includes('gear coffer') || n.includes('attire coffer') || n.includes('coffer (il ')) {
    return {
      sourceOrigin: 'Equipment Coffer',
      sourceBadge: 'Gear Coffer',
      sourceCategory: 'dungeon',
      actionLabel: 'Open Coffer on Desired Job',
      actionDetail: 'Contains a weapon or equipment set matched to your current job when opened.',
      actionType: 'use',
      isUnique: false,
      isUntradable: rawTradable === false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Equipment coffer (${name}). Use while on the job you wish to receive the weapon or armor for.`,
      badgeClass: isDarkMode
        ? 'bg-indigo-950/70 text-indigo-300 border border-indigo-500/40'
        : 'bg-indigo-50 text-indigo-800 border border-indigo-200',
      cardBorderClass: isDarkMode ? 'border-indigo-500/40 hover:border-indigo-400' : 'border-indigo-200 hover:border-indigo-300',
      glowClass: '',
    };
  }

  // 9. TOMESTONE GEAR (Mnemonics, Mathematics, Heliometry, Aesthetics, Poetics, Credendum, Lunar Envoy, Radiant's, Cryptlurker, Crystarium, Scaevan, Dai-ryumyaku, Shire, Primal, Ironworks)
  const isBozjanGear =
    authenticCategory === 'Gear & Glamour' &&
    !isBozjanFieldCurrency(n) &&
    !isFieldLockboxItem(n) &&
    (n.includes('bozjan ') ||
      n.startsWith("law's order ") ||
      n.startsWith("augmented law's order ") ||
      n.startsWith("blade's "));

  const isTomestoneGear =
    !isBozjanGear &&
    authenticCategory === 'Gear & Glamour' &&
    (n.includes('bygone brass') ||
     n.includes('historia') ||
     n.includes('quetzalli') ||
     n.includes('neo kingdom') ||
     n.includes('quenching') ||
     n.includes('credendum') ||
     n.includes('lunar envoy') ||
     n.includes("radiant'") ||
     n.includes('radiant ') ||
     n.includes('moonward') ||
     n.includes('cryptlurker') ||
     n.includes('crystarium') ||
     n.includes('deepshadow') ||
     n.includes('scaevan') ||
     /\bkai$/i.test(n) ||
     n.includes('ryumyaku') ||
     n.includes('lost allagan') ||
     n.includes('shire') ||
     n.includes('primal ') ||
     n.includes('hailstorm') ||
     n.includes('yasha') ||
     n.includes('asuran') ||
     (n.includes('ironworks') && !n.includes('of crafting') && !n.includes('of gathering') && (itemLevel === 0 || itemLevel <= 135)) ||
     /\b(noct|evenstar|daystar|auroral|gloam|astral|burtgang|glanzfaust|conqueror|liberator|rosenbogen|yagrush|laevateinn|vajra)\b/i.test(n) ||
     n.includes('book of spades') ||
     n.includes('book of diamonds') ||
     n.includes("gerolt's masterwork") ||
     n.includes('weathered ') ||
     (n.startsWith('augmented ') && !n.includes('classical') && !n.includes('rinascita') && !n.includes('diadochos') && !n.includes('exarchic') && !n.includes('neo-ishgardian') && !n.includes('archeo kingdom') && !n.includes('ceremonial') && !n.includes('courtly lover') && !n.includes('hellhound') && !n.includes('tropaios')));

  if (isTomestoneGear) {
    let tomeSub = 'Tomestone Gear';
    if (n.includes('bygone brass')) {
      tomeSub = 'Mnemonics Gear (DT 7.4)';
    } else if (n.includes('historia')) {
      tomeSub = 'Mathematics Gear (DT 7.2)';
    } else if (n.includes('quetzalli')) {
      tomeSub = 'Heliometry Gear (DT 7.05)';
    } else if (n.includes('neo kingdom') || n.includes('quenching') || itemLevel >= 700) {
      tomeSub = 'Aesthetics Gear (DT 7.0)';
    } else if (n.includes('credendum') || n.includes('lunar envoy') || n.includes("radiant'") || n.includes('radiant ') || n.includes('moonward') || (n.startsWith('augmented ') && itemLevel >= 570 && itemLevel <= 665)) {
      tomeSub = 'Tomestone Gear (EW)';
    } else if (n.includes('cryptlurker') || n.includes('crystarium') || n.includes('deepshadow') || (n.startsWith('augmented ') && itemLevel >= 460 && itemLevel <= 535)) {
      tomeSub = 'Poetics Gear (ShB)';
    } else if (n.includes('scaevan') || /\bkai$/i.test(n) || n.includes('ryumyaku') || n.includes('lost allagan') || (n.startsWith('augmented ') && itemLevel >= 330 && itemLevel <= 405)) {
      tomeSub = 'Poetics Gear (SB)';
    } else if (n.includes('shire') || n.includes('primal ') || n.includes('hailstorm') || (n.startsWith('augmented ') && itemLevel >= 200 && itemLevel <= 275)) {
      tomeSub = 'Poetics Gear (HW)';
    } else if (n.includes('ironworks') || /\b(noct|evenstar|daystar|auroral|gloam|astral|burtgang|glanzfaust|conqueror|liberator|rosenbogen|yagrush|laevateinn|vajra)\b/i.test(n) || n.includes('book of spades') || n.includes('book of diamonds') || (n.startsWith('augmented ') && itemLevel <= 135)) {
      tomeSub = 'Poetics Gear (ARR)';
    }

    return {
      sourceOrigin: tomeSub,
      sourceBadge: 'Tomestone Gear',
      sourceCategory: 'tomestone',
      actionLabel: 'Equip / Expert Delivery (GC)',
      actionDetail: 'Endgame gear purchased with Allagan Tomestones. Equip for battle, turn in for GC Seals, or store in Glamour Dresser.',
      actionType: 'equip',
      isUnique: true,
      isUntradable: true,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Level ${equipLevel || 100} Tomestone equipment (ilvl ${itemLevel}). Turn in for Grand Company Seals or deposit into Glamour Dresser.`,
      badgeClass: isDarkMode
        ? 'bg-blue-950/70 text-blue-300 border border-blue-500/40'
        : 'bg-blue-50 text-blue-800 border border-blue-200',
      cardBorderClass: isDarkMode ? 'border-blue-500/40 hover:border-blue-400' : 'border-blue-200 hover:border-blue-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(59,130,246,0.12)]' : 'shadow-xs',
    };
  }

  // 9b. BOZJAN / ZADNOR FIELD OPERATION ARMOR
  if (isBozjanGear) {
    return {
      sourceOrigin: 'Bozjan Southern Front / Zadnor',
      sourceBadge: 'Bozjan Armor',
      sourceCategory: 'dungeon',
      actionLabel: 'Equip / Glamour Dresser',
      actionDetail: 'Save the Queen resistance armor earned in the Bozjan Southern Front or Delubrum Reginae.',
      actionType: 'equip',
      isUnique: true,
      isUntradable: true,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Resistance field armor (ilvl ${itemLevel}) from Save the Queen content.`,
      badgeClass: isDarkMode
        ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
        : 'bg-emerald-50 text-emerald-800 border border-emerald-200',
      cardBorderClass: isDarkMode ? 'border-emerald-500/40 hover:border-emerald-400' : 'border-emerald-200 hover:border-emerald-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(16,185,129,0.12)]' : 'shadow-xs',
    };
  }

  // 9c. JOB SOUL CRYSTALS ("Soul of the ...")
  if (n.startsWith('soul of the ')) {
    return {
      sourceOrigin: 'Job Quest / Specialization',
      sourceBadge: 'Soul Crystal',
      sourceCategory: 'special',
      actionLabel: 'Equip for Job Specialization',
      actionDetail: 'Job Soul Crystal inscribed with the deeds of past masters. Equip in your Soul Crystal slot.',
      actionType: 'equip',
      isUnique: true,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Soul Crystal (${name}) required to unlock advanced Job actions and traits.`,
      badgeClass: isDarkMode
        ? 'bg-indigo-950/70 text-indigo-300 border border-indigo-500/40'
        : 'bg-indigo-50 text-indigo-800 border border-indigo-200',
      cardBorderClass: isDarkMode ? 'border-indigo-500/40 hover:border-indigo-400' : 'border-indigo-200 hover:border-indigo-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(99,102,241,0.12)]' : 'shadow-xs',
    };
  }

  // 9d. CRAFTER & GATHERER TOOLS (Milpreves, Sledgehammer, Dolabra, Head Knife, Alembic, Skillet, etc.)
  const isDoHDoLTool =
    n.includes('milpreves') ||
    n.includes('sledgehammer') ||
    n.includes('dolabra') ||
    n.includes('head knife') ||
    n.includes('alembic') ||
    n.includes('skillet') ||
    n.includes('culinary knife') ||
    n.includes('spinning wheel') ||
    n.includes('grinding wheel') ||
    n.includes('chaser hammer') ||
    n.includes('doming hammer') ||
    n.includes('claw hammer') ||
    n.includes('lapidary hammer') ||
    n.includes('bump hammer') ||
    n.includes('mortars') ||
    n.includes('mortar') ||
    n.includes('pliers') ||
    /\bawl\b/i.test(n) ||
    /\bfile\b/i.test(n) ||
    n.includes('pickaxe') ||
    n.includes('hatchet') ||
    n.includes('fishing rod');

  if (isDoHDoLTool) {
    return {
      sourceOrigin: 'Disciple of the Hand / Land Tool',
      sourceBadge: 'DoH / DoL Tool',
      sourceCategory: 'crafting',
      actionLabel: 'Equip / Desynth / Market',
      actionDetail: 'Primary or secondary tool for Crafting or Gathering classes. Equip in Main Hand or Off Hand.',
      actionType: 'equip',
      isUnique: false,
      isUntradable: rawTradable === false,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Specialized crafting or gathering tool (ilvl ${itemLevel}).`,
      badgeClass: isDarkMode
        ? 'bg-amber-950/60 text-amber-300 border border-amber-500/40'
        : 'bg-amber-50 text-amber-800 border border-amber-200',
      cardBorderClass: isDarkMode ? 'border-amber-500/30' : 'border-amber-200',
      glowClass: '',
    };
  }

  // 9e. SHADOWBRINGERS LV. 80 ARTIFACT WEAPONS (Grenoldt)
  if (
    authenticCategory === 'Gear & Glamour' &&
    /^(aeneas|demon slicer|fail-not|sequence|heishi shorinken|shadowbringer|fomalhaut|tishtrya|khatvanga|meteorologica|physica|procyon|dojikiri yasutsuna|lion heart|srivatsa)$/i.test(n)
  ) {
    return {
      sourceOrigin: 'Artifact Gear (ShB)',
      sourceBadge: 'Artifact Gear (ShB)',
      sourceCategory: 'special',
      actionLabel: 'Glamour Dresser / Armoire',
      actionDetail: 'Level 80 Shadowbringers artifact weapon acquired from Grenoldt in The Tempest.',
      actionType: 'equip',
      isUnique: true,
      isUntradable: true,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Level 80 Shadowbringers artifact weapon (ilvl ${itemLevel || 430}) from Grenoldt in The Tempest.`,
      badgeClass: isDarkMode
        ? 'bg-violet-950/70 text-violet-300 border border-violet-500/40'
        : 'bg-violet-50 text-violet-800 border border-violet-200',
      cardBorderClass: isDarkMode ? 'border-violet-500/40 hover:border-violet-400' : 'border-violet-200 hover:border-violet-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(139,92,246,0.14)]' : 'shadow-xs',
    };
  }

  // 9e. PVP VENDOR GEAR (Wolf Marks, Trophy Crystals, Commendation Crystals — check BEFORE Dungeon/Trial loot & Crafted fallback)
  const pvpVendorMatch =
    authenticCategory === 'Gear & Glamour' ? detectPvpVendorGear(n, itemLevel) : null;
  if (pvpVendorMatch) {
    return {
      sourceOrigin: `PvP Vendor · ${pvpVendorMatch.currency} (Wolves' Den Pier)`,
      sourceBadge: 'PvP Gear',
      sourceCategory: 'special',
      actionLabel: 'PvP Vendor / Glamour Dresser',
      actionDetail: `Acquired with ${pvpVendorMatch.currency} at Wolves' Den Pier (X: 4.4, Y: 6.1). Can be equipped, turned in for Grand Company Seals, desynthesized, or placed in the Glamour Dresser.`,
      actionType: 'equip',
      isUnique: true,
      isUntradable: true,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription:
        ITEM_CURATED_DESCRIPTIONS[n] ||
        `PvP equipment (ilvl ${itemLevel}) sold for ${pvpVendorMatch.currency} at Wolves' Den Pier.`,
      badgeClass: isDarkMode
        ? 'bg-rose-950/70 text-rose-300 border border-rose-500/40'
        : 'bg-rose-50 text-rose-800 border border-rose-200',
      cardBorderClass: isDarkMode ? 'border-rose-500/40 hover:border-rose-400' : 'border-rose-200 hover:border-rose-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(244,63,94,0.12)]' : 'shadow-xs',
    };
  }

  // 10. DUNGEON / ALLIANCE RAID / TRIAL LOOT GEAR
  const isDungeonOrTrialGear =
    authenticCategory === 'Gear & Glamour' &&
    (n.includes('fae') ||
     n.includes('ktisis') ||
     n.includes('troian') ||
     n.includes('vanaspati') ||
     n.includes('manalis') ||
     n.includes('alzadaal') ||
     n.includes('darbar') ||
     n.includes("paglth'an") ||
     n.includes('warg') ||
     n.includes('ravel') ||
     n.includes('ghost barque') ||
     n.includes('nomad') ||
     n.includes('shisui') ||
     n.includes('filibuster') ||
     n.includes('valkyrie') ||
     n.includes('dusk') ||
     n.includes('orthodox') ||
     n.includes('plague') ||
     n.includes('bogatyr') ||
     n.includes('dravanian') ||
     n.includes('alliance ') ||
     n.includes('imperial ') ||
     n.includes('bonewicca') ||
     n.includes('skallic') ||
     n.includes('amaurotine') ||
     n.includes('shadowless') ||
     n.includes('heirloom') ||
     n.startsWith('ivalician ') ||
     n.startsWith('valerian ') ||
     n.startsWith('halonic ') ||
     n.startsWith('palaka ') ||
     n.startsWith('lakeland ') ||
     n.startsWith("ifrit's ") ||
     n.startsWith("garuda's ") ||
     n.startsWith("titan's ") ||
     n.includes('wall of crags') ||
     n.includes('of crags') ||
     n.includes('law of levin') ||
     n.startsWith('true ice ') ||
     n.startsWith('dead hive ') ||
     n.startsWith('endless expanse ') ||
     n.startsWith('inferno ') ||
     n.startsWith('tremor ') ||
     n.includes(' of the round') ||
     n.includes(' of the fiend') ||
     n.includes(' of the goddess') ||
     n.includes(' of the demon') ||
     n.includes(' of the vortex') ||
     n.includes(' of the heavens') ||
     n.includes(' of sephirot') ||
     n.includes(' of the sephirot') ||
     n.startsWith('seeing horde ') ||
     n.startsWith('ballad ') ||
     n.startsWith('royal ') ||
     n.startsWith('fuma ') ||
     n.startsWith('onion ') ||
     /\b(armor|helm|crown|gauntlets|cuisses|sabatons) of light\b/i.test(n) ||
     n.startsWith('sophic ') ||
     n.startsWith('zurvanite ') ||
     n.startsWith("susano's ") ||
     n.startsWith("byakko's ") ||
     n.startsWith("suzaku's ") ||
     n.startsWith("seiryu's ") ||
     n.startsWith("tsukuyomi's ") ||
     n.startsWith("shinryu's ") ||
     n.startsWith('omega ') ||
     n.startsWith('gordian ') ||
     n.startsWith('alexandrian metal ') ||
     n.includes('high allagan ') ||
     n.includes('longstop ') ||
     n.includes('obsolete android') ||
     n.includes('yorha ') ||
     n.includes('void ark') ||
     n.includes('yafaemi ') ||
     n.includes('diabolic ') ||
     n.includes('panthean ') ||
     n.includes('hypostatic ') ||
     n.includes('theogonic ') ||
     n.includes('ark angel'));

  if (isDungeonOrTrialGear) {
    return {
      sourceOrigin: 'Dungeon / Raid / Trial Drop',
      sourceBadge: 'Duty Loot Gear',
      sourceCategory: 'dungeon',
      actionLabel: 'GC Turn-in / Glamour Dresser',
      actionDetail: 'Duty equipment drop. Can be turned in for Grand Company Seals, desynthesized, or placed in the Glamour Dresser.',
      actionType: 'equip',
      isUnique: true,
      isUntradable: true,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Equipment obtained from dungeon, trial, or raid duties (ilvl ${itemLevel}). Expert Delivery & Desynthesis eligible.`,
      badgeClass: isDarkMode
        ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
        : 'bg-emerald-50 text-emerald-800 border border-emerald-200',
      cardBorderClass: isDarkMode ? 'border-emerald-500/40 hover:border-emerald-400' : 'border-emerald-200 hover:border-emerald-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(16,185,129,0.12)]' : 'shadow-xs',
    };
  }

  // 10b. COSMETIC / GLAMOUR GEAR (ilvl 1 glamour attire, Mog Station, Event & Achievement outfits)
  const isCosmeticGlamour =
    authenticCategory === 'Gear & Glamour' &&
    (itemLevel === 1 ||
     n.includes('angelic ') ||
     n.includes('demonic ') ||
     n.includes('avalanche ') ||
     n.includes("bookwyrm's") ||
     n.includes('sharlayan ') ||
     n.includes("craftsman's") ||
     n.includes('lucian prince') ||
     n.includes("scion's ") ||
     n.includes('scion ') ||
     n.includes('salon ') ||
     n.includes('street ') ||
     n.includes('calfskin') ||
     n.includes('rebel ') ||
     n.includes('urban ') ||
     n.includes('peacelover') ||
     n.includes('varsity') ||
     n.includes('collegiate') ||
     n.includes('moonfire') ||
     n.includes('endless summer') ||
     n.includes('valentione') ||
     n.includes('starlight') ||
     n.includes("emperor's new") ||
     n.includes('replica '));

  if (isCosmeticGlamour) {
    return {
      sourceOrigin: 'Cosmetic Glamour Attire',
      sourceBadge: 'Glamour Gear',
      sourceCategory: 'glamour',
      actionLabel: 'Glamour Dresser / Armoire',
      actionDetail: 'Level 1 cosmetic glamour equipment. Store in the Glamour Dresser or Armoire for Glamour Plates.',
      actionType: 'glamour',
      isUnique: rawTradable === false,
      isUntradable: rawTradable === false,
      isGlamourEligible: true,
      isArmoireEligible: rawTradable === false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Cosmetic glamour attire (ilvl 1). Designed for Glamour Plates, Glamour Dresser, or Armoire storage.`,
      badgeClass: isDarkMode
        ? 'bg-pink-950/60 text-pink-300 border border-pink-500/40'
        : 'bg-pink-50 text-pink-800 border border-pink-200',
      cardBorderClass: isDarkMode ? 'border-pink-500/30 hover:border-pink-400' : 'border-pink-200 hover:border-pink-300',
      glowClass: '',
    };
  }

  // 11. CRAFTED / WEARABLE GEAR
  if (authenticCategory === 'Gear & Glamour') {
    const isUntradableCombat = rawTradable === false;
    return {
      sourceOrigin: isUntradableCombat ? 'Duty / Combat Equipment' : 'Crafted / Wearable Equipment',
      sourceBadge: isUntradableCombat ? 'Combat Gear' : 'Crafted Gear',
      sourceCategory: isUntradableCombat ? 'dungeon' : 'crafting',
      actionLabel: isUntradableCombat ? 'Equip / Expert Delivery / Glamour' : 'Equip / Market Board / Desynth',
      actionDetail: isUntradableCombat
        ? 'Untradable duty, raid, or quest equipment. Can be equipped, desynthesized, turned in for GC Seals, or stored in the Glamour Dresser.'
        : 'Wearable crafted equipment. Can be equipped, desynthesized, or stored in the Glamour Dresser.',
      actionType: 'equip',
      isUnique: isUntradableCombat,
      isUntradable: isUntradableCombat,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Wearable equipment (ilvl ${itemLevel}). Can be equipped, melded with materia, or stored in the Glamour Dresser.`,
      badgeClass: isDarkMode
        ? 'bg-amber-950/60 text-amber-300 border border-amber-500/40'
        : 'bg-amber-50 text-amber-800 border border-amber-200',
      cardBorderClass: isDarkMode ? 'border-amber-500/30' : 'border-amber-200',
      glowClass: '',
    };
  }

  // 12. MATERIA & CATALYSTS (strictly genuine materia, demimateria, cracked clusters, dark matter, carbonized matter, glamour prisms)
  if (authenticCategory === 'Materia & Catalyst') {
    // 12a. Actual Meldable Materia (exclude Demimateria)
    if (/\bmateria\b/i.test(n) && !n.includes('demimateria')) {
      return {
        sourceOrigin: 'Spiritbonding / Materia Extraction',
        sourceBadge: 'Materia',
        sourceCategory: 'materia',
        actionLabel: 'Meld to Gear / Advanced Melding',
        actionDetail: 'Stat enhancement crystal. Meld into equipment sockets to boost combat, crafting, or gathering attributes.',
        actionType: 'meld',
        isUnique: false,
        isUntradable: false,
        isGlamourEligible: false,
        isArmoireEligible: false,
        enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || 'Crystallized spirit energy used to enhance the secondary stats of compatible equipment.',
        badgeClass: isDarkMode
          ? 'bg-cyan-950/60 text-cyan-300 border border-cyan-500/30'
          : 'bg-cyan-50 text-cyan-800 border border-cyan-200',
        cardBorderClass: isDarkMode ? 'border-cyan-500/30' : 'border-cyan-200',
        glowClass: '',
      };
    }

    // 12b. Demimateria (Clear, Fieldcraft, Battlecraft, Mastercraft)
    if (n.includes('demimateria')) {
      const isClear = n.includes('clear demimateria');
      return {
        sourceOrigin: 'Item Desynthesis Catalyst',
        sourceBadge: 'Demimateria',
        sourceCategory: 'crafting',
        actionLabel: isClear ? 'Sell to Vendor for Gil' : 'Master Crafting / Vendor / Market',
        actionDetail: isClear
          ? 'Crystallized residue from desynthesis that serves no crafting purpose and can be sold directly to vendors for Gil.'
          : 'Recovered via equipment desynthesis. Used in master crafting recipes or sold on the Market Board.',
        actionType: isClear ? 'vendor' : 'craft',
        isUnique: false,
        isUntradable: false,
        isGlamourEligible: false,
        isArmoireEligible: false,
        enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Crystallized matter recovered through item desynthesis (${name}).`,
        badgeClass: isDarkMode
          ? 'bg-amber-950/60 text-amber-300 border border-amber-500/30'
          : 'bg-amber-50 text-amber-800 border border-amber-200',
        cardBorderClass: isDarkMode ? 'border-amber-500/30' : 'border-amber-200',
        glowClass: '',
      };
    }

    // 12c. Cracked Clusters / Materia Exchange Tokens
    if ((n.includes('cracked ') && (n.includes('cluster') || n.includes('crystal'))) || n.includes('mhachi matter') || n.includes('mhachi demimatter')) {
      return {
        sourceOrigin: 'Hunt Train / Duty Roulette Reward',
        sourceBadge: 'Materia Token',
        sourceCategory: 'materia',
        actionLabel: 'Exchange at Materia Vendor',
        actionDetail: 'Crystallized cluster that can be traded with a Materia vendor in major cities for high-grade combat, crafting, or gathering Materia.',
        actionType: 'exchange',
        isUnique: false,
        isUntradable: true,
        isGlamourEligible: false,
        isArmoireEligible: false,
        enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Exchangeable cluster (${name}) traded at Materia vendors for your choice of Materia.`,
        badgeClass: isDarkMode
          ? 'bg-cyan-950/60 text-cyan-300 border border-cyan-500/30'
          : 'bg-cyan-50 text-cyan-800 border border-cyan-200',
        cardBorderClass: isDarkMode ? 'border-cyan-500/30' : 'border-cyan-200',
        glowClass: '',
      };
    }

    // 12d. Glamour Prism & Glamour Dispeller
    if (n.includes('glamour prism') || n.includes('glamour dispeller')) {
      return {
        sourceOrigin: 'Glamour Dresser Catalyst',
        sourceBadge: 'Glamour Catalyst',
        sourceCategory: 'glamour',
        actionLabel: 'Use at Glamour Dresser / Cast Glamour',
        actionDetail: 'Used to project or remove equipment illusions and store items in the Glamour Dresser.',
        actionType: 'glamour',
        isUnique: false,
        isUntradable: false,
        isGlamourEligible: false,
        isArmoireEligible: false,
        enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Catalyst (${name}) used to project or dispel equipment glamour appearances.`,
        badgeClass: isDarkMode
          ? 'bg-pink-950/60 text-pink-300 border border-pink-500/30'
          : 'bg-pink-50 text-pink-800 border border-pink-200',
        cardBorderClass: isDarkMode ? 'border-pink-500/30' : 'border-pink-200',
        glowClass: '',
      };
    }

    // 12e. Dark Matter & Carbonized Matter
    return {
      sourceOrigin: n.includes('dark matter') ? 'Equipment Repair Catalyst' : 'Legacy Melding Catalyst',
      sourceBadge: n.includes('dark matter') ? 'Repair Catalyst' : 'Legacy Catalyst',
      sourceCategory: 'crafting',
      actionLabel: n.includes('dark matter') ? 'Repair Equipment (Self-Repair)' : 'Vendor / Legacy Catalyst',
      actionDetail: n.includes('dark matter')
        ? 'Catalyst consumed by Disciples of the Hand to repair damaged equipment up to 199% condition.'
        : 'Obsolete catalyst formerly required to meld materia; can be sold to a vendor.',
      actionType: n.includes('dark matter') ? 'use' : 'vendor',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Catalyst item (${name}).`,
      badgeClass: isDarkMode
        ? 'bg-slate-900 text-slate-300 border border-slate-700'
        : 'bg-slate-100 text-slate-700 border border-slate-300',
      cardBorderClass: isDarkMode ? 'border-slate-700' : 'border-slate-200',
      glowClass: '',
    };
  }

  // 13. FOOD, MEALS, POTIONS, TINCTURES & CONSUMABLE MEDICINES
  if (authenticCategory === 'Food & Tincture') {
    if (n === 'phoenix down') {
      return {
        sourceOrigin: 'Vendor Purchase (250 Gil — City Merchants) · Deep Dungeon Sacks (PotD / HoH) · Treasure Chests · Ventures',
        sourceBadge: 'Revival Item',
        sourceCategory: 'food',
        actionLabel: "Revive KO'd Party Member",
        actionDetail: 'Purchased from city Merchant & Mender NPCs for 250 Gil or found in Deep Dungeon sacks, chests, and ventures. Stackable to 999 (Patch 7.3+).',
        actionType: 'use',
        isUnique: false,
        isUntradable: false,
        isGlamourEligible: false,
        isArmoireEligible: false,
        enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || 'A sacred tuft of Phoenix plumage used to revive fallen allies.',
        badgeClass: isDarkMode
          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
          : 'bg-emerald-50 text-emerald-800 border border-emerald-200',
        cardBorderClass: isDarkMode ? 'border-emerald-500/30' : 'border-emerald-200',
        glowClass: '',
      };
    }

    if (n.includes('durability draught')) {
      return {
        sourceOrigin: 'Alchemical Consumable',
        sourceBadge: 'Utility Draught',
        sourceCategory: 'food',
        actionLabel: 'Use to Reduce Gear Wear',
        actionDetail: 'Temporarily increases equipment wear resistance so gear loses durability more slowly.',
        actionType: 'use',
        isUnique: false,
        isUntradable: false,
        isGlamourEligible: false,
        isArmoireEligible: false,
        enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || 'An alchemical draught that reduces equipment durability wear.',
        badgeClass: isDarkMode
          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
          : 'bg-emerald-50 text-emerald-800 border border-emerald-200',
        cardBorderClass: isDarkMode ? 'border-emerald-500/30' : 'border-emerald-200',
        glowClass: '',
      };
    }

    const isTinctureOrPotion =
      n.includes('tincture') ||
      n.includes('gemdraught') ||
      n.includes('potion') ||
      n.includes('ether') ||
      n.includes('elixir') ||
      n.includes('cordial');

    return {
      sourceOrigin: isTinctureOrPotion ? 'Alchemist Concoction' : 'Culinarian Meal',
      sourceBadge: isTinctureOrPotion ? 'Potion / Tincture' : 'Meal & Food',
      sourceCategory: 'food',
      actionLabel: isTinctureOrPotion ? 'Use in Combat / Gathering' : 'Eat for 30m Stat & EXP Buff',
      actionDetail: isTinctureOrPotion
        ? 'Alchemical potion or tincture that restores vitals or boosts primary attributes in combat.'
        : 'Nourishing dish that grants Well Fed (+3% EXP) and attribute bonuses for 30 minutes.',
      actionType: 'use',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || 'A nourishing consumable that grants Well Fed buffs or temporary attribute enhancements.',
      badgeClass: isDarkMode
        ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
        : 'bg-emerald-50 text-emerald-800 border border-emerald-200',
      cardBorderClass: isDarkMode ? 'border-emerald-500/30' : 'border-emerald-200',
      glowClass: '',
    };
  }

  // 14. FISHING & SEAFOOD GATHERING
  if (
    n.includes('sunrise tellin') ||
    n.includes('black eel') ||
    n.includes('goby') ||
    n.includes('kelp') ||
    n.includes('salmon') ||
    n.includes('trout') ||
    n.includes('crab') ||
    n.includes('squid') ||
    n.includes('shrimp') ||
    n.includes('clam') ||
    (n.includes('bass') && n !== 'bass ball') ||
    n.includes('bream') ||
    n.includes('cod') ||
    n.includes('herring') ||
    n.includes('pipira')
  ) {
    return {
      sourceOrigin: 'Fisher Catch / Ocean Gathering',
      sourceBadge: 'Fishing Catch',
      sourceCategory: 'gathering',
      actionLabel: 'Culinarian / Desynth / Market',
      actionDetail: 'Gathered marine life. Used in culinary recipes, alchemical distillations, or desynthesized for crystals.',
      actionType: 'craft',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Marine catch gathered via rod or spearfishing. Culinarian ingredient or desynthesis material.`,
      badgeClass: isDarkMode
        ? 'bg-teal-950/60 text-teal-300 border border-teal-500/40'
        : 'bg-teal-50 text-teal-800 border border-teal-200',
      cardBorderClass: isDarkMode ? 'border-teal-500/30' : 'border-teal-200',
      glowClass: '',
    };
  }

  // 15. CRAFTING MATERIALS & REAGENTS (Leathers, Lumbers, Ingots, Cloths, Ores, Alkahests, Faded Copies, Bomb Ash, Clear Prism, Blade of Revelry)
  if (authenticCategory === 'Crafting Material') {
    let jobBadge = 'Crafting Material';
    let jobAction = 'Crafting Recipe / Market';

    if (n.startsWith('faded copy of ')) {
      jobBadge = 'Orchestrion Material';
      jobAction = 'Alchemist Orchestrion Roll / Market';
    } else if (n === 'clear prism') {
      jobBadge = 'Glamour Base Material';
      jobAction = 'Craft Glamour Prisms / Market';
    } else if (n.includes('blade of revelry')) {
      jobBadge = 'Trial Boss Material';
      jobAction = 'Craft Susano Barding / Furnishings / Market';
    } else if (n.includes('alkahest')) {
      jobBadge = 'Alchemy Reagent';
      jobAction = 'Alchemist Tincture Recipe / Market';
    } else if (n === 'bomb ash') {
      jobBadge = 'Smithing & Alchemy';
      jobAction = 'Smelt Steel Ingot / Alchemist / Market';
    } else if (n.includes('leather') || n.includes('skin') || n.includes('hide') || n.includes('sinew') || n.includes('flesh')) {
      jobBadge = 'Leather Craft';
      jobAction = 'Leatherworker Recipe / Market';
    } else if (n.includes('lumber') || n.includes('log') || n.includes('branch') || n.includes('plank')) {
      jobBadge = 'Woodcraft';
      jobAction = 'Carpenter Recipe / Market';
    } else if (n.includes('ingot') || n.includes('ore') || n.includes('nugget') || n.includes('rivet') || n.includes('nails') || n.includes('square') || n.includes('brass rings') || n.includes('eikon mythrite')) {
      jobBadge = 'Smithing Craft';
      jobAction = 'Blacksmith / Armorer / Market';
    } else if (n.includes('cloth') || n.includes('silk') || n.includes('yarn') || n.includes('thread') || n.includes('velvet') || n.includes('flax') || n.includes('fleece') || n.includes('moko grass') || n.includes('chocobo feather')) {
      jobBadge = 'Weaver Craft';
      jobAction = 'Weaver Recipe / Market';
    } else if (
      n.includes('quartz') ||
      n.includes('ametrine') ||
      n.includes('aquamarine') ||
      n.includes('heliodor') ||
      n.includes('garnet') ||
      n.includes('jade') ||
      n.includes('zircon') ||
      n.includes('goshenite') ||
      n.includes('amethyst') ||
      n.includes('peridot') ||
      n.includes('rubellite') ||
      n.includes('amber') ||
      n.includes('obsidian') ||
      n.includes('danburite') ||
      n.includes('sunstone') ||
      n.includes('malachite') ||
      n.includes('sphene') ||
      n.includes('fluorite') ||
      n.includes('lapis lazuli') ||
      n.includes('granite') ||
      n.includes('whetstone') ||
      n.includes('clear glass lens') ||
      n.includes('eye of wind') ||
      n.includes('marbled eye') ||
      n.includes('sandworm fang') ||
      n.includes('gem') ||
      n.includes('stone') ||
      n.includes('rock') ||
      n.includes('sand')
    ) {
      jobBadge = 'Goldsmith Craft';
      jobAction = 'Goldsmith Recipe / Market';
    } else if (
      n.includes('reagent') ||
      n.includes('silex') ||
      n.includes('cinnabar') ||
      n.includes('enchanted ') ||
      n.includes(' ink') ||
      n.includes('glue') ||
      n.includes('acidic secretions') ||
      n.includes('morbol vine') ||
      /\boil\b/i.test(n) ||
      n.includes('water') ||
      n.includes('solvent')
    ) {
      jobBadge = 'Alchemy Reagent';
      jobAction = 'Alchemist Recipe / Market';
    } else if (
      n.includes('nutmeg') ||
      n.includes('black pepper') ||
      n.includes('sagolii sage') ||
      n.includes('bird of elpis breast')
    ) {
      jobBadge = 'Cooking Ingredient';
      jobAction = 'Culinarian Recipe / Market';
    }

    return {
      sourceOrigin: `${jobBadge} Ingredient`,
      sourceBadge: jobBadge,
      sourceCategory: 'crafting',
      actionLabel: jobAction,
      actionDetail: 'Crafting component used in Disciple of the Hand synthesis recipes or sold on the Market Board.',
      actionType: 'craft',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Crafting material (${name}). Used in Disciple of the Hand crafting recipes.`,
      badgeClass: isDarkMode
        ? 'bg-[#181822] text-amber-300 border border-amber-900/50'
        : 'bg-amber-50 text-amber-800 border border-amber-200',
      cardBorderClass: isDarkMode ? 'border-amber-900/40' : 'border-slate-200',
      glowClass: '',
    };
  }

  // 16. CURRENCY & SCRIP (Tomestones, Scrips, Certificates, Potsherds, Vouchers, Beast Tribe Tokens, Bozjan Currency)
  if (authenticCategory === 'Currency & Scrip' || isBozjanFieldCurrency(n)) {
    if (isBozjanFieldCurrency(n)) {
      const isCluster = n.includes('cluster');
      return {
        sourceOrigin: 'Bozjan Southern Front / Zadnor',
        sourceBadge: 'Bozjan Exchange Currency',
        sourceCategory: 'tomestone',
        actionLabel: 'Exchange at Resistance Quartermaster — Gangos (X: 5.5, Y: 5.4) or Bozjan Southern Front / Zadnor',
        actionDetail: isCluster
          ? 'Field currency dropped from 4th Legion enemies in the Bozjan Southern Front and Zadnor. Exchange with the Resistance Quartermaster in Gangos (X: 5.5, Y: 5.4) / Bozja (X: 14.2, Y: 29.6) for mounts, emotes, hairstyles, and fragments.'
          : "Resistance coin earned in Bozjan Southern Front, Castrum Lacus Litore, Delubrum Reginae, and The Dalriada. Exchange at Resistance Quartermaster — Gangos (X: 5.5, Y: 5.4) or Bozjan Southern Front / Zadnor for Bozjan / Law's Order / Blade's gear and upgrades.",
        actionType: 'exchange',
        isUnique: false,
        isUntradable: true,
        isGlamourEligible: false,
        isArmoireEligible: false,
        enhancedDescription:
          ITEM_CURATED_DESCRIPTIONS[n] ||
          `Save the Queen currency (${name}) exchanged at Resistance Quartermaster — Gangos (X: 5.5, Y: 5.4) or Bozjan Southern Front / Zadnor.`,
        badgeClass: isDarkMode
          ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
          : 'bg-emerald-50 text-emerald-800 border border-emerald-200',
        cardBorderClass: isDarkMode ? 'border-emerald-500/35' : 'border-emerald-200',
        glowClass: '',
      };
    }

    let badge = 'Currency & Scrip';
    let origin = 'In-Game Exchange Currency';
    let action = 'Spend at Regional Currency Vendor';
    if (n.includes('certificate of commendation')) {
      badge = 'Wondrous Tails';
      origin = 'Wondrous Tails Reward';
      action = 'Exchange with Khloe Aliapoh — Idyllshire (X: 5.7, Y: 6.1)';
    } else if (n.includes('gelmorran potsherd')) {
      badge = 'Deep Dungeon Potsherd';
      origin = 'Palace of the Dead Currency';
      action = 'Exchange with E-Una-Kotor — South Shroud (X: 25.0, Y: 20.6)';
    } else if (n.includes('empyrean potsherd')) {
      badge = 'Deep Dungeon Potsherd';
      origin = 'Heaven-on-High Currency';
      action = 'Exchange with Confederate Custodian — The Ruby Sea (X: 21.2, Y: 9.3)';
    } else if (n.includes('orthos') && n.includes('potsherd')) {
      badge = 'Deep Dungeon Potsherd';
      origin = 'Eureka Orthos Currency';
      action = 'Exchange with Synthesis Node — Mor Dhona (X: 34.9, Y: 19.1)';
    } else if (n.includes('potsherd')) {
      badge = 'Dungeon Potsherd';
      origin = 'Deep Dungeon Currency';
      action = 'Exchange with E-Una-Kotor — South Shroud (X: 25.0, Y: 20.6)';
    } else if (n.includes('tomestone of mnemonics') || n.includes('tomestone of mathematics') || n.includes('tomestone of heliometry') || n.includes('tomestone of aesthetics')) {
      badge = 'Endgame Tomestone';
      origin = 'Allagan Tomestone Currency';
      action = "Exchange with Uah'shepya — Solution Nine (X: 8.6, Y: 13.5)";
    } else if (n.includes('tomestone of poetics')) {
      badge = 'Legacy Tomestone';
      origin = 'Allagan Tomestone Currency';
      action = 'Exchange with Auriana — Mor Dhona (X: 22.7, Y: 6.7) / Hismena — Idyllshire (X: 5.8, Y: 5.3)';
    } else if (n.includes('allagan tomestone')) {
      badge = 'Tomestone Currency';
      origin = 'Allagan Tomestone Currency';
      action = 'Exchange with Tomestone Vendor';
    } else if (n.includes('bicolor gemstone')) {
      badge = 'FATE Currency';
      origin = 'FATE Exchange Currency';
      action = 'Exchange with Gemstone Trader — Tuliyollal (X: 12.8, Y: 13.0) / Old Sharlayan (X: 11.8, Y: 13.2)';
    } else if (n.includes('sack of nuts') || n.includes('sacks of nuts')) {
      badge = 'Hunt Currency';
      origin = 'Hunt Exchange Currency';
      action = "Exchange with Ryubool Ja — Tuliyollal (X: 13.9, Y: 13.4) / J'lakshai — Old Sharlayan (X: 11.9, Y: 13.3)";
    } else if (n.includes('centurio seal')) {
      badge = 'Hunt Currency';
      origin = 'Hunt Exchange Currency';
      action = 'Exchange with Ardolain — Foundation (X: 13.0, Y: 11.8)';
    } else if (n.includes('allied seal')) {
      badge = 'Hunt Currency';
      origin = 'Hunt Exchange Currency';
      action = "Exchange with Hunt Billmaster — Limsa (X: 13.1, Y: 12.4) / Gridania (X: 9.7, Y: 11.3) / Ul'dah (X: 8.1, Y: 9.3)";
    } else if (n.includes('grand company seal') || n.includes('storm seal') || n.includes('serpent seal') || n.includes('flame seal')) {
      badge = 'Grand Company Currency';
      origin = 'Grand Company Seal Currency';
      action = 'Exchange with Quartermaster at your Grand Company Headquarters';
    } else if (/\bscrips?\b/i.test(n)) {
      badge = 'DoH / DoL Scrip';
      origin = 'Crafter / Gatherer Scrip Currency';
      action = 'Exchange with Scrip Exchange — Solution Nine (X: 9.1, Y: 13.5) / Old Sharlayan (X: 4.9, Y: 9.3)';
    } else if (n.includes('commendation crystal')) {
      badge = 'PvP Currency';
      origin = "PvP Currency · Wolves' Den Pier";
      action = "Exchange with Commendation Quartermaster — Wolves' Den Pier (X: 4.4, Y: 6.1)";
    } else if (n.includes('trophy crystal')) {
      badge = 'PvP Currency';
      origin = "PvP Currency · Wolves' Den Pier";
      action = "Exchange with Crystal Quartermaster — Wolves' Den Pier (X: 4.4, Y: 6.1)";
    } else if (n.includes('wolf mark')) {
      badge = 'PvP Currency';
      origin = "PvP Currency · Wolves' Den Pier";
      action = "Exchange with Mark Quartermaster — Wolves' Den Pier (X: 4.4, Y: 6.1)";
    } else if (n === 'mgp' || n.includes('manderville gold saucer point')) {
      badge = 'Gold Saucer Currency';
      origin = 'Gold Saucer Currency';
      action = 'Exchange with Gold Saucer Attendant — The Gold Saucer (X: 5.1, Y: 6.7)';
    } else if (n.includes('pelu pelplume')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Pelupelu Trader — Urqopacha (X: 25.4, Y: 32.1)';
    } else if (n.includes('yok huy ward')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Yok Huy Trader — Urqopacha (X: 16.0, Y: 25.5)';
    } else if (n.includes('mamool ja nanook')) {
      badge = 'Allied Society Token';
      action = "Exchange with Mamool Ja Trader — Yak T'el (X: 30.2, Y: 34.4)";
    } else if (n.includes('arkasodara pana')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Ghul Gul — Thavnair (X: 20.1, Y: 28.4)';
    } else if (n.includes('omicron omnitoken')) {
      badge = 'Allied Society Token';
      action = 'Exchange with N-0598 — Ultima Thule (X: 27.6, Y: 24.4)';
    } else if (n.includes('loporrit carat')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Coingway — Mare Lamentorum (X: 17.5, Y: 15.6)';
    } else if (n.includes('fae fancy')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Jul Oul — Il Mheg (X: 12.7, Y: 32.9)';
    } else if (n.includes('hammered frogment')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Mizzen — Lakeland (X: 15.8, Y: 30.3)';
    } else if (n.includes('qitari compliment')) {
      badge = 'Allied Society Token';
      action = "Exchange with Qhoterl Pasol — The Rak'tika Greatwood (X: 37.3, Y: 17.5)";
    } else if (n.includes('kojin sango')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Shikitahe — The Ruby Sea (X: 29.3, Y: 16.9)';
    } else if (n.includes('ananta dreamstaff')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Madhura — The Fringes (X: 21.0, Y: 26.2)';
    } else if (n.includes('namazu koban')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Gyosho — The Azim Steppe (X: 5.8, Y: 23.4)';
    } else if (n.includes('vanu whitebone')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Luna Vanu — The Sea of Clouds (X: 7.0, Y: 14.3)';
    } else if (n.includes('black copper gil')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Vath Stickpeddler — The Dravanian Forelands (X: 23.7, Y: 19.1)';
    } else if (n.includes('carved kupo nut')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Mogmul — The Churning Mists (X: 15.9, Y: 28.5)';
    } else if (n.includes('ixali oaknot')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Ixali Vendor — North Shroud (X: 24.9, Y: 22.7)';
    } else if (n.includes('sylphic goldleaf')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Sylphic Vendor — East Shroud (X: 22.3, Y: 26.3)';
    } else if (n.includes('titan cobaltpiece') || n.includes('titan mythrilshield') || n.includes('titan electrumshield')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Kobold Vendor — Outer La Noscea (X: 21.6, Y: 17.8)';
    } else if (n.includes('coral armband')) {
      badge = 'Allied Society Token';
      action = 'Exchange with Sahagin Vendor — Western La Noscea (X: 17.0, Y: 22.4)';
    } else if (n.includes("amalj'ok") || n.includes('steel gil')) {
      badge = 'Allied Society Token';
      action = "Exchange with Amalj'aa Vendor — Southern Thanalan (X: 23.3, Y: 14.2)";
    } else if (n.includes('voucher') || n.includes('rising token') || n.includes('certificate of collaboration')) {
      badge = 'Event Voucher';
      action = "Exchange with Recompense Officer — Limsa (X: 11.4, Y: 14.4) / Gridania (X: 10.0, Y: 8.4) / Ul'dah (X: 12.6, Y: 13.1)";
    }

    return {
      sourceOrigin: origin,
      sourceBadge: badge,
      sourceCategory: 'tomestone',
      actionLabel: action,
      actionDetail: 'Trade currency or certificate used to purchase special rewards, mounts, or gear.',
      actionType: 'exchange',
      isUnique: false,
      isUntradable: !n.includes('cascadier'),
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || 'Standard trade currency or voucher for specialized merchant exchanges.',
      badgeClass: isDarkMode
        ? 'bg-amber-950/60 text-amber-300 border border-amber-500/30'
        : 'bg-amber-50 text-amber-800 border border-amber-200',
      cardBorderClass: isDarkMode ? 'border-amber-500/30' : 'border-amber-200',
      glowClass: '',
    };
  }

  // 16a. FIELD OPERATION LOCKBOXES (Eureka / Bozja / Zadnor)
  if (isFieldLockboxItem(n)) {
    const isBozjaBox = n.includes('southern front') || n.includes('bozjan') || n.includes('zadnor');
    let lockboxAction = 'Unlock with Expedition Lockpick — Kugane (X: 8.5, Y: 14.1) or Forbidden Land, Eureka';
    if (isBozjaBox) {
      lockboxAction = 'Unlock with Resistance Locksmith — Gangos (X: 5.6, Y: 5.4) or Bozjan Southern Front / Zadnor';
    } else if (n.includes('anemos')) {
      lockboxAction = 'Unlock with Expedition Lockpick — Eureka Anemos (X: 18.2, Y: 31.8) or Kugane (X: 8.5, Y: 14.1)';
    } else if (n.includes('pagos')) {
      lockboxAction = 'Unlock with Expedition Lockpick — Eureka Pagos (X: 3.6, Y: 25.1) or Kugane (X: 8.5, Y: 14.1)';
    } else if (n.includes('pyros')) {
      lockboxAction = 'Unlock with Expedition Lockpick — Eureka Pyros (X: 15.1, Y: 23.6) or Kugane (X: 8.5, Y: 14.1)';
    } else if (n.includes('hydatos')) {
      lockboxAction = 'Unlock with Expedition Lockpick — Eureka Hydatos (X: 21.1, Y: 13.5) or Kugane (X: 8.5, Y: 14.1)';
    }
    return {
      sourceOrigin: isBozjaBox ? 'Bozjan Southern Front / Zadnor' : 'Forbidden Land, Eureka',
      sourceBadge: 'Field Lockbox',
      sourceCategory: 'miscellany',
      actionLabel: lockboxAction,
      actionDetail: 'Sealed field operation chest containing glamour attire, materia, furnishings, or rare mounts.',
      actionType: 'exchange',
      isUnique: false,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: `Sealed field operation lockbox (${name}). Speak with the regional Locksmith / Lockpick to appraise.`,
      badgeClass: isDarkMode
        ? 'bg-indigo-950/60 text-indigo-300 border border-indigo-500/30'
        : 'bg-indigo-50 text-indigo-800 border border-indigo-200',
      cardBorderClass: isDarkMode ? 'border-indigo-500/30' : 'border-indigo-200',
      glowClass: '',
    };
  }

  // 16b. GIL COINS & DEEP DUNGEON AETHERPOOL GRIPS
  if (/\b(allagan|nightworld)\s+(tin|bronze|silver|gold|platinum)\s+piece\b/i.test(n)) {
    return {
      sourceOrigin: 'Vendor Currency / Treasure Coin',
      sourceBadge: 'Gil Coin',
      sourceCategory: 'miscellany',
      actionLabel: 'Sell to Vendor for Gil',
      actionDetail: 'Treasure coin with no crafting or combat utility. Sell to any NPC merchant or Retainer to convert into Gil.',
      actionType: 'vendor',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Valuable antique coin (${name}) exchanged directly with NPC merchants for Gil.`,
      badgeClass: isDarkMode
        ? 'bg-amber-950/60 text-amber-300 border border-amber-500/35'
        : 'bg-amber-50 text-amber-800 border border-amber-200',
      cardBorderClass: isDarkMode ? 'border-amber-500/30' : 'border-amber-200',
      glowClass: '',
    };
  }

  if (n.includes('aetherpool grip')) {
    const gripAction = n.includes('empyrean')
      ? 'Exchange with Confederate Custodian — The Ruby Sea (X: 21.2, Y: 9.3)'
      : n.includes('orthos')
      ? 'Exchange with Synthesis Node — Mor Dhona (X: 34.9, Y: 19.1)'
      : 'Exchange with E-Una-Kotor — South Shroud (X: 25.0, Y: 20.6)';
    return {
      sourceOrigin: 'Deep Dungeon Exchange',
      sourceBadge: 'Aetherpool Grip',
      sourceCategory: 'special',
      actionLabel: gripAction,
      actionDetail: 'Consolidated Aetherpool token from Palace of the Dead, Heaven-on-High, or Eureka Orthos. Exchange for Deep Dungeon weapons or rewards.',
      actionType: 'exchange',
      isUnique: false,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Deep Dungeon weapon token (${name}) exchanged at the entrance NPC.`,
      badgeClass: isDarkMode
        ? 'bg-cyan-950/60 text-cyan-300 border border-cyan-500/35'
        : 'bg-cyan-50 text-cyan-800 border border-cyan-200',
      cardBorderClass: isDarkMode ? 'border-cyan-500/30' : 'border-cyan-200',
      glowClass: '',
    };
  }

  // 17. SPECIFIC MISCELLANY (Bozja Field Notes, Forgotten Fragments, Deep Dungeon Sacks, Fishing Bait, Gysahl Greens, Minions)
  if (n.startsWith('field notes on ')) {
    return {
      sourceOrigin: 'Bozjan Southern Front / Zadnor',
      sourceBadge: 'Bozja Field Record',
      sourceCategory: 'miscellany',
      actionLabel: 'Use to Register Field Record',
      actionDetail: 'Bozjan resistance dossier. Use to unlock its lore entry in your Field Record.',
      actionType: 'use',
      isUnique: false,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: `Bozjan Field Record entry (${name}). Use to register in your Save the Queen collection.`,
      badgeClass: isDarkMode ? 'bg-indigo-950/60 text-indigo-300 border border-indigo-500/30' : 'bg-indigo-50 text-indigo-800 border border-indigo-200',
      cardBorderClass: isDarkMode ? 'border-indigo-500/30' : 'border-indigo-200',
      glowClass: '',
    };
  }

  if (n.startsWith('forgotten fragment of ')) {
    return {
      sourceOrigin: 'Bozjan Southern Front / Zadnor',
      sourceBadge: 'Bozja Lost Action',
      sourceCategory: 'miscellany',
      actionLabel: 'Appraise with Resistance Historian — Gangos (X: 5.6, Y: 5.4) or Bozjan Southern Front / Zadnor',
      actionDetail: 'Unappraised crystal fragment from Bozja/Zadnor. Appraise with the Resistance Historian — Gangos (X: 5.6, Y: 5.4) or Bozjan Southern Front / Zadnor for Lost Actions.',
      actionType: 'exchange',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: `Forgotten Fragment (${name}) containing Lost Actions for Bozjan field operations.`,
      badgeClass: isDarkMode ? 'bg-amber-950/60 text-amber-300 border border-amber-500/40' : 'bg-amber-50 text-amber-800 border border-amber-300',
      cardBorderClass: isDarkMode ? 'border-amber-500/40' : 'border-amber-300',
      glowClass: '',
    };
  }

  if (n.includes('-trimmed sack') || n.includes('-haloed sack') || (n.includes('orthos') && n.includes('sack'))) {
    const sackAction = n.includes('-haloed')
      ? 'Appraise with Confederate Appraiser — The Ruby Sea (X: 21.4, Y: 9.2)'
      : n.includes('orthos')
      ? 'Appraise with Valeroine — Mor Dhona (X: 34.9, Y: 19.0)'
      : 'Appraise with Expedition Bishop — South Shroud (X: 25.1, Y: 20.7)';
    return {
      sourceOrigin: 'Deep Dungeon Accursed Hoard',
      sourceBadge: 'Accursed Hoard',
      sourceCategory: 'miscellany',
      actionLabel: sackAction,
      actionDetail: 'Sealed treasure sack recovered from the Accursed Hoard. Take to the Deep Dungeon appraiser to reveal rewards.',
      actionType: 'exchange',
      isUnique: false,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: `Sealed Accursed Hoard treasure sack (${name}) from Palace of the Dead, Heaven-on-High, or Eureka Orthos.`,
      badgeClass: isDarkMode ? 'bg-amber-950/60 text-amber-300 border border-amber-500/30' : 'bg-amber-50 text-amber-800 border border-amber-200',
      cardBorderClass: isDarkMode ? 'border-amber-500/30' : 'border-amber-200',
      glowClass: '',
    };
  }

  if (
    n === 'stem borer' ||
    n === 'honey worm' ||
    n === 'spoon worm' ||
    n === 'bass ball' ||
    n === 'rat tail' ||
    n === 'little worm' ||
    /\b(worm|leech|maggot|lugworm|krill|minnow|jig|lure|bait)\b/i.test(n)
  ) {
    return {
      sourceOrigin: 'Fisher Tackle & Bait',
      sourceBadge: 'Fishing Bait',
      sourceCategory: 'gathering',
      actionLabel: 'Move to Bait Bag / Vendor',
      actionDetail: 'Freshwater or saltwater fishing bait used by Fishers to catch region-specific fish.',
      actionType: 'use',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: `Fishing bait (${name}) used by Disciples of the Land to attract fish.`,
      badgeClass: isDarkMode ? 'bg-teal-950/60 text-teal-300 border border-teal-500/30' : 'bg-teal-50 text-teal-800 border border-teal-200',
      cardBorderClass: isDarkMode ? 'border-teal-500/30' : 'border-teal-200',
      glowClass: '',
    };
  }

  if (n.includes('gysahl greens')) {
    return {
      sourceOrigin: 'Chocobo Companion Supply',
      sourceBadge: 'Companion Greens',
      sourceCategory: 'miscellany',
      actionLabel: 'Use to Summon Chocobo (30m)',
      actionDetail: 'Summons your Chocobo companion to fight alongside you in the open world for 30 minutes.',
      actionType: 'use',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: 'Crisp, aromatic greens grown in the Black Shroud. Calls your Chocobo companion to your side.',
      badgeClass: isDarkMode ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30' : 'bg-emerald-50 text-emerald-800 border border-emerald-200',
      cardBorderClass: isDarkMode ? 'border-emerald-500/30' : 'border-emerald-200',
      glowClass: '',
    };
  }

  if (n.includes('wakesoul buggy') || n.includes('wakeshroom')) {
    return {
      sourceOrigin: 'Collectible Minion / Mount',
      sourceBadge: 'Minion / Mount',
      sourceCategory: 'special',
      actionLabel: 'Use to Unlock / Market Board',
      actionDetail: 'Summonable minion or mount key. Use to add to your collection or sell on the Market Board.',
      actionType: 'use',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: `Collectible companion or mount item (${name}).`,
      badgeClass: isDarkMode ? 'bg-purple-950/60 text-purple-300 border border-purple-500/30' : 'bg-purple-50 text-purple-800 border border-purple-200',
      cardBorderClass: isDarkMode ? 'border-purple-500/30' : 'border-purple-200',
      glowClass: '',
    };
  }

  // 17b. MISCELLANY EVENT / EXCHANGE TOKENS (e.g. Uolon Horn Token)
  if (
    n === 'uolon horn token' ||
    /\b(event|exchange|horn|moogle)\s+token\b/i.test(n)
  ) {
    return {
      sourceOrigin: 'Event / Exchange Token · Itinerant Moogle (Moogle Treasure Trove)',
      sourceBadge: 'Event / Exchange Token',
      sourceCategory: 'event',
      actionLabel: "Exchange with Itinerant Moogle — Limsa (X: 9.4, Y: 11.6) / Gridania (X: 12.4, Y: 12.1) / Ul'dah (X: 9.6, Y: 9.1)",
      actionDetail: "Event / exchange token redeemable with the Itinerant Moogle (Moogle Treasure Trove) in Limsa Lominsa (X: 9.4, Y: 11.6), New Gridania (X: 12.4, Y: 12.1), or Ul'dah (X: 9.6, Y: 9.1).",
      actionType: 'exchange',
      isUnique: false,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription:
        ITEM_CURATED_DESCRIPTIONS[n] ||
        `${name} — Event / exchange token redeemable with the Itinerant Moogle (Moogle Treasure Trove).`,
      badgeClass: isDarkMode
        ? 'bg-pink-950/70 text-pink-300 border border-pink-500/40'
        : 'bg-pink-50 text-pink-800 border border-pink-200',
      cardBorderClass: isDarkMode ? 'border-pink-500/40 hover:border-pink-300' : 'border-pink-200 hover:border-pink-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(236,72,153,0.12)]' : 'shadow-xs',
    };
  }

  // 18. DEFAULT MISCELLANEOUS FALLBACK
  return {
    sourceOrigin: 'In-Game Inventory Asset',
    sourceBadge: 'Miscellany',
    sourceCategory: 'miscellany',
    actionLabel: rawTradable ? 'Market Board / Utility' : 'Inventory Asset',
    actionDetail: 'General inventory asset or miscellaneous utility item.',
    actionType: rawTradable ? 'market' : 'vendor',
    isUnique: false,
    isUntradable: !rawTradable,
    isGlamourEligible: false,
    isArmoireEligible: false,
    enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || '',
    badgeClass: isDarkMode
      ? 'bg-[#07090E] text-slate-400 border border-cyan-950/80'
      : 'bg-slate-100 text-slate-600 border border-slate-200',
    cardBorderClass: isDarkMode ? 'border-cyan-950/70' : 'border-slate-200',
    glowClass: '',
  };
}

/**
  * Classifies an FFXIV item into authentic source/origin, authentic category,
  * and recommended in-game action, integrating both "Where it came from"
  * and "What to do with it".
  */
export function classifyFFXIVItem(
  name: string,
  categoryInput?: string,
  itemLevel: number = 1,
  equipLevel: number = 0,
  rawTradable?: boolean,
  isHQ: boolean = false,
  isDarkMode: boolean = true,
  explicitPatch?: string | number,
  description?: string,
  equipSlotCategory?: number
): FFXIVClassification {
  const authenticCategory = getAuthenticCategory(name, categoryInput, itemLevel, equipLevel, description, equipSlotCategory);
  const base = internalClassifyFFXIVItem(name, authenticCategory, itemLevel, equipLevel, rawTradable, isHQ, isDarkMode);
  const relicInfo = identifyRelicWeapon(name);
  const relicToolInfo = !relicInfo ? identifyRelicTool(name) : null;
  const expAndPatch = relicInfo
    ? { expansion: relicInfo.expansion, patchVersion: relicInfo.patchVersion }
    : relicToolInfo
    ? { expansion: relicToolInfo.expansion, patchVersion: relicToolInfo.patchVersion }
    : getExpansionAndPatchForItem(name, itemLevel, equipLevel, explicitPatch);

  const disallowEquip = typeof equipSlotCategory === 'number' && equipSlotCategory <= 0;
  const normalizedBase = disallowEquip
    ? {
        ...base,
        isGlamourEligible: false,
        isArmoireEligible: false,
        actionType: base.actionType === 'equip' ? ('exchange' as const) : base.actionType,
      }
    : base;

  return {
    authenticCategory,
    expansion: expAndPatch.expansion,
    patchVersion: expAndPatch.patchVersion,
    relicInfo,
    relicToolInfo,
    ...normalizedBase,
  };
}

/**
 * Enriches an FFXIVItem with authentic category, curated lore/description,
 * origin badge, action label, and FFXIV properties.
 */
export function enrichItemWithClassification(item: FFXIVItem, isDarkMode: boolean = true): FFXIVItem {
  const classification = classifyFFXIVItem(
    item.name,
    item.uiCategory || item.category,
    item.itemLevel,
    item.equipLevel,
    item.utility?.marketBoard?.isTradable,
    item.canBeHQ,
    isDarkMode,
    item.utility?.patchVersion,
    item.description,
    item.equipSlotCategory
  );

  return {
    ...item,
    category: classification.authenticCategory,
    description: classification.enhancedDescription || item.description,
    utility: {
      ...item.utility,
      expansion: classification.expansion,
      patchVersion: classification.patchVersion,
      sourceOrigin: classification.sourceOrigin,
      sourceBadge: classification.sourceBadge,
      actionLabel: classification.actionLabel,
      actionDetail: classification.actionDetail,
      isUnique: isExplicitlyNonUniqueItem(item.name, item.id) ? false : classification.isUnique,
      isUntradable: classification.isUntradable,
      isGlamourEligible: classification.isGlamourEligible,
      isArmoireEligible: classification.isArmoireEligible,
      verdictLabel: classification.actionLabel,
      verdictReason: `${classification.sourceOrigin} — ${classification.actionDetail}`,
      marketBoard: {
        ...item.utility?.marketBoard,
        isTradable: !classification.isUntradable,
        marketEstimateGil:
          classification.isUntradable || !item.utility?.marketBoard?.isLiveUniversalis
            ? 0
            : item.utility?.marketBoard?.marketEstimateGil || 0,
        isLiveUniversalis:
          classification.isUntradable ? false : Boolean(item.utility?.marketBoard?.isLiveUniversalis),
      },
    },
  };
}

/**
 * Determines whether an item is actual equippable FFXIV gear (weapons, armor, accessories, tools, shields)
 * that legitimately carries an Item Level and can accumulate spiritbond.
 * Excludes soul crystals, gear coffers, consumables, medicines, manuals, currencies, materials, and miscellany.
 */
export function isActualEquippableGear(
  name?: string,
  category?: string,
  equipLevel?: number,
  description?: string,
  equipSlotCategory?: number
): boolean {
  if (typeof equipSlotCategory === 'number' && equipSlotCategory <= 0) {
    return false;
  }
  const n = (name || '').trim().toLowerCase();
  const cat = (category || '').trim().toLowerCase();
  const desc = (description || '').trim().toLowerCase();

  if (
    n.startsWith('soul of the ') ||
    /\bcoffer\b/i.test(n) ||
    n.includes('barding') ||
    n.includes('manual') ||
    n.includes('tonic') ||
    n.includes('draught') ||
    n.includes('potion') ||
    n.includes('tincture') ||
    n.includes('gemdraught') ||
    n.includes('elixir') ||
    n.includes('cordial') ||
    n === 'phoenix down' ||
    n.includes('orchestrion') ||
    n.startsWith('faded copy of ') ||
    n.includes('aetheryte ticket') ||
    n.includes('vip card') ||
    n.startsWith('field notes on ') ||
    n.startsWith('forgotten fragment of ') ||
    n.includes('-trimmed sack') ||
    n.includes('-haloed sack') ||
    n.includes('aetherpool grip') ||
    n.includes('gysahl greens') ||
    /\b(allagan|nightworld)\s+(tin|bronze|silver|gold|platinum)\s+piece\b/i.test(n)
  ) {
    return false;
  }

  if (
    cat === 'food & tincture' ||
    cat === 'crafting material' ||
    cat === 'materia & catalyst' ||
    cat === 'housing & furnishing' ||
    cat === 'music & orchestrion' ||
    cat === 'raid totem & token' ||
    cat === 'relic weapon material' ||
    cat === 'currency & scrip' ||
    cat === 'miscellany & salvage' ||
    isExplicitNonGearUICategory(cat)
  ) {
    return false;
  }

  if (
    n &&
    (isFoodOrMedicineItem(n, category, description) ||
      isRelicMaterialByName(n) ||
      isRaidTokenOrTotemByName(n) ||
      isGenuineMateriaOrCatalyst(n, category) ||
      isOrchestrionRollItem(n, category, description) ||
      isHousingFurnishingItem(n, category, description) ||
      desc.includes('denomination currency') ||
      desc.includes('currency minted') ||
      desc.includes('summon and dismiss') ||
      desc.includes('processed bait'))
  ) {
    return false;
  }

  if (category === 'Gear & Glamour' || isWearableUICategory(cat)) {
    return true;
  }

  if (n && (identifyRelicWeapon(name || '') || isGearOrWeaponByName(n, 1, equipLevel || 0, category || '', description || ''))) {
    return true;
  }

  return false;
}

/**
 * Determines whether an item should display an "ilvl" badge beneath/beside its name.
 * Only actual equippable gear (weapons, armor, accessories, tools, shields) returns true.
 */
export function shouldShowItemLevel(
  itemLevel?: number,
  category?: string,
  name?: string,
  equipLevel?: number,
  description?: string
): boolean {
  const ilvl = Number(itemLevel) || 0;
  if (ilvl <= 0) return false;
  return isActualEquippableGear(name, category, equipLevel, description);
}

/**
 * Items whose Unique restriction was removed in recent FFXIV patches (e.g., Phoenix Down in Patch 7.3,
 * now stackable to 999), overriding stale cached or legacy third-party catalog flags.
 */
export function isExplicitlyNonUniqueItem(name?: string, itemId?: number): boolean {
  const n = (name || '').trim().toLowerCase();
  return itemId === 4570 || n === 'phoenix down';
}

/**
 * Determines whether an item cannot be sold to NPC vendors in FFXIV
 * (Allagan Tomestone gear, Raid/Alliance Raid gear, Relic weapons & materials, Bozjan armor,
 * Soul Crystals, Raid tokens/currencies/scrips, GC Squadron manuals/tonics, Tickets/VIP cards,
 * and items flagged Unsellable).
 */
export function isVendorUnsellableItem(
  name?: string,
  category?: string,
  sourceCategory?: string,
  sourceBadge?: string,
  isUntradable?: boolean,
  description?: string
): boolean {
  const n = (name || '').trim().toLowerCase();
  const desc = (description || '').trim().toLowerCase();

  if (
    n === 'allagan bronze piece' ||
    n === 'allagan silver piece' ||
    n === 'allagan gold piece' ||
    n === 'allagan platinum piece' ||
    n.includes('clear demimateria')
  ) {
    return false;
  }

  if (
    desc.includes('unsellable') ||
    desc.includes('cannot be sold') ||
    desc.includes('cannot be traded or sold')
  ) {
    return true;
  }

  if (
    sourceCategory === 'relic' ||
    sourceCategory === 'tomestone' ||
    sourceCategory === 'raid_token' ||
    sourceCategory === 'currency' ||
    sourceCategory === 'special'
  ) {
    return true;
  }

  if (
    sourceBadge === 'Tomestone Gear' ||
    sourceBadge === 'Bozjan Armor' ||
    sourceBadge === 'Soul Crystal' ||
    sourceBadge === 'Relic Material'
  ) {
    return true;
  }

  if (
    category === 'Raid Totem & Token' ||
    category === 'Relic Weapon Material' ||
    category === 'Currency & Scrip' ||
    category === 'Custom Delivery & Quest'
  ) {
    return true;
  }

  if (name && identifyRelicWeapon(name)) {
    return true;
  }

  // Tomestone gear, Savage/Normal/Alliance Raid gear, Bozjan gear, Soul Crystals, and GC/Event untradables
  if (
    n.startsWith('soul of the ') ||
    n.includes('historia') ||
    n.includes('neo kingdom') ||
    n.includes('quetzalli') ||
    n.includes('credendum') ||
    n.includes('lunar envoy') ||
    n.includes("radiant's") ||
    n.includes('radiant ') ||
    n.includes('moonward') ||
    n.includes('cryptlurker') ||
    n.includes('crystarium') ||
    n.includes('deepshadow') ||
    n.includes('phantasmagoria') ||
    n.includes('ronkan') ||
    n.includes('scaevan') ||
    n.includes('ryumyaku') ||
    n.includes('lost allagan') ||
    n.includes('shire ') ||
    n.includes("shire'") ||
    n.includes('hailstorm') ||
    n.includes('ironworks') ||
    /\b(noct|evenstar|daystar|auroral|gloam|astral|burtgang|glanzfaust|conqueror|liberator|rosenbogen|yagrush|laevateinn|vajra)\b/i.test(n) ||
    n.includes('book of spades') ||
    n.includes('book of diamonds') ||
    n.includes('wall of crags') ||
    n.includes('bygone') ||
    n.includes('mnemonic') ||
    n.startsWith('omega ') ||
    n.startsWith('gordian ') ||
    n.startsWith('midan ') ||
    n.startsWith('alexandrian ') ||
    n.startsWith('genji ') ||
    n.startsWith('diamond ') ||
    n.startsWith('omicron') ||
    n.startsWith('eden') ||
    n.startsWith('asphodelos') ||
    n.startsWith('abyssos') ||
    n.startsWith('anabaseios') ||
    n.includes('light-heavy') ||
    n.includes('cruiserweight') ||
    n.includes('dark horse') ||
    n.startsWith('yafaemi ') ||
    n.startsWith('ivalician ') ||
    n.startsWith('alliance ') ||
    n.startsWith('yorha') ||
    n.startsWith('theogonic') ||
    n.includes('aglaia') ||
    n.includes('euphrosyne') ||
    n.includes('thaleia') ||
    n.includes('ark angel') ||
    n.includes('high allagan') ||
    n.includes('dreadwyrm') ||
    n.includes('bozjan ') ||
    n.includes("law's order") ||
    n.includes("blade's ") ||
    n.includes('squadron ') ||
    n.includes('company-issue') ||
    n.includes('aetheryte ticket') ||
    n.includes('vip card') ||
    n.includes('aetherpool') ||
    n.includes('potsherd') ||
    n.includes('field notes') ||
    n.includes('forgotten fragment') ||
    n.includes('timeworn artifact') ||
    n.includes('raw emotion') ||
    n.includes('singing cluster') ||
    n.includes('crystal sand')
  ) {
    return true;
  }

  // Augmented untradable endgame gear (Poetics / Tomestone / Savage upgrades)
  if (isUntradable && category === 'Gear & Glamour' && (n.startsWith('augmented ') || n.includes('glamour'))) {
    return true;
  }

  // Cosmetic/Event/Armoire glamour items that are untradable
  if (isUntradable && n.includes('replica ')) {
    return true;
  }

  return false;
}

const MATERIA_VENDOR_SELL_BY_GRADE: Readonly<Record<string, number>> = {
  XII: 250,
  XI: 117,
  X: 64,
  IX: 44,
  VIII: 42,
  VII: 40,
  VI: 36,
  V: 32,
  IV: 24,
  III: 16,
  II: 10,
  I: 6,
};

const KNOWN_NPC_SELL_PRICES_BY_NAME: Readonly<Record<string, number>> = {
  'phoenix down': 14,
  'boiled egg': 1,
  'gysahl greens': 2,
  'allagan tin piece': 25,
  'allagan bronze piece': 100,
  'allagan silver piece': 500,
  'allagan gold piece': 2500,
  'allagan platinum piece': 10000,
  'clear demimateria i': 200,
  'clear demimateria ii': 1000,
  'clear demimateria iii': 5000,
};

const KNOWN_NPC_SELL_PRICES_BY_ID: Readonly<Record<number, number>> = {
  4570: 14, // Phoenix Down
};

const NPC_SELL_PRICE_STORAGE_KEY = 'ffxiv_npc_sell_price_cache_v1';
const NPC_ZERO_PRICE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days for confirmed PriceLow === 0

interface StoredNpcSellEntry {
  p: number;
  t?: number;
}

const liveNpcSellPriceById = new Map<number, number>();
const liveNpcSellPriceByName = new Map<string, number>();
const confirmedZeroNpcSellById = new Map<number, number>();
let npcSellCacheHydrated = false;

function hydrateNpcSellPriceCache(): void {
  if (npcSellCacheHydrated) return;
  npcSellCacheHydrated = true;
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(NPC_SELL_PRICE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, StoredNpcSellEntry | number>;
    if (!parsed || typeof parsed !== 'object') return;
    const now = Date.now();
    Object.entries(parsed).forEach(([idKey, val]) => {
      const id = Number(idKey);
      if (!Number.isInteger(id) || id <= 0) return;
      if (typeof val === 'number') {
        if (Number.isFinite(val) && val > 0) {
          liveNpcSellPriceById.set(id, Math.round(val));
        }
      } else if (val && typeof val === 'object') {
        const p = Number(val.p);
        if (Number.isFinite(p) && p > 0) {
          liveNpcSellPriceById.set(id, Math.round(p));
        } else if (p === 0 && typeof val.t === 'number' && now - val.t < NPC_ZERO_PRICE_TTL_MS) {
          confirmedZeroNpcSellById.set(id, val.t);
        }
      }
    });
  } catch {
    // Ignore malformed storage data
  }
}

function persistNpcSellPriceCache(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const now = Date.now();
    const out: Record<string, StoredNpcSellEntry> = {};
    liveNpcSellPriceById.forEach((p, id) => {
      if (p > 0) out[String(id)] = { p };
    });
    confirmedZeroNpcSellById.forEach((t, id) => {
      if (!liveNpcSellPriceById.has(id) && now - t < NPC_ZERO_PRICE_TTL_MS) {
        out[String(id)] = { p: 0, t };
      }
    });
    window.localStorage.setItem(NPC_SELL_PRICE_STORAGE_KEY, JSON.stringify(out));
  } catch {
    // Ignore storage quota errors
  }
}

export function hasCachedNpcSellPriceEntry(itemId?: number): boolean {
  if (!itemId || itemId <= 0) return false;
  hydrateNpcSellPriceCache();
  if (liveNpcSellPriceById.has(itemId)) return true;
  const zeroTs = confirmedZeroNpcSellById.get(itemId);
  if (typeof zeroTs === 'number' && Date.now() - zeroTs < NPC_ZERO_PRICE_TTL_MS) {
    return true;
  }
  return false;
}

export function cacheNpcSellPrice(itemId?: number, itemName?: string, price?: number): void {
  hydrateNpcSellPriceCache();
  const numPrice = typeof price === 'number' && Number.isFinite(price) && price > 0 ? Math.round(price) : 0;
  let dirty = false;
  if (numPrice > 0) {
    if (typeof itemId === 'number' && itemId > 0) {
      liveNpcSellPriceById.set(itemId, numPrice);
      confirmedZeroNpcSellById.delete(itemId);
      dirty = true;
    }
    const key = (itemName || '').replace(/\s*\(hq\)\s*$/i, '').trim().toLowerCase();
    if (key && !key.startsWith('item #')) {
      liveNpcSellPriceByName.set(key, numPrice);
    }
  } else if (price === 0 && typeof itemId === 'number' && itemId > 0 && !liveNpcSellPriceById.has(itemId)) {
    confirmedZeroNpcSellById.set(itemId, Date.now());
    dirty = true;
  }
  if (dirty) {
    persistNpcSellPriceCache();
  }
}

export type NpcSellPriceInput =
  | (Omit<Partial<FFXIVItem>, 'utility'> & {
      itemId?: number;
      vendorSellPrice?: number;
      utility?: Partial<FFXIVItem['utility']>;
    })
  | null
  | undefined;

/**
 * Resolves the single-unit NPC vendor sell value (Gil) for an FFXIV item.
 * 1. Returns 0 immediately for known unsellable items (Tomestone, Raid, Relic, etc.).
 * 2. Returns cached vendorSellPrice if > 0 (or localStorage/session-resolved XIVAPI PriceLow).
 * 3. Falls back to authentic FFXIV vendor sell prices (e.g. Materia I–XII, Phoenix Down, Allagan Pieces).
 */
export function getNpcSellPrice(item: NpcSellPriceInput): number {
  if (!item) return 0;
  hydrateNpcSellPriceCache();

  const rawName = (item.name || '').trim();
  const cleanName = rawName.replace(/\s*\(hq\)\s*$/i, '').trim();
  const nameLower = cleanName.toLowerCase();
  const id = Number(item.id || item.itemId || 0);

  if (
    isVendorUnsellableItem(
      cleanName,
      item.category,
      undefined,
      undefined,
      Boolean(item.utility?.isUntradable || item.utility?.marketBoard?.isTradable === false),
      item.description
    )
  ) {
    return 0;
  }

  const cachedPrice = Number(
    item.utility?.marketBoard?.vendorSellPrice ?? item.vendorSellPrice ?? 0
  );
  if (Number.isFinite(cachedPrice) && cachedPrice > 0) {
    return Math.round(cachedPrice);
  }

  if (id > 0 && liveNpcSellPriceById.has(id)) {
    return liveNpcSellPriceById.get(id)!;
  }
  if (nameLower && liveNpcSellPriceByName.has(nameLower)) {
    return liveNpcSellPriceByName.get(nameLower)!;
  }

  if (id > 0 && KNOWN_NPC_SELL_PRICES_BY_ID[id]) {
    return KNOWN_NPC_SELL_PRICES_BY_ID[id];
  }

  if (nameLower && KNOWN_NPC_SELL_PRICES_BY_NAME[nameLower]) {
    return KNOWN_NPC_SELL_PRICES_BY_NAME[nameLower];
  }

  if (cleanName && !nameLower.includes('demimateria') && !nameLower.includes('material')) {
    const materiaMatch = cleanName.match(/\bmateria\s+(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)$/i);
    if (materiaMatch) {
      const grade = materiaMatch[1].toUpperCase();
      if (MATERIA_VENDOR_SELL_BY_GRADE[grade]) {
        return MATERIA_VENDOR_SELL_BY_GRADE[grade];
      }
    }
  }

  return 0;
}

export interface QuestUnlockInfo {
  unlockType: string;
  badgeLabel: string;
  title: string;
  summary: string;
  details: string[];
  questName?: string;
  zone?: string;
}

const STANDALONE_SYSTEM_UNLOCK_NAMES = new Set<string>([
  'aether current',
  'aether currents',
  'flying',
  'flight',
  'mount speed',
  'aether compass',
  'challenge log',
  'sightseeing log',
  'fishing log',
  'crafting log',
  'gathering log',
  'wondrous tails',
  'aetherial reduction',
  'advanced materia melding',
  'materia melding',
  'desynthesis',
  'glamour',
  'dyeing',
  'chocobo raising',
]);

/**
 * Resolves metadata and explanatory copy when a quest reward is a character/system unlock
 * (such as "Aether Current" or "Emote: Battle Stance") rather than a physical inventory item.
 */
export function getQuestUnlockInfo(
  name: string,
  context?: {
    zone?: string;
    questName?: string;
    uiCategory?: string;
    description?: string;
    id?: number;
  }
): QuestUnlockInfo | null {
  const cleanName = (name || '').trim();
  if (!cleanName) return null;
  const lower = cleanName.toLowerCase();

  // Extract zone hint from context or description if present (e.g. "... in Amh Araeng toward ...")
  const zoneFromContext = context?.zone?.trim();

  // 1. Aether Current
  if (/^aether currents?(?:\s*\(.+\))?$/i.test(cleanName)) {
    const zoneText = zoneFromContext ? ` in ${zoneFromContext}` : '';
    return {
      unlockType: 'Zone Flight Unlock',
      badgeLabel: 'Aether Current',
      title: cleanName,
      summary: `Attunes an Aether Current${zoneText} toward unlocking flying mounts in this region.`,
      details: [
        'Not a physical inventory item — automatically registered in Travel → Aether Currents upon quest completion.',
        'Collect all field Aether Currents using your Aether Compass and complete every Aether Current quest in the zone to enable flight.',
      ],
      questName: context?.questName,
      zone: zoneFromContext,
    };
  }

  // 2. Emote unlocks (e.g. "Emote: Battle Stance", "New Emote: /battlestance")
  const emoteMatch = cleanName.match(/^(?:new\s+)?emote:\s*(.+)$/i);
  if (emoteMatch && emoteMatch[1]) {
    const emoteLabel = emoteMatch[1].trim();
    return {
      unlockType: 'Character Emote',
      badgeLabel: 'Permanent Character Unlock',
      title: cleanName,
      summary: `Permanently unlocks the "${emoteLabel}" emote for your character.`,
      details: [
        'Not a physical inventory item — added directly to Character → Actions & Traits → Emotes upon quest completion.',
        `Once unlocked, you can trigger "${emoteLabel}" anytime from the Emotes menu or via text command.`,
      ],
      questName: context?.questName,
      zone: zoneFromContext,
    };
  }

  // 3. Action / Trait / Skill / Spell unlocks
  const actionMatch = cleanName.match(/^(?:job\s+)?(action|trait|skill|spell):\s*(.+)$/i);
  if (actionMatch && actionMatch[2]) {
    const kind = actionMatch[1].charAt(0).toUpperCase() + actionMatch[1].slice(1).toLowerCase();
    const abilityLabel = actionMatch[2].trim();
    return {
      unlockType: `Job ${kind}`,
      badgeLabel: 'Permanent Ability Unlock',
      title: cleanName,
      summary: `Permanently unlocks the "${abilityLabel}" ${kind.toLowerCase()} in your Actions & Traits menu.`,
      details: [
        'Not a physical inventory item — automatically learned upon completing the quest.',
        'Open Character → Actions & Traits to assign it to your hotbars.',
      ],
      questName: context?.questName,
      zone: zoneFromContext,
    };
  }

  // 4. Title unlocks
  const titleMatch = cleanName.match(/^title:\s*(.+)$/i);
  if (titleMatch && titleMatch[1]) {
    const titleLabel = titleMatch[1].trim();
    return {
      unlockType: 'Character Title',
      badgeLabel: 'Permanent Profile Unlock',
      title: cleanName,
      summary: `Permanently unlocks the "${titleLabel}" title for your character profile.`,
      details: [
        'Not a physical inventory item — equippable anytime under Character → Character Profile → Titles.',
      ],
      questName: context?.questName,
      zone: zoneFromContext,
    };
  }

  // 5. Colon-prefixed Feature / System / Duty / Hairstyle / Fashion Accessory unlocks
  const prefixUnlockMatch = cleanName.match(
    /^(feature|system|unlock|duty|dungeon|trial|raid|hairstyle|fashion accessory):\s*(.+)$/i
  );
  if (prefixUnlockMatch && prefixUnlockMatch[2]) {
    const kind = prefixUnlockMatch[1].charAt(0).toUpperCase() + prefixUnlockMatch[1].slice(1).toLowerCase();
    const label = prefixUnlockMatch[2].trim();
    return {
      unlockType: `${kind} Unlock`,
      badgeLabel: 'Permanent Feature Unlock',
      title: cleanName,
      summary: `Permanently unlocks "${label}" (${kind.toLowerCase()}) for your character.`,
      details: [
        'Not a physical inventory item — granted directly to your character or Duty Finder upon quest completion.',
      ],
      questName: context?.questName,
      zone: zoneFromContext,
    };
  }

  // 6. Standalone named system/feature unlocks or explicit Quest Unlock category
  if (
    STANDALONE_SYSTEM_UNLOCK_NAMES.has(lower) ||
    context?.uiCategory === 'Quest Unlock'
  ) {
    return {
      unlockType: 'System / Feature Unlock',
      badgeLabel: 'Permanent Character Unlock',
      title: cleanName,
      summary: `Permanently unlocks "${cleanName}" for your character upon quest completion.`,
      details: [
        'Not a physical inventory item — this reward activates directly on your character rather than entering your bags.',
      ],
      questName: context?.questName,
      zone: zoneFromContext,
    };
  }

  return null;
}

export function isNonItemQuestUnlock(
  name: string,
  item?: { id?: number; uiCategory?: string; description?: string } | null
): boolean {
  return Boolean(
    getQuestUnlockInfo(name, {
      id: item?.id,
      uiCategory: item?.uiCategory,
      description: item?.description,
    })
  );
}

export interface RetiredTomestoneInfo {
  retiredPatch: string;
  originalSource: string;
}

const RETIRED_EW_CREDENDUM_WEAPONS = new Set<string>([
  'polaris point',
  'wrathgrinder',
  'blood rapture',
  'cerberus fang',
  "night's wolf",
  "avatar's scythe",
  "dragon's beard fists",
  'higan shigan',
  'shinobi knives',
  "bluebird's nest",
  'vitória do povo',
  'twin moons',
  'ignis malus',
  'encounter in lilies',
  'lamplight crook',
  "bunny's crescent",
  'faerie fancy',
  'star gazer',
  'isnae phis',
]);

const RETIRED_SB_RYUMYAKU_WEAPONS = new Set<string>([
  'homura',
  'mikazuki',
  'odenta',
  'otegine',
  'jikki',
  'kanesada',
  'niokiyotsuna',
  'kujakuo',
  'ikkansai',
  'makibi',
  'kinyoshu',
  'shishio',
  'byakurenge',
  'koyoshu',
  'kontengi',
]);

const RETIRED_HW_LORE_WEAPONS = new Set<string>([
  'hellfire blade',
  'hellfire battleaxe',
  'hellfire guillotine',
  'slipstream partisan',
  'hellfire claws',
  'hellfire katana',
  'torrent kris',
  'torrent longbow',
  'torrent musketoon',
  'hailstorm rod',
  'hailstorm grimoire',
  'hailstorm rapier',
  'hailstorm cane',
  'hailstorm codex',
  'hailstorm astrometer',
]);

export function getRetiredTomestoneGearInfo(
  name: string,
  category?: string,
  itemLevel: number = 0
): RetiredTomestoneInfo | null {
  const n = (name || '').toLowerCase().trim();
  if (!n) return null;
  if (category && category !== 'Gear & Glamour') return null;
  if (
    n.startsWith('augmented ') ||
    n.includes('dai-ryumyaku') ||
    n.includes('coffer') ||
    n.includes('replica ')
  ) {
    return null;
  }

  // Patch 7.0 (Dawntrail): Endwalker unaugmented Tomestone sets consolidated to Augmented
  if (
    n.includes('credendum') ||
    n.includes('lunar envoy') ||
    ((n.includes("radiant'") || n.includes('radiant ')) && (itemLevel === 0 || (itemLevel >= 580 && itemLevel <= 595))) ||
    (RETIRED_EW_CREDENDUM_WEAPONS.has(n) && (itemLevel === 0 || itemLevel === 650))
  ) {
    return { retiredPatch: '7.0', originalSource: 'Tomestone Gear (EW)' };
  }

  // Patch 6.0 (Endwalker): Shadowbringers unaugmented Tomestone sets consolidated to Augmented
  if (
    n.includes('cryptlurker') ||
    n.includes('deepshadow') ||
    (n.includes('crystarium') && !n.includes('crystalline') && (itemLevel === 0 || (itemLevel >= 485 && itemLevel <= 495)))
  ) {
    return { retiredPatch: '6.0', originalSource: 'Poetics Gear (ShB)' };
  }

  // Patch 5.0 (Shadowbringers): Stormblood unaugmented Tomestone sets consolidated to Augmented
  if (
    n.includes('scaevan') ||
    n.includes('ryumyaku') ||
    n.includes('lost allagan') ||
    (RETIRED_SB_RYUMYAKU_WEAPONS.has(n) && (itemLevel === 0 || itemLevel === 360))
  ) {
    return { retiredPatch: '5.0', originalSource: 'Poetics Gear (SB)' };
  }

  // Patch 4.0 (Stormblood): Heavensward unaugmented Tomestone sets consolidated to Augmented
  if (
    n.includes('shire ') ||
    n.includes("shire'") ||
    n.includes('hailstorm') ||
    (n.includes('primal ') && (itemLevel === 0 || (itemLevel >= 225 && itemLevel <= 235))) ||
    (RETIRED_HW_LORE_WEAPONS.has(n) && (itemLevel === 0 || itemLevel === 230))
  ) {
    return { retiredPatch: '4.0', originalSource: 'Poetics Gear (HW)' };
  }

  // Patch 3.0 (Heavensward): ARR unaugmented Ironworks set consolidated to Augmented Ironworks
  if (
    n.includes('ironworks') &&
    !n.includes('of crafting') &&
    !n.includes('of gathering') &&
    (itemLevel === 0 || itemLevel <= 125)
  ) {
    return { retiredPatch: '3.0', originalSource: 'Poetics Gear (ARR)' };
  }

  return null;
}

export interface RetiredItemInfo {
  retiredPatch: string;
  reason: string;
  originalSource: string;
  kind: 'belt' | 'tomestone' | 'discontinued';
}

const NON_WAIST_EQUIP_UI_CATEGORIES = new Set([
  'head',
  'body',
  'hands',
  'legs',
  'feet',
  'earrings',
  'necklace',
  'bracelets',
  'ring',
  'weapon',
  'shield',
  'soul crystal',
  'outfits',
]);

const NON_GEAR_BELT_EXCLUSIONS = [
  'coffer',
  'card',
  'orchestrion',
  'faded copy',
  'totem',
  'token',
  'scroll',
  'prism',
  'dye',
  'waistclout',
  'buckle',
  'strap',
  'seatbelt',
  'beltline',
];

const NAMED_WAIST_SASH_PATTERN =
  /^(allagan|high allagan|dreadwyrm|gordian|midan|alexandrian|omega|diamond|genji|edengate|edencall|edenmete|edenmorn|ironworks|augmented ironworks|shire|augmented shire|scaevan|augmented scaevan|cryptlurker|augmented cryptlurker|deepshadow|augmented deepshadow|crystarium|augmented crystarium|yafaemi|mhachi|ivalician|orbonne|ronkan|amaurotine|bozjan|law's order|blade's|exarchic|rakshasa|neo-ishgardian)\b.*\b(belt|sash|tassets|girdle|faulds)\b/i;

export function isRetiredBeltOrWaistItem(
  name: string,
  options?: {
    category?: string;
    uiCategory?: string;
    equipSlotCategory?: number;
  }
): boolean {
  const n = (name || '').toLowerCase().trim();
  const uiCat = (options?.uiCategory || '').toLowerCase().trim();
  if (options?.equipSlotCategory === 6 || uiCat === 'waist') {
    return true;
  }
  if (!n) return false;
  if (options?.category && options.category !== 'Gear & Glamour') return false;
  if (uiCat && NON_WAIST_EQUIP_UI_CATEGORIES.has(uiCat)) return false;
  if (NON_GEAR_BELT_EXCLUSIONS.some((kw) => n.includes(kw))) return false;

  if (/\b(belt|tassets|plate belt)\b/i.test(n)) {
    return true;
  }
  if (/\b(sash|girdle|faulds)\s+of\b/i.test(n)) {
    return true;
  }
  if (NAMED_WAIST_SASH_PATTERN.test(n)) {
    return true;
  }
  return false;
}

export function getRetiredItemInfo(
  name: string,
  options?: {
    category?: string;
    uiCategory?: string;
    itemLevel?: number;
    equipSlotCategory?: number;
    unobtainable?: boolean;
    retiredPatch?: string;
    originalSource?: string;
  }
): RetiredItemInfo | null {
  const isBelt = isRetiredBeltOrWaistItem(name, options);
  if (isBelt) {
    return {
      retiredPatch: options?.retiredPatch || '6.0',
      reason: `Belts Removed (Patch ${options?.retiredPatch || '6.0'})`,
      originalSource: options?.originalSource || 'Waist Slot Gear (Retired)',
      kind: 'belt',
    };
  }

  const tomeInfo = getRetiredTomestoneGearInfo(
    name,
    options?.category,
    options?.itemLevel || 0
  );
  if (tomeInfo) {
    return {
      retiredPatch: options?.retiredPatch || tomeInfo.retiredPatch,
      reason: `Consolidated to Augmented (Patch ${options?.retiredPatch || tomeInfo.retiredPatch})`,
      originalSource: options?.originalSource || tomeInfo.originalSource,
      kind: 'tomestone',
    };
  }

  if (options?.unobtainable || options?.retiredPatch) {
    const patch = options.retiredPatch || 'Legacy';
    return {
      retiredPatch: patch,
      reason: options.retiredPatch ? `Retired in Patch ${patch}` : 'Discontinued / Legacy Item',
      originalSource: options.originalSource || 'Discontinued Content',
      kind: 'discontinued',
    };
  }

  return null;
}

export function isRetiredOrUnobtainableItem(
  name: string,
  options?: {
    category?: string;
    uiCategory?: string;
    itemLevel?: number;
    equipSlotCategory?: number;
    unobtainable?: boolean;
    retiredPatch?: string;
  }
): boolean {
  return Boolean(getRetiredItemInfo(name, options));
}

const COMPACT_CITY_HUB_NAMES = [
  'limsa',
  'gridania',
  "ul'dah",
  'uldah',
  'ishgard',
  'foundation',
  'kugane',
  'crystarium',
  'eulmore',
  'old sharlayan',
  'radz-at-han',
  'tuliyollal',
  'solution nine',
  'mor dhona',
  'idyllshire',
  "rhalgr's reach",
];

function isCompactCityOrHubLocation(locationSegment: string): boolean {
  const cleaned = (locationSegment || '')
    .replace(/\(\s*X\s*:[^)]+Y\s*:[^)]+\)/gi, '')
    .trim()
    .toLowerCase();
  if (!cleaned) return false;
  return COMPACT_CITY_HUB_NAMES.some((hub) => cleaned.includes(hub));
}

/**
 * Formats inventory item card utility pills cleanly by stripping all (X, Y)
 * coordinates and long multi-zone chains, while collapsing 3+ city vendor lists
 * to "(3 Cities)" and preserving full coordinates exclusively inside Item Inspector.
 */
export function formatCompactActionLabel(actionLabel: string): string {
  const raw = (actionLabel || '').trim();
  if (!raw) return raw;

  const coordMatches = raw.match(/\(\s*X\s*:[^)]+Y\s*:[^)]+\)/gi);
  const slashParts = raw
    .split(/\s*\/\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  const dashSplitRegex = /\s+—\s+/;

  // 1. 3+ multi-location lists separated by "/" -> "Action with NPC (3 Cities)"
  if (coordMatches && coordMatches.length >= 3 && slashParts.length >= 3) {
    if (dashSplitRegex.test(slashParts[0]) && slashParts.slice(1).every((p) => !dashSplitRegex.test(p))) {
      const [prefix, firstLocation] = slashParts[0].split(dashSplitRegex);
      const locations = [firstLocation, ...slashParts.slice(1)].filter(Boolean);
      if (prefix && locations.length >= 3) {
        const unit = locations.every(isCompactCityOrHubLocation) ? 'Cities' : 'Locations';
        return `${prefix.trim()} (${locations.length} ${unit})`;
      }
    }

    if (slashParts.every((p) => dashSplitRegex.test(p))) {
      const npcPrefixes: string[] = [];
      const locations: string[] = [];
      for (const part of slashParts) {
        const [npcPart, locPart] = part.split(dashSplitRegex);
        if (npcPart && locPart) {
          npcPrefixes.push(npcPart.trim());
          locations.push(locPart.trim());
        }
      }
      if (npcPrefixes.length >= 3 && locations.length === slashParts.length) {
        const unit = locations.every(isCompactCityOrHubLocation) ? 'Cities' : 'Locations';
        return `${npcPrefixes.join(' / ')} (${locations.length} ${unit})`;
      }
    }
  }

  // 2. Long multi-zone chains after "—" joined by "or" (e.g. Bozja / Zadnor / Eureka)
  const dashMatch = raw.match(/^(.+?)\s+—\s+(.+)$/);
  if (dashMatch) {
    const beforeDash = dashMatch[1].trim();
    const afterDash = dashMatch[2].trim();
    if (/\bor\b/i.test(afterDash)) {
      return beforeDash;
    }
  }

  // 3. Strip any remaining (X: ..., Y: ...) coordinates for concise card pills
  if (coordMatches && coordMatches.length > 0) {
    return raw
      .replace(/\s*\(\s*X\s*:[^)]*Y\s*:[^)]*\)/gi, '')
      .replace(/\s+\/\s+/g, ' / ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  return raw;
}

const REDUNDANT_ACTION_HINT_EXACT = new Set<string>([
  'inventory asset',
  'in-game inventory asset',
  'inspect item utility',
  'market board / utility',
  'use / sell on market board',
  'crafting recipe / market',
  'disciple of the hand recipe / market',
  'place in house / apartment',
  'use to add to orchestrion list',
  'use to register field record',
  'celebration firework',
  'dye gear / market board',
  'open coffer on desired job',
  'move to bait bag / vendor',
  'use to unlock / market board',
  'use to unlock or keep in storage',
  'sell to vendor for gil',
  'catalyst',
  'vendor / legacy catalyst',
  'master crafting / vendor / market',
  'use in combat',
  'use in combat / gathering',
  'consume for combat / utility buff',
  'glamour dresser / armoire',
  'equip / expert delivery (gc)',
  'equip / glamour dresser',
  'equip for job specialization',
  'equip / desynth / market',
  'pvp vendor / glamour dresser',
  'gc turn-in / glamour dresser',
  'equip / expert delivery / glamour',
  'equip / market board / desynth',
  'equip, glamour, or turn in via gc expert delivery',
]);

/**
 * Returns true when an action hint merely restates what is already obvious
 * from the item's category (e.g. "Place in House / Apartment" for Housing)
 * or uses a generic fallback ("Inventory Asset").
 *
 * Returns false for specifically actionable hints that surface non-obvious
 * destinations (vendor/NPC + zone), relic/tool steps, consumable buff durations,
 * craftable disciplines, meldable materia, or concrete trade-in guidance.
 */
export function isRedundantActionHint(
  label?: string | null,
  authenticCategory?: string
): boolean {
  const normalized = (label || '')
    .replace(/^[→\s]+/, '')
    .trim()
    .toLowerCase();

  if (!normalized) return true;

  const hasSpecificDestination =
    normalized.includes('—') ||
    /\b(exchange with|exchange at|turn in to|appraise with|unlock with|trade at)\b/.test(
      normalized
    );
  const hasProgressionStep =
    /\b(relic step|tool step)\b/.test(normalized) ||
    normalized.startsWith('★ complete');
  const hasBuffDuration =
    /\b\d+\s*(m|min|hr|h|hour|-hour)\b/.test(normalized) ||
    /\b(well fed|exp buff|exp boost|mgp boost|spiritbond rate|gear wear|meal buff)\b/.test(
      normalized
    );
  const hasCraftDiscipline =
    /\b(carpenter|blacksmith|armorer|goldsmith|leatherworker|weaver|alchemist|culinarian|smelt|craft orchestrion|craft glamour|craft susano)\b/.test(
      normalized
    );
  const hasMateriaMeld = /\bmeld to gear\b/.test(normalized);
  const hasConcreteUtility =
    /\b(revive ko|reduce gear wear|repair equipment|change squadron class|free teleport)\b/.test(
      normalized
    );

  if (
    hasSpecificDestination ||
    hasProgressionStep ||
    hasBuffDuration ||
    hasCraftDiscipline ||
    hasMateriaMeld ||
    hasConcreteUtility
  ) {
    return false;
  }

  if (REDUNDANT_ACTION_HINT_EXACT.has(normalized)) {
    return true;
  }

  if (
    authenticCategory === 'Housing & Furnishing' &&
    /\bplace in\b/.test(normalized)
  ) {
    return true;
  }

  return false;
}

export interface TradeInTriageEntry {
  shopName?: string;
  npc?: string;
  location?: string;
  costsCount: number;
  costCurrency?: string;
  rewardItem: string;
  category?: string;
}

function inferTokenUnitNoun(itemNameLower: string): string {
  if (itemNameLower.includes('coin')) return 'coins';
  if (itemNameLower.includes('totem')) return 'totems';
  if (itemNameLower.includes('potsherd')) return 'potsherds';
  if (itemNameLower.includes('certificate')) return 'certificates';
  if (itemNameLower.includes('tomestone')) return 'tomestones';
  if (itemNameLower.includes('seal')) return 'seals';
  if (itemNameLower.includes('gemstone')) return 'gemstones';
  if (itemNameLower.includes('manifesto') || itemNameLower.includes('book') || itemNameLower.includes('mythos') || itemNameLower.includes('page')) return 'books';
  if (itemNameLower.includes('grip')) return 'grips';
  if (itemNameLower.includes('cluster')) return 'clusters';
  if (itemNameLower.includes('voucher')) return 'vouchers';
  if (itemNameLower.includes('scrip')) return 'scrips';
  if (itemNameLower.includes('feather') || itemNameLower.includes('horn') || itemNameLower.includes('scale')) return 'tokens';
  return 'tokens';
}

function formatCompactRewardSummary(tradeIns: TradeInTriageEntry[]): string {
  const uniqueNames: string[] = [];
  const seen = new Set<string>();
  for (const t of tradeIns) {
    const raw = (t.rewardItem || '').trim();
    if (!raw) continue;
    const shortened = raw
      .replace(/\s*\(ilvl\s*\d+[^)]*\)/gi, '')
      .replace(/\s*\(Mount\)/gi, '')
      .trim();
    const key = shortened.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    uniqueNames.push(shortened);
    if (uniqueNames.length >= 2) break;
  }
  if (uniqueNames.length === 0) return 'exchange rewards';
  if (uniqueNames.length === 1) return uniqueNames[0];
  return `${uniqueNames[0]} or ${uniqueNames[1]}`;
}

/**
 * Generates an inventory triage recommendation for the Item Inspector's
 * RECOMMENDED ACTION field when an item has entries in Shops & Trade-ins,
 * keeping NPC names, zones, and (X, Y) coordinates exclusively in Shops & Trade-ins.
 */
export function getTradeInTriageRecommendation(params: {
  itemName: string;
  quantity: number;
  tradeIns: TradeInTriageEntry[];
  fallbackActionLabel: string;
  authenticCategory?: string;
  isRetired?: boolean;
}): string {
  const {
    itemName,
    quantity,
    tradeIns,
    fallbackActionLabel,
    authenticCategory,
    isRetired,
  } = params;

  if (!tradeIns || tradeIns.length === 0) {
    return fallbackActionLabel;
  }

  const nameLower = (itemName || '').trim().toLowerCase();

  if (isRetired) {
    return 'Keep for glamour, store in Glamour Dresser, or deliver to Grand Company (no longer sold by vendors)';
  }

  // Detect whether this item IS the reward obtained via Shops & Trade-ins (e.g. gear, mount, coffer)
  // rather than a currency/token spent at a vendor.
  const isRewardItemItself = tradeIns.every((t) => {
    const rewardLower = (t.rewardItem || '').trim().toLowerCase();
    const shopLower = (t.shopName || '').trim().toLowerCase();
    const costLower = (t.costCurrency || '').trim().toLowerCase();
    if (costLower && costLower === nameLower) return false;
    return rewardLower === nameLower || rewardLower === shopLower;
  });

  if (isRewardItemItself) {
    const fallbackLower = (fallbackActionLabel || '').toLowerCase();
    const repeatsLocationOrVendor =
      /\(\s*x\s*:/i.test(fallbackActionLabel || '') ||
      fallbackActionLabel.includes('—') ||
      fallbackLower.includes('exchange') ||
      fallbackLower.includes('vendor');

    if (!repeatsLocationOrVendor && fallbackActionLabel) {
      return fallbackActionLabel;
    }
    if (authenticCategory === 'Gear & Glamour') {
      return 'Equip, glamour, or turn in via GC Expert Delivery';
    }
    return 'Use to unlock or keep in storage';
  }

  // Specific well-known Bozjan / Zadnor field currencies for crisp guidance
  if (nameLower === 'bozjan platinum coin') {
    return quantity >= 3
      ? `Exchange in sets of 3 coins for Augmented Blade's gear or Zadnor collectibles`
      : `Hold until you have 3+ coins to trade for Augmented Blade's gear or Zadnor collectibles`;
  }

  const validCosts = tradeIns
    .map((t) => t.costsCount)
    .filter((n): n is number => typeof n === 'number' && n > 0);
  const minCost = validCosts.length > 0 ? Math.min(...validCosts) : 1;
  const maxCost = validCosts.length > 0 ? Math.max(...validCosts) : minCost;
  const unitNoun = inferTokenUnitNoun(nameLower);

  // Extreme Trial Totems (weapons at 10, mount at 50 or 99)
  const mountTrade = tradeIns.find((t) => t.category === 'Mount' && t.costsCount >= 20);
  if (nameLower.includes('totem') && mountTrade) {
    const mountReward = mountTrade.rewardItem || 'the EX mount';
    const mountCost = mountTrade.costsCount;
    if (quantity >= mountCost) {
      return `Redeem ${mountCost}× for ${mountReward} or trade for EX gear`;
    }
    if (quantity >= minCost) {
      return `Spend ${minCost}+ now for EX gear, or keep saving toward ${mountCost}× for ${mountReward}`;
    }
    return `Hold until you have ${minCost}+ totems for EX gear or ${mountCost}× for ${mountReward}`;
  }

  const rewardSummary = formatCompactRewardSummary(tradeIns);

  if (minCost === 1 && maxCost === 1) {
    return quantity >= 1
      ? `Redeem 1+ for ${rewardSummary}`
      : `Collect 1+ to trade for ${rewardSummary}`;
  }

  if (quantity >= minCost) {
    return `Exchange ${minCost}+ ${unitNoun} for ${rewardSummary}`;
  }

  return `Hold until you have ${minCost}+ ${unitNoun} to trade for ${rewardSummary}`;
}


