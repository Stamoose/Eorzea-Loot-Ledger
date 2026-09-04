import { CharacterGearSet, GearItem, GearSlotKey, LodestoneCharacter } from '../types/ffxiv';
import { resolveItemSynchronous, getSmartIconFallback } from '../services/ffxivApiService';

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
        shortSummary: 'IL 660, Fending, Resil. +100',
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
        shortSummary: 'IL 660, STR +310, VIT +325',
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
        shortSummary: 'IL 660, Crit +150',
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
        shortSummary: 'IL 660, Det +140',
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
        shortSummary: 'IL 660, SkSpd +120',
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
        shortSummary: 'IL 665, DMG 145, STR +180',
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
        shortSummary: 'IL 665, BLOCK 1011, VIT +190',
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
        shortSummary: 'IL 660, Crit +108, Det +75',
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
        shortSummary: 'IL 660, Det +108, Tenacity +75',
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
        shortSummary: 'IL 660, Crit +108, SkSpd +75',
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
        shortSummary: 'IL 660, Crit +108, Det +75',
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
        shortSummary: 'IL 660, Crit +108, Direct Hit +75',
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
    averageItemLevel: 712,
    statsHud: {
      hp: 1420,
      mp: 390,
      str: 85,
      vit: 410,
      dex: 425,
      crit: 285,
      directHit: 210,
      det: 195,
      skillSpeed: 110,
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
        shortSummary: 'IL 710, DEX +265, Crit +195',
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
        shortSummary: 'IL 710, DEX +420, Crit +310',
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
        shortSummary: 'IL 720, DEX +287, Det +210',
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
        shortSummary: 'IL 710, DEX +420, Direct Hit +310',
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
        shortSummary: 'IL 710, DEX +265, Crit +195',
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
        shortSummary: 'IL 720, DMG 174, DEX +335',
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
        shortSummary: 'IL 710, DEX +200, Crit +145',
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
        shortSummary: 'IL 710, DEX +200, Direct Hit +145',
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
        shortSummary: 'IL 720, DEX +215, Crit +158',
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
        shortSummary: 'IL 710, DEX +200, Crit +145',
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
        shortSummary: 'IL 720, DEX +215, Det +158',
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
    averageItemLevel: 715,
    statsHud: {
      hp: 1350,
      mp: 1000,
      str: 45,
      vit: 390,
      int: 440,
      crit: 295,
      directHit: 225,
      det: 190,
      spellSpeed: 105,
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
        shortSummary: 'IL 710, INT +265, Crit +195',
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
        shortSummary: 'IL 720, INT +450, Crit +330',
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
        shortSummary: 'IL 710, INT +265, Det +195',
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
        shortSummary: 'IL 720, INT +450, Crit +330',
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
        shortSummary: 'IL 710, INT +265, Direct Hit +195',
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
        shortSummary: 'IL 710, Magic DMG 168, INT +315',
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
        shortSummary: 'IL 710, INT +200, Crit +145',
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
        shortSummary: 'IL 720, INT +215, Crit +158',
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
        shortSummary: 'IL 710, INT +200, Direct Hit +145',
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
        shortSummary: 'IL 710, INT +200, Crit +145',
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
        shortSummary: 'IL 720, INT +215, Det +158',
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

export function buildDynamicGearSetFromLodestone(character: LodestoneCharacter): CharacterGearSet {
  const job = character.activeJob?.name || 'Monk';
  const jobLower = job.toLowerCase();
  const charName = character.name || 'Warrior of Light';

  // Find the closest base archetype template
  let baseTemplate = PRESET_GEAR_SETS[1]; // default
  if (jobLower.includes('paladin') || jobLower.includes('warrior') || jobLower.includes('dark') || jobLower.includes('gunbreaker') || jobLower.includes('tank')) {
    baseTemplate = PRESET_GEAR_SETS[0]; // Tank/Paladin
  } else if (jobLower.includes('picto') || jobLower.includes('mage') || jobLower.includes('summoner') || jobLower.includes('caster') || jobLower.includes('healer') || jobLower.includes('sage') || jobLower.includes('scholar') || jobLower.includes('astrologian')) {
    baseTemplate = PRESET_GEAR_SETS[2]; // Caster/Pictomancer
  } else {
    baseTemplate = PRESET_GEAR_SETS[1]; // Viper/Melee/Monk
  }

  const role: 'tank' | 'healer' | 'melee' | 'phys_ranged' | 'magic_ranged' =
    character.activeJob?.role === 'tank'
      ? 'tank'
      : character.activeJob?.role === 'healer'
      ? 'healer'
      : character.activeJob?.role === 'magic_ranged'
      ? 'magic_ranged'
      : character.activeJob?.role === 'phys_ranged'
      ? 'phys_ranged'
      : 'melee';

  const abbrMap: Record<string, string> = {
    Viper: 'VPR',
    Paladin: 'PLD',
    Pictomancer: 'PCT',
    'Dark Knight': 'DRK',
    Warrior: 'WAR',
    Gunbreaker: 'GNB',
    'White Mage': 'WHM',
    Scholar: 'SCH',
    Astrologian: 'AST',
    Sage: 'SGE',
    Monk: 'MNK',
    Dragoon: 'DRG',
    Ninja: 'NIN',
    Samurai: 'SAM',
    Reaper: 'RPR',
    Bard: 'BRD',
    Machinist: 'MCH',
    Dancer: 'DNC',
    'Black Mage': 'BLM',
    Summoner: 'SMN',
    'Red Mage': 'RDM',
  };

  const jobAbbr = abbrMap[job] || job.substring(0, 3).toUpperCase();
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
        const finalIlvl = (resolved && resolved.itemLevel && resolved.itemLevel > 1)
          ? resolved.itemLevel
          : (directItem.itemLevel > 1 ? directItem.itemLevel : (character.activeJob?.level && character.activeJob.level >= 100 ? 750 : 710));

        slots[slotKey] = {
          ...directItem,
          id: directItem.id || `live-${slotKey}-${rawId || slotKey}`,
          itemId: rawId,
          name: finalName,
          slot: slotKey,
          icon: finalIcon,
          itemLevel: finalIlvl,
          equipLevel: (resolved && resolved.equipLevel && resolved.equipLevel > 0) ? resolved.equipLevel : (directItem.equipLevel || character.activeJob?.level || 100),
          rarity: (resolved && resolved.rarity as any) || directItem.rarity || 'rare',
          shortSummary: `IL ${finalIlvl} • Live In-Game Loadout`,
        };
      } else if (rawEntry) {
        const rawId = Number(rawEntry.itemId ?? rawEntry.ItemId ?? rawEntry.id);
        const resolved = (rawId && rawId > 0)
          ? resolveItemSynchronous(rawId, rawEntry.name || rawEntry.itemName, rawEntry.isHQ || rawEntry.IsHQ, rawEntry.icon, rawEntry.itemLevel, 'Gear & Glamour')
          : null;

        const name = (resolved && resolved.name && !resolved.name.startsWith('Item #'))
          ? resolved.name
          : (rawEntry.name || rawEntry.itemName || (rawId ? `Item #${rawId}` : `${job} Gear`));
        const itemLvl = (resolved && resolved.itemLevel && resolved.itemLevel > 1)
          ? resolved.itemLevel
          : (Number(rawEntry.itemLevel ?? rawEntry.ItemLevel) || (character.activeJob?.level && character.activeJob.level >= 100 ? 750 : 710));
        const icon = (resolved && resolved.icon && !resolved.icon.includes('020000/020001.png'))
          ? resolved.icon
          : (rawEntry.icon || (rawId ? getSmartIconFallback(name, rawId) : SLOT_DEFAULT_ICONS[slotKey]));
        const isHQ = Boolean(rawEntry.isHQ || rawEntry.IsHQ);

        slots[slotKey] = {
          id: `live-${slotKey}-${rawId}`,
          itemId: rawId,
          name,
          slot: slotKey,
          slotLabel: slotKey.replace('_', ' ').toUpperCase(),
          itemLevel: itemLvl,
          equipLevel: (resolved && resolved.equipLevel && resolved.equipLevel > 0) ? resolved.equipLevel : (character.activeJob?.level || 100),
          rarity: (resolved && resolved.rarity as any) || 'rare',
          icon,
          isHQ,
          gameTag: 'FFXIV',
          shortSummary: `IL ${itemLvl} • Live In-Game Loadout`,
          upgrades: baseTemplate.slots[slotKey]?.upgrades || [],
        };
      }
    });

    // Ensure soul crystal is present
    if (!slots.soul_crystal) {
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
        shortSummary: `Job Crystal: Master of the ${job}`,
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
      name: isMergood ? 'Augmented Shire Cesti' : baseTemplate.slots.main_hand?.name || `${job} Weapon`,
      slot: 'main_hand',
      slotLabel: 'Main Hand',
      itemLevel: isMergood ? 270 : baseTemplate.slots.main_hand?.itemLevel || (level >= 100 ? 710 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://www.garlandtools.org/files/icons/item/31116.png' : (baseTemplate.slots.main_hand?.icon || SLOT_DEFAULT_ICONS.main_hand),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'IL 270, STR +142, Crit +136' : `IL ${level >= 100 ? 710 : level * 7}, Primary Stat +280`,
      upgrades: baseTemplate.slots.main_hand?.upgrades || [],
    };

    slots.head = {
      id: `${jobLower}-head`,
      name: isMergood ? "Augmented Shire Pankratiast's Headband" : baseTemplate.slots.head?.name || "Archeo Kingdom Circlet",
      slot: 'head',
      slotLabel: 'Head',
      itemLevel: isMergood ? 270 : (level >= 100 ? 710 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://www.garlandtools.org/files/icons/item/40733.png' : (baseTemplate.slots.head?.icon || SLOT_DEFAULT_ICONS.head),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'IL 270, STR +81, Crit +78' : 'IL 710, Primary +265, Crit +195',
      upgrades: baseTemplate.slots.head?.upgrades || [],
    };

    slots.body = {
      id: `${jobLower}-body`,
      name: isMergood ? "Augmented Shire Pankratiast's Jacket" : baseTemplate.slots.body?.name || "Archeo Kingdom Gambison",
      slot: 'body',
      slotLabel: 'Body',
      itemLevel: isMergood ? 270 : (level >= 100 ? 710 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://www.garlandtools.org/files/icons/item/43311.png' : (baseTemplate.slots.body?.icon || SLOT_DEFAULT_ICONS.body),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'IL 270, STR +132, Det +124' : 'IL 710, Primary +420, Crit +310',
      upgrades: baseTemplate.slots.body?.upgrades || [],
    };

    slots.hands = {
      id: `${jobLower}-hands`,
      name: isMergood ? "Augmented Shire Pankratiast's Gloves" : baseTemplate.slots.hands?.name || "Quetzalli Gloves",
      slot: 'hands',
      slotLabel: 'Hands',
      itemLevel: isMergood ? 270 : (level >= 100 ? 720 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://www.garlandtools.org/files/icons/item/44482.png' : (baseTemplate.slots.hands?.icon || SLOT_DEFAULT_ICONS.hands),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'IL 270, STR +81, Direct Hit +78' : 'IL 720, Primary +287, Det +210',
      upgrades: baseTemplate.slots.hands?.upgrades || [],
    };

    slots.legs = {
      id: `${jobLower}-legs`,
      name: isMergood ? "Augmented Shire Pankratiast's Hose" : baseTemplate.slots.legs?.name || "Archeo Kingdom Hose",
      slot: 'legs',
      slotLabel: 'Legs',
      itemLevel: isMergood ? 270 : (level >= 100 ? 710 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://www.garlandtools.org/files/icons/item/45839.png' : (baseTemplate.slots.legs?.icon || SLOT_DEFAULT_ICONS.legs),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'IL 270, STR +132, Crit +128' : 'IL 710, Primary +420, Det +215',
      upgrades: baseTemplate.slots.legs?.upgrades || [],
    };

    slots.feet = {
      id: `${jobLower}-feet`,
      name: isMergood ? "Augmented Shire Pankratiast's Boots" : baseTemplate.slots.feet?.name || "Archeo Kingdom Boots",
      slot: 'feet',
      slotLabel: 'Feet',
      itemLevel: isMergood ? 270 : (level >= 100 ? 710 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://www.garlandtools.org/files/icons/item/46655.png' : (baseTemplate.slots.feet?.icon || SLOT_DEFAULT_ICONS.feet),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'IL 270, STR +81, Crit +78' : 'IL 710, Primary +265, Crit +195',
      upgrades: baseTemplate.slots.feet?.upgrades || [],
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
      shortSummary: `Job Crystal: Master of the ${job}`,
      upgrades: [],
    };

    slots.ears = {
      id: `${jobLower}-ears`,
      name: isMergood ? "Augmented Shire Pankratiast's Earring" : baseTemplate.slots.ears?.name || "Archeo Kingdom Earring",
      slot: 'ears',
      slotLabel: 'Earrings',
      itemLevel: isMergood ? 270 : (level >= 100 ? 710 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://www.garlandtools.org/files/icons/item/55378.png' : (baseTemplate.slots.ears?.icon || SLOT_DEFAULT_ICONS.ears),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'IL 270, STR +61, Crit +58' : 'IL 710, Primary +198, Crit +146',
      upgrades: baseTemplate.slots.ears?.upgrades || [],
    };

    slots.neck = {
      id: `${jobLower}-neck`,
      name: isMergood ? "Augmented Shire Pankratiast's Choker" : baseTemplate.slots.neck?.name || "Quetzalli Choker",
      slot: 'neck',
      slotLabel: 'Necklace',
      itemLevel: isMergood ? 270 : (level >= 100 ? 720 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://www.garlandtools.org/files/icons/item/54954.png' : (baseTemplate.slots.neck?.icon || SLOT_DEFAULT_ICONS.neck),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'IL 270, STR +61, Det +58' : 'IL 720, Primary +215, Crit +155',
      upgrades: baseTemplate.slots.neck?.upgrades || [],
    };

    slots.wrists = {
      id: `${jobLower}-wrists`,
      name: isMergood ? "Augmented Shire Pankratiast's Bracelets" : baseTemplate.slots.wrists?.name || "Archeo Kingdom Wristband",
      slot: 'wrists',
      slotLabel: 'Bracelets',
      itemLevel: isMergood ? 270 : (level >= 100 ? 710 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://www.garlandtools.org/files/icons/item/55755.png' : (baseTemplate.slots.wrists?.icon || SLOT_DEFAULT_ICONS.wrists),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'IL 270, STR +61, Direct Hit +58' : 'IL 710, Primary +198, Det +146',
      upgrades: baseTemplate.slots.wrists?.upgrades || [],
    };

    slots.right_ring = {
      id: `${jobLower}-right-ring`,
      name: isMergood ? "Augmented Shire Pankratiast's Ring" : baseTemplate.slots.right_ring?.name || "Archeo Kingdom Ring",
      slot: 'right_ring',
      slotLabel: 'Right Ring',
      itemLevel: isMergood ? 270 : (level >= 100 ? 710 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://www.garlandtools.org/files/icons/item/54605.png' : (baseTemplate.slots.right_ring?.icon || SLOT_DEFAULT_ICONS.right_ring),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'IL 270, STR +61, Crit +58' : 'IL 710, Primary +198, Crit +146',
      upgrades: baseTemplate.slots.right_ring?.upgrades || [],
    };

    slots.left_ring = {
      id: `${jobLower}-left-ring`,
      name: isMergood ? "Shire Pankratiast's Ring" : baseTemplate.slots.left_ring?.name || "Quetzalli Ring",
      slot: 'left_ring',
      slotLabel: 'Left Ring',
      itemLevel: isMergood ? 260 : (level >= 100 ? 720 : level * 7),
      equipLevel: level,
      rarity: 'rare',
      icon: isMergood ? 'https://www.garlandtools.org/files/icons/item/54605.png' : (baseTemplate.slots.left_ring?.icon || SLOT_DEFAULT_ICONS.left_ring),
      gameTag: 'FFXIV',
      shortSummary: isMergood ? 'IL 260, STR +56, Det +54' : 'IL 720, Primary +215, Det +155',
      upgrades: baseTemplate.slots.left_ring?.upgrades || [],
    };

    if (jobLower.includes('paladin')) {
      slots.off_hand = {
        id: 'pld-shield',
        name: 'Augmented Radiant Kite Shield',
        slot: 'off_hand',
        slotLabel: 'Off Hand',
        itemLevel: level >= 100 ? 710 : 660,
        equipLevel: level,
        rarity: 'rare',
        icon: SLOT_DEFAULT_ICONS.off_hand,
        gameTag: 'FFXIV',
        shortSummary: 'Block Strength 850',
        upgrades: [],
      };
    }
  }

  // Calculate dynamic average item level
  const nonCrystalSlots = Object.entries(slots).filter(([key, s]) => key !== 'soul_crystal' && Boolean(s && s.itemLevel && s.itemLevel > 1));
  const avgIL = nonCrystalSlots.length > 0
    ? Math.round(nonCrystalSlots.reduce((sum, [, s]) => sum + (s?.itemLevel || 0), 0) / nonCrystalSlots.length)
    : (baseTemplate.averageItemLevel || 715);

  const statsHud = character.stats ? {
    hp: character.stats.hp || 145000,
    mp: character.stats.mp || 10000,
    str: character.stats.str || 4200,
    vit: character.stats.vit || 4600,
    crit: character.stats.crit || 2800,
    directHit: character.stats.directHit || 1950,
    det: character.stats.det || 2400,
    skillSpeed: character.stats.skillSpeed || 980,
  } : { ...baseTemplate.statsHud };

  return {
    id: `lodestone-${character.id || 'active'}`,
    characterName: charName,
    job,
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
