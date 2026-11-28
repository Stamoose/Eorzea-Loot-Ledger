import { CharacterGearSet, GearItem, GearSlotKey, GearUpgradeOption, LodestoneCharacter } from '../types/ffxiv';
import { resolveItemSynchronous, getSmartIconFallback } from '../services/ffxivApiService';
import { resolveJobProfile } from '../utils/jobHelper';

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
    id: 'mergood-viper',
    characterName: 'Mergood Windwalker',
    job: 'Viper',
    jobAbbr: 'VPR',
    role: 'melee',
    level: 100,
    server: 'Gilgamesh',
    datacenter: 'Aether',
    title: 'Vanguard Champion',
    avatarUrl: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fc0.jpg',
    characterArtworkUrl: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fl0.jpg',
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
  if (lower.includes('augmented shire')) return 270;
  if (lower.includes('shire ')) return 260;

  if (rawIlvl && rawIlvl > 1 && rawIlvl !== 400 && rawIlvl !== 710) {
    return rawIlvl;
  }
  if (rawIlvl === 710) {
    return 710;
  }
  return jobLevel >= 100 ? 750 : 710;
}

export function inferGearSourceSummary(itemName: string, itemLevel: number, slotKey: GearSlotKey): string {
  if (slotKey === 'soul_crystal') return 'Job Quest / Specialization Stone';
  const lower = (itemName || '').toLowerCase();
  if (lower.includes("courtly lover")) return 'Master Crafted (ilvl 770) / Market Board';
  if (lower.includes('augmented bygone brass')) return 'Augmented Tomestone Exchange — Solution Nine (ilvl 790)';
  if (lower.includes('bygone brass')) return 'Tomestone Exchange — Solution Nine (ilvl 780)';
  if (lower.includes('heavyweight')) return `AAC Heavyweight Savage Raid (${slotKey === 'main_hand' ? 'ilvl 795' : 'ilvl 790'} BiS)`;
  if (lower.includes('augmented historia')) return 'Augmented Historia Exchange — Solution Nine (ilvl 760)';
  if (lower.includes('historia')) return 'Tomestone Exchange — Solution Nine (ilvl 750)';
  if (lower.includes('cruiserweight')) return 'AAC Cruiserweight Savage Raid';
  if (lower.includes('light-heavy')) return 'AAC Light-heavyweight Savage Raid';
  if (itemLevel >= 790) return 'Savage Raid / Augmented Endgame BiS';
  if (itemLevel === 780) return 'Tomestone Vendor — Solution Nine (X:8.6, Y:13.5)';
  if (itemLevel === 770) return 'Master Crafted (HQ) / Market Board';
  return 'Solution Nine Endgame Vendor / Duty';
}

export function generateDynamicUpgradesForGear(
  slotKey: GearSlotKey,
  currentItemName: string,
  currentIlvl: number,
  jobName: string
): GearUpgradeOption[] {
  if (slotKey === 'soul_crystal') return [];

  const maxBiSIL = getSlotMaxBiSItemLevel(slotKey);
  if (currentIlvl >= maxBiSIL) {
    return [];
  }

  const jobLower = (jobName || 'Viper').toLowerCase();
  const isWeapon = slotKey === 'main_hand' || slotKey === 'off_hand';

  // Determine Primary Stat & Role Suffixes for Armor vs Accessories
  let primaryStat = 'Strength';
  let armorRole = 'Maiming';
  let accessoryRole = 'Slaying';
  let weaponType = 'Blade';

  if (jobLower.includes('viper') || jobLower.includes('ninja') || jobLower === 'vpr' || jobLower === 'nin') {
    primaryStat = 'Dexterity';
    armorRole = 'Scouting';
    accessoryRole = 'Aiming';
    weaponType = jobLower.includes('ninja') || jobLower === 'nin' ? 'Daggers' : 'Twinfangs';
  } else if (jobLower.includes('bard') || jobLower.includes('machinist') || jobLower.includes('dancer') || jobLower === 'brd' || jobLower === 'mch' || jobLower === 'dnc') {
    primaryStat = 'Dexterity';
    armorRole = 'Aiming';
    accessoryRole = 'Aiming';
    weaponType = jobLower.includes('bard') ? 'Cavalry Bow' : jobLower.includes('machinist') ? ' Pistol' : 'Chakrams';
  } else if (jobLower.includes('paladin') || jobLower.includes('warrior') || jobLower.includes('dark') || jobLower.includes('gunbreaker')) {
    primaryStat = 'Strength';
    armorRole = 'Fending';
    accessoryRole = 'Fending';
    weaponType = jobLower.includes('paladin')
      ? (slotKey === 'off_hand' ? 'Kite Shield' : 'Bastard Sword')
      : jobLower.includes('warrior')
      ? 'Labrys'
      : jobLower.includes('dark')
      ? 'Greatsword'
      : 'Gunblade';
  } else if (jobLower.includes('white') || jobLower.includes('scholar') || jobLower.includes('astrologian') || jobLower.includes('sage')) {
    primaryStat = 'Mind';
    armorRole = 'Healing';
    accessoryRole = 'Healing';
    weaponType = jobLower.includes('white')
      ? 'Cane'
      : jobLower.includes('scholar')
      ? 'Codex'
      : jobLower.includes('astrologian')
      ? 'Planisphere'
      : 'Milpreves';
  } else if (jobLower.includes('black') || jobLower.includes('summoner') || jobLower.includes('red') || jobLower.includes('picto')) {
    primaryStat = 'Intelligence';
    armorRole = 'Casting';
    accessoryRole = 'Casting';
    weaponType = jobLower.includes('picto')
      ? 'Roundbrush'
      : jobLower.includes('red')
      ? 'Rapier'
      : jobLower.includes('summoner')
      ? 'Index'
      : 'Rod';
  } else if (jobLower.includes('monk') || jobLower.includes('samurai') || jobLower === 'mnk' || jobLower === 'sam') {
    primaryStat = 'Strength';
    armorRole = 'Striking';
    accessoryRole = 'Slaying';
    weaponType = jobLower.includes('samurai') ? 'Tachi' : 'Cesti';
  } else {
    // Dragoon / Reaper
    primaryStat = 'Strength';
    armorRole = 'Maiming';
    accessoryRole = 'Slaying';
    weaponType = jobLower.includes('reaper') ? 'War Scythe' : 'Spear';
  }

  // Extract exact role suffix from current item name if present (e.g. "of Scouting", "of Aiming", "of Fending")
  const roleMatch = (currentItemName || '').match(/of\s+(Fending|Maiming|Striking|Aiming|Scouting|Healing|Casting|Slaying)/i);
  const isAccessory = ['ears', 'neck', 'wrists', 'right_ring', 'left_ring'].includes(slotKey);
  const effectiveRoleSuffix = roleMatch ? roleMatch[1] : (isAccessory ? accessoryRole : armorRole);

  const pieceMap: Record<GearSlotKey, string> = {
    main_hand: weaponType,
    off_hand: 'Kite Shield',
    head: effectiveRoleSuffix === 'Scouting' || effectiveRoleSuffix === 'Aiming' ? 'Cap' : 'Helm',
    body: effectiveRoleSuffix === 'Scouting' || effectiveRoleSuffix === 'Striking' ? 'Jacket' : 'Cuirass',
    hands: effectiveRoleSuffix === 'Scouting' ? 'Clawtips' : 'Gauntlets',
    legs: effectiveRoleSuffix === 'Scouting' ? 'Brais' : 'Breeches',
    feet: 'Sabatons',
    soul_crystal: 'Soul Crystal',
    ears: 'Earrings',
    neck: 'Choker',
    wrists: 'Wristlet',
    right_ring: 'Ring',
    left_ring: 'Ring',
  };

  const pieceName = pieceMap[slotKey] || 'Gear';
  const upgrades: GearUpgradeOption[] = [];

  if (isWeapon) {
    // Weapon Progression -> Max ilvl 795
    if (currentIlvl < 770) {
      upgrades.push({
        targetItemName: `Courtly Lover's ${weaponType} (HQ)`,
        targetItemLevel: 770,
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
        targetItemName: `Bygone Brass ${weaponType}`,
        targetItemLevel: 780,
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
        : `Bygone Brass ${weaponType}`;
      upgrades.push({
        targetItemName: `Augmented ${baseWeaponName}`,
        targetItemLevel: 790,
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
        targetItemName: `AAC Heavyweight ${weaponType} (BiS)`,
        targetItemLevel: 795,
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
      targetItemName: `Courtly Lover's ${pieceName} of ${effectiveRoleSuffix} (HQ)`,
      targetItemLevel: 770,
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
      targetItemName: `Bygone Brass ${pieceName} of ${effectiveRoleSuffix}`,
      targetItemLevel: 780,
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
      : `Bygone Brass ${pieceName} of ${effectiveRoleSuffix}`;

    upgrades.push({
      targetItemName: `Augmented ${baseTomeName}`,
      targetItemLevel: 790,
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
        notes: 'Peak ilvl 790 Augmented Tomestone gear; pairs with AAC Heavyweight Savage pieces for BiS.',
      },
    });

    upgrades.push({
      targetItemName: `AAC Heavyweight ${pieceName} of ${effectiveRoleSuffix} (BiS)`,
      targetItemLevel: 790,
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
  const job = character.activeJob?.name ? initialProfile.name : 'Monk';
  const jobLower = job.toLowerCase();
  const charName = character.name || 'Warrior of Light';

  // Find the closest base archetype template
  let baseTemplate = PRESET_GEAR_SETS[1]; // default
  if (initialProfile.role === 'tank') {
    baseTemplate = PRESET_GEAR_SETS[0]; // Tank/Paladin
  } else if (initialProfile.role === 'magic_ranged' || initialProfile.role === 'healer') {
    baseTemplate = PRESET_GEAR_SETS[2]; // Caster/Pictomancer
  } else {
    baseTemplate = PRESET_GEAR_SETS[1]; // Viper/Melee/Monk
  }

  const photoUrl = character.portrait || character.avatar || 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fl0.jpg';

  const soulCrystalIcon = JOB_SOUL_CRYSTAL_ICONS[job] || 'https://xivapi.com/i/062000/062102.png';

  // 1. Check if we have LIVE equipped gear from Dalamud sync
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
    // Populate directly from live equipped dictionary or raw list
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

        const dynamicUpgrades = generateDynamicUpgradesForGear(slotKey, finalName, finalIlvl, job);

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
          : (rawEntry.name || rawEntry.itemName || (rawId ? `Item #${rawId}` : `${job} Gear`));
        const candidateIlvl = (resolved && resolved.itemLevel && resolved.itemLevel > 1 && resolved.itemLevel !== 400 && resolved.itemLevel !== 710)
          ? resolved.itemLevel
          : Number(rawEntry.itemLevel ?? rawEntry.ItemLevel);
        const itemLvl = inferGearItemLevel(name, candidateIlvl, slotKey, character.activeJob?.level || 100);
        const icon = (resolved && resolved.icon && !resolved.icon.includes('020000/020001.png'))
          ? resolved.icon
          : (rawEntry.icon || (rawId ? getSmartIconFallback(name, rawId) : SLOT_DEFAULT_ICONS[slotKey]));
        const isHQ = Boolean(rawEntry.isHQ || rawEntry.IsHQ);

        const dynamicUpgrades = generateDynamicUpgradesForGear(slotKey, name, itemLvl, job);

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
          sourceSummary: inferGearSourceSummary(name, itemLvl, slotKey),
          shortSummary: slotKey === 'soul_crystal' ? `Soul Crystal • Lv ${character.activeJob?.level || 100}` : undefined,
          upgrades: dynamicUpgrades,
        };
      }
    });

    // Ensure soul crystal is present for combat jobs
    if (!slots.soul_crystal && initialProfile.role !== 'crafter' && initialProfile.role !== 'gatherer') {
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

  // If no live equipped gear or missing slots, populate from archetype template
  if (Object.keys(slots).length < 5) {
    const level = character.activeJob?.level || 100;
    const isMergood = charName.toLowerCase().includes('mergood');

    slots.main_hand = {
      id: `${jobLower}-weapon`,
      name: isMergood ? "Courtly Lover's Twinfangs" : baseTemplate.slots.main_hand?.name || `Courtly Lover's ${job} Arm`,
      slot: 'main_hand',
      slotLabel: 'Main Hand',
      itemLevel: isMergood ? 770 : baseTemplate.slots.main_hand?.itemLevel || (level >= 100 ? 770 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F037000%2F037456_hr1.tex&format=png' : (baseTemplate.slots.main_hand?.icon || SLOT_DEFAULT_ICONS.main_hand),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'ilvl 770 • Patch 7.4 Mastercraft' : `ilvl ${level >= 100 ? 770 : level * 7}, Primary Stat +495`,
      upgrades: generateDynamicUpgradesForGear('main_hand', isMergood ? "Courtly Lover's Twinfangs" : `Courtly Lover's ${job} Arm`, level >= 100 ? 770 : level * 7, job),
    };

    slots.head = {
      id: `${jobLower}-head`,
      name: isMergood ? 'Bygone Brass Cap of Scouting' : baseTemplate.slots.head?.name || 'Bygone Brass Headgear',
      slot: 'head',
      slotLabel: 'Head',
      itemLevel: isMergood ? 780 : (level >= 100 ? 780 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F056000%2F056920_hr1.tex&format=png' : (baseTemplate.slots.head?.icon || SLOT_DEFAULT_ICONS.head),
      gameTag: 'FFXIV',
      shortSummary: 'ilvl 780 • Tomestones of Mnemonics',
      upgrades: generateDynamicUpgradesForGear('head', isMergood ? 'Bygone Brass Cap of Scouting' : 'Bygone Brass Headgear', level >= 100 ? 780 : level * 7, job),
    };

    slots.body = {
      id: `${jobLower}-body`,
      name: isMergood ? 'Bygone Brass Jacket of Scouting' : baseTemplate.slots.body?.name || 'Bygone Brass Cuirass',
      slot: 'body',
      slotLabel: 'Body',
      itemLevel: isMergood ? 780 : (level >= 100 ? 780 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057340_hr1.tex&format=png' : (baseTemplate.slots.body?.icon || SLOT_DEFAULT_ICONS.body),
      gameTag: 'FFXIV',
      shortSummary: 'ilvl 780 • Tomestones of Mnemonics',
      upgrades: generateDynamicUpgradesForGear('body', isMergood ? 'Bygone Brass Jacket of Scouting' : 'Bygone Brass Cuirass', level >= 100 ? 780 : level * 7, job),
    };

    slots.hands = {
      id: `${jobLower}-hands`,
      name: isMergood ? 'Bygone Brass Clawtips of Scouting' : baseTemplate.slots.hands?.name || 'Bygone Brass Gauntlets',
      slot: 'hands',
      slotLabel: 'Hands',
      itemLevel: isMergood ? 780 : (level >= 100 ? 780 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F056000%2F056423_hr1.tex&format=png' : (baseTemplate.slots.hands?.icon || SLOT_DEFAULT_ICONS.hands),
      gameTag: 'FFXIV',
      shortSummary: 'ilvl 780 • Tomestones of Mnemonics',
      upgrades: generateDynamicUpgradesForGear('hands', isMergood ? 'Bygone Brass Clawtips of Scouting' : 'Bygone Brass Gauntlets', level >= 100 ? 780 : level * 7, job),
    };

    slots.legs = {
      id: `${jobLower}-legs`,
      name: isMergood ? 'Bygone Brass Brais of Scouting' : baseTemplate.slots.legs?.name || 'Bygone Brass Brais',
      slot: 'legs',
      slotLabel: 'Legs',
      itemLevel: isMergood ? 780 : (level >= 100 ? 780 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057442_hr1.tex&format=png' : (baseTemplate.slots.legs?.icon || SLOT_DEFAULT_ICONS.legs),
      gameTag: 'FFXIV',
      shortSummary: 'ilvl 780 • Tomestones of Mnemonics',
      upgrades: generateDynamicUpgradesForGear('legs', isMergood ? 'Bygone Brass Brais of Scouting' : 'Bygone Brass Brais', level >= 100 ? 780 : level * 7, job),
    };

    slots.feet = {
      id: `${jobLower}-feet`,
      name: isMergood ? 'Bygone Brass Sabatons of Scouting' : baseTemplate.slots.feet?.name || 'Bygone Brass Sabatons',
      slot: 'feet',
      slotLabel: 'Feet',
      itemLevel: isMergood ? 780 : (level >= 100 ? 780 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057933_hr1.tex&format=png' : (baseTemplate.slots.feet?.icon || SLOT_DEFAULT_ICONS.feet),
      gameTag: 'FFXIV',
      shortSummary: 'ilvl 780 • Tomestones of Mnemonics',
      upgrades: generateDynamicUpgradesForGear('feet', isMergood ? 'Bygone Brass Sabatons of Scouting' : 'Bygone Brass Sabatons', level >= 100 ? 780 : level * 7, job),
    };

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

    slots.ears = {
      id: `${jobLower}-ears`,
      name: isMergood ? "Courtly Lover's Earrings of Aiming" : baseTemplate.slots.ears?.name || "Courtly Lover's Earrings",
      slot: 'ears',
      slotLabel: 'Earrings',
      itemLevel: isMergood ? 770 : (level >= 100 ? 770 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F055000%2F055565_hr1.tex&format=png' : (baseTemplate.slots.ears?.icon || SLOT_DEFAULT_ICONS.ears),
      gameTag: 'FFXIV',
      shortSummary: 'ilvl 770 • Patch 7.4 Mastercraft',
      upgrades: generateDynamicUpgradesForGear('ears', isMergood ? "Courtly Lover's Earrings of Aiming" : "Courtly Lover's Earrings", level >= 100 ? 770 : level * 7, job),
    };

    slots.neck = {
      id: `${jobLower}-neck`,
      name: isMergood ? "Courtly Lover's Choker of Aiming" : baseTemplate.slots.neck?.name || "Courtly Lover's Choker",
      slot: 'neck',
      slotLabel: 'Necklace',
      itemLevel: isMergood ? 770 : (level >= 100 ? 770 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F055000%2F055110_hr1.tex&format=png' : (baseTemplate.slots.neck?.icon || SLOT_DEFAULT_ICONS.neck),
      gameTag: 'FFXIV',
      shortSummary: 'ilvl 770 • Patch 7.4 Mastercraft',
      upgrades: generateDynamicUpgradesForGear('neck', isMergood ? "Courtly Lover's Choker of Aiming" : "Courtly Lover's Choker", level >= 100 ? 770 : level * 7, job),
    };

    slots.wrists = {
      id: `${jobLower}-wrists`,
      name: isMergood ? "Courtly Lover's Wristlet of Aiming" : baseTemplate.slots.wrists?.name || "Courtly Lover's Wristlet",
      slot: 'wrists',
      slotLabel: 'Bracelets',
      itemLevel: isMergood ? 770 : (level >= 100 ? 770 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F055000%2F055908_hr1.tex&format=png' : (baseTemplate.slots.wrists?.icon || SLOT_DEFAULT_ICONS.wrists),
      gameTag: 'FFXIV',
      shortSummary: 'ilvl 770 • Patch 7.4 Mastercraft',
      upgrades: generateDynamicUpgradesForGear('wrists', isMergood ? "Courtly Lover's Wristlet of Aiming" : "Courtly Lover's Wristlet", level >= 100 ? 770 : level * 7, job),
    };

    slots.right_ring = {
      id: `${jobLower}-right-ring`,
      name: isMergood ? "Courtly Lover's Ring of Aiming" : baseTemplate.slots.right_ring?.name || "Courtly Lover's Ring",
      slot: 'right_ring',
      slotLabel: 'Right Ring',
      itemLevel: isMergood ? 770 : (level >= 100 ? 770 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F054000%2F054761_hr1.tex&format=png' : (baseTemplate.slots.right_ring?.icon || SLOT_DEFAULT_ICONS.right_ring),
      gameTag: 'FFXIV',
      shortSummary: 'ilvl 770 • Patch 7.4 Mastercraft',
      upgrades: generateDynamicUpgradesForGear('right_ring', isMergood ? "Courtly Lover's Ring of Aiming" : "Courtly Lover's Ring", level >= 100 ? 770 : level * 7, job),
    };

    slots.left_ring = {
      id: `${jobLower}-left-ring`,
      name: isMergood ? "Courtly Lover's Ring of Aiming" : baseTemplate.slots.left_ring?.name || 'Bygone Brass Ring',
      slot: 'left_ring',
      slotLabel: 'Left Ring',
      itemLevel: isMergood ? 770 : (level >= 100 ? 780 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F054000%2F054761_hr1.tex&format=png' : (baseTemplate.slots.left_ring?.icon || SLOT_DEFAULT_ICONS.left_ring),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'ilvl 770 • Patch 7.4 Mastercraft' : 'ilvl 780 • Tomestones of Mnemonics',
      upgrades: generateDynamicUpgradesForGear('left_ring', isMergood ? "Courtly Lover's Ring of Aiming" : 'Bygone Brass Ring', level >= 100 ? 770 : level * 7, job),
    };

    if (jobLower.includes('paladin')) {
      slots.off_hand = {
        id: 'pld-shield',
        name: "Courtly Lover's Shield",
        slot: 'off_hand',
        slotLabel: 'Off Hand',
        itemLevel: level >= 100 ? 770 : 660,
        equipLevel: level,
        rarity: 'rare',
        icon: SLOT_DEFAULT_ICONS.off_hand,
        gameTag: 'FFXIV',
        shortSummary: 'Block Strength 850',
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

  // Calculate dynamic average item level
  const nonCrystalSlots = Object.entries(slots).filter(([key, s]) => key !== 'soul_crystal' && Boolean(s && s.itemLevel && s.itemLevel > 1));
  const avgIL = nonCrystalSlots.length > 0
    ? Math.round(nonCrystalSlots.reduce((sum, [, s]) => sum + (s?.itemLevel || 0), 0) / nonCrystalSlots.length)
    : (baseTemplate.averageItemLevel || 715);

  const activeLv = character.activeJob?.level || 100;
  const usesDex =
    resolvedProfile.statCategory === 'phys_ranged' ||
    resolvedProfile.statCategory === 'melee_dex';
  const usesInt = resolvedProfile.statCategory === 'caster';
  const usesMnd = resolvedProfile.statCategory === 'healer';
  const isTank = resolvedProfile.statCategory === 'tank';
  const isHealer = resolvedProfile.statCategory === 'healer';
  const isCrafter = resolvedProfile.statCategory === 'crafter';
  const isGatherer = resolvedProfile.statCategory === 'gatherer';

  const ilScale = avgIL >= 700 ? Math.max(0.9, avgIL / 775) : Math.max(0.25, avgIL / 775);
  const lvScale = activeLv >= 100 ? 1 : Math.max(0.2, activeLv / 100);
  const combinedScale = ilScale * lvScale;

  const computedDefaultStats = {
    hp: Math.round((isTank ? 248500 : isHealer || usesInt ? 156800 : 171450) * combinedScale),
    mp: 10000,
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
    job: resolvedProfile.name,
    jobAbbr,
    role,
    level: character.activeJob?.level || 100,
    server: character.server || 'Gilgamesh',
    datacenter: character.datacenter || 'Aether',
    title: character.title || character.freeCompany || (character.companyTag ? `«${character.companyTag}»` : 'The Final Witness'),
    avatarUrl: character.avatar || photoUrl,
    characterArtworkUrl: photoUrl,
    averageItemLevel: avgIL,
    statsHud,
    slots,
  };
}

export function getGearSetForCharacter(characterName: string, jobName: string): CharacterGearSet {
  // Check if there is an exact preset
  const match = PRESET_GEAR_SETS.find(
    (g) =>
      g.characterName.toLowerCase() === characterName.toLowerCase() ||
      g.job.toLowerCase() === jobName.toLowerCase()
  );
  if (match) return match;

  // Build dynamic gear set matching character & job
  return buildDynamicGearSetFromLodestone({
    id: 'default-active',
    name: characterName,
    server: characterName.toLowerCase().includes('mergood') ? 'Excalibur' : 'Gilgamesh',
    datacenter: characterName.toLowerCase().includes('mergood') ? 'Primal' : 'Aether',
    title: characterName.toLowerCase().includes('mergood') ? 'Drachen Forged' : 'The Final Witness',
    avatar: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fc0.jpg',
    portrait: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fl0.jpg',
    lastSynced: new Date().toISOString(),
    activeJob: {
      name: jobName || (characterName.toLowerCase().includes('mergood') ? 'Monk' : 'Viper'),
      level: characterName.toLowerCase().includes('mergood') ? 65 : 100,
      role: 'melee',
    },
  });
}
