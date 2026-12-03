import { CharacterGearSet, GearItem, GearSlotKey, GearUpgradeOption, LodestoneCharacter } from '../types/ffxiv';
import { resolveItemSynchronous, getSmartIconFallback } from '../services/ffxivApiService';
import { resolveJobProfile } from '../utils/jobHelper';
import {
  LEVELING_GEAR_CATALOG,
  findLevelingGearEntryByName,
  LevelingCatalogSlot,
} from './levelingGearCatalog';

export const PRESET_GEAR_SETS: CharacterGearSet[] = [
  {
    id: 'anya-vance-pld',
    characterName: 'Anya Vance',
    job: 'Paladin',
    jobAbbr: 'PLD',
    role: 'tank',
    level: 100,
    server: 'Raiden',
    datacenter: 'Light',
    title: 'The Final Witness',
    avatarUrl: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fc0.jpg',
    characterArtworkUrl: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fl0.jpg',
    averageItemLevel: 718,
    statsHud: {
      hp: 1200,
      mp: 390,
      str: 310,
      vit: 325,
      crit: 150,
      directHit: 95,
      det: 140,
      tenacity: 100,
      skillSpeed: 120,
    },
    slots: {
      head: {
        id: 'radiants-helm-fending',
        name: "Radiant's Helm of Fending",
        slot: 'head',
        slotLabel: 'Head',
        itemLevel: 660,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/40381.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 660, Fending, Resil. +100',
        defense: 760,
        magicDefense: 760,
        stats: {
          vitality: 215,
          strength: 205,
          tenacity: 100,
          criticalHit: 142,
        },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
          { name: 'Heavens\' Eye Materia X', stat: 'Direct Hit Rate', value: 36, tier: 'Grade X' },
        ],
        sourceSummary: 'Radz-at-Han (Cihanti) for Allagan Tomestones of Astronomy',
        upgrades: [
          {
            targetItemName: "Augmented Radiant's Helm of Fending",
            targetItemLevel: 670,
            targetRarity: 'rare',
            tierCategory: 'Immediate Upgrade',
            statGains: [
              { statName: 'Strength', gain: 18 },
              { statName: 'Vitality', gain: 22 },
              { statName: 'Critical Hit', gain: 14 },
            ],
            whereToGet: {
              method: 'Item Augmentation Exchange',
              npcName: 'Khaldeen',
              location: 'Radz-at-Han (X:10.9, Y:10.4)',
              currencyCost: "1x Radiant's Helm + 1x Radiant Twine",
              notes: 'Radiant Twine is purchasable with Aglaia Coins or 4x Sacks of Nuts (Hunt Vendor).',
            },
          },
          {
            targetItemName: 'Archeo Kingdom Helm of Fending (HQ)',
            targetItemLevel: 710,
            targetRarity: 'rare',
            tierCategory: 'Master Crafted',
            statGains: [
              { statName: 'Strength', gain: 72 },
              { statName: 'Vitality', gain: 85 },
              { statName: 'Critical Hit', gain: 62 },
            ],
            whereToGet: {
              method: 'Crafted (Master Armorer XII) or Market Board',
              location: 'Tuliyollal / Market Board',
              recipeRequirements: 'Level 100 ARM (4-Star Recipe, 2x Heavy Tungsten Ingot)',
              marketCost: '~120,000 Gil',
            },
          },
          {
            targetItemName: 'Quetzalli Helm of Fending',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Strength', gain: 94 },
              { statName: 'Vitality', gain: 108 },
              { statName: 'Critical Hit', gain: 80 },
            ],
            whereToGet: {
              method: 'Tomestone Vendor',
              npcName: "Uah'shepya",
              location: 'Solution Nine - Nexus Arcade (X:8.6, Y:13.5)',
              currencyCost: '495 Allagan Tomestones of Heliometry',
              notes: 'Weekly capped currency (450/week from Expert Roulette & Savage).',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Helm of Fending (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Strength', gain: 125 },
              { statName: 'Vitality', gain: 140 },
              { statName: 'Critical Hit', gain: 110 },
            ],
            whereToGet: {
              method: 'Savage Raid Coffer / Book Exchange',
              dutyName: 'AAC Light-heavyweight M2S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '4x AAC Illustrated Book L2',
              notes: 'Best-in-Slot headgear for Patch 7.05 - 7.1x Tier.',
            },
          },
        ],
      },
      body: {
        id: 'radiants-mail-fending',
        name: "Radiant's Mail of Fending",
        slot: 'body',
        slotLabel: 'Body',
        itemLevel: 660,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/43958.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 660, STR +310, VIT +325',
        defense: 1240,
        magicDefense: 1240,
        stats: {
          strength: 310,
          vitality: 325,
          determination: 140,
          criticalHit: 150,
        },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
        ],
        sourceSummary: 'Radz-at-Han (Cihanti) for 825 Allagan Tomestones of Astronomy',
        upgrades: [
          {
            targetItemName: "Augmented Radiant's Mail of Fending",
            targetItemLevel: 670,
            targetRarity: 'rare',
            tierCategory: 'Immediate Upgrade',
            statGains: [
              { statName: 'Strength', gain: 28 },
              { statName: 'Vitality', gain: 34 },
              { statName: 'Critical Hit', gain: 22 },
            ],
            whereToGet: {
              method: 'Item Augmentation Exchange',
              npcName: 'Khaldeen',
              location: 'Radz-at-Han (X:10.9, Y:10.4)',
              currencyCost: "1x Radiant's Mail + 1x Radiant Twine",
              notes: 'Exchange with Aglaia Coin or Sacks of Nuts.',
            },
          },
          {
            targetItemName: 'Archeo Kingdom Mail of Fending (HQ)',
            targetItemLevel: 710,
            targetRarity: 'rare',
            tierCategory: 'Master Crafted',
            statGains: [
              { statName: 'Strength', gain: 110 },
              { statName: 'Vitality', gain: 128 },
              { statName: 'Critical Hit', gain: 95 },
            ],
            whereToGet: {
              method: 'Master Armorer XII Crafting or Market Board',
              location: 'Tuliyollal / Market Board',
              recipeRequirements: 'Level 100 ARM (3x Heavy Tungsten Ingot, 2x Thunderyards Silk)',
              marketCost: '~240,000 Gil',
            },
          },
          {
            targetItemName: 'Quetzalli Mail of Fending',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Strength', gain: 145 },
              { statName: 'Vitality', gain: 165 },
              { statName: 'Determination', gain: 115 },
            ],
            whereToGet: {
              method: 'Tomestone Vendor',
              npcName: "Uah'shepya",
              location: 'Solution Nine (X:8.6, Y:13.5)',
              currencyCost: '825 Allagan Tomestones of Heliometry',
              notes: 'High vitality increase; essential for Savage tank busters.',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Mail of Fending (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Strength', gain: 195 },
              { statName: 'Vitality', gain: 220 },
              { statName: 'Critical Hit', gain: 165 },
            ],
            whereToGet: {
              method: 'Savage Raid Chest Coffer / Book Exchange',
              dutyName: 'AAC Light-heavyweight M4S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '8x AAC Illustrated Book L4',
              notes: 'Drop from Final Phase M4S (Wicked Thunder).',
            },
          },
        ],
      },
      hands: {
        id: 'radiants-gauntlets-fending',
        name: "Radiant's Gauntlets of Fending",
        slot: 'hands',
        slotLabel: 'Hands',
        itemLevel: 660,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/48851.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 660, Crit +150',
        defense: 760,
        magicDefense: 760,
        stats: {
          strength: 205,
          vitality: 215,
          criticalHit: 150,
          directHit: 95,
        },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
          { name: 'Savage Might Materia X', stat: 'Determination', value: 36, tier: 'Grade X' },
        ],
        sourceSummary: 'Radz-at-Han (Cihanti) for 495 Allagan Tomestones of Astronomy',
        upgrades: [
          {
            targetItemName: "Augmented Radiant's Gauntlets of Fending",
            targetItemLevel: 670,
            targetRarity: 'rare',
            tierCategory: 'Immediate Upgrade',
            statGains: [
              { statName: 'Strength', gain: 18 },
              { statName: 'Vitality', gain: 22 },
              { statName: 'Critical Hit', gain: 15 },
            ],
            whereToGet: {
              method: 'Item Augmentation Exchange',
              npcName: 'Khaldeen',
              location: 'Radz-at-Han (X:10.9, Y:10.4)',
              currencyCost: "1x Radiant's Gauntlets + 1x Radiant Twine",
            },
          },
          {
            targetItemName: 'Archeo Kingdom Gauntlets of Fending (HQ)',
            targetItemLevel: 710,
            targetRarity: 'rare',
            tierCategory: 'Master Crafted',
            statGains: [
              { statName: 'Strength', gain: 72 },
              { statName: 'Vitality', gain: 85 },
              { statName: 'Direct Hit Rate', gain: 58 },
            ],
            whereToGet: {
              method: 'Crafted (Master Armorer XII) or Market Board',
              location: 'Market Board / Crafter Commission',
              marketCost: '~110,000 Gil',
            },
          },
          {
            targetItemName: 'Quetzalli Gauntlets of Fending',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Strength', gain: 94 },
              { statName: 'Vitality', gain: 108 },
              { statName: 'Critical Hit', gain: 76 },
            ],
            whereToGet: {
              method: 'Tomestone Exchange Vendor',
              npcName: "Uah'shepya",
              location: 'Solution Nine (X:8.6, Y:13.5)',
              currencyCost: '495 Allagan Tomestones of Heliometry',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Gauntlets of Fending (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Strength', gain: 125 },
              { statName: 'Vitality', gain: 140 },
              { statName: 'Critical Hit', gain: 105 },
            ],
            whereToGet: {
              method: 'Savage Raid Coffer / Book Exchange',
              dutyName: 'AAC Light-heavyweight M2S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '4x AAC Illustrated Book L2',
            },
          },
        ],
      },
      legs: {
        id: 'radiants-greaves-fending',
        name: "Radiant's Greaves of Fending",
        slot: 'legs',
        slotLabel: 'Legs',
        itemLevel: 660,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/46079.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 660, Det +140',
        defense: 1240,
        magicDefense: 1240,
        stats: {
          strength: 310,
          vitality: 325,
          determination: 140,
          tenacity: 100,
        },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
        ],
        sourceSummary: 'Radz-at-Han (Cihanti) for 825 Allagan Tomestones of Astronomy',
        upgrades: [
          {
            targetItemName: "Augmented Radiant's Greaves of Fending",
            targetItemLevel: 670,
            targetRarity: 'rare',
            tierCategory: 'Immediate Upgrade',
            statGains: [
              { statName: 'Strength', gain: 28 },
              { statName: 'Vitality', gain: 34 },
              { statName: 'Determination', gain: 20 },
            ],
            whereToGet: {
              method: 'Item Augmentation Exchange',
              npcName: 'Khaldeen',
              location: 'Radz-at-Han (X:10.9, Y:10.4)',
              currencyCost: "1x Radiant's Greaves + 1x Radiant Twine",
            },
          },
          {
            targetItemName: 'Archeo Kingdom Breeches of Fending (HQ)',
            targetItemLevel: 710,
            targetRarity: 'rare',
            tierCategory: 'Master Crafted',
            statGains: [
              { statName: 'Strength', gain: 110 },
              { statName: 'Vitality', gain: 128 },
              { statName: 'Critical Hit', gain: 92 },
            ],
            whereToGet: {
              method: 'Master Leatherworker XII Crafting or Market Board',
              location: 'Market Board',
              marketCost: '~230,000 Gil',
            },
          },
          {
            targetItemName: 'Quetzalli Breeches of Fending',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Strength', gain: 145 },
              { statName: 'Vitality', gain: 165 },
              { statName: 'Direct Hit Rate', gain: 112 },
            ],
            whereToGet: {
              method: 'Tomestone Exchange Vendor',
              npcName: "Uah'shepya",
              location: 'Solution Nine (X:8.6, Y:13.5)',
              currencyCost: '825 Allagan Tomestones of Heliometry',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Breeches of Fending (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Strength', gain: 195 },
              { statName: 'Vitality', gain: 220 },
              { statName: 'Critical Hit', gain: 160 },
            ],
            whereToGet: {
              method: 'Savage Raid Coffer / Book Exchange',
              dutyName: 'AAC Light-heavyweight M3S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '8x AAC Illustrated Book L3',
            },
          },
        ],
      },
      feet: {
        id: 'radiants-sabatons-fending',
        name: "Radiant's Sabatons of Fending",
        slot: 'feet',
        slotLabel: 'Feet',
        itemLevel: 660,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/49411.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 660, SkSpd +120',
        defense: 760,
        magicDefense: 760,
        stats: {
          strength: 205,
          vitality: 215,
          skillSpeed: 120,
          criticalHit: 140,
        },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
          { name: 'Quickarm Materia X', stat: 'Skill Speed', value: 36, tier: 'Grade X' },
        ],
        sourceSummary: 'Radz-at-Han (Cihanti) for 495 Allagan Tomestones of Astronomy',
        upgrades: [
          {
            targetItemName: "Augmented Radiant's Sabatons of Fending",
            targetItemLevel: 670,
            targetRarity: 'rare',
            tierCategory: 'Immediate Upgrade',
            statGains: [
              { statName: 'Strength', gain: 18 },
              { statName: 'Vitality', gain: 22 },
              { statName: 'Critical Hit', gain: 14 },
            ],
            whereToGet: {
              method: 'Item Augmentation Exchange',
              npcName: 'Khaldeen',
              location: 'Radz-at-Han (X:10.9, Y:10.4)',
              currencyCost: "1x Radiant's Sabatons + 1x Radiant Twine",
            },
          },
          {
            targetItemName: 'Archeo Kingdom Sabatons of Fending (HQ)',
            targetItemLevel: 710,
            targetRarity: 'rare',
            tierCategory: 'Master Crafted',
            statGains: [
              { statName: 'Strength', gain: 72 },
              { statName: 'Vitality', gain: 85 },
              { statName: 'Critical Hit', gain: 60 },
            ],
            whereToGet: {
              method: 'Crafted (Master Armorer XII) or Market Board',
              location: 'Market Board',
              marketCost: '~115,000 Gil',
            },
          },
          {
            targetItemName: 'Quetzalli Sabatons of Fending',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Strength', gain: 94 },
              { statName: 'Vitality', gain: 108 },
              { statName: 'Determination', gain: 78 },
            ],
            whereToGet: {
              method: 'Tomestone Vendor',
              npcName: "Uah'shepya",
              location: 'Solution Nine (X:8.6, Y:13.5)',
              currencyCost: '495 Allagan Tomestones of Heliometry',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Sabatons of Fending (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Strength', gain: 125 },
              { statName: 'Vitality', gain: 140 },
              { statName: 'Critical Hit', gain: 105 },
            ],
            whereToGet: {
              method: 'Savage Raid Coffer / Book Exchange',
              dutyName: 'AAC Light-heavyweight M2S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '4x AAC Illustrated Book L2',
            },
          },
        ],
      },
      main_hand: {
        id: 'radiants-sword',
        name: "Radiant's Sword",
        slot: 'main_hand',
        slotLabel: 'Main Hand',
        itemLevel: 665,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/33989.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 665, DMG 145, STR +180',
        damage: 145,
        stats: {
          strength: 180,
          vitality: 190,
          criticalHit: 135,
          directHit: 92,
        },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
          { name: 'Heavens\' Eye Materia X', stat: 'Direct Hit Rate', value: 36, tier: 'Grade X' },
        ],
        sourceSummary: 'Radz-at-Han (Cihanti) for 500 Tomestones + 4x Discal Tomestones',
        upgrades: [
          {
            targetItemName: "Augmented Radiant's Sword",
            targetItemLevel: 675,
            targetRarity: 'rare',
            tierCategory: 'Immediate Upgrade',
            statGains: [
              { statName: 'Physical Damage', gain: 4 },
              { statName: 'Strength', gain: 22 },
              { statName: 'Vitality', gain: 26 },
            ],
            whereToGet: {
              method: 'Weapon Augmentation Exchange',
              npcName: 'Khaldeen',
              location: 'Radz-at-Han (X:10.9, Y:10.4)',
              currencyCost: "1x Radiant's Sword + 1x Radiant Coating",
            },
          },
          {
            targetItemName: 'Archeo Kingdom Broadsword (HQ)',
            targetItemLevel: 710,
            targetRarity: 'rare',
            tierCategory: 'Master Crafted',
            statGains: [
              { statName: 'Physical Damage', gain: 18 },
              { statName: 'Strength', gain: 75 },
              { statName: 'Critical Hit', gain: 65 },
            ],
            whereToGet: {
              method: 'Crafted (Master Blacksmith XII) or Market Board',
              location: 'Market Board',
              recipeRequirements: 'Level 100 BSM (2x Heavy Tungsten Ingot, 1x Claro Walnut Lumber)',
              marketCost: '~180,000 Gil',
            },
          },
          {
            targetItemName: 'Quetzalli Broadsword',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Physical Damage', gain: 25 },
              { statName: 'Strength', gain: 98 },
              { statName: 'Vitality', gain: 110 },
            ],
            whereToGet: {
              method: 'Tomestone Weapon Exchange',
              npcName: "Uah'shepya",
              location: 'Solution Nine (X:8.6, Y:13.5)',
              currencyCost: '500 Heliometry + 7x Light-heavyweight Holosang',
              notes: 'Requires weekly Holosangs from AAC M4 Normal raid.',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Bastard Sword (BiS)',
            targetItemLevel: 735,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Physical Damage', gain: 38 },
              { statName: 'Strength', gain: 145 },
              { statName: 'Critical Hit', gain: 120 },
            ],
            whereToGet: {
              method: 'Savage Weapon Coffer / Book Exchange',
              dutyName: 'AAC Light-heavyweight M4S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '8x AAC Illustrated Book L4',
              notes: 'Ultimate Tier Paladin Weapon with highest base weapon damage.',
            },
          },
        ],
      },
      off_hand: {
        id: 'radiants-shield',
        name: "Radiant's Shield",
        slot: 'off_hand',
        slotLabel: 'Off Hand (Shield)',
        itemLevel: 665,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/30228.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 665, BLOCK 1011, VIT +190',
        blockStrength: 1011,
        stats: {
          vitality: 190,
          strength: 180,
          criticalHit: 135,
          tenacity: 90,
        },
        materiaSlots: 0,
        meldedMateria: [],
        sourceSummary: 'Radz-at-Han (Cihanti) for 150 Tomestones of Astronomy',
        upgrades: [
          {
            targetItemName: "Augmented Radiant's Shield",
            targetItemLevel: 675,
            targetRarity: 'rare',
            tierCategory: 'Immediate Upgrade',
            statGains: [
              { statName: 'Block Strength', gain: 45 },
              { statName: 'Strength', gain: 12 },
              { statName: 'Vitality', gain: 15 },
            ],
            whereToGet: {
              method: 'Item Augmentation Exchange',
              npcName: 'Khaldeen',
              location: 'Radz-at-Han (X:10.9, Y:10.4)',
              currencyCost: "1x Radiant's Shield + 1x Radiant Coating",
            },
          },
          {
            targetItemName: 'Archeo Kingdom Kite Shield (HQ)',
            targetItemLevel: 710,
            targetRarity: 'rare',
            tierCategory: 'Master Crafted',
            statGains: [
              { statName: 'Block Strength', gain: 185 },
              { statName: 'Strength', gain: 38 },
              { statName: 'Vitality', gain: 45 },
            ],
            whereToGet: {
              method: 'Crafted (Master Armorer XII) or Market Board',
              location: 'Market Board',
              marketCost: '~65,000 Gil',
            },
          },
          {
            targetItemName: 'Quetzalli Scutum',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Block Strength', gain: 240 },
              { statName: 'Strength', gain: 52 },
              { statName: 'Critical Hit', gain: 42 },
            ],
            whereToGet: {
              method: 'Tomestone Vendor',
              npcName: "Uah'shepya",
              location: 'Solution Nine (X:8.6, Y:13.5)',
              currencyCost: '150 Allagan Tomestones of Heliometry',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Shield (BiS)',
            targetItemLevel: 735,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Block Strength', gain: 320 },
              { statName: 'Strength', gain: 72 },
              { statName: 'Critical Hit', gain: 58 },
            ],
            whereToGet: {
              method: 'Savage Shield Coffer',
              dutyName: 'AAC Light-heavyweight M4S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L4',
            },
          },
        ],
      },
      neck: {
        id: 'radiants-choker-fending',
        name: "Radiant's Choker of Fending",
        slot: 'neck',
        slotLabel: 'Necklace',
        itemLevel: 660,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/55056.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 660, Crit +108, Det +75',
        stats: {
          strength: 155,
          vitality: 165,
          criticalHit: 108,
          determination: 75,
        },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
        ],
        sourceSummary: 'Radz-at-Han (Cihanti) for 375 Tomestones of Astronomy',
        upgrades: [
          {
            targetItemName: "Augmented Radiant's Choker of Fending",
            targetItemLevel: 670,
            targetRarity: 'rare',
            tierCategory: 'Immediate Upgrade',
            statGains: [
              { statName: 'Strength', gain: 14 },
              { statName: 'Vitality', gain: 17 },
              { statName: 'Critical Hit', gain: 12 },
            ],
            whereToGet: {
              method: 'Item Augmentation Exchange',
              npcName: 'Khaldeen',
              location: 'Radz-at-Han (X:10.9, Y:10.4)',
              currencyCost: "1x Radiant's Choker + 1x Radiant Coating",
            },
          },
          {
            targetItemName: 'Archeo Kingdom Choker of Fending (HQ)',
            targetItemLevel: 710,
            targetRarity: 'rare',
            tierCategory: 'Master Crafted',
            statGains: [
              { statName: 'Strength', gain: 55 },
              { statName: 'Vitality', gain: 64 },
              { statName: 'Critical Hit', gain: 45 },
            ],
            whereToGet: {
              method: 'Master Goldsmith XII or Market Board',
              location: 'Market Board',
              marketCost: '~90,000 Gil',
            },
          },
          {
            targetItemName: 'Quetzalli Choker of Fending',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Strength', gain: 72 },
              { statName: 'Vitality', gain: 82 },
              { statName: 'Critical Hit', gain: 58 },
            ],
            whereToGet: {
              method: 'Tomestone Vendor',
              npcName: "Uah'shepya",
              location: 'Solution Nine (X:8.6, Y:13.5)',
              currencyCost: '375 Allagan Tomestones of Heliometry',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Choker of Fending (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Strength', gain: 95 },
              { statName: 'Vitality', gain: 108 },
              { statName: 'Critical Hit', gain: 80 },
            ],
            whereToGet: {
              method: 'Savage Raid Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      ears: {
        id: 'radiants-earrings-fending',
        name: "Radiant's Earrings of Fending",
        slot: 'ears',
        slotLabel: 'Earrings',
        itemLevel: 660,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/55493.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 660, Det +108, Tenacity +75',
        stats: {
          strength: 155,
          vitality: 165,
          determination: 108,
          tenacity: 75,
        },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
          { name: 'Heavens\' Eye Materia X', stat: 'Direct Hit Rate', value: 36, tier: 'Grade X' },
        ],
        sourceSummary: 'Radz-at-Han (Cihanti) for 375 Tomestones of Astronomy',
        upgrades: [
          {
            targetItemName: "Augmented Radiant's Earrings of Fending",
            targetItemLevel: 670,
            targetRarity: 'rare',
            tierCategory: 'Immediate Upgrade',
            statGains: [
              { statName: 'Strength', gain: 14 },
              { statName: 'Vitality', gain: 17 },
              { statName: 'Determination', gain: 12 },
            ],
            whereToGet: {
              method: 'Item Augmentation Exchange',
              npcName: 'Khaldeen',
              location: 'Radz-at-Han (X:10.9, Y:10.4)',
              currencyCost: "1x Radiant's Earrings + 1x Radiant Coating",
            },
          },
          {
            targetItemName: 'Archeo Kingdom Earrings of Fending (HQ)',
            targetItemLevel: 710,
            targetRarity: 'rare',
            tierCategory: 'Master Crafted',
            statGains: [
              { statName: 'Strength', gain: 55 },
              { statName: 'Vitality', gain: 64 },
              { statName: 'Critical Hit', gain: 48 },
            ],
            whereToGet: {
              method: 'Master Goldsmith XII or Market Board',
              location: 'Market Board',
              marketCost: '~95,000 Gil',
            },
          },
          {
            targetItemName: 'Quetzalli Earrings of Fending',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Strength', gain: 72 },
              { statName: 'Vitality', gain: 82 },
              { statName: 'Direct Hit Rate', gain: 56 },
            ],
            whereToGet: {
              method: 'Tomestone Vendor',
              npcName: "Uah'shepya",
              location: 'Solution Nine (X:8.6, Y:13.5)',
              currencyCost: '375 Allagan Tomestones of Heliometry',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Earrings of Fending (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Strength', gain: 95 },
              { statName: 'Vitality', gain: 108 },
              { statName: 'Critical Hit', gain: 80 },
            ],
            whereToGet: {
              method: 'Savage Raid Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      wrists: {
        id: 'radiants-bracelet-fending',
        name: "Radiant's Bracelet of Fending",
        slot: 'wrists',
        slotLabel: 'Bracelets',
        itemLevel: 660,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/55858.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 660, Crit +108, SkSpd +75',
        stats: {
          strength: 155,
          vitality: 165,
          criticalHit: 108,
          skillSpeed: 75,
        },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
          { name: 'Savage Might Materia X', stat: 'Determination', value: 36, tier: 'Grade X' },
        ],
        sourceSummary: 'Radz-at-Han (Cihanti) for 375 Tomestones of Astronomy',
        upgrades: [
          {
            targetItemName: 'Archeo Kingdom Wristband of Fending (HQ)',
            targetItemLevel: 710,
            targetRarity: 'rare',
            tierCategory: 'Master Crafted',
            statGains: [
              { statName: 'Strength', gain: 55 },
              { statName: 'Vitality', gain: 64 },
              { statName: 'Critical Hit', gain: 45 },
            ],
            whereToGet: {
              method: 'Master Goldsmith XII / Market Board',
              location: 'Market Board',
              marketCost: '~90,000 Gil',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Wristband of Fending (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Strength', gain: 95 },
              { statName: 'Vitality', gain: 108 },
              { statName: 'Critical Hit', gain: 80 },
            ],
            whereToGet: {
              method: 'Savage Raid Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      left_ring: {
        id: 'radiants-ring-fending-l',
        name: "Radiant's Ring of Fending",
        slot: 'left_ring',
        slotLabel: 'Left Ring',
        itemLevel: 660,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/54709.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 660, Crit +108, Det +75',
        stats: {
          strength: 155,
          vitality: 165,
          criticalHit: 108,
          determination: 75,
        },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
          { name: 'Heavens\' Eye Materia X', stat: 'Direct Hit Rate', value: 36, tier: 'Grade X' },
        ],
        sourceSummary: 'Radz-at-Han (Cihanti) for 375 Tomestones of Astronomy',
        upgrades: [
          {
            targetItemName: 'Archeo Kingdom Ring of Fending (HQ)',
            targetItemLevel: 710,
            targetRarity: 'rare',
            tierCategory: 'Master Crafted',
            statGains: [
              { statName: 'Strength', gain: 55 },
              { statName: 'Vitality', gain: 64 },
              { statName: 'Critical Hit', gain: 45 },
            ],
            whereToGet: {
              method: 'Master Goldsmith XII / Market Board',
              location: 'Market Board',
              marketCost: '~85,000 Gil',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Ring of Fending (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Strength', gain: 95 },
              { statName: 'Vitality', gain: 108 },
              { statName: 'Critical Hit', gain: 80 },
            ],
            whereToGet: {
              method: 'Savage Raid Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      right_ring: {
        id: 'radiants-ring-fending-r',
        name: "Radiant's Ring of Slaying",
        slot: 'right_ring',
        slotLabel: 'Right Ring',
        itemLevel: 660,
        equipLevel: 90,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/54709.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 660, Crit +108, Direct Hit +75',
        stats: {
          strength: 155,
          vitality: 165,
          criticalHit: 108,
          directHit: 75,
        },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia X', stat: 'Critical Hit', value: 36, tier: 'Grade X' },
          { name: 'Savage Might Materia X', stat: 'Determination', value: 36, tier: 'Grade X' },
        ],
        sourceSummary: 'Radz-at-Han (Cihanti) for 375 Tomestones of Astronomy',
        upgrades: [
          {
            targetItemName: 'Quetzalli Ring of Fending',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Strength', gain: 72 },
              { statName: 'Vitality', gain: 82 },
              { statName: 'Direct Hit Rate', gain: 55 },
            ],
            whereToGet: {
              method: 'Tomestone Vendor',
              npcName: "Uah'shepya",
              location: 'Solution Nine (X:8.6, Y:13.5)',
              currencyCost: '375 Allagan Tomestones of Heliometry',
            },
          },
        ],
      },
    },
  },
  {
    id: 'template-viper',
    characterName: '',
    job: 'Viper',
    jobAbbr: 'VPR',
    role: 'melee',
    level: 100,
    server: '',
    datacenter: '',
    title: '',
    avatarUrl: '',
    characterArtworkUrl: '',
    averageItemLevel: 775,
    statsHud: {
      hp: 171450,
      mp: 10000,
      str: 390,
      vit: 6040,
      dex: 5785,
      crit: 3280,
      directHit: 2360,
      det: 2490,
      skillSpeed: 648,
    },
    slots: {
      head: {
        id: 'archeo-head-scouting',
        name: 'Archeo Kingdom Circlet of Scouting (HQ)',
        slot: 'head',
        slotLabel: 'Head',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/56764.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, DEX +265, Crit +195',
        stats: { dexterity: 265, vitality: 280, criticalHit: 195, directHit: 135 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Heavens\' Eye Materia XII', stat: 'Direct Hit Rate', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Leatherworker XII Crafting / Market Board',
        upgrades: [
          {
            targetItemName: 'Quetzalli Circlet of Scouting',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Dexterity', gain: 22 },
              { statName: 'Vitality', gain: 28 },
              { statName: 'Critical Hit', gain: 25 },
            ],
            whereToGet: {
              method: 'Tomestone Vendor',
              npcName: "Uah'shepya",
              location: 'Solution Nine (X:8.6, Y:13.5)',
              currencyCost: '495 Allagan Tomestones of Heliometry',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Headband of Scouting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Dexterity', gain: 48 },
              { statName: 'Vitality', gain: 58 },
              { statName: 'Critical Hit', gain: 45 },
            ],
            whereToGet: {
              method: 'Savage Raid Head Coffer',
              dutyName: 'AAC Light-heavyweight M2S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '4x AAC Illustrated Book L2',
            },
          },
        ],
      },
      body: {
        id: 'archeo-body-scouting',
        name: 'Archeo Kingdom Gambison of Scouting (HQ)',
        slot: 'body',
        slotLabel: 'Body',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/57149.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, DEX +420, Crit +310',
        stats: { dexterity: 420, vitality: 440, criticalHit: 310, determination: 215 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Weaver XII Crafting / Market Board',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Gambison of Scouting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Dexterity', gain: 75 },
              { statName: 'Vitality', gain: 90 },
              { statName: 'Critical Hit', gain: 70 },
            ],
            whereToGet: {
              method: 'Savage Chest Coffer / Book Exchange',
              dutyName: 'AAC Light-heavyweight M4S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '8x AAC Illustrated Book L4',
            },
          },
        ],
      },
      hands: {
        id: 'quetzalli-gloves-scouting',
        name: 'Quetzalli Gloves of Scouting',
        slot: 'hands',
        slotLabel: 'Hands',
        itemLevel: 720,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/56272.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 720, DEX +287, Det +210',
        stats: { dexterity: 287, vitality: 308, determination: 210, criticalHit: 145 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Solution Nine (Uah\'shepya) for 495 Tomestones of Heliometry',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Gloves of Scouting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Dexterity', gain: 32 },
              { statName: 'Vitality', gain: 38 },
              { statName: 'Critical Hit', gain: 35 },
            ],
            whereToGet: {
              method: 'Savage Raid Hand Coffer',
              dutyName: 'AAC Light-heavyweight M2S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '4x AAC Illustrated Book L2',
            },
          },
        ],
      },
      legs: {
        id: 'archeo-legs-scouting',
        name: 'Archeo Kingdom Trousers of Scouting (HQ)',
        slot: 'legs',
        slotLabel: 'Legs',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/57636.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, DEX +420, Direct Hit +310',
        stats: { dexterity: 420, vitality: 440, directHit: 310, criticalHit: 215 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Leatherworker XII Crafting',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Trousers of Scouting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Dexterity', gain: 75 },
              { statName: 'Vitality', gain: 90 },
              { statName: 'Critical Hit', gain: 70 },
            ],
            whereToGet: {
              method: 'Savage Leg Coffer',
              dutyName: 'AAC Light-heavyweight M3S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '8x AAC Illustrated Book L3',
            },
          },
        ],
      },
      feet: {
        id: 'archeo-boots-scouting',
        name: 'Archeo Kingdom Boots of Scouting (HQ)',
        slot: 'feet',
        slotLabel: 'Feet',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/49769.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, DEX +265, Crit +195',
        stats: { dexterity: 265, vitality: 280, criticalHit: 195, skillSpeed: 135 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Heavens\' Eye Materia XII', stat: 'Direct Hit Rate', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Leatherworker XII Crafting',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Boots of Scouting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Dexterity', gain: 48 },
              { statName: 'Vitality', gain: 58 },
              { statName: 'Critical Hit', gain: 45 },
            ],
            whereToGet: {
              method: 'Savage Foot Coffer',
              dutyName: 'AAC Light-heavyweight M2S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '4x AAC Illustrated Book L2',
            },
          },
        ],
      },
      main_hand: {
        id: 'quetzalli-twinfangs',
        name: 'Quetzalli Twinfangs',
        slot: 'main_hand',
        slotLabel: 'Main Hand (Dual Blades)',
        itemLevel: 720,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/37042.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 720, DMG 174, DEX +335',
        damage: 174,
        stats: { dexterity: 335, vitality: 360, criticalHit: 245, directHit: 170 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Solution Nine (Uah\'shepya) for 500 Heliometry + 7x Holosangs',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Twinfangs (BiS)',
            targetItemLevel: 735,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Physical Damage', gain: 16 },
              { statName: 'Dexterity', gain: 65 },
              { statName: 'Critical Hit', gain: 55 },
            ],
            whereToGet: {
              method: 'Savage Weapon Coffer',
              dutyName: 'AAC Light-heavyweight M4S (Savage)',
              npcName: 'Hhihwi',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '8x AAC Illustrated Book L4',
            },
          },
        ],
      },
      off_hand: null,
      neck: {
        id: 'archeo-choker-aiming',
        name: 'Archeo Kingdom Choker of Aiming (HQ)',
        slot: 'neck',
        slotLabel: 'Necklace',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/55091.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, DEX +200, Crit +145',
        stats: { dexterity: 200, vitality: 210, criticalHit: 145, directHit: 100 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Goldsmith XII Crafting / Market Board',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Choker of Aiming (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Dexterity', gain: 38 },
              { statName: 'Vitality', gain: 45 },
              { statName: 'Critical Hit', gain: 32 },
            ],
            whereToGet: {
              method: 'Savage Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      ears: {
        id: 'archeo-earrings-aiming',
        name: 'Archeo Kingdom Earrings of Aiming (HQ)',
        slot: 'ears',
        slotLabel: 'Earrings',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/55539.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, DEX +200, Direct Hit +145',
        stats: { dexterity: 200, vitality: 210, directHit: 145, determination: 100 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Goldsmith XII Crafting',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Earrings of Aiming (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Dexterity', gain: 38 },
              { statName: 'Vitality', gain: 45 },
              { statName: 'Critical Hit', gain: 32 },
            ],
            whereToGet: {
              method: 'Savage Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      wrists: {
        id: 'quetzalli-bracelet-aiming',
        name: 'Quetzalli Bracelet of Aiming',
        slot: 'wrists',
        slotLabel: 'Bracelets',
        itemLevel: 720,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/55892.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 720, DEX +215, Crit +158',
        stats: { dexterity: 215, vitality: 230, criticalHit: 158, determination: 110 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Heavens\' Eye Materia XII', stat: 'Direct Hit Rate', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Solution Nine (Uah\'shepya) for 375 Heliometry',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Wristband of Aiming (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Dexterity', gain: 22 },
              { statName: 'Vitality', gain: 26 },
              { statName: 'Critical Hit', gain: 20 },
            ],
            whereToGet: {
              method: 'Savage Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      left_ring: {
        id: 'archeo-ring-aiming-l',
        name: 'Archeo Kingdom Ring of Aiming (HQ)',
        slot: 'left_ring',
        slotLabel: 'Left Ring',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/54741.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, DEX +200, Crit +145',
        stats: { dexterity: 200, vitality: 210, criticalHit: 145, directHit: 100 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Goldsmith XII Crafting',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Ring of Aiming (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Dexterity', gain: 38 },
              { statName: 'Vitality', gain: 45 },
              { statName: 'Critical Hit', gain: 32 },
            ],
            whereToGet: {
              method: 'Savage Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      right_ring: {
        id: 'quetzalli-ring-aiming-r',
        name: 'Quetzalli Ring of Aiming',
        slot: 'right_ring',
        slotLabel: 'Right Ring',
        itemLevel: 720,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/54743.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 720, DEX +215, Det +158',
        stats: { dexterity: 215, vitality: 230, determination: 158, directHit: 110 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Solution Nine (Uah\'shepya) for 375 Heliometry',
        upgrades: [
          {
            targetItemName: 'Augmented Quetzalli Ring of Aiming (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Dexterity', gain: 22 },
              { statName: 'Vitality', gain: 26 },
              { statName: 'Determination', gain: 20 },
            ],
            whereToGet: {
              method: 'Item Augment Vendor',
              npcName: 'Theodore',
              location: 'Solution Nine (X:8.6, Y:13.4)',
              currencyCost: '1x Quetzalli Ring + 1x Sentry Shine',
            },
          },
        ],
      },
    },
  },
  {
    id: 'krile-pictomancer',
    characterName: 'Krile Mayer Baldesion',
    job: 'Pictomancer',
    jobAbbr: 'PCT',
    role: 'magic_ranged',
    level: 100,
    server: 'Balmung',
    datacenter: 'Crystal',
    title: 'Pictomancer of the Dawn',
    avatarUrl: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fc0.jpg',
    characterArtworkUrl: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fl0.jpg',
    averageItemLevel: 775,
    statsHud: {
      hp: 156800,
      mp: 10000,
      str: 360,
      vit: 5890,
      int: 5740,
      crit: 3220,
      directHit: 2290,
      det: 2440,
      spellSpeed: 820,
    },
    slots: {
      head: {
        id: 'archeo-hat-casting',
        name: 'Archeo Kingdom Beret of Casting (HQ)',
        slot: 'head',
        slotLabel: 'Head',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/56760.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, INT +265, Crit +195',
        stats: { intelligence: 265, vitality: 280, criticalHit: 195, spellSpeed: 135 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Weaver XII Crafting / Market Board',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Headband of Casting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Intelligence', gain: 48 },
              { statName: 'Vitality', gain: 58 },
              { statName: 'Critical Hit', gain: 45 },
            ],
            whereToGet: {
              method: 'Savage Head Coffer',
              dutyName: 'AAC Light-heavyweight M2S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '4x AAC Illustrated Book L2',
            },
          },
        ],
      },
      body: {
        id: 'quetzalli-robe-casting',
        name: 'Quetzalli Robe of Casting',
        slot: 'body',
        slotLabel: 'Body',
        itemLevel: 720,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/57152.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 720, INT +450, Crit +330',
        stats: { intelligence: 450, vitality: 475, criticalHit: 330, directHit: 230 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Heavens\' Eye Materia XII', stat: 'Direct Hit Rate', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Solution Nine (Uah\'shepya) for 825 Heliometry',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Robe of Casting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Intelligence', gain: 45 },
              { statName: 'Vitality', gain: 55 },
              { statName: 'Critical Hit', gain: 40 },
            ],
            whereToGet: {
              method: 'Savage Chest Coffer',
              dutyName: 'AAC Light-heavyweight M4S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '8x AAC Illustrated Book L4',
            },
          },
        ],
      },
      hands: {
        id: 'archeo-gloves-casting',
        name: 'Archeo Kingdom Gloves of Casting (HQ)',
        slot: 'hands',
        slotLabel: 'Hands',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/56268.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, INT +265, Det +195',
        stats: { intelligence: 265, vitality: 280, determination: 195, criticalHit: 135 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Leatherworker XII Crafting',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Gloves of Casting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Intelligence', gain: 48 },
              { statName: 'Vitality', gain: 58 },
              { statName: 'Critical Hit', gain: 45 },
            ],
            whereToGet: {
              method: 'Savage Hand Coffer',
              dutyName: 'AAC Light-heavyweight M2S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '4x AAC Illustrated Book L2',
            },
          },
        ],
      },
      legs: {
        id: 'quetzalli-bottoms-casting',
        name: 'Quetzalli Bottoms of Casting',
        slot: 'legs',
        slotLabel: 'Legs',
        itemLevel: 720,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/57638.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 720, INT +450, Crit +330',
        stats: { intelligence: 450, vitality: 475, criticalHit: 330, determination: 230 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Solution Nine (Uah\'shepya) for 825 Heliometry',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Bottoms of Casting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Intelligence', gain: 45 },
              { statName: 'Vitality', gain: 55 },
              { statName: 'Critical Hit', gain: 40 },
            ],
            whereToGet: {
              method: 'Savage Leg Coffer',
              dutyName: 'AAC Light-heavyweight M3S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '8x AAC Illustrated Book L3',
            },
          },
        ],
      },
      feet: {
        id: 'archeo-shoes-casting',
        name: 'Archeo Kingdom Shoes of Casting (HQ)',
        slot: 'feet',
        slotLabel: 'Feet',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/49770.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, INT +265, Direct Hit +195',
        stats: { intelligence: 265, vitality: 280, directHit: 195, criticalHit: 135 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Leatherworker XII Crafting',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Shoes of Casting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Intelligence', gain: 48 },
              { statName: 'Vitality', gain: 58 },
              { statName: 'Critical Hit', gain: 45 },
            ],
            whereToGet: {
              method: 'Savage Foot Coffer',
              dutyName: 'AAC Light-heavyweight M2S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '4x AAC Illustrated Book L2',
            },
          },
        ],
      },
      main_hand: {
        id: 'archeo-brush',
        name: 'Archeo Kingdom Round Brush (HQ)',
        slot: 'main_hand',
        slotLabel: 'Main Hand (Round Brush & Palette)',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/37619.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, Magic DMG 168, INT +315',
        damage: 168,
        stats: { intelligence: 315, vitality: 335, criticalHit: 230, directHit: 160 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Carpenter XII Crafting / Market Board',
        upgrades: [
          {
            targetItemName: 'Quetzalli Round Brush',
            targetItemLevel: 720,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Magic Damage', gain: 8 },
              { statName: 'Intelligence', gain: 20 },
              { statName: 'Critical Hit', gain: 15 },
            ],
            whereToGet: {
              method: 'Tomestone Weapon Exchange',
              location: 'Solution Nine (X:8.6, Y:13.5)',
              currencyCost: '500 Heliometry + 7x Holosangs',
            },
          },
          {
            targetItemName: 'AAC Light-heavyweight Round Brush (BiS)',
            targetItemLevel: 735,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Magic Damage', gain: 22 },
              { statName: 'Intelligence', gain: 65 },
              { statName: 'Critical Hit', gain: 55 },
            ],
            whereToGet: {
              method: 'Savage Weapon Coffer',
              dutyName: 'AAC Light-heavyweight M4S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '8x AAC Illustrated Book L4',
            },
          },
        ],
      },
      off_hand: null,
      neck: {
        id: 'archeo-choker-casting',
        name: 'Archeo Kingdom Choker of Casting (HQ)',
        slot: 'neck',
        slotLabel: 'Necklace',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/55091.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, INT +200, Crit +145',
        stats: { intelligence: 200, vitality: 210, criticalHit: 145, spellSpeed: 100 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Goldsmith XII Crafting',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Choker of Casting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Intelligence', gain: 38 },
              { statName: 'Vitality', gain: 45 },
              { statName: 'Critical Hit', gain: 32 },
            ],
            whereToGet: {
              method: 'Savage Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      ears: {
        id: 'quetzalli-earrings-casting',
        name: 'Quetzalli Earrings of Casting',
        slot: 'ears',
        slotLabel: 'Earrings',
        itemLevel: 720,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/55539.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 720, INT +215, Crit +158',
        stats: { intelligence: 215, vitality: 230, criticalHit: 158, directHit: 110 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Solution Nine (Uah\'shepya) for 375 Heliometry',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Earrings of Casting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Intelligence', gain: 22 },
              { statName: 'Vitality', gain: 26 },
              { statName: 'Critical Hit', gain: 20 },
            ],
            whereToGet: {
              method: 'Savage Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      wrists: {
        id: 'archeo-wrist-casting',
        name: 'Archeo Kingdom Wristband of Casting (HQ)',
        slot: 'wrists',
        slotLabel: 'Bracelets',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/55892.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, INT +200, Direct Hit +145',
        stats: { intelligence: 200, vitality: 210, directHit: 145, determination: 100 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Goldsmith XII Crafting',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Wristband of Casting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Intelligence', gain: 38 },
              { statName: 'Vitality', gain: 45 },
              { statName: 'Critical Hit', gain: 32 },
            ],
            whereToGet: {
              method: 'Savage Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      left_ring: {
        id: 'archeo-ring-casting-l',
        name: 'Archeo Kingdom Ring of Casting (HQ)',
        slot: 'left_ring',
        slotLabel: 'Left Ring',
        itemLevel: 710,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/54741.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 710, INT +200, Crit +145',
        stats: { intelligence: 200, vitality: 210, criticalHit: 145, directHit: 100 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Master Goldsmith XII Crafting',
        upgrades: [
          {
            targetItemName: 'AAC Light-heavyweight Ring of Casting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Savage Raid BiS',
            statGains: [
              { statName: 'Intelligence', gain: 38 },
              { statName: 'Vitality', gain: 45 },
              { statName: 'Critical Hit', gain: 32 },
            ],
            whereToGet: {
              method: 'Savage Accessory Coffer',
              dutyName: 'AAC Light-heavyweight M1S (Savage)',
              location: 'Solution Nine (X:8.7, Y:13.4)',
              currencyCost: '3x AAC Illustrated Book L1',
            },
          },
        ],
      },
      right_ring: {
        id: 'quetzalli-ring-casting-r',
        name: 'Quetzalli Ring of Casting',
        slot: 'right_ring',
        slotLabel: 'Right Ring',
        itemLevel: 720,
        equipLevel: 100,
        rarity: 'rare',
        icon: 'https://www.garlandtools.org/files/icons/item/54743.png',
        gameTag: 'FFXIV',
        shortSummary: 'ilvl 720, INT +215, Det +158',
        stats: { intelligence: 215, vitality: 230, determination: 158, directHit: 110 },
        materiaSlots: 2,
        meldedMateria: [
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
          { name: 'Savage Aim Materia XII', stat: 'Critical Hit', value: 54, tier: 'Grade XII' },
        ],
        sourceSummary: 'Solution Nine (Uah\'shepya) for 375 Heliometry',
        upgrades: [
          {
            targetItemName: 'Augmented Quetzalli Ring of Casting (BiS)',
            targetItemLevel: 730,
            targetRarity: 'rare',
            tierCategory: 'Tomestone Exchange',
            statGains: [
              { statName: 'Intelligence', gain: 22 },
              { statName: 'Vitality', gain: 26 },
              { statName: 'Determination', gain: 20 },
            ],
            whereToGet: {
              method: 'Item Augment Vendor',
              npcName: 'Theodore',
              location: 'Solution Nine (X:8.6, Y:13.4)',
              currencyCost: '1x Quetzalli Ring + 1x Sentry Shine',
            },
          },
        ],
      },
    },
  },
];

// Authentic Slot Category Icons
export const SLOT_DEFAULT_ICONS: Record<GearSlotKey, string> = {
  main_hand: 'https://xivapi.com/i/060000/060140.png',
  off_hand: 'https://xivapi.com/i/060000/060141.png',
  head: 'https://xivapi.com/i/060000/060142.png',
  body: 'https://xivapi.com/i/060000/060143.png',
  hands: 'https://xivapi.com/i/060000/060144.png',
  legs: 'https://xivapi.com/i/060000/060146.png',
  feet: 'https://xivapi.com/i/060000/060147.png',
  soul_crystal: 'https://xivapi.com/i/062000/062102.png',
  ears: 'https://xivapi.com/i/060000/060148.png',
  neck: 'https://xivapi.com/i/060000/060149.png',
  wrists: 'https://xivapi.com/i/060000/060150.png',
  right_ring: 'https://xivapi.com/i/060000/060151.png',
  left_ring: 'https://xivapi.com/i/060000/060151.png',
};

export const JOB_SOUL_CRYSTAL_ICONS: Record<string, string> = {
  Paladin: 'https://xivapi.com/i/062000/062101.png',
  Monk: 'https://xivapi.com/i/062000/062102.png',
  Warrior: 'https://xivapi.com/i/062000/062103.png',
  Dragoon: 'https://xivapi.com/i/062000/062104.png',
  Bard: 'https://xivapi.com/i/062000/062105.png',
  'White Mage': 'https://xivapi.com/i/062000/062106.png',
  'Black Mage': 'https://xivapi.com/i/062000/062107.png',
  Summoner: 'https://xivapi.com/i/062000/062108.png',
  Scholar: 'https://xivapi.com/i/062000/062109.png',
  Ninja: 'https://xivapi.com/i/062000/062110.png',
  'Dark Knight': 'https://xivapi.com/i/062000/062111.png',
  Astrologian: 'https://xivapi.com/i/062000/062112.png',
  Machinist: 'https://xivapi.com/i/062000/062113.png',
  Samurai: 'https://xivapi.com/i/062000/062114.png',
  'Red Mage': 'https://xivapi.com/i/062000/062115.png',
  Gunbreaker: 'https://xivapi.com/i/062000/062116.png',
  Dancer: 'https://xivapi.com/i/062000/062117.png',
  Reaper: 'https://xivapi.com/i/062000/062118.png',
  Sage: 'https://xivapi.com/i/062000/062119.png',
  Viper: 'https://xivapi.com/i/062000/062120.png',
  Pictomancer: 'https://xivapi.com/i/062000/062121.png',
};

export function getSlotMaxBiSItemLevel(slotKey: GearSlotKey): number {
  return slotKey === 'main_hand' || slotKey === 'off_hand' ? 795 : 790;
}

export function inferGearItemLevel(
  itemName: string,
  rawIlvl?: number,
  slotKey?: GearSlotKey,
  jobLevel: number = 100
): number {
  const lower = (itemName || '').toLowerCase().trim();
  if (slotKey === 'soul_crystal' || lower.startsWith('soul of the ')) {
    return 1;
  }

  const isWeapon = slotKey === 'main_hand' || slotKey === 'off_hand';

  // Exact Dawntrail & Endgame Set Item Levels
  if (lower.includes('aac heavyweight') || lower.includes('heavyweight ')) {
    return isWeapon ? 795 : 790;
  }
  if (lower.includes('augmented bygone brass')) return 790;
  if (lower.includes('bygone brass')) return 780;
  if (lower.includes("courtly lover")) return 770;
  if (lower.includes('augmented historia')) return 760;
  if (lower.includes('aac cruiserweight') || lower.includes('cruiserweight ') || lower.includes('babyface ')) {
    return isWeapon ? 765 : 760;
  }
  if (lower.includes('historia')) return 750;
  if (lower.includes('ceremonial')) return 740;
  if (lower.includes('aac light-heavy') || lower.includes('light-heavy ') || lower.includes('dark horse ')) {
    return isWeapon ? 735 : 730;
  }
  if (lower.includes('augmented quetzalli')) return 730;
  if (lower.includes('quetzalli')) return 720;
  if (lower.includes('archeo kingdom')) return 710;
  if (lower.includes('neo kingdom') || lower.includes('epochal')) return 700;
  if (lower.includes('augmented credendum')) return 660;
  if (lower.includes('credendum')) return 650;
  if (lower.includes('augmented cryptlurker')) return 530;
  if (lower.includes('cryptlurker')) return 520;
  if (lower.includes('augmented scaevan')) return 400;
  if (lower.includes('scaevan')) return 390;
  if (lower.includes('augmented shire')) return 270;
  if (lower.includes('shire ')) return 260;
  if (lower.includes('augmented ironworks')) return 130;
  if (lower.includes('ironworks')) return 120;

  if (rawIlvl && rawIlvl > 1 && rawIlvl !== 400 && rawIlvl !== 710) {
    return rawIlvl;
  }
  if (rawIlvl === 400) {
    return 400;
  }
  if (rawIlvl === 710) {
    return 710;
  }

  // Exact XIVAPI-verified leveling gear catalog lookup when rawIlvl is missing
  const catalogMatch = findLevelingGearEntryByName(itemName);
  if (catalogMatch) return catalogMatch.itemLevel;

  // Leveling set name fallbacks when rawIlvl is missing
  if (lower.includes('yanxian')) return 282;
  if (lower.includes("nomad's") || lower.includes('nomads ')) return 276;
  if (lower.includes('tigerskin') || lower.includes('high steel') || lower.includes('doman iron') || lower.includes('kudzu') || lower.includes('star spinel')) return 273;
  if (lower.includes('marid leather') || lower.includes('doman steel') || lower.includes('serge ') || lower.includes('azurite')) return 279;
  if (lower.includes('gazelleskin') || lower.includes('molybdenum') || lower.includes('palladium') || lower.includes('twinsilk')) return 285;
  if (lower.includes('xenobian') || lower.includes('valerian')) return 288;
  if (lower.includes('shisui')) return 270;
  if (lower.includes('ghost barque')) return 260;

  if (jobLevel >= 100) return 750;
  if (jobLevel >= 90) return 660;
  if (jobLevel >= 80) return 530;
  if (jobLevel >= 70) return 400;
  if (jobLevel >= 60) return 260;
  if (jobLevel >= 50) return 130;
  return Math.max(1, jobLevel * 2);
}

export function inferGearSourceSummary(itemName: string, itemLevel: number, slotKey: GearSlotKey): string {
  if (slotKey === 'soul_crystal') return 'Job Quest / Specialization Stone';
  const lower = (itemName || '').toLowerCase();
  if (lower.includes("courtly lover")) return 'Master Crafted (ilvl 770) / Market Board';
  if (lower.includes('augmented bygone brass')) return 'Augmented Tomestone Exchange — Solution Nine (ilvl 790)';
  if (lower.includes('bygone brass')) return 'Tomestone Exchange — Solution Nine (ilvl 780)';
  if (lower.includes('grand champion') || lower.includes('heavyweight')) {
    return `AAC Heavyweight Savage Raid (${slotKey === 'main_hand' || slotKey === 'off_hand' ? 'ilvl 795' : 'ilvl 790'} BiS)`;
  }
  if (lower.includes('augmented historia')) return 'Augmented Historia Exchange — Solution Nine (ilvl 760)';
  if (lower.includes('historia')) return 'Tomestone Exchange — Solution Nine (ilvl 750)';
  if (lower.includes('cruiserweight')) return 'AAC Cruiserweight Savage Raid';
  if (lower.includes('light-heavy')) return 'AAC Light-heavyweight Savage Raid';
  if (lower.includes('augmented credendum')) return 'Allagan Tomestones of Poetics — Radz-at-Han (ilvl 660)';
  if (lower.includes('augmented cryptlurker')) return 'Allagan Tomestones of Poetics — Eulmore (ilvl 530)';
  if (lower.includes('augmented scaevan')) return "Allagan Tomestones of Poetics — Rhalgr's Reach (ilvl 400)";
  if (lower.includes('yanxian')) return 'Doma Castle Dungeon Drop (Lv. 67 · ilvl 282)';
  if (lower.includes("nomad's")) return "Bardam's Mettle Dungeon Drop (Lv. 65 · ilvl 276)";
  if (lower.includes('augmented shire')) return 'Allagan Tomestones of Poetics — Idyllshire (ilvl 270)';
  if (lower.includes('shire ')) return 'Allagan Tomestones of Poetics — Idyllshire (ilvl 260)';
  const catalogEntry = findLevelingGearEntryByName(itemName);
  if (catalogEntry) {
    const tierMeta = LEVELING_TIER_META[`${catalogEntry.equipLevel}_${catalogEntry.itemLevel}`];
    if (tierMeta) {
      return tierMeta.dutyName
        ? `${tierMeta.dutyName} Drop (ilvl ${catalogEntry.itemLevel})`
        : `${tierMeta.method} (Lv. ${catalogEntry.equipLevel} · ilvl ${catalogEntry.itemLevel})`;
    }
  }
  if (itemLevel >= 790) return 'Savage Raid / Augmented Endgame BiS';
  if (itemLevel === 780) return 'Tomestone Vendor — Solution Nine (X:8.6, Y:13.5)';
  if (itemLevel === 770) return 'Master Crafted (HQ) / Market Board';
  if (itemLevel < 700) return `Leveling Gear / Poetics Vendor (ilvl ${itemLevel})`;
  return 'Solution Nine Endgame Vendor / Duty';
}

const COURTLY_LOVER_PIECES: Record<string, Partial<Record<GearSlotKey, string>>> = {
  Fending: { head: 'Hairpin', body: 'Surcoat', hands: 'Gauntlets', legs: 'Breeches', feet: 'Boots' },
  Maiming: { head: 'Hairpin', body: 'Surcoat', hands: 'Gauntlets', legs: 'Breeches', feet: 'Boots' },
  Striking: { head: 'Temple Chain', body: 'Cloak', hands: 'Armguards', legs: 'Brais', feet: 'Boots' },
  Scouting: { head: 'Hairpin', body: 'Shirt', hands: 'Halfgloves', legs: 'Trousers', feet: 'Shoes' },
  Aiming: { head: 'Hairpin', body: 'Shirt', hands: 'Halfgloves', legs: 'Trousers', feet: 'Shoes' },
  Healing: { head: 'Hood', body: 'Longcoat', hands: 'Gloves', legs: 'Pantaloons', feet: 'Shoes' },
  Casting: { head: 'Hood', body: 'Longcoat', hands: 'Gloves', legs: 'Pantaloons', feet: 'Shoes' },
};

const BYGONE_BRASS_PIECES: Record<string, Partial<Record<GearSlotKey, string>>> = {
  Fending: { head: 'Cap', body: 'Coat', hands: 'Gloves', legs: 'Brais', feet: 'Greaves' },
  Maiming: { head: 'Cap', body: 'Coat', hands: 'Gloves', legs: 'Brais', feet: 'Greaves' },
  Striking: { head: 'Cap', body: 'Jacket', hands: 'Clawtips', legs: 'Brais', feet: 'Sabatons' },
  Scouting: { head: 'Cap', body: 'Jacket', hands: 'Clawtips', legs: 'Brais', feet: 'Sabatons' },
  Aiming: { head: 'Top Hat', body: 'Jerkin', hands: 'Gloves', legs: 'Gaskins', feet: 'Boots' },
  Healing: { head: 'Calot', body: 'Shirt', hands: 'Gloves', legs: 'Halfslops', feet: 'Boots' },
  Casting: { head: 'Calot', body: 'Shirt', hands: 'Gloves', legs: 'Halfslops', feet: 'Boots' },
};

const GRAND_CHAMPION_PIECES: Record<string, Partial<Record<GearSlotKey, string>>> = {
  Fending: { head: 'Headgear', body: 'Jacket', hands: 'Gloves', legs: 'Breeches', feet: 'Boots' },
  Maiming: { head: 'Headgear', body: 'Jacket', hands: 'Gloves', legs: 'Breeches', feet: 'Boots' },
  Striking: { head: 'Goggles', body: 'Coat', hands: 'Gloves', legs: 'Hose', feet: 'Sabatons' },
  Scouting: { head: 'Goggles', body: 'Coat', hands: 'Gloves', legs: 'Hose', feet: 'Sabatons' },
  Aiming: { head: 'Goggles', body: 'Coat', hands: 'Gloves', legs: 'Hose', feet: 'Boots' },
  Healing: { head: 'Headgear', body: 'Bliaud', hands: 'Gloves', legs: 'Breeches', feet: 'Sabatons' },
  Casting: { head: 'Headgear', body: 'Coat', hands: 'Gloves', legs: 'Breeches', feet: 'Sabatons' },
};

interface LevelingTierMeta {
  tierCategory: GearUpgradeOption['tierCategory'];
  method: string;
  location: string;
  npcName?: string;
  dutyName?: string;
  currencyCost?: string;
  marketCost?: string;
  notes?: string;
  isCrafted?: boolean;
}

const LEVELING_TIER_META: Record<string, LevelingTierMeta> = {
  '50_130': {
    tierCategory: 'Tomestone Exchange',
    method: 'Poetics Gear Exchange',
    npcName: 'Auriana',
    location: "Mor Dhona - Revenant's Toll (X:22.7, Y:6.7)",
    currencyCost: 'Allagan Tomestones of Poetics (280–600)',
    notes: 'Best Lv. 50 Heavensward entry gear; carries smoothly to Lv. 55+.',
  },
  '55_136': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: 'The Aery (Lv. 55)',
    location: 'Coerthas Western Highlands / Duty Finder',
    notes: 'Lv. 55 dungeon upgrade over Augmented Ironworks.',
  },
  '59_148': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: 'The Great Gubal Library (Lv. 59)',
    location: 'Dravanian Hinterlands / Duty Finder',
    notes: 'Bridge gear right before Lv. 60 Shire Poetics.',
  },
  '60_270': {
    tierCategory: 'Tomestone Exchange',
    method: 'Poetics Gear Exchange',
    npcName: 'Hismena',
    location: 'Idyllshire (X:5.7, Y:5.2)',
    currencyCost: 'Allagan Tomestones of Poetics (280–600)',
    notes: 'Peak Lv. 60 Heavensward Poetics tier; holds through early Stormblood.',
  },
  '64_273': {
    tierCategory: 'Master Crafted',
    method: 'Crafted / Azim Steppe Vendor / Market Board',
    location: 'Reunion — The Azim Steppe (X:33.0, Y:28.1) / Market Board',
    marketCost: '~18,000–35,000 Gil',
    notes: 'First Stormblood leveling tier that beats ilvl 270 Augmented Shire.',
    isCrafted: true,
  },
  '65_276': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: "Bardam's Mettle (Lv. 65)",
    location: 'The Azim Steppe / Duty Finder',
    notes: "Drops from Bardam's Mettle bosses & coffers (guaranteed piece per clear).",
  },
  '66_279': {
    tierCategory: 'Master Crafted',
    method: 'Crafted / Yanxia Vendor / Market Board',
    location: 'Namai — Yanxia (X:29.5, Y:18.2) / Market Board',
    marketCost: '~24,000–45,000 Gil',
    notes: 'HQ crafted Lv. 66 Stormblood gear provides strong stat gains.',
    isCrafted: true,
  },
  '67_282': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: 'Doma Castle (Lv. 67)',
    location: 'Yanxia / Duty Finder',
    notes: 'Doma Castle drops ilvl 282 Yanxian armor & accessories (and Shin weapons).',
  },
  '68_285': {
    tierCategory: 'Master Crafted',
    method: 'Crafted / The Lochs Vendor / Market Board',
    location: 'Porta Praetoria — The Lochs (X:10.3, Y:21.5) / Market Board',
    marketCost: '~30,000–55,000 Gil',
    notes: 'Lv. 68 crafted Molybdenum / Gazelleskin / Twinsilk / Palladium gear.',
    isCrafted: true,
  },
  '69_288': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: 'Castrum Abania (Lv. 69)',
    location: 'The Lochs / Duty Finder',
    notes: 'Peak Stormblood leveling dungeon gear before Lv. 70 Scaevan Poetics.',
  },
  '70_400': {
    tierCategory: 'Tomestone Exchange',
    method: 'Poetics Gear Exchange',
    npcName: 'Enna',
    location: "Rhalgr's Reach (X:13.8, Y:11.6)",
    currencyCost: 'Allagan Tomestones of Poetics (280–600)',
    notes: 'Peak Lv. 70 Stormblood Poetics tier; carries cleanly through early Shadowbringers.',
  },
  '74_403': {
    tierCategory: 'Master Crafted',
    method: 'Crafted / Fanow Vendor / Market Board',
    location: 'Fanow — The Rak’tika Greatwood / Market Board',
    marketCost: '~35,000–60,000 Gil',
    isCrafted: true,
  },
  '75_406': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: 'The Qitana Ravel (Lv. 75)',
    location: "The Rak'tika Greatwood / Duty Finder",
  },
  '77_412': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: "Malikah's Well (Lv. 77)",
    location: 'Amh Araeng / Duty Finder',
  },
  '79_418': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: 'Mt. Gulg (Lv. 79)',
    location: 'Kholusia / Duty Finder',
  },
  '80_530': {
    tierCategory: 'Tomestone Exchange',
    method: 'Poetics Gear Exchange',
    npcName: 'Aymark',
    location: 'Eulmore (X:10.2, Y:11.8)',
    currencyCost: 'Allagan Tomestones of Poetics (280–600)',
    notes: 'Peak Lv. 80 Shadowbringers Poetics tier; carries cleanly to Lv. 85+.',
  },
  '84_533': {
    tierCategory: 'Master Crafted',
    method: 'Crafted / Thavnair Vendor / Market Board',
    location: 'Yedlihmad — Thavnair / Market Board',
    marketCost: '~40,000–70,000 Gil',
    isCrafted: true,
  },
  '85_536': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: 'Vanaspati (Lv. 85)',
    location: 'Thavnair / Duty Finder',
  },
  '87_542': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: 'Ktisis Hyperboreia (Lv. 87)',
    location: 'Elpis / Duty Finder',
  },
  '88_545': {
    tierCategory: 'Master Crafted',
    method: 'Crafted / Labyrinthos Vendor / Market Board',
    location: 'Sharlayan / Market Board',
    marketCost: '~45,000–80,000 Gil',
    isCrafted: true,
  },
  '90_660': {
    tierCategory: 'Tomestone Exchange',
    method: 'Poetics Gear Exchange',
    npcName: 'Cihanti',
    location: 'Radz-at-Han (X:10.8, Y:10.3)',
    currencyCost: 'Allagan Tomestones of Poetics (280–600)',
    notes: 'Peak Lv. 90 Endwalker Poetics tier; carries cleanly through early Dawntrail.',
  },
  '94_663': {
    tierCategory: 'Master Crafted',
    method: 'Crafted / Kozama’uka Vendor / Market Board',
    location: 'Tuliyollal / Market Board',
    marketCost: '~55,000–95,000 Gil',
    isCrafted: true,
  },
  '95_666': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: 'The Skydeep Cenote (Lv. 95)',
    location: "Yak T'el / Duty Finder",
  },
  '97_672': {
    tierCategory: 'Immediate Upgrade',
    method: 'Leveling Dungeon Drop',
    dutyName: 'Vanguard (Lv. 97)',
    location: 'Shaaloani / Duty Finder',
  },
  '98_675': {
    tierCategory: 'Master Crafted',
    method: 'Crafted / Heritage Found Vendor / Market Board',
    location: 'Tuliyollal / Market Board',
    marketCost: '~70,000–120,000 Gil',
    isCrafted: true,
  },
};

const LEVELING_JOB_BASE_CLASS: Record<string, string> = {
  PLD: 'GLA',
  WAR: 'MRD',
  WHM: 'CNJ',
  MNK: 'PGL',
  DRG: 'LNC',
  NIN: 'ROG',
  BRD: 'ARC',
  BLM: 'THM',
  SMN: 'ACN',
  SCH: 'ACN',
};

export function generateDynamicUpgradesForGear(
  slotKey: GearSlotKey,
  currentItemName: string,
  currentIlvl: number,
  jobName: string,
  jobLevel: number = 100
): GearUpgradeOption[] {
  if (slotKey === 'soul_crystal') return [];

  const maxBiSIL = getSlotMaxBiSItemLevel(slotKey);
  if (currentIlvl >= maxBiSIL) {
    return [];
  }

  const jobLower = (jobName || 'Viper').toLowerCase();
  const isWeapon = slotKey === 'main_hand' || slotKey === 'off_hand';

  // Determine Primary Stat, Role Suffixes, and exact XIVAPI Patch 7.4 Weapon Names
  let primaryStat = 'Strength';
  let armorRole = 'Maiming';
  let accessoryRole = 'Slaying';
  let courtlyWeapon = "Courtly Lover's Blade";
  let bygoneWeapon = 'Bygone Brass Blade';
  let savageWeapon = "Grand Champion's Blade";

  if (jobLower.includes('viper') || jobLower === 'vpr') {
    primaryStat = 'Dexterity';
    armorRole = 'Scouting';
    accessoryRole = 'Aiming';
    courtlyWeapon = "Courtly Lover's Twinfangs";
    bygoneWeapon = 'Bygone Brass Twinfangs';
    savageWeapon = "Grand Champion's Twinfangs";
  } else if (jobLower.includes('ninja') || jobLower === 'nin') {
    primaryStat = 'Dexterity';
    armorRole = 'Scouting';
    accessoryRole = 'Aiming';
    courtlyWeapon = "Courtly Lover's Daggers";
    bygoneWeapon = 'Bygone Brass Cleavers';
    savageWeapon = "Grand Champion's Knives";
  } else if (jobLower.includes('bard') || jobLower === 'brd') {
    primaryStat = 'Dexterity';
    armorRole = 'Aiming';
    accessoryRole = 'Aiming';
    courtlyWeapon = "Courtly Lover's Longbow";
    bygoneWeapon = 'Bygone Brass Bow';
    savageWeapon = "Grand Champion's Longbow";
  } else if (jobLower.includes('machinist') || jobLower === 'mch') {
    primaryStat = 'Dexterity';
    armorRole = 'Aiming';
    accessoryRole = 'Aiming';
    courtlyWeapon = "Courtly Lover's Pistol";
    bygoneWeapon = 'Bygone Brass Pistol';
    savageWeapon = "Grand Champion's Pistol";
  } else if (jobLower.includes('dancer') || jobLower === 'dnc') {
    primaryStat = 'Dexterity';
    armorRole = 'Aiming';
    accessoryRole = 'Aiming';
    courtlyWeapon = "Courtly Lover's War Quoits";
    bygoneWeapon = 'Bygone Brass War Quoits';
    savageWeapon = "Grand Champion's War Quoits";
  } else if (jobLower.includes('paladin') || jobLower === 'pld') {
    primaryStat = 'Strength';
    armorRole = 'Fending';
    accessoryRole = 'Fending';
    if (slotKey === 'off_hand') {
      courtlyWeapon = "Courtly Lover's Shield";
      bygoneWeapon = 'Bygone Brass Shield';
      savageWeapon = "Grand Champion's Kite Shield";
    } else {
      courtlyWeapon = "Courtly Lover's Sword";
      bygoneWeapon = 'Bygone Brass Sword';
      savageWeapon = "Grand Champion's Falchion";
    }
  } else if (jobLower.includes('warrior') || jobLower === 'war') {
    primaryStat = 'Strength';
    armorRole = 'Fending';
    accessoryRole = 'Fending';
    courtlyWeapon = "Courtly Lover's Labrys";
    bygoneWeapon = 'Bygone Brass Battleaxe';
    savageWeapon = "Grand Champion's War Axe";
  } else if (jobLower.includes('dark') || jobLower === 'drk') {
    primaryStat = 'Strength';
    armorRole = 'Fending';
    accessoryRole = 'Fending';
    courtlyWeapon = "Courtly Lover's Greatsword";
    bygoneWeapon = 'Bygone Brass Claymore';
    savageWeapon = "Grand Champion's Guillotine";
  } else if (jobLower.includes('gunbreaker') || jobLower === 'gnb') {
    primaryStat = 'Strength';
    armorRole = 'Fending';
    accessoryRole = 'Fending';
    courtlyWeapon = "Courtly Lover's Gunblade";
    bygoneWeapon = 'Bygone Brass Gunblade';
    savageWeapon = "Grand Champion's Sawback";
  } else if (jobLower.includes('white') || jobLower === 'whm') {
    primaryStat = 'Mind';
    armorRole = 'Healing';
    accessoryRole = 'Healing';
    courtlyWeapon = "Courtly Lover's Cane";
    bygoneWeapon = 'Bygone Brass Cane';
    savageWeapon = "Grand Champion's Cane";
  } else if (jobLower.includes('scholar') || jobLower === 'sch') {
    primaryStat = 'Mind';
    armorRole = 'Healing';
    accessoryRole = 'Healing';
    courtlyWeapon = "Courtly Lover's Codex";
    bygoneWeapon = 'Bygone Brass Codex';
    savageWeapon = "Grand Champion's Codex";
  } else if (jobLower.includes('astrologian') || jobLower === 'ast') {
    primaryStat = 'Mind';
    armorRole = 'Healing';
    accessoryRole = 'Healing';
    courtlyWeapon = "Courtly Lover's Astrometer";
    bygoneWeapon = 'Bygone Brass Star Globe';
    savageWeapon = "Grand Champion's Astrometer";
  } else if (jobLower.includes('sage') || jobLower === 'sge') {
    primaryStat = 'Mind';
    armorRole = 'Healing';
    accessoryRole = 'Healing';
    courtlyWeapon = "Courtly Lover's Pendulums";
    bygoneWeapon = 'Bygone Brass Pendulums';
    savageWeapon = "Grand Champion's Syrinxi";
  } else if (jobLower.includes('picto') || jobLower === 'pct') {
    primaryStat = 'Intelligence';
    armorRole = 'Casting';
    accessoryRole = 'Casting';
    courtlyWeapon = "Courtly Lover's Filbert Brush";
    bygoneWeapon = 'Bygone Brass Filbert Brush';
    savageWeapon = "Grand Champion's Flat Brush";
  } else if (jobLower.includes('red') || jobLower === 'rdm') {
    primaryStat = 'Intelligence';
    armorRole = 'Casting';
    accessoryRole = 'Casting';
    courtlyWeapon = "Courtly Lover's Rapier";
    bygoneWeapon = 'Bygone Brass Rapier';
    savageWeapon = "Grand Champion's Foil";
  } else if (jobLower.includes('summoner') || jobLower === 'smn') {
    primaryStat = 'Intelligence';
    armorRole = 'Casting';
    accessoryRole = 'Casting';
    courtlyWeapon = "Courtly Lover's Index";
    bygoneWeapon = 'Bygone Brass Index';
    savageWeapon = "Grand Champion's Index";
  } else if (jobLower.includes('black') || jobLower === 'blm') {
    primaryStat = 'Intelligence';
    armorRole = 'Casting';
    accessoryRole = 'Casting';
    courtlyWeapon = "Courtly Lover's Scepter";
    bygoneWeapon = 'Bygone Brass Staff';
    savageWeapon = "Grand Champion's Rod";
  } else if (jobLower.includes('samurai') || jobLower === 'sam') {
    primaryStat = 'Strength';
    armorRole = 'Striking';
    accessoryRole = 'Slaying';
    courtlyWeapon = "Courtly Lover's Blade";
    bygoneWeapon = 'Bygone Brass Blade';
    savageWeapon = "Grand Champion's Blade";
  } else if (jobLower.includes('monk') || jobLower === 'mnk') {
    primaryStat = 'Strength';
    armorRole = 'Striking';
    accessoryRole = 'Slaying';
    courtlyWeapon = "Courtly Lover's Baghnakhs";
    bygoneWeapon = 'Bygone Brass Sainti';
    savageWeapon = "Grand Champion's Baghnakhs";
  } else if (jobLower.includes('reaper') || jobLower === 'rpr') {
    primaryStat = 'Strength';
    armorRole = 'Maiming';
    accessoryRole = 'Slaying';
    courtlyWeapon = "Courtly Lover's War Scythe";
    bygoneWeapon = 'Bygone Brass Sickle';
    savageWeapon = "Grand Champion's War Scythe";
  } else {
    // Dragoon (DRG) & default melee fallback
    primaryStat = 'Strength';
    armorRole = 'Maiming';
    accessoryRole = 'Slaying';
    courtlyWeapon = "Courtly Lover's Partisan";
    bygoneWeapon = 'Bygone Brass Lance';
    savageWeapon = "Grand Champion's Spear";
  }

  // Extract exact role suffix from current item name if present (e.g. "of Scouting", "of Aiming", "of Fending")
  const roleMatch = (currentItemName || '').match(/of\s+(Fending|Maiming|Striking|Aiming|Scouting|Healing|Casting|Slaying)/i);
  const isAccessory = ['ears', 'neck', 'wrists', 'right_ring', 'left_ring'].includes(slotKey);
  const rawRoleMatch = roleMatch ? roleMatch[1] : '';
  const normalizedRoleMatch = rawRoleMatch
    ? rawRoleMatch.charAt(0).toUpperCase() + rawRoleMatch.slice(1).toLowerCase()
    : '';
  const effectiveRoleSuffix = normalizedRoleMatch || (isAccessory ? accessoryRole : armorRole);

  const courtlyAccessoryPiece: Record<string, string> = {
    ears: 'Earrings',
    neck: 'Choker',
    wrists: 'Wristlet',
    right_ring: 'Ring',
    left_ring: 'Ring',
  };
  const bygoneAccessoryPiece: Record<string, string> = {
    ears: 'Earrings',
    neck: 'Choker',
    wrists: 'Bracelet',
    right_ring: 'Ring',
    left_ring: 'Ring',
  };
  const savageAccessoryPiece: Record<string, string> = {
    ears: 'Ear Cuff',
    neck: 'Neckband',
    wrists: 'Bracelets',
    right_ring: 'Ring',
    left_ring: 'Ring',
  };

  const courtlyPiece =
    courtlyAccessoryPiece[slotKey] ||
    COURTLY_LOVER_PIECES[effectiveRoleSuffix]?.[slotKey] ||
    COURTLY_LOVER_PIECES[armorRole]?.[slotKey] ||
    'Boots';
  const bygonePiece =
    bygoneAccessoryPiece[slotKey] ||
    BYGONE_BRASS_PIECES[effectiveRoleSuffix]?.[slotKey] ||
    BYGONE_BRASS_PIECES[armorRole]?.[slotKey] ||
    'Greaves';
  const savagePiece =
    savageAccessoryPiece[slotKey] ||
    GRAND_CHAMPION_PIECES[effectiveRoleSuffix]?.[slotKey] ||
    GRAND_CHAMPION_PIECES[armorRole]?.[slotKey] ||
    'Boots';

  const upgrades: GearUpgradeOption[] = [];

  // For sub-100 jobs, strictly emit only authentic XIVAPI-verified leveling / Poetics tiers up to jobLevel (never Lv. 100 gear)
  if (jobLevel > 0 && jobLevel < 100) {
    const jobProfile = resolveJobProfile({ jobName });
    const jobAbbr = (jobProfile.abbr || '').toUpperCase();
    const baseAbbr = LEVELING_JOB_BASE_CLASS[jobAbbr] || jobAbbr;
    if (slotKey === 'off_hand' && jobAbbr !== 'PLD' && baseAbbr !== 'GLA') {
      return upgrades;
    }

    const catalogSlot: LevelingCatalogSlot =
      slotKey === 'right_ring' || slotKey === 'left_ring'
        ? 'ring'
        : (slotKey as LevelingCatalogSlot);

    const isMajorArmor = slotKey === 'body' || slotKey === 'legs';
    const statMult = isWeapon ? 1.4 : isMajorArmor ? 1.2 : isAccessory ? 0.65 : 0.85;
    const subMult = isWeapon ? 0.8 : isMajorArmor ? 0.7 : isAccessory ? 0.45 : 0.55;
    const normCurrent = (currentItemName || '')
      .replace(/\s*\(hq\)\s*$/i, '')
      .toLowerCase()
      .trim();

    const matchingCatalogEntries = LEVELING_GEAR_CATALOG.filter((entry) => {
      if (entry.slot !== catalogSlot) return false;
      if (entry.equipLevel > jobLevel) return false;
      if (entry.itemLevel <= currentIlvl) return false;
      if (!entry.jobTokens.has(jobAbbr) && !entry.jobTokens.has(baseAbbr)) return false;
      if (entry.name.toLowerCase() === normCurrent) return false;
      return true;
    }).sort((a, b) => a.itemLevel - b.itemLevel);

    for (const entry of matchingCatalogEntries) {
      const tier = LEVELING_TIER_META[`${entry.equipLevel}_${entry.itemLevel}`];
      if (!tier) continue;
      const targetName = tier.isCrafted ? `${entry.name} (HQ)` : entry.name;
      const ilvlDelta = Math.max(1, entry.itemLevel - currentIlvl);
      upgrades.push({
        targetItemName: targetName,
        targetItemLevel: entry.itemLevel,
        targetEquipLevel: entry.equipLevel,
        targetRarity: tier.isCrafted ? 'common' : 'rare',
        tierCategory: tier.tierCategory,
        statGains: [
          { statName: primaryStat, gain: Math.max(2, Math.round(ilvlDelta * statMult)) },
          { statName: 'Vitality', gain: Math.max(2, Math.round(ilvlDelta * (statMult * 1.15))) },
          { statName: 'Critical Hit', gain: Math.max(1, Math.round(ilvlDelta * subMult)) },
        ],
        whereToGet: {
          method: tier.method,
          location: tier.location,
          npcName: tier.npcName,
          dutyName: tier.dutyName,
          currencyCost: tier.currencyCost,
          marketCost: tier.marketCost,
          notes: tier.notes,
        },
      });
    }

    return upgrades;
  }

  if (isWeapon) {
    // Weapon Progression -> Max ilvl 795
    if (currentIlvl < 770) {
      upgrades.push({
        targetItemName: `${courtlyWeapon} (HQ)`,
        targetItemLevel: 770,
        targetEquipLevel: 100,
        targetRarity: 'rare',
        tierCategory: 'Master Crafted',
        statGains: [
          { statName: primaryStat, gain: Math.max(20, Math.round((770 - currentIlvl) * 3.5)) },
          { statName: 'Vitality', gain: Math.max(24, Math.round((770 - currentIlvl) * 4.2)) },
          { statName: 'Critical Hit', gain: Math.max(12, Math.round((770 - currentIlvl) * 1.8)) },
        ],
        whereToGet: {
          method: 'Master Crafter / Market Board',
          location: 'Solution Nine / Market Board',
          marketCost: '~350,000 Gil',
          notes: 'Supports 5-materia pentamelding for immediate raid entry.',
        },
      });
    }

    if (currentIlvl < 780) {
      upgrades.push({
        targetItemName: bygoneWeapon,
        targetItemLevel: 780,
        targetEquipLevel: 100,
        targetRarity: 'rare',
        tierCategory: 'Tomestone Exchange',
        statGains: [
          { statName: primaryStat, gain: Math.max(28, Math.round((780 - currentIlvl) * 3.6)) },
          { statName: 'Vitality', gain: Math.max(34, Math.round((780 - currentIlvl) * 4.4)) },
          { statName: 'Critical Hit', gain: Math.max(16, Math.round((780 - currentIlvl) * 1.9)) },
        ],
        whereToGet: {
          method: 'Tomestone Weapon Exchange',
          npcName: "Uah'shepya",
          location: 'Solution Nine - Nexus Arcade (X:8.6, Y:13.5)',
          currencyCost: '500 Capped Tomestones + 1x Heavyweight Tomestone',
          notes: 'Base ilvl 780 weapon; can be augmented to ilvl 790.',
        },
      });
    }

    if (currentIlvl < 790) {
      const baseWeaponName = currentItemName.toLowerCase().includes('bygone brass')
        ? currentItemName.replace(/^Augmented\s+/i, '')
        : bygoneWeapon;
      upgrades.push({
        targetItemName: `Augmented ${baseWeaponName}`,
        targetItemLevel: 790,
        targetEquipLevel: 100,
        targetRarity: 'rare',
        tierCategory: 'Immediate Upgrade',
        statGains: [
          { statName: primaryStat, gain: Math.max(32, Math.round((790 - currentIlvl) * 3.6)) },
          { statName: 'Vitality', gain: Math.max(38, Math.round((790 - currentIlvl) * 4.4)) },
          { statName: 'Critical Hit', gain: Math.max(18, Math.round((790 - currentIlvl) * 1.9)) },
        ],
        whereToGet: {
          method: 'Weapon Augmentation Vendor',
          npcName: 'Thelen',
          location: 'Solution Nine - Nexus Arcade (X:8.6, Y:13.4)',
          currencyCost: `1x ${baseWeaponName} + 1x Augmentation Solvent`,
          notes: 'Solvent drops from AAC Heavyweight M3S (Savage) or exchanges via Hunt/Alliance tokens.',
        },
      });
    }

    // Weapon BiS Cap: ilvl 795
    if (currentIlvl < 795) {
      upgrades.push({
        targetItemName: `${savageWeapon} (BiS)`,
        targetItemLevel: 795,
        targetEquipLevel: 100,
        targetRarity: 'relic',
        tierCategory: 'Savage Raid BiS',
        statGains: [
          { statName: primaryStat, gain: Math.max(18, Math.round((795 - currentIlvl) * 3.6)) },
          { statName: 'Vitality', gain: Math.max(22, Math.round((795 - currentIlvl) * 4.4)) },
          { statName: 'Critical Hit', gain: Math.max(11, Math.round((795 - currentIlvl) * 1.9)) },
        ],
        whereToGet: {
          method: 'Savage Raid Weapon Coffer / Book Exchange',
          dutyName: 'AAC Heavyweight M4S (Savage)',
          npcName: 'Hhihwi',
          location: 'Solution Nine - Nexus Arcade (X:8.7, Y:13.4)',
          currencyCost: '8x AAC Illustrated: HW Edition IV',
          notes: 'Peak ilvl 795 Weapon Best-in-Slot (+3 Weapon Damage & 2 Materia Sockets).',
        },
      });
    }

    return upgrades;
  }

  // Armor & Accessories Progression -> Max ilvl 790
  const isMajorArmor = slotKey === 'body' || slotKey === 'legs';
  const statMultiplier = isMajorArmor ? 3.6 : isAccessory ? 1.8 : 2.3;
  const subStatMultiplier = isMajorArmor ? 1.85 : isAccessory ? 1.0 : 1.25;
  const savageFloor = isAccessory
    ? 'AAC Heavyweight M1S / M9S (Savage)'
    : slotKey === 'legs'
    ? 'AAC Heavyweight M3S / M11S (Savage)'
    : slotKey === 'body'
    ? 'AAC Heavyweight M4S / M12S (Savage)'
    : 'AAC Heavyweight M2S / M10S (Savage)';
  const bookPage = isAccessory ? '3x Page 1' : slotKey === 'legs' ? '6x Page 3' : slotKey === 'body' ? '6x Page 4' : '4x Page 2';
  const tomestoneCost = isMajorArmor ? '825 Allagan Tomestones of Mnemonics' : isAccessory ? '375 Allagan Tomestones of Mnemonics' : '495 Allagan Tomestones of Mnemonics';
  const augmentCatalyst = isAccessory ? 'Augmentation Glaze (M2S / M10S Savage)' : 'Augmentation Twine (M3S / M11S Savage)';

  if (currentIlvl < 770) {
    upgrades.push({
      targetItemName: `Courtly Lover's ${courtlyPiece} of ${effectiveRoleSuffix} (HQ)`,
      targetItemLevel: 770,
      targetEquipLevel: 100,
      targetRarity: 'rare',
      tierCategory: 'Master Crafted',
      statGains: [
        { statName: primaryStat, gain: Math.max(14, Math.round((770 - currentIlvl) * statMultiplier)) },
        { statName: 'Vitality', gain: Math.max(18, Math.round((770 - currentIlvl) * (statMultiplier * 1.22))) },
        { statName: 'Critical Hit', gain: Math.max(10, Math.round((770 - currentIlvl) * subStatMultiplier)) },
      ],
      whereToGet: {
        method: 'Master Crafter / Market Board',
        location: 'Solution Nine / Market Board',
        marketCost: '~180,000 Gil',
        notes: 'Overmeldable up to 5 materia slots.',
      },
    });
  }

  if (currentIlvl < 780) {
    upgrades.push({
      targetItemName: `Bygone Brass ${bygonePiece} of ${effectiveRoleSuffix}`,
      targetItemLevel: 780,
      targetEquipLevel: 100,
      targetRarity: 'rare',
      tierCategory: 'Tomestone Exchange',
      statGains: [
        { statName: primaryStat, gain: Math.max(16, Math.round((780 - currentIlvl) * statMultiplier)) },
        { statName: 'Vitality', gain: Math.max(20, Math.round((780 - currentIlvl) * (statMultiplier * 1.22))) },
        { statName: 'Critical Hit', gain: Math.max(10, Math.round((780 - currentIlvl) * subStatMultiplier)) },
      ],
      whereToGet: {
        method: 'Tomestone Gear Vendor',
        npcName: "Uah'shepya",
        location: 'Solution Nine - Nexus Arcade (X:8.6, Y:13.5)',
        currencyCost: tomestoneCost,
        notes: 'Upgrades to ilvl 790 Augmented Bygone Brass via Thelen.',
      },
    });
  }

  if (currentIlvl < 790) {
    const isCurrentBygone = (currentItemName || '').toLowerCase().includes('bygone brass');
    const baseTomeName = isCurrentBygone
      ? currentItemName.replace(/^Augmented\s+/i, '')
      : `Bygone Brass ${bygonePiece} of ${effectiveRoleSuffix}`;

    upgrades.push({
      targetItemName: `Augmented ${baseTomeName}`,
      targetItemLevel: 790,
      targetEquipLevel: 100,
      targetRarity: 'rare',
      tierCategory: isCurrentBygone ? 'Immediate Upgrade' : 'Tomestone Exchange',
      statGains: [
        { statName: primaryStat, gain: Math.max(18, Math.round((790 - currentIlvl) * statMultiplier)) },
        { statName: 'Vitality', gain: Math.max(22, Math.round((790 - currentIlvl) * (statMultiplier * 1.22))) },
        { statName: 'Direct Hit Rate', gain: Math.max(10, Math.round((790 - currentIlvl) * subStatMultiplier)) },
      ],
      whereToGet: {
        method: 'Item Augmentation Vendor',
        npcName: 'Thelen',
        location: 'Solution Nine - Nexus Arcade (X:8.6, Y:13.4)',
        currencyCost: `1x ${baseTomeName} + 1x ${augmentCatalyst}`,
        notes: "Peak ilvl 790 Augmented Tomestone gear; pairs with Grand Champion's Savage pieces for BiS.",
      },
    });

    upgrades.push({
      targetItemName: `Grand Champion's ${savagePiece} of ${effectiveRoleSuffix} (BiS)`,
      targetItemLevel: 790,
      targetEquipLevel: 100,
      targetRarity: 'rare',
      tierCategory: 'Savage Raid BiS',
      statGains: [
        { statName: primaryStat, gain: Math.max(18, Math.round((790 - currentIlvl) * statMultiplier)) },
        { statName: 'Vitality', gain: Math.max(22, Math.round((790 - currentIlvl) * (statMultiplier * 1.22))) },
        { statName: 'Critical Hit', gain: Math.max(10, Math.round((790 - currentIlvl) * subStatMultiplier)) },
      ],
      whereToGet: {
        method: 'Savage Raid Coffer / Manifesto Exchange',
        dutyName: savageFloor,
        npcName: 'Hhihwi',
        location: 'Solution Nine - Nexus Arcade (X:8.7, Y:13.4)',
        currencyCost: `${bookPage} (AAC Illustrated: HW Edition)`,
        notes: `Peak ilvl 790 Savage Raid Best-in-Slot for ${slotKey.replace('_', ' ')}.`,
      },
    });
  }

  return upgrades;
}

export function buildDynamicGearSetFromLodestone(character: LodestoneCharacter): CharacterGearSet {
  const initialProfile = resolveJobProfile({
    jobName: character.activeJob?.name,
    soulCrystalName: character.equippedGear?.soul_crystal?.name,
    mainHandName: character.equippedGear?.main_hand?.name,
    fallbackRole: character.activeJob?.role,
  });
  const job = character.activeJob?.name ? initialProfile.name : '';
  const jobLower = job.toLowerCase();
  const charName = character.name || '';

  const photoUrl = character.portrait || character.avatar || '';
  const soulCrystalIcon = job ? (JOB_SOUL_CRYSTAL_ICONS[job] || 'https://xivapi.com/i/062000/062102.png') : '';

  // 1. Strictly use LIVE equipped gear from Lodestone or Dalamud sync (never fabricate gear from presets or another character)
  const liveEquipped = character.equippedGear || {};
  const rawList = Array.isArray(character.rawEquipped) ? character.rawEquipped : [];
  const hasLiveEquipped = Object.keys(liveEquipped).length > 0 || rawList.length > 0;

  const slotKeyList: GearSlotKey[] = [
    'main_hand',
    'off_hand',
    'head',
    'body',
    'hands',
    'legs',
    'feet',
    'soul_crystal',
    'ears',
    'neck',
    'wrists',
    'right_ring',
    'left_ring',
  ];

  const slots: Partial<Record<GearSlotKey, GearItem>> = {};

  if (hasLiveEquipped) {
    const effectiveJobForUpgrades = job || initialProfile.name || 'Adventurer';
    const rawBySlot: Record<string, any> = {};
    rawList.forEach((r: any) => {
      const k = (r.slot || r.Slot || '').toLowerCase();
      if (k) rawBySlot[k] = r;
    });

    slotKeyList.forEach((slotKey) => {
      const directItem = liveEquipped[slotKey];
      const rawEntry = rawBySlot[slotKey];

      if (directItem) {
        const rawId = (directItem as any).itemId || (typeof directItem.id === 'number' ? directItem.id : Number(String(directItem.id).replace(/^[^\d]*/, '')) || undefined);
        const resolved = (rawId && rawId > 0)
          ? resolveItemSynchronous(rawId, directItem.name, directItem.isHQ, directItem.icon, directItem.itemLevel, 'Gear & Glamour')
          : null;

        const finalName = (resolved && resolved.name && !resolved.name.startsWith('Item #')) ? resolved.name : directItem.name;
        const finalIcon = (resolved && resolved.icon && !resolved.icon.includes('020000/020001.png'))
          ? resolved.icon
          : (directItem.icon && !directItem.icon.includes('files/icons/item/') ? directItem.icon : (rawId ? getSmartIconFallback(finalName, rawId) : SLOT_DEFAULT_ICONS[slotKey]));
        const candidateIlvl = (resolved && resolved.itemLevel && resolved.itemLevel > 1 && resolved.itemLevel !== 400 && resolved.itemLevel !== 710)
          ? resolved.itemLevel
          : directItem.itemLevel;
        const finalIlvl = inferGearItemLevel(finalName, candidateIlvl, slotKey, character.activeJob?.level || 100);

        const dynamicUpgrades = generateDynamicUpgradesForGear(
          slotKey,
          finalName,
          finalIlvl,
          effectiveJobForUpgrades,
          character.activeJob?.level || 100
        );

        const resolvedMateriaSlots =
          typeof directItem.materiaSlots === 'number'
            ? directItem.materiaSlots
            : typeof rawEntry?.materiaSlotCount === 'number'
            ? rawEntry.materiaSlotCount
            : typeof rawEntry?.materiaSlots === 'number'
            ? rawEntry.materiaSlots
            : typeof resolved?.actualStats?.materiaSlots === 'number'
            ? resolved.actualStats.materiaSlots
            : undefined;
        const resolvedCanPentameld =
          typeof directItem.canPentameld === 'boolean'
            ? directItem.canPentameld
            : typeof rawEntry?.canPentameld === 'boolean'
            ? rawEntry.canPentameld
            : resolved?.actualStats?.canPentameld;
        const resolvedMeldedMateria =
          Array.isArray(directItem.meldedMateria) && directItem.meldedMateria.length > 0
            ? directItem.meldedMateria
            : Array.isArray(rawEntry?.materia)
            ? rawEntry.materia
            : (directItem.meldedMateria || []);

        slots[slotKey] = {
          ...directItem,
          id: directItem.id || `live-${slotKey}-${rawId || slotKey}`,
          itemId: rawId,
          name: finalName,
          slot: slotKey,
          icon: finalIcon,
          itemLevel: finalIlvl,
          equipLevel: slotKey === 'soul_crystal' ? 30 : ((resolved && resolved.equipLevel && resolved.equipLevel > 0) ? resolved.equipLevel : (directItem.equipLevel || character.activeJob?.level || 100)),
          rarity: (resolved && resolved.rarity as any) || directItem.rarity || 'rare',
          actualStats: directItem.actualStats || resolved?.actualStats,
          materiaSlots: resolvedMateriaSlots,
          canPentameld: resolvedCanPentameld,
          meldedMateria: resolvedMeldedMateria,
          sourceSummary: directItem.sourceSummary || inferGearSourceSummary(finalName, finalIlvl, slotKey),
          shortSummary: slotKey === 'soul_crystal' ? `Soul Crystal • Lv ${character.activeJob?.level || 100}` : undefined,
          upgrades: dynamicUpgrades,
        };
      } else if (rawEntry) {
        const rawId = Number(rawEntry.itemId ?? rawEntry.ItemId ?? rawEntry.id);
        const resolved = (rawId && rawId > 0)
          ? resolveItemSynchronous(rawId, rawEntry.name || rawEntry.itemName, rawEntry.isHQ || rawEntry.IsHQ, rawEntry.icon, rawEntry.itemLevel, 'Gear & Glamour')
          : null;

        const name = (resolved && resolved.name && !resolved.name.startsWith('Item #'))
          ? resolved.name
          : (rawEntry.name || rawEntry.itemName || (rawId ? `Item #${rawId}` : `${effectiveJobForUpgrades} Gear`));
        const candidateIlvl = (resolved && resolved.itemLevel && resolved.itemLevel > 1 && resolved.itemLevel !== 400 && resolved.itemLevel !== 710)
          ? resolved.itemLevel
          : Number(rawEntry.itemLevel ?? rawEntry.ItemLevel);
        const itemLvl = inferGearItemLevel(name, candidateIlvl, slotKey, character.activeJob?.level || 100);
        const icon = (resolved && resolved.icon && !resolved.icon.includes('020000/020001.png'))
          ? resolved.icon
          : (rawEntry.icon || (rawId ? getSmartIconFallback(name, rawId) : SLOT_DEFAULT_ICONS[slotKey]));
        const isHQ = Boolean(rawEntry.isHQ || rawEntry.IsHQ);

        const dynamicUpgrades = generateDynamicUpgradesForGear(
          slotKey,
          name,
          itemLvl,
          effectiveJobForUpgrades,
          character.activeJob?.level || 100
        );

        const resolvedMateriaSlots =
          typeof rawEntry.materiaSlotCount === 'number'
            ? rawEntry.materiaSlotCount
            : typeof rawEntry.materiaSlots === 'number'
            ? rawEntry.materiaSlots
            : typeof resolved?.actualStats?.materiaSlots === 'number'
            ? resolved.actualStats.materiaSlots
            : undefined;
        const resolvedCanPentameld =
          typeof rawEntry.canPentameld === 'boolean'
            ? rawEntry.canPentameld
            : resolved?.actualStats?.canPentameld;

        slots[slotKey] = {
          id: `live-${slotKey}-${rawId}`,
          itemId: rawId,
          name,
          slot: slotKey,
          slotLabel: slotKey.replace('_', ' ').toUpperCase(),
          itemLevel: itemLvl,
          equipLevel: slotKey === 'soul_crystal' ? 30 : ((resolved && resolved.equipLevel && resolved.equipLevel > 0) ? resolved.equipLevel : (character.activeJob?.level || 100)),
          rarity: (resolved && resolved.rarity as any) || 'rare',
          icon,
          isHQ,
          gameTag: 'FFXIV',
          actualStats: resolved?.actualStats,
          materiaSlots: resolvedMateriaSlots,
          canPentameld: resolvedCanPentameld,
          meldedMateria: Array.isArray(rawEntry.materia) ? rawEntry.materia : (rawEntry.meldedMateria || []),
          sourceSummary: inferGearSourceSummary(name, itemLvl, slotKey),
          shortSummary: slotKey === 'soul_crystal' ? `Soul Crystal • Lv ${character.activeJob?.level || 100}` : undefined,
          upgrades: dynamicUpgrades,
        };
      }
    });

    // Ensure soul crystal is present for combat jobs when live gear is loaded
    if (!slots.soul_crystal && job && initialProfile.role !== 'crafter' && initialProfile.role !== 'gatherer') {
      slots.soul_crystal = {
        id: `${jobLower}-soul-crystal`,
        name: `Soul of the ${job}`,
        slot: 'soul_crystal',
        slotLabel: 'Soul Crystal',
        itemLevel: 1,
        equipLevel: 30,
        rarity: 'rare',
        icon: soulCrystalIcon,
        gameTag: 'FFXIV',
        shortSummary: `Soul Crystal • Lv ${character.activeJob?.level || 100}`,
        upgrades: [],
      };
    }
  }

  const resolvedProfile = resolveJobProfile({
    jobName: character.activeJob?.name || job,
    soulCrystalName: slots.soul_crystal?.name,
    mainHandName: slots.main_hand?.name,
    fallbackRole: character.activeJob?.role,
  });
  const role = resolvedProfile.role;
  const jobAbbr = resolvedProfile.abbr;

  // Calculate dynamic average item level strictly from real equipped slots
  const nonCrystalSlots = Object.entries(slots).filter(([key, s]) => key !== 'soul_crystal' && Boolean(s && s.itemLevel && s.itemLevel > 1));
  const avgIL = nonCrystalSlots.length > 0
    ? Math.round(nonCrystalSlots.reduce((sum, [, s]) => sum + (s?.itemLevel || 0), 0) / nonCrystalSlots.length)
    : 0;

  const activeLv = character.activeJob?.level || 0;
  const usesDex =
    resolvedProfile.statCategory === 'phys_ranged' ||
    resolvedProfile.statCategory === 'melee_dex';
  const usesInt = resolvedProfile.statCategory === 'caster';
  const usesMnd = resolvedProfile.statCategory === 'healer';
  const isTank = resolvedProfile.statCategory === 'tank';
  const isHealer = resolvedProfile.statCategory === 'healer';
  const isCrafter = resolvedProfile.statCategory === 'crafter';
  const isGatherer = resolvedProfile.statCategory === 'gatherer';

  const hasGearAndLevel = avgIL > 0 && activeLv > 0;
  const ilScale = hasGearAndLevel ? (avgIL >= 700 ? Math.max(0.9, avgIL / 775) : Math.max(0.25, avgIL / 775)) : 0;
  const lvScale = activeLv >= 100 ? 1 : (activeLv > 0 ? Math.max(0.2, activeLv / 100) : 0);
  const combinedScale = ilScale * lvScale;

  const computedDefaultStats = {
    hp: Math.round((isTank ? 248500 : isHealer || usesInt ? 156800 : 171450) * combinedScale),
    mp: hasGearAndLevel ? 10000 : 0,
    str: Math.round((usesDex || usesInt || usesMnd ? 390 : 5785) * combinedScale),
    dex: usesDex ? Math.round(5785 * combinedScale) : undefined,
    int: usesInt ? Math.round(5740 * combinedScale) : undefined,
    mnd: usesMnd ? Math.round(5740 * combinedScale) : undefined,
    vit: Math.round((isTank ? 6620 : 6040) * combinedScale),
    crit: Math.round(3280 * combinedScale),
    directHit: Math.round((isHealer ? 1120 : 2360) * combinedScale),
    det: Math.round(2490 * combinedScale),
    tenacity: isTank ? Math.round(1420 * combinedScale) : undefined,
    spellSpeed: usesInt || isHealer ? Math.round(820 * combinedScale) : undefined,
    skillSpeed: !usesInt && !isHealer && !isTank && !isCrafter && !isGatherer ? Math.round(648 * combinedScale) : undefined,
    piety: isHealer ? Math.round(1180 * combinedScale) : undefined,
    cp: isCrafter ? Math.round(615 * lvScale) : undefined,
    craftsmanship: isCrafter ? Math.round(5280 * combinedScale) : undefined,
    control: isCrafter ? Math.round(4960 * combinedScale) : undefined,
    gp: isGatherer ? Math.round(940 * lvScale) : undefined,
    gathering: isGatherer ? Math.round(4850 * combinedScale) : undefined,
    perception: isGatherer ? Math.round(4720 * combinedScale) : undefined,
  };

  const hasValidLiveStats =
    Boolean(character.stats) &&
    (activeLv < 90 ||
      (character.stats?.hp || 0) >= 20000 ||
      (character.stats?.cp || 0) >= 200 ||
      (character.stats?.gp || 0) >= 200);

  const liveStats = character.stats as any;
  const statsHud = hasValidLiveStats && liveStats
    ? {
        hp: liveStats.hp || computedDefaultStats.hp,
        mp: liveStats.mp || 10000,
        str: liveStats.str || computedDefaultStats.str,
        dex: liveStats.dex || computedDefaultStats.dex,
        int: liveStats.int || computedDefaultStats.int,
        mnd: liveStats.mnd || computedDefaultStats.mnd,
        vit: liveStats.vit || computedDefaultStats.vit,
        crit: liveStats.crit || computedDefaultStats.crit,
        directHit: liveStats.directHit || computedDefaultStats.directHit,
        det: liveStats.det || computedDefaultStats.det,
        tenacity: liveStats.tenacity || computedDefaultStats.tenacity,
        spellSpeed: liveStats.spellSpeed || computedDefaultStats.spellSpeed,
        skillSpeed: liveStats.skillSpeed || computedDefaultStats.skillSpeed,
        piety: liveStats.piety || computedDefaultStats.piety,
        cp: liveStats.cp || computedDefaultStats.cp,
        craftsmanship: liveStats.craftsmanship || computedDefaultStats.craftsmanship,
        control: liveStats.control || computedDefaultStats.control,
        gp: liveStats.gp || computedDefaultStats.gp,
        gathering: liveStats.gathering || computedDefaultStats.gathering,
        perception: liveStats.perception || computedDefaultStats.perception,
      }
    : computedDefaultStats;

  return {
    id: `lodestone-${character.id || 'active'}`,
    characterName: charName,
    job: job ? resolvedProfile.name : '',
    jobAbbr: job ? jobAbbr : '',
    role,
    level: activeLv,
    server: character.server || '',
    datacenter: character.datacenter || '',
    title: character.title || '',
    avatarUrl: character.avatar || photoUrl,
    characterArtworkUrl: photoUrl,
    averageItemLevel: avgIL,
    statsHud,
    slots,
  };
}

export function getGearSetForCharacter(characterName: string, jobName: string): CharacterGearSet {
  return buildDynamicGearSetFromLodestone({
    id: 'active',
    name: characterName,
    server: '',
    datacenter: '',
    title: '',
    avatar: '',
    portrait: '',
    lastSynced: new Date().toISOString(),
    activeJob: {
      name: jobName || '',
      level: 0,
      role: 'melee',
    },
  });
}
