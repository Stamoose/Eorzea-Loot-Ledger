import { InventorySlot, ItemRarity } from '../types/ffxiv';

function createSampleGlamourItem(
  slotId: string,
  id: number,
  name: string,
  icon: string,
  location: 'glamour_dresser' | 'armoire',
  rarity: ItemRarity = 'uncommon',
  itemLevel = 1,
  equipLevel = 1,
  isHQ = false,
  marketGil = 50000,
  expansion: 'Dawntrail' | 'Endwalker' | 'Shadowbringers' | 'Stormblood' | 'Heavensward' | 'A Realm Reborn' = 'Shadowbringers'
): InventorySlot {
  return {
    id: slotId,
    itemId: id,
    item: {
      id,
      name,
      icon,
      itemLevel,
      equipLevel,
      rarity,
      category: 'Gear & Glamour',
      description: `Iconic glamorous attire piece: ${name}`,
      stackSize: 1,
      canBeHQ: true,
      utility: {
        quests: [],
        crafting: [],
        tradeIns: [],
        verdict: 'glamour_priority',
        verdictLabel: location === 'armoire' ? 'Stored in Armoire' : 'Stored in Glamour Dresser',
        verdictReason: 'Aesthetic cosmetic equipment',
        marketBoard: {
          isTradable: marketGil > 0,
          vendorSellPrice: 0,
          marketEstimateGil: 0,
          isLiveUniversalis: false,
        },
        expansion,
        isGlamourEligible: true,
        isArmoireEligible: location === 'armoire',
      },
    },
    quantity: 1,
    location,
    isHQ,
    purposeNote: location === 'armoire' ? 'Armoire Stored' : 'Glamour Dresser Stored',
    lastUpdated: new Date().toISOString(),
  };
}

export const SAMPLE_GLAMOUR_ITEMS: InventorySlot[] = [
  createSampleGlamourItem('sample-glam-1', 28441, 'No.2 Type B Boots', 'https://xivapi.com/i/038000/038318.png', 'glamour_dresser', 'rare', 1, 1, false, 85000, 'Shadowbringers'),
  createSampleGlamourItem('sample-glam-2', 31100, 'Casual Jacket', 'https://xivapi.com/i/031000/031548.png', 'glamour_dresser', 'uncommon', 1, 1, false, 320000, 'Shadowbringers'),
  createSampleGlamourItem('sample-glam-3', 25413, 'Fae Longbow', 'https://xivapi.com/i/030000/030835.png', 'glamour_dresser', 'uncommon', 400, 73, false, 24000, 'Shadowbringers'),
  createSampleGlamourItem('sample-glam-4', 30141, 'Neo-Ishgardian Top of Fending', 'https://xivapi.com/i/031000/031608.png', 'glamour_dresser', 'uncommon', 480, 80, true, 48000, 'Shadowbringers'),
  createSampleGlamourItem('sample-glam-5', 30142, 'Neo-Ishgardian Bottoms of Fending', 'https://xivapi.com/i/031000/031610.png', 'glamour_dresser', 'uncommon', 480, 80, false, 42000, 'Shadowbringers'),
  createSampleGlamourItem('sample-glam-6', 14758, 'Songbird Jacket', 'https://xivapi.com/i/031000/031174.png', 'armoire', 'rare', 1, 1, false, 0, 'Heavensward'),
  createSampleGlamourItem('sample-glam-7', 14757, 'Songbird Hat', 'https://xivapi.com/i/031000/031173.png', 'armoire', 'rare', 1, 1, false, 0, 'Heavensward'),
  createSampleGlamourItem('sample-glam-8', 14760, 'Songbird Boots', 'https://xivapi.com/i/038000/038166.png', 'armoire', 'rare', 1, 1, false, 0, 'Heavensward'),
  createSampleGlamourItem('sample-glam-9', 15545, 'Red Feathered Flat Hat', 'https://xivapi.com/i/031000/031264.png', 'glamour_dresser', 'common', 1, 1, false, 18000, 'Heavensward'),
  createSampleGlamourItem('sample-glam-10', 10386, 'Claws of the Beast', 'https://xivapi.com/i/031000/031752.png', 'glamour_dresser', 'common', 1, 1, false, 0, 'A Realm Reborn'),
  createSampleGlamourItem('sample-glam-11', 9940, "The Emperor's New Ring", 'https://xivapi.com/i/039000/039148.png', 'glamour_dresser', 'common', 1, 1, false, 200, 'A Realm Reborn'),
  createSampleGlamourItem('sample-glam-12', 28477, 'Rebel Coat', 'https://xivapi.com/i/031000/031448.png', 'glamour_dresser', 'uncommon', 1, 1, true, 195000, 'Shadowbringers'),
];
