import { FFXIVItem, ItemCategory } from '../types/ffxiv';
import { identifyRelicWeapon, RelicWeaponInfo } from './relicWeaponData';
import { getExpansionAndPatchForItem } from '../services/ffxivApiService';

export interface FFXIVClassification {
  // Corrected authentic ItemCategory
  authenticCategory: ItemCategory;

  // Expansion and Patch Version
  expansion?: 'A Realm Reborn' | 'Heavensward' | 'Stormblood' | 'Shadowbringers' | 'Endwalker' | 'Dawntrail';
  patchVersion?: string;
  relicInfo?: RelicWeaponInfo | null;

  // Origin & Source ("Where did it come from?")
  sourceOrigin: string; // Full descriptive origin: e.g. "Tomestone Gear (Poetics / Aesthetics)", "Raid Token (Omega: Alphascape)", "Housing (Painting / Wall-mounted)", "Grand Company Squadron Mission"
  sourceBadge: string; // Short chip label: e.g. "Tomestone Gear", "Alphascape Raid", "Housing: Painting", "GC Squadron", "Leather Craft", "Moogle Event", "Anima Relic", "Dungeon Drop"
  sourceCategory: 'tomestone' | 'raid' | 'dungeon' | 'relic' | 'housing' | 'squadron' | 'crafting' | 'gathering' | 'event' | 'dye' | 'materia' | 'food' | 'miscellany';

  // Action & Usage ("What should I do with it?")
  actionLabel: string; // Action pill button text: e.g. "Trade at Rhalgr's Reach", "Place in House / Apartment", "Use: +15% MGP Buff", "Crafting Recipe / Market", "Equip / Expert Delivery"
  actionDetail: string; // Detailed sentence explaining what to do
  actionType: 'equip' | 'exchange' | 'craft' | 'use' | 'furnish' | 'relic' | 'market' | 'vendor' | 'meld';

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
    'A classified encrypted data log retrieved from the Omega: Alphascape (Savage) simulation. Can be exchanged with the raid vendor in Rhalgr\'s Reach for Omega raid gear.',
  'alphascape datalog v2.0':
    'An encrypted data log from Omega: Alphascape (Savage). Exchanged in Rhalgr\'s Reach for raid accessories and gear.',
  'alphascape datalog v3.0':
    'An encrypted data log from Omega: Alphascape (Savage). Exchanged in Rhalgr\'s Reach for raid head, hands, and feet gear.',
  'alphascape datalog v4.0':
    'An encrypted data log from Omega: Alphascape (Savage). Exchanged in Rhalgr\'s Reach for Omega raid weapons and chestpieces.',
  'thavnairian scalepowder':
    'Finely milled powder made from rare Thavnairian dragon scales, purchased with Allagan Tomestones of Poetics. Turned in to Zlatan in Gangos for Resistance relic weapons.',
  'luminous fire crystal':
    'A radiant elemental crystal obtained from FATEs in the Dravanian Foothills. Traded to Syndony in Mor Dhona to craft an Astral Nodule for Anima weapons.',
  'luminous wind crystal':
    'A buoyant wind-infused crystal obtained from FATEs in the Sea of Clouds. Traded to Syndony in Mor Dhona to craft an Astral Nodule for Anima weapons.',
  'luminous earth crystal':
    'A dense earth-infused crystal obtained from FATEs in the Dravanian Forelands. Traded to Syndony in Mor Dhona to craft an Astral Nodule for Anima weapons.',
  'luminous water crystal':
    'A fluid water-infused crystal obtained from FATEs in the Churning Mists. Traded to Syndony in Mor Dhona to craft an Umbral Nodule for Anima weapons.',
  'luminous lightning crystal':
    'A crackling lightning-infused crystal obtained from FATEs in the Churning Mists. Traded to Syndony in Mor Dhona to craft an Umbral Nodule for Anima weapons.',
  'luminous ice crystal':
    'A frozen elemental crystal obtained from FATEs in the Coerthas Western Highlands. Traded to Syndony in Mor Dhona to craft an Umbral Nodule for Anima weapons.',
  'irregular tomestone of allegory':
    'A time-lost Allagan memory stone circulating during Moogle Treasure Trove campaigns. Can be exchanged with the Itinerant Moogle in major city-states for exclusive rewards.',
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
    'Dawntrail Allagan Tomestones of Heliometry body armor (iLv 750) purchased in Solution Nine. Untradable; cannot be sold on the Market Board. Equip or turn in for Grand Company seals.',
  'historia helm of fending':
    'Dawntrail Allagan Tomestones of Heliometry head armor (iLv 750) purchased in Solution Nine. Untradable; cannot be sold on the Market Board.',
  'historia cuirass of fending':
    'Dawntrail Allagan Tomestones of Heliometry chest armor (iLv 750) purchased in Solution Nine. Untradable; cannot be sold on the Market Board.',
  'courtly lover\'s sword':
    'Dawntrail mastercraft paladin sword (iLv 770). Can be equipped, melded with advanced materia, or traded on the Market Board.',
  'courtly lover\'s shield':
    'Dawntrail mastercraft paladin shield (iLv 770). Can be equipped, melded with advanced materia, or traded on the Market Board.',
  'neo kingdom tabard of fending':
    'Dawntrail level 100 endgame body armor (iLv 700) purchased with Allagan Tomestones of Aesthetics in Solution Nine.',
  'neo kingdom tulwar':
    'Dawntrail level 100 paladin one-handed sword (iLv 700) purchased with Allagan Tomestones of Aesthetics in Solution Nine.',
  'espiritus':
    'Shadowbringers level 80 Summoner Resistance Relic Weapon (iLv 485) forged through Bozjan relic progression.',
  'jikki kai':
    'Stormblood level 70 Augmented Mendacity samurai katana (iLv 370) purchased with Allagan Tomestones of Poetics in Rhalgr\'s Reach or Kugane.',
};

/**
 * Determines the authentic FFXIV Item Category for an item, correctly distinguishing
 * Housing items (paintings, furnishings), Relic catalysts, Raid tokens, Tomestone gear,
 * Crafting materials, etc., without generic misclassifications.
 */
export function getAuthenticCategory(
  name: string,
  categoryInput?: string,
  itemLevel: number = 1,
  equipLevel: number = 0
): ItemCategory {
  const n = (name || '').trim().toLowerCase();
  const cat = (categoryInput || '').toLowerCase();

  // 1. Relic Weapons
  if (identifyRelicWeapon(name)) return 'Gear & Glamour';

  // 2. Relic Materials
  if (
    n.includes('scalepowder') ||
    (n.includes('luminous') && (n.includes('crystal') || n.includes('fire') || n.includes('wind') || n.includes('earth') || n.includes('water') || n.includes('lightning') || n.includes('ice'))) ||
    n.includes('singing cluster') ||
    n.includes('crystal sand') ||
    n.includes('raw emotion') ||
    n.includes('memory of the dying') ||
    n.includes('timeworn artifact') ||
    n.includes('compact axilite') ||
    n.includes('amplifying achondrite') ||
    n.includes('complementary chondrite') ||
    n.includes('manderville meteorite') ||
    n.includes('pneumite') ||
    n.includes('newborn soulstone') ||
    n.includes('aether oil')
  ) {
    return 'Relic Weapon Material';
  }

  // 3. Housing & Furnishing (Paintings, Furniture, Advertisements, Posters, Tabletop, Orchestrion rolls)
  if (
    cat.includes('furnishing') ||
    cat.includes('housing') ||
    cat.includes('painting') ||
    cat.includes('tabletop') ||
    cat.includes('wall-mounted') ||
    cat.includes('rug') ||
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
    n.includes('table') ||
    n.includes('chair') ||
    n.includes('couch') ||
    n.includes('bed') ||
    n.includes('wallpaper') ||
    n.includes('flooring') ||
    n.includes('orchestrion roll') ||
    n.includes('cushion') ||
    n.includes('sofa') ||
    n.includes('desk') ||
    n.includes('counter') ||
    n.includes('partition') ||
    n.includes('lamp') ||
    n.includes('planter') ||
    n.includes('flowerpot') ||
    n.includes('aquarium')
  ) {
    return 'Housing & Furnishing';
  }

  // 4. Raid Tokens & Datalogs
  if (
    n.includes('datalog') ||
    n.includes('holosleeve') ||
    n.includes('mythos') ||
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
    n.includes('gordian') ||
    n.includes('midan') ||
    n.includes('alexandrian') ||
    n.includes("puppet's coin") ||
    n.includes('copied coin') ||
    n.includes('breach coin') ||
    n.includes('aglaia coin') ||
    n.includes('euphrosyne coin') ||
    n.includes('thaleia coin') ||
    cat.includes('raid') ||
    cat.includes('totem')
  ) {
    return 'Raid Totem & Token';
  }

  // 5. Currency & Scrip / Moogle Event Tokens
  if (
    n.includes('irregular tomestone') ||
    n.includes('moogle treasure') ||
    cat.includes('currency') ||
    cat.includes('scrip') ||
    n.includes('scrip') ||
    n.includes('poetics') ||
    n.includes('voucher') ||
    n.includes('nuts of eld') ||
    n.includes('sacks of nuts')
  ) {
    return 'Currency & Scrip';
  }

  // 6. Food & Tinctures
  if (
    cat.includes('food') ||
    cat.includes('meal') ||
    cat.includes('potion') ||
    cat.includes('tincture') ||
    cat.includes('draught') ||
    cat.includes('medicine') ||
    cat.includes('drink') ||
    n.includes('tincture') ||
    n.includes('draught') ||
    n.includes('potion') ||
    n.includes('soup') ||
    n.includes('tea') ||
    n.includes('pie') ||
    n.includes('stew')
  ) {
    return 'Food & Tincture';
  }

  // 7. Materia & Catalysts
  if (cat.includes('materia') || n.includes('materia') || cat.includes('catalyst')) {
    return 'Materia & Catalyst';
  }

  // 8. Gear & Glamour (Tomestone, Dungeon, Crafted, Wearables)
  if (
    equipLevel > 0 ||
    cat.includes('gear') ||
    cat.includes('glamour') ||
    cat.includes('armor') ||
    cat.includes('weapon') ||
    cat.includes('shield') ||
    cat.includes('head') ||
    cat.includes('body') ||
    cat.includes('hands') ||
    cat.includes('legs') ||
    cat.includes('feet') ||
    cat.includes('accessory') ||
    cat.includes('ring') ||
    n.includes('tabard') ||
    n.includes('tulwar') ||
    n.includes('mail') ||
    n.includes('coat') ||
    n.includes('jacket') ||
    n.includes('breeches') ||
    n.includes('boots') ||
    n.includes('gloves') ||
    n.includes('helm') ||
    n.includes('circlet') ||
    n.includes('sword') ||
    n.includes('bow') ||
    n.includes('katana') ||
    n.includes('axe') ||
    n.includes('staff') ||
    n.includes('rod') ||
    n.includes('cane') ||
    n.includes('daggers') ||
    n.includes('knuckles') ||
    n.includes('spear') ||
    n.includes('lance') ||
    n.includes('grimoire') ||
    n.includes('astroglobe') ||
    n.includes('gunblade') ||
    n.includes('chakrams') ||
    n.includes('scythe') ||
    n.includes('nouliths') ||
    n.includes('brush') ||
    n.includes('rapier') ||
    n.includes('neo kingdom') ||
    n.includes('jikki') ||
    n.includes('espiritus') ||
    n.includes('fae longbow')
  ) {
    return 'Gear & Glamour';
  }

  // 9. Crafting Materials & Seafood (Leather, Lumber, Ingots, Fish, Kelp, Dyes)
  if (
    cat.includes('material') ||
    cat.includes('craft') ||
    cat.includes('seafood') ||
    cat.includes('part') ||
    cat.includes('ingredient') ||
    cat.includes('reagent') ||
    n.includes('leather') ||
    n.includes('lumber') ||
    n.includes('log') ||
    n.includes('ingot') ||
    n.includes('ore') ||
    n.includes('cloth') ||
    n.includes('thread') ||
    n.includes('yarn') ||
    n.includes('silk') ||
    n.includes('dye') ||
    n.includes('goby') ||
    n.includes('kelp') ||
    n.includes('salmon') ||
    n.includes('gem') ||
    n.includes('stone')
  ) {
    return 'Crafting Material';
  }

  // 10. GC Squadron & Toys / Fireworks
  if (
    n.includes('squadron') ||
    n.includes('vip card') ||
    n.includes('magicked prism') ||
    n.includes('meteor shower') ||
    n.includes('firework')
  ) {
    return 'Miscellany & Salvage';
  }

  return (categoryInput as ItemCategory) || 'Miscellany & Salvage';
}

function internalClassifyFFXIVItem(
  name: string,
  categoryInput?: string,
  itemLevel: number = 1,
  equipLevel: number = 0,
  rawTradable?: boolean,
  isHQ: boolean = false,
  isDarkMode: boolean = true
): Omit<FFXIVClassification, 'authenticCategory'> {
  const n = (name || '').trim().toLowerCase();
  const cat = (categoryInput || '').toLowerCase();
  const relicInfo = identifyRelicWeapon(name);

  // 1. RELIC WEAPON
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

  // 2. RELIC WEAPON MATERIAL (Anima, Resistance, Manderville, Zodiac)
  if (
    n.includes('scalepowder') ||
    n.includes('luminous') && (n.includes('crystal') || n.includes('fire') || n.includes('wind') || n.includes('earth') || n.includes('water') || n.includes('lightning') || n.includes('ice')) ||
    n.includes('singing cluster') ||
    n.includes('crystal sand') ||
    n.includes('raw emotion') ||
    n.includes('memory of the dying') ||
    n.includes('timeworn artifact') ||
    n.includes('compact axilite') ||
    n.includes('amplifying achondrite') ||
    n.includes('complementary chondrite') ||
    n.includes('manderville meteorite') ||
    n.includes('pneumite') ||
    n.includes('newborn soulstone') ||
    n.includes('aether oil')
  ) {
    let specificSource = 'Relic Quest Material';
    let specificAction = 'Turn in for Relic Step';
    let detail = 'Essential quest item for FFXIV Relic Weapon forging.';

    if (n.includes('scalepowder')) {
      specificSource = 'Resistance Relic (Poetics)';
      specificAction = 'Give to Zlatan in Gangos';
      detail = 'Purchased with Poetics; trade 4 to Zlatan in Gangos for Resistance weapon stage 1.';
    } else if (n.includes('luminous')) {
      specificSource = 'Anima Relic (HW FATEs)';
      specificAction = 'Trade to Syndony in Mor Dhona';
      detail = 'Obtained from Heavensward FATEs; trade to Syndony at Revenant\'s Toll for Astral/Umbral Nodules.';
    } else if (n.includes('singing cluster') || n.includes('crystal sand')) {
      specificSource = 'Anima Relic Material';
      specificAction = 'Anima Relic Stat Allocation';
      detail = 'Used in Idyllshire to allocate secondary attributes into Anima Relic weapons.';
    } else if (n.includes('meteorite') || n.includes('chondrite') || n.includes('achondrite') || n.includes('axilite')) {
      specificSource = 'Manderville Relic (Poetics)';
      specificAction = 'Give to Gerolt in Radz-at-Han';
      detail = 'Purchased with Poetics in Radz-at-Han; trade 3 to Gerolt to forge Manderville weapons.';
    } else if (n.includes('memory of the dying') || n.includes('timeworn artifact') || n.includes('raw emotion')) {
      specificSource = 'Resistance Relic (Bozja / Raids)';
      specificAction = 'Give to Zlatan in Gangos';
      detail = 'Gathered from Bozjan Southern Front, Zadnor, or Alliance Raids for Resistance relic steps.';
    }

    return {
      sourceOrigin: specificSource,
      sourceBadge: specificSource,
      sourceCategory: 'relic',
      actionLabel: specificAction,
      actionDetail: detail,
      actionType: 'relic',
      isUnique: false,
      isUntradable: true,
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

  // 3. HOUSING & FURNISHINGS (Paintings, Tabletop, Wall-mounted, Outdoor, Indoor, Posters, Advertisements)
  const isHousing =
    cat.includes('furnishing') ||
    cat.includes('housing') ||
    cat.includes('painting') ||
    cat.includes('tabletop') ||
    cat.includes('wall-mounted') ||
    cat.includes('rug') ||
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
    n.includes('table') ||
    n.includes('chair') ||
    n.includes('couch') ||
    n.includes('bed') ||
    n.includes('wallpaper') ||
    n.includes('flooring') ||
    n.includes('orchestrion roll') ||
    n.includes('cushion') ||
    n.includes('sofa') ||
    n.includes('desk') ||
    n.includes('counter') ||
    n.includes('partition') ||
    n.includes('lamp') ||
    n.includes('plant') ||
    n.includes('planter') ||
    n.includes('flowerpot') ||
    n.includes('aquarium');

  if (isHousing) {
    let houseBadge = 'Housing';
    let action = 'Housing';
    if (n.includes('orchestrion roll')) {
      houseBadge = 'Orchestrion Roll';
      action = 'Add to Music Register';
    }

    return {
      sourceOrigin: 'Housing',
      sourceBadge: houseBadge,
      sourceCategory: 'housing',
      actionLabel: action,
      actionDetail: 'Housing item. Place inside an apartment, personal house, or Free Company estate.',
      actionType: 'furnish',
      isUnique: false,
      isUntradable: n.includes('untradable') || n.includes('marker'),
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

  // 4. GRAND COMPANY & SQUADRON CONSUMABLES
  if (
    n.includes('squadron') ||
    n.includes('gold saucer vip card') ||
    n.includes('company-issue') ||
    n.includes('priority mission')
  ) {
    let action = 'Use for 2-Hour Buff';
    if (n.includes('vip card')) action = 'Use: +15% MGP Boost';
    else if (n.includes('spiritbonding')) action = 'Use: +3 Spiritbond Rate';
    else if (n.includes('gear maintenance')) action = 'Use: -30% Gear Wear';
    else if (n.includes('rationing')) action = 'Use: +15m Meal Buff';
    else if (n.includes('survival')) action = 'Use: +20% Gathering EXP';
    else if (n.includes('engineering')) action = 'Use: +20% Crafting EXP';

    return {
      sourceOrigin: 'GC Squadron Priority Mission',
      sourceBadge: 'GC Squadron',
      sourceCategory: 'squadron',
      actionLabel: action,
      actionDetail: 'Consumable awarded from Grand Company Squadron priority missions. Grants a 2-hour enhancement.',
      actionType: 'use',
      isUnique: false,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Grand Company Squadron reward item (${name}). Use from inventory to activate a 2-hour buff.`,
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
      actionLabel: 'Exchange with Itinerant Moogle',
      actionDetail: 'Limited-time event currency. Barter with the Itinerant Moogle in Limsa, Gridania, or Ul\'dah for mounts, emotes, and gear.',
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

  // 7. DYES
  if (n.includes('dye') || n.includes('prism')) {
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

  // 8. RAID LOOT & RAID TOKENS (Arcadion, Pandæmonium, Eden, Omega, Alexander, Coins)
  if (
    n.includes('datalog') ||
    n.includes('holosleeve') ||
    n.includes('mythos') ||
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
    n.includes('gordian') ||
    n.includes('midan') ||
    n.includes('alexandrian') ||
    n.includes('puppet\'s coin') ||
    n.includes('copied coin') ||
    n.includes('breach coin') ||
    n.includes('aglaia coin') ||
    n.includes('euphrosyne coin') ||
    n.includes('thaleia coin')
  ) {
    let raidName = 'Raid Token';
    let exchangeLocation = 'Endgame Raid Vendor';
    if (n.includes('alphascape') || n.includes('sigmascape') || n.includes('deltascape')) {
      raidName = 'Omega Raid Token';
      exchangeLocation = 'Trade in Rhalgr\'s Reach';
    } else if (n.includes('asphodelos') || n.includes('abyssos') || n.includes('anabaseios')) {
      raidName = 'Pandæmonium Token';
      exchangeLocation = 'Trade in Radz-at-Han';
    } else if (n.includes('holosleeve')) {
      raidName = 'Arcadion Token';
      exchangeLocation = 'Trade in Solution Nine';
    } else if (n.includes('eden')) {
      raidName = 'Eden Raid Token';
      exchangeLocation = 'Trade in Eulmore';
    } else if (n.includes('coin')) {
      raidName = 'Alliance Raid Coin';
      exchangeLocation = 'Gear Upgrade Exchange';
    }

    return {
      sourceOrigin: raidName,
      sourceBadge: raidName,
      sourceCategory: 'raid',
      actionLabel: exchangeLocation,
      actionDetail: `High-end raid token. Can be bartered with the raid exchange vendor for weapons, armor, or upgrade materials.`,
      actionType: 'exchange',
      isUnique: false,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Encrypted combat datalog dropped from raid encounters. Can be exchanged for endgame gear.`,
      badgeClass: isDarkMode
        ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-500/40'
        : 'bg-cyan-50 text-cyan-800 border border-cyan-200',
      cardBorderClass: isDarkMode ? 'border-cyan-500/40 hover:border-cyan-400' : 'border-cyan-200 hover:border-cyan-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(6,182,212,0.12)]' : 'shadow-xs',
    };
  }

  // 9. TOMESTONE GEAR (Poetics, Aesthetics, Heliometry, Credendum, Lunar Envoy, Cryptlurker, Scaevan, Shire, Ironworks)
  const isTomestoneGear =
    n.includes('historia') ||
    n.includes('archeo kingdom') ||
    n.includes('neo kingdom') ||
    n.includes('quenching') ||
    n.includes('credendum') ||
    n.includes('lunar envoy') ||
    n.includes('moonward') ||
    n.includes('cryptlurker') ||
    n.includes('crystarium') ||
    n.includes('scaevan') ||
    n.includes('jikki') ||
    n.includes('ryumyaku') ||
    n.includes('lost allagan') ||
    n.includes('shire') ||
    n.includes('ironworks') ||
    n.includes('gerolt\'s masterwork') ||
    (itemLevel >= 700 && (n.includes('tabard') || n.includes('tulwar') || n.includes('mail') || n.includes('ring') || n.includes('coat')));

  if (isTomestoneGear) {
    let tomeSub = 'Tomestone Gear';
    if (n.includes('historia')) {
      tomeSub = 'Heliometry Gear (DT)';
    } else if (n.includes('neo kingdom') || n.includes('archeo kingdom') || n.includes('quenching') || itemLevel >= 700) {
      tomeSub = 'Aesthetics Gear (DT)';
    } else if (n.includes('credendum') || n.includes('lunar envoy') || n.includes('moonward')) {
      tomeSub = 'Tomestone Gear (EW)';
    } else if (n.includes('cryptlurker') || n.includes('crystarium')) {
      tomeSub = 'Poetics Gear (ShB)';
    } else if (n.includes('scaevan') || n.includes('jikki') || n.includes('ryumyaku')) {
      tomeSub = 'Poetics Gear (SB)';
    } else if (n.includes('shire')) {
      tomeSub = 'Poetics Gear (HW)';
    } else if (n.includes('ironworks')) {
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
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Level ${equipLevel || 100} Tomestone equipment (iLv ${itemLevel}). Turn in for Grand Company Seals or deposit into Glamour Dresser.`,
      badgeClass: isDarkMode
        ? 'bg-blue-950/70 text-blue-300 border border-blue-500/40'
        : 'bg-blue-50 text-blue-800 border border-blue-200',
      cardBorderClass: isDarkMode ? 'border-blue-500/40 hover:border-blue-400' : 'border-blue-200 hover:border-blue-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(59,130,246,0.12)]' : 'shadow-xs',
    };
  }

  // 10. DUNGEON LOOT GEAR
  const isDungeonGear =
    (cat.includes('gear') || cat.includes('arm') || cat.includes('armor') || equipLevel > 0) &&
    (n.includes('fae') ||
     n.includes('ktisis') ||
     n.includes('troian') ||
     n.includes('vanaspati') ||
     n.includes('manalis') ||
     n.includes('alzadaal') ||
     n.includes('darbar') ||
     n.includes('paglth\'an') ||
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
     n.includes('bogatyr'));

  if (isDungeonGear) {
    return {
      sourceOrigin: 'Dungeon Drop Gear',
      sourceBadge: 'Dungeon Drop',
      sourceCategory: 'dungeon',
      actionLabel: 'GC Turn-in / Glamour Dresser',
      actionDetail: 'Dungeon equipment drop. Can be turned in for Grand Company Seals, desynthesized, or placed in the Glamour Dresser.',
      actionType: 'equip',
      isUnique: true,
      isUntradable: true,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Equipment obtained from dungeon boss chests (iLv ${itemLevel}). Expert Delivery eligible.`,
      badgeClass: isDarkMode
        ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
        : 'bg-emerald-50 text-emerald-800 border border-emerald-200',
      cardBorderClass: isDarkMode ? 'border-emerald-500/40 hover:border-emerald-400' : 'border-emerald-200 hover:border-emerald-300',
      glowClass: isDarkMode ? 'shadow-[0_0_12px_rgba(16,185,129,0.12)]' : 'shadow-xs',
    };
  }

  // 11. CRAFTED GEAR (Mastercraft / High-end crafted armor & weapons)
  const isCraftedGear =
    (cat.includes('gear') || equipLevel > 0) &&
    (n.includes('classical') ||
     n.includes('rinascita') ||
     n.includes('diadochos') ||
     n.includes('exarchic') ||
     n.includes('neo-ishgardian') ||
     n.includes('facet') ||
     n.includes('rakshasa') ||
     n.includes('nightsteel') ||
     rawTradable === true);

  if (isCraftedGear && equipLevel > 0) {
    return {
      sourceOrigin: 'Crafted Equipment',
      sourceBadge: 'Crafted Gear',
      sourceCategory: 'crafting',
      actionLabel: 'Equip / Market Board / Desynth',
      actionDetail: 'High-durability crafted gear. Market tradable, wearable, or eligible for Glamour Dresser.',
      actionType: 'craft',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Crafted equipment (iLv ${itemLevel}). Can be equipped, melded with materia, or traded on the Market Board.`,
      badgeClass: isDarkMode
        ? 'bg-amber-950/60 text-amber-300 border border-amber-500/40'
        : 'bg-amber-50 text-amber-800 border border-amber-200',
      cardBorderClass: isDarkMode ? 'border-amber-500/30' : 'border-amber-200',
      glowClass: '',
    };
  }

  // 12. FISHING & SEAFOOD GATHERING
  if (
    cat.includes('seafood') ||
    n.includes('goby') ||
    n.includes('kelp') ||
    n.includes('salmon') ||
    n.includes('trout') ||
    n.includes('crab') ||
    n.includes('squid') ||
    n.includes('shrimp') ||
    n.includes('clam') ||
    n.includes('bass') ||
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

  // 13. CRAFTING MATERIALS & REAGENTS (Leathers, Lumbers, Ingots, Cloths, Ores, Drops)
  const isCraftingMat =
    cat.includes('material') ||
    cat.includes('craft') ||
    n.includes('leather') ||
    n.includes('lumber') ||
    n.includes('log') ||
    n.includes('ingot') ||
    n.includes('ore') ||
    n.includes('nugget') ||
    n.includes('cloth') ||
    n.includes('thread') ||
    n.includes('yarn') ||
    n.includes('silk') ||
    n.includes('velvet') ||
    n.includes('fleece') ||
    n.includes('skin') ||
    n.includes('hide') ||
    n.includes('bone') ||
    n.includes('horn') ||
    n.includes('scale') ||
    n.includes('sinew') ||
    n.includes('blood') ||
    n.includes('reagent') ||
    n.includes('oil') ||
    n.includes('glue') ||
    n.includes('resin') ||
    n.includes('sand') ||
    n.includes('stone') ||
    n.includes('gem') ||
    n.includes('gemstone') ||
    n.includes('crystal');

  if (isCraftingMat) {
    let jobBadge = 'Crafting Material';
    let jobAction = 'Crafting Recipe / Market';

    if (n.includes('leather') || n.includes('skin') || n.includes('hide')) {
      jobBadge = 'Leather Craft';
      jobAction = 'Leatherworker Recipe / Market';
    } else if (n.includes('lumber') || n.includes('log')) {
      jobBadge = 'Woodcraft';
      jobAction = 'Carpenter Recipe / Market';
    } else if (n.includes('ingot') || n.includes('ore') || n.includes('nugget') || n.includes('rivet')) {
      jobBadge = 'Smithing Craft';
      jobAction = 'Blacksmith / Armorer / Market';
    } else if (n.includes('cloth') || n.includes('silk') || n.includes('yarn') || n.includes('thread') || n.includes('velvet')) {
      jobBadge = 'Weaver Craft';
      jobAction = 'Weaver Recipe / Market';
    } else if (n.includes('gem') || n.includes('stone') || n.includes('sand')) {
      jobBadge = 'Goldsmith Craft';
      jobAction = 'Goldsmith Recipe / Market';
    } else if (n.includes('reagent') || n.includes('oil') || n.includes('glue') || n.includes('water') || n.includes('solvent')) {
      jobBadge = 'Alchemy Reagent';
      jobAction = 'Alchemist Recipe / Market';
    }

    return {
      sourceOrigin: `${jobBadge} Ingredient`,
      sourceBadge: jobBadge,
      sourceCategory: 'crafting',
      actionLabel: jobAction,
      actionDetail: 'Crafting component used in synthesis recipes or sold on the Market Board.',
      actionType: 'craft',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Refined crafting material (${name}). Key component in Disciple of the Hand crafting recipes.`,
      badgeClass: isDarkMode
        ? 'bg-[#181822] text-amber-300 border border-amber-900/50'
        : 'bg-amber-50 text-amber-800 border border-amber-200',
      cardBorderClass: isDarkMode ? 'border-amber-900/40' : 'border-slate-200',
      glowClass: '',
    };
  }

  // 14. MATERIA & CATALYSTS
  if (cat.includes('materia') || n.includes('materia')) {
    return {
      sourceOrigin: 'Spiritbonding / Extraction',
      sourceBadge: 'Materia',
      sourceCategory: 'materia',
      actionLabel: 'Meld to Gear / Advanced Melding',
      actionDetail: 'Stat enhancement crystal. Meld into gear sockets to boost combat or crafting attributes.',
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

  // 15. FOOD & TINCTURES
  if (cat.includes('food') || cat.includes('meal') || cat.includes('potion') || cat.includes('tincture')) {
    return {
      sourceOrigin: 'Culinarian / Alchemist Craft',
      sourceBadge: 'Consumable Buff',
      sourceCategory: 'food',
      actionLabel: 'Consume for Stat Buff',
      actionDetail: 'Consumable dish or tincture. Provides substantial primary/secondary stat enhancements for combat encounters.',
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

  // 16. CURRENCY & SCRIP
  if (cat.includes('currency') || cat.includes('scrip') || n.includes('scrip') || n.includes('poetics') || n.includes('voucher') || n.includes('nuts')) {
    return {
      sourceOrigin: 'In-Game Exchange Currency',
      sourceBadge: 'Currency & Scrip',
      sourceCategory: 'tomestone',
      actionLabel: 'Spend at Regional Vendors',
      actionDetail: 'Trade currency used to purchase endgame items, mastercraft books, or gear augmentation materials.',
      actionType: 'exchange',
      isUnique: false,
      isUntradable: true,
      isGlamourEligible: false,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || 'Standard trade currency for specialized merchant exchanges across Eorzea.',
      badgeClass: isDarkMode
        ? 'bg-amber-950/60 text-amber-300 border border-amber-500/30'
        : 'bg-amber-50 text-amber-800 border border-amber-200',
      cardBorderClass: isDarkMode ? 'border-amber-500/30' : 'border-amber-200',
      glowClass: '',
    };
  }

  // 17. GENERAL WEAPON OR GEAR FALLBACK
  if (cat.includes('gear') || equipLevel > 0) {
    return {
      sourceOrigin: 'Equipment & Glamour',
      sourceBadge: 'Equipment',
      sourceCategory: 'dungeon',
      actionLabel: 'Equip / Glamour / Expert Delivery',
      actionDetail: 'Equippable armor or weapon. Can be equipped, placed in Glamour Dresser, or traded to GC.',
      actionType: 'equip',
      isUnique: false,
      isUntradable: false,
      isGlamourEligible: true,
      isArmoireEligible: false,
      enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Wearable equipment (iLv ${itemLevel}). Suitable for combat, glamour, or Grand Company turn-in.`,
      badgeClass: isDarkMode
        ? 'bg-[#0B101B] text-slate-300 border border-slate-700'
        : 'bg-slate-100 text-slate-700 border border-slate-300',
      cardBorderClass: isDarkMode ? 'border-slate-800' : 'border-slate-200',
      glowClass: '',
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
    enhancedDescription: ITEM_CURATED_DESCRIPTIONS[n] || `Final Fantasy XIV item (${name}).`,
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
  explicitPatch?: string | number
): FFXIVClassification {
  const authenticCategory = getAuthenticCategory(name, categoryInput, itemLevel, equipLevel);
  const base = internalClassifyFFXIVItem(name, categoryInput, itemLevel, equipLevel, rawTradable, isHQ, isDarkMode);
  const relicInfo = identifyRelicWeapon(name);
  const expAndPatch = relicInfo
    ? { expansion: relicInfo.expansion, patchVersion: relicInfo.patchVersion }
    : getExpansionAndPatchForItem(name, itemLevel, equipLevel, explicitPatch);

  return {
    authenticCategory,
    expansion: expAndPatch.expansion,
    patchVersion: expAndPatch.patchVersion,
    relicInfo,
    ...base,
  };
}

/**
 * Enriches an FFXIVItem with authentic category, curated lore/description,
 * origin badge, action label, and FFXIV properties.
 */
export function enrichItemWithClassification(item: FFXIVItem, isDarkMode: boolean = true): FFXIVItem {
  const classification = classifyFFXIVItem(
    item.name,
    item.category,
    item.itemLevel,
    item.equipLevel,
    item.utility?.marketBoard?.isTradable,
    item.canBeHQ,
    isDarkMode,
    item.utility?.patchVersion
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
      isUnique: classification.isUnique,
      isUntradable: classification.isUntradable,
      isGlamourEligible: classification.isGlamourEligible,
      isArmoireEligible: classification.isArmoireEligible,
      verdictLabel: classification.actionLabel,
      verdictReason: `${classification.sourceOrigin} — ${classification.actionDetail}`,
      marketBoard: {
        ...item.utility?.marketBoard,
        isTradable: !classification.isUntradable,
        marketEstimateGil: classification.isUntradable ? 0 : (item.utility?.marketBoard?.marketEstimateGil || 0),
      },
    },
  };
}
