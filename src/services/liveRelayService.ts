import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { FFXIVItem, InventorySlot, StorageLocation, LodestoneCharacter } from '../types/ffxiv';
import { RelayPacket, RelayConnectionStatus, RelayLogEntry, LiveLootToast } from '../types/relay';
import { resolveItemSynchronous } from './ffxivApiService';

// Helper to resolve an item from database or create dynamic fallback
export function resolveItemFromDatabase(itemId: number, fallbackName?: string, isHQ: boolean = false): FFXIVItem {
  return resolveItemSynchronous(itemId, fallbackName, isHQ);
}

// Sample in-game realistic simulation presets
export const SIMULATION_PRESETS = [
  {
    id: 'dungeon_loot',
    name: '⚔️ Dungeon Boss Chest Looted',
    description: 'Simulates looting 1x Resilient Totem + 2x Ra\'Kaznar Ingot into Bag 1',
    packets: [
      {
        itemId: 43540,
        itemName: 'Resilient Totem',
        quantity: 1,
        location: 'inventory_1' as StorageLocation,
        isHQ: false,
      },
      {
        itemId: 44001,
        itemName: "Ra'Kaznar Ingot",
        quantity: 2,
        location: 'inventory_1' as StorageLocation,
        isHQ: true,
      },
    ],
  },
  {
    id: 'gather_nodes',
    name: '🌿 Gathering Run in Tural',
    description: 'Simulates gathering +15x Mythrite Sand into Bag 2',
    packets: [
      {
        itemId: 12534,
        itemName: 'Mythrite Sand',
        quantity: 15,
        location: 'inventory_2' as StorageLocation,
        isHQ: false,
      },
    ],
  },
  {
    id: 'potions_crafted',
    name: '🧪 Crafting & Buff Usage',
    description: 'Simulates using 1x Pure Water, crafting +3x Grade 8 Tinctures of Strength (HQ)',
    consume: {
      itemId: 44848,
      itemName: 'Condensed Solution',
      quantity: 1,
      location: 'inventory_1' as StorageLocation,
    },
    loot: {
      itemId: 39727,
      itemName: 'Grade 8 Tincture of Strength',
      quantity: 3,
      location: 'inventory_1' as StorageLocation,
      isHQ: true,
    },
  },
  {
    id: 'retainer_deposit',
    name: '🎒 Retainer Storage Transfer',
    description: 'Transfers 99x Iron Ore from Bag 1 to Retainer 1',
    move: {
      itemId: 5111,
      itemName: 'Iron Ore',
      quantity: 99,
      sourceLocation: 'inventory_1' as StorageLocation,
      targetLocation: 'retainer_1' as StorageLocation,
    },
  },
  {
    id: 'saddlebag_store',
    name: '🐥 Chocobo Saddlebag Transfer',
    description: 'Transfers 20x Thavnairian Scalepowder into Chocobo Saddlebag (Container 2000)',
    move: {
      itemId: 38622,
      itemName: 'Thavnairian Scalepowder',
      quantity: 3,
      sourceLocation: 'inventory_1' as StorageLocation,
      targetLocation: 'saddlebag' as StorageLocation,
    },
  },
  {
    id: 'full_multibag_sync',
    name: '📦 Multi-Bag & Saddlebag Full Sync',
    description: 'Simulates complete in-game sync across Bag 1-4 and Chocobo Saddlebag',
    packets: [
      { itemId: 43540, itemName: 'Resilient Totem', quantity: 99, location: 'inventory_1' as StorageLocation, isHQ: false },
      { itemId: 44001, itemName: "Ra'Kaznar Ingot", quantity: 12, location: 'inventory_1' as StorageLocation, isHQ: true },
      { itemId: 39727, itemName: 'Grade 8 Tincture of Strength', quantity: 60, location: 'inventory_1' as StorageLocation, isHQ: true },
      { itemId: 38940, itemName: 'Complementary Chondrite', quantity: 15, location: 'inventory_2' as StorageLocation, isHQ: false },
      { itemId: 33924, itemName: "Gatherer's Grasp Materia IX", quantity: 20, location: 'inventory_2' as StorageLocation, isHQ: false },
      { itemId: 33925, itemName: "Craftsman's Competence Materia IX", quantity: 16, location: 'inventory_3' as StorageLocation, isHQ: false },
      { itemId: 15340, itemName: 'Yafaemi Belt of Aiming', quantity: 1, location: 'inventory_4' as StorageLocation, isHQ: false },
      { itemId: 15358, itemName: 'Yafaemi Belt of Casting', quantity: 1, location: 'inventory_4' as StorageLocation, isHQ: false },
      { itemId: 33916, itemName: 'Grade 8 Dark Matter', quantity: 99, location: 'saddlebag' as StorageLocation, isHQ: false },
      { itemId: 12669, itemName: 'Hi-Cordial', quantity: 50, location: 'saddlebag' as StorageLocation, isHQ: false },
      { itemId: 33938, itemName: "Craftsman's Competence Materia X", quantity: 24, location: 'saddlebag' as StorageLocation, isHQ: false },
    ],
  },
  {
    id: 'manderville_relic_turnin',
    name: '✨ Relic Step Item Delivery',
    description: 'Delivers 3x Thavnairian Scalepowder for Manderville Relic upgrade',
    consume: {
      itemId: 38622,
      itemName: 'Thavnairian Scalepowder',
      quantity: 3,
      location: 'inventory_1' as StorageLocation,
    },
  },
  {
    id: 'glamour_armoire_sync',
    name: '✨ Glamour Dresser & Armoire In-Game Sync',
    description: 'Automatically detects equipment stored in inn room Glamour Dresser and Armoire',
    packets: [
      { itemId: 25413, itemName: 'Fae Longbow', quantity: 1, location: 'glamour_dresser' as StorageLocation, isHQ: false },
      { itemId: 30141, itemName: 'Neo-Ishgardian Top of Fending', quantity: 1, location: 'glamour_dresser' as StorageLocation, isHQ: true },
      { itemId: 2656, itemName: 'Gallant Coronet', quantity: 1, location: 'armoire' as StorageLocation, isHQ: false },
      { itemId: 2657, itemName: 'Gallant Surcoat', quantity: 1, location: 'armoire' as StorageLocation, isHQ: false },
    ],
  },
];
