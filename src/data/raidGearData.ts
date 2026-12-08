import { ExpansionName, EXPANSION_ORDER } from './relicSeriesData';

export type RaidCurrencyMode = 'normal' | 'savage' | 'alliance';

export type RaidRewardSlotType =
  | 'Weapon'
  | 'Head'
  | 'Body'
  | 'Hands'
  | 'Legs'
  | 'Feet'
  | 'Accessory'
  | 'Belt / Misc'
  | 'Upgrade'
  | 'Mount / Misc';

export interface RaidTurnInOption {
  id: string;
  gearName: string;
  slotType: RaidRewardSlotType;
  costPerTurnIn: number;
  rewardIlvl: number;
  notes?: string;
  unobtainable?: boolean;
  retiredPatch?: string;
}

export interface RaidCurrencyDefinition {
  itemId: number;
  name: string;
  icon: string;
  mode: RaidCurrencyMode;
  sourceFloor: string;
  turnIns: RaidTurnInOption[];
  unobtainable?: boolean;
  retiredPatch?: string;
}

export interface RaidTierDefinition {
  id: string;
  title: string;
  subtitle: string;
  expansion: ExpansionName;
  patchRange: string;
  raidType: 'Normal & Savage' | 'Alliance Raid';
  ilvlRange: string;
  vendorNpc: string;
  vendorLocation: string;
  currencies: RaidCurrencyDefinition[];
}

const xivIcon = (folder: string, file: string): string =>
  `https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F${folder}%2F${file}_hr1.tex&format=png`;

export const RAID_TIER_CATALOG: RaidTierDefinition[] = [
  // =========================================================================
  // DAWNTRAIL (7.05 – 7.4)
  // =========================================================================
  {
    id: 'dt-aac-heavyweight',
    title: 'The Arcadion · AAC Heavyweight (M9–M12)',
    subtitle: 'Dawntrail Final 8-Player Raid Tier',
    expansion: 'Dawntrail',
    patchRange: '7.4',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 770 Normal · ilvl 790 / 795 Savage',
    vendorNpc: 'Hhihwi',
    vendorLocation: 'Solution Nine (X: 8.7, Y: 13.4)',
    currencies: [
      {
        itemId: 49749,
        name: 'Heavy Holohelm',
        icon: xivIcon('026000', '026686'),
        mode: 'normal',
        sourceFloor: 'M9N–M12N',
        turnIns: [
          {
            id: 'dt-hw-helm',
            gearName: 'Heavyweight Head Armor Coffer',
            slotType: 'Head',
            costPerTurnIn: 2,
            rewardIlvl: 770,
          },
        ],
      },
      {
        itemId: 49750,
        name: 'Heavy Holoarmor',
        icon: xivIcon('026000', '026687'),
        mode: 'normal',
        sourceFloor: 'M11N–M12N',
        turnIns: [
          {
            id: 'dt-hw-body',
            gearName: 'Heavyweight Body Armor Coffer',
            slotType: 'Body',
            costPerTurnIn: 4,
            rewardIlvl: 770,
          },
        ],
      },
      {
        itemId: 49751,
        name: 'Heavy Hologauntlets',
        icon: xivIcon('026000', '026688'),
        mode: 'normal',
        sourceFloor: 'M9N–M11N',
        turnIns: [
          {
            id: 'dt-hw-hands',
            gearName: 'Heavyweight Hand Armor Coffer',
            slotType: 'Hands',
            costPerTurnIn: 2,
            rewardIlvl: 770,
          },
        ],
      },
      {
        itemId: 49752,
        name: 'Heavy Holotrousers',
        icon: xivIcon('026000', '026689'),
        mode: 'normal',
        sourceFloor: 'M11N–M12N',
        turnIns: [
          {
            id: 'dt-hw-legs',
            gearName: 'Heavyweight Leg Armor Coffer',
            slotType: 'Legs',
            costPerTurnIn: 4,
            rewardIlvl: 770,
          },
        ],
      },
      {
        itemId: 49753,
        name: 'Heavy Hologreaves',
        icon: xivIcon('026000', '026690'),
        mode: 'normal',
        sourceFloor: 'M9N–M11N',
        turnIns: [
          {
            id: 'dt-hw-feet',
            gearName: 'Heavyweight Foot Armor Coffer',
            slotType: 'Feet',
            costPerTurnIn: 2,
            rewardIlvl: 770,
          },
        ],
      },
      {
        itemId: 49754,
        name: 'Heavy Holoring',
        icon: xivIcon('026000', '026691'),
        mode: 'normal',
        sourceFloor: 'M9N–M10N',
        turnIns: [
          {
            id: 'dt-hw-acc',
            gearName: 'Heavyweight Accessory (Earring / Necklace / Bracelet / Ring)',
            slotType: 'Accessory',
            costPerTurnIn: 1,
            rewardIlvl: 770,
          },
        ],
      },
      {
        itemId: 49755,
        name: 'Heavy Holoblade',
        icon: xivIcon('026000', '026692'),
        mode: 'normal',
        sourceFloor: 'M12N (Weekly)',
        turnIns: [
          {
            id: 'dt-hw-utome',
            gearName: 'Universal Tomestone 3.0 (For ilvl 780 Tomestone Weapon)',
            slotType: 'Weapon',
            costPerTurnIn: 7,
            rewardIlvl: 780,
            notes: 'Plus 500 Tomestones of Mnemonics at Uah\'shepya',
          },
        ],
      },
      {
        itemId: 49760,
        name: 'AAC Illustrated: HW Edition I',
        icon: xivIcon('026000', '026457'),
        mode: 'savage',
        sourceFloor: 'M9S (Savage)',
        turnIns: [
          {
            id: 'dt-hw-s-acc',
            gearName: 'Grand Champion Accessory (Earring / Necklace / Bracelet / Ring)',
            slotType: 'Accessory',
            costPerTurnIn: 3,
            rewardIlvl: 790,
          },
        ],
      },
      {
        itemId: 49761,
        name: 'AAC Illustrated: HW Edition II',
        icon: xivIcon('026000', '026458'),
        mode: 'savage',
        sourceFloor: 'M10S (Savage)',
        turnIns: [
          {
            id: 'dt-hw-s-hhf',
            gearName: 'Grand Champion Head / Hands / Feet Armor',
            slotType: 'Head',
            costPerTurnIn: 4,
            rewardIlvl: 790,
          },
          {
            id: 'dt-hw-s-glaze',
            gearName: 'Thundersteeping Glaze (Tomestone Accessory Upgrade)',
            slotType: 'Upgrade',
            costPerTurnIn: 3,
            rewardIlvl: 790,
          },
        ],
      },
      {
        itemId: 49762,
        name: 'AAC Illustrated: HW Edition III',
        icon: xivIcon('026000', '026459'),
        mode: 'savage',
        sourceFloor: 'M11S (Savage)',
        turnIns: [
          {
            id: 'dt-hw-s-legs',
            gearName: 'Grand Champion Leg Armor',
            slotType: 'Legs',
            costPerTurnIn: 6,
            rewardIlvl: 790,
          },
          {
            id: 'dt-hw-s-twine',
            gearName: 'Thundersteeped Twine (Tomestone Armor Upgrade)',
            slotType: 'Upgrade',
            costPerTurnIn: 4,
            rewardIlvl: 790,
          },
          {
            id: 'dt-hw-s-solvent',
            gearName: 'Thundersteeped Solvent (Tomestone Weapon Upgrade)',
            slotType: 'Upgrade',
            costPerTurnIn: 4,
            rewardIlvl: 790,
          },
        ],
      },
      {
        itemId: 49763,
        name: 'AAC Illustrated: HW Edition IV',
        icon: xivIcon('026000', '026460'),
        mode: 'savage',
        sourceFloor: 'M12S (Savage)',
        turnIns: [
          {
            id: 'dt-hw-s-weapon',
            gearName: 'Grand Champion Weapon Coffer',
            slotType: 'Weapon',
            costPerTurnIn: 8,
            rewardIlvl: 795,
          },
          {
            id: 'dt-hw-s-body',
            gearName: 'Grand Champion Body Armor',
            slotType: 'Body',
            costPerTurnIn: 6,
            rewardIlvl: 790,
          },
          {
            id: 'dt-hw-s-mount',
            gearName: 'Lowrider T1RANT Identification Key',
            slotType: 'Mount / Misc',
            costPerTurnIn: 0,
            rewardIlvl: 1,
            notes: '4th Floor Savage Coffer / Direct Drop',
          },
        ],
      },
    ],
  },

  {
    id: 'dt-aac-cruiserweight',
    title: 'The Arcadion · AAC Cruiserweight (M5–M8)',
    subtitle: 'Dawntrail Second 8-Player Raid Tier',
    expansion: 'Dawntrail',
    patchRange: '7.2',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 740 Normal · ilvl 760 / 765 Savage',
    vendorNpc: 'Hhihwi',
    vendorLocation: 'Solution Nine (X: 8.7, Y: 13.4)',
    currencies: [
      {
        itemId: 46721,
        name: 'Cruiser Holohelm',
        icon: xivIcon('026000', '026672'),
        mode: 'normal',
        sourceFloor: 'M5N–M8N',
        turnIns: [
          {
            id: 'dt-cw-helm',
            gearName: 'Cruiserweight Head Armor Piece',
            slotType: 'Head',
            costPerTurnIn: 2,
            rewardIlvl: 740,
          },
        ],
      },
      {
        itemId: 46722,
        name: 'Cruiser Holosurcoat',
        icon: xivIcon('026000', '026673'),
        mode: 'normal',
        sourceFloor: 'M7N–M8N',
        turnIns: [
          {
            id: 'dt-cw-body',
            gearName: 'Cruiserweight Body Armor Piece',
            slotType: 'Body',
            costPerTurnIn: 4,
            rewardIlvl: 740,
          },
        ],
      },
      {
        itemId: 46723,
        name: 'Cruiser Hologauntlets',
        icon: xivIcon('026000', '026674'),
        mode: 'normal',
        sourceFloor: 'M5N–M7N',
        turnIns: [
          {
            id: 'dt-cw-hands',
            gearName: 'Cruiserweight Hand Armor Piece',
            slotType: 'Hands',
            costPerTurnIn: 2,
            rewardIlvl: 740,
          },
        ],
      },
      {
        itemId: 46724,
        name: 'Cruiser Holotrousers',
        icon: xivIcon('026000', '026675'),
        mode: 'normal',
        sourceFloor: 'M7N–M8N',
        turnIns: [
          {
            id: 'dt-cw-legs',
            gearName: 'Cruiserweight Leg Armor Piece',
            slotType: 'Legs',
            costPerTurnIn: 4,
            rewardIlvl: 740,
          },
        ],
      },
      {
        itemId: 46725,
        name: 'Cruiser Holosabatons',
        icon: xivIcon('026000', '026676'),
        mode: 'normal',
        sourceFloor: 'M5N–M7N',
        turnIns: [
          {
            id: 'dt-cw-feet',
            gearName: 'Cruiserweight Foot Armor Piece',
            slotType: 'Feet',
            costPerTurnIn: 2,
            rewardIlvl: 740,
          },
        ],
      },
      {
        itemId: 46726,
        name: 'Cruiser Holobrooch',
        icon: xivIcon('026000', '026677'),
        mode: 'normal',
        sourceFloor: 'M5N–M6N',
        turnIns: [
          {
            id: 'dt-cw-acc',
            gearName: 'Cruiserweight Accessory (Earring / Necklace / Bracelet / Ring)',
            slotType: 'Accessory',
            costPerTurnIn: 1,
            rewardIlvl: 740,
          },
        ],
      },
      {
        itemId: 46727,
        name: 'Cruiser Holosaber',
        icon: xivIcon('026000', '026678'),
        mode: 'normal',
        sourceFloor: 'M8N (Weekly)',
        turnIns: [
          {
            id: 'dt-cw-utome',
            gearName: 'Universal Tomestone 2.0 (For ilvl 750 Historia Weapon)',
            slotType: 'Weapon',
            costPerTurnIn: 4,
            rewardIlvl: 750,
            notes: 'Unlocked to 4 per weapon once Savage/Catch-up eases',
          },
        ],
      },
      {
        itemId: 46732,
        name: 'AAC Illustrated: CW Edition I',
        icon: xivIcon('026000', '026457'),
        mode: 'savage',
        sourceFloor: 'M5S (Savage)',
        turnIns: [
          {
            id: 'dt-cw-s-acc',
            gearName: 'Babyface Champion Accessory',
            slotType: 'Accessory',
            costPerTurnIn: 3,
            rewardIlvl: 760,
          },
        ],
      },
      {
        itemId: 46733,
        name: 'AAC Illustrated: CW Edition II',
        icon: xivIcon('026000', '026458'),
        mode: 'savage',
        sourceFloor: 'M6S (Savage)',
        turnIns: [
          {
            id: 'dt-cw-s-hhf',
            gearName: 'Babyface Champion Head / Hands / Feet Armor',
            slotType: 'Head',
            costPerTurnIn: 4,
            rewardIlvl: 760,
          },
          {
            id: 'dt-cw-s-glaze',
            gearName: 'Evercharged Glaze (Accessory Upgrade)',
            slotType: 'Upgrade',
            costPerTurnIn: 3,
            rewardIlvl: 760,
          },
        ],
      },
      {
        itemId: 46734,
        name: 'AAC Illustrated: CW Edition III',
        icon: xivIcon('026000', '026459'),
        mode: 'savage',
        sourceFloor: 'M7S (Savage)',
        turnIns: [
          {
            id: 'dt-cw-s-legs',
            gearName: 'Babyface Champion Leg Armor',
            slotType: 'Legs',
            costPerTurnIn: 6,
            rewardIlvl: 760,
          },
          {
            id: 'dt-cw-s-twine',
            gearName: 'Evercharged Twine / Evercharged Ester',
            slotType: 'Upgrade',
            costPerTurnIn: 4,
            rewardIlvl: 760,
          },
        ],
      },
      {
        itemId: 46735,
        name: 'AAC Illustrated: CW Edition IV',
        icon: xivIcon('026000', '026460'),
        mode: 'savage',
        sourceFloor: 'M8S (Savage)',
        turnIns: [
          {
            id: 'dt-cw-s-weapon',
            gearName: 'Babyface Champion Weapon',
            slotType: 'Weapon',
            costPerTurnIn: 8,
            rewardIlvl: 765,
          },
          {
            id: 'dt-cw-s-body',
            gearName: 'Babyface Champion Body Armor',
            slotType: 'Body',
            costPerTurnIn: 6,
            rewardIlvl: 760,
          },
          {
            id: 'dt-cw-s-mount',
            gearName: 'Air-wheeler A9 Identification Key',
            slotType: 'Mount / Misc',
            costPerTurnIn: 0,
            rewardIlvl: 1,
            notes: '4th Floor Savage Coffer / Direct Drop',
          },
        ],
      },
    ],
  },

  {
    id: 'dt-aac-light-heavyweight',
    title: 'The Arcadion · AAC Light-heavyweight (M1–M4)',
    subtitle: 'Dawntrail Opening 8-Player Raid Tier',
    expansion: 'Dawntrail',
    patchRange: '7.05',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 710 Normal · ilvl 730 / 735 Savage',
    vendorNpc: 'Hhihwi',
    vendorLocation: 'Solution Nine (X: 8.7, Y: 13.4)',
    currencies: [
      {
        itemId: 43541,
        name: 'Light-heavy Holohelm',
        icon: xivIcon('026000', '026653'),
        mode: 'normal',
        sourceFloor: 'M1N–M4N',
        turnIns: [
          {
            id: 'dt-lhw-helm',
            gearName: 'Light-heavyweight Head Armor Piece',
            slotType: 'Head',
            costPerTurnIn: 2,
            rewardIlvl: 710,
          },
        ],
      },
      {
        itemId: 43542,
        name: 'Light-heavy Holoarmor',
        icon: xivIcon('026000', '026654'),
        mode: 'normal',
        sourceFloor: 'M3N–M4N',
        turnIns: [
          {
            id: 'dt-lhw-body',
            gearName: 'Light-heavyweight Body Armor Piece',
            slotType: 'Body',
            costPerTurnIn: 4,
            rewardIlvl: 710,
          },
        ],
      },
      {
        itemId: 43543,
        name: 'Light-heavy Hologauntlets',
        icon: xivIcon('026000', '026655'),
        mode: 'normal',
        sourceFloor: 'M1N–M3N',
        turnIns: [
          {
            id: 'dt-lhw-hands',
            gearName: 'Light-heavyweight Hand Armor Piece',
            slotType: 'Hands',
            costPerTurnIn: 2,
            rewardIlvl: 710,
          },
        ],
      },
      {
        itemId: 43544,
        name: 'Light-heavy Holochausses',
        icon: xivIcon('026000', '026656'),
        mode: 'normal',
        sourceFloor: 'M3N–M4N',
        turnIns: [
          {
            id: 'dt-lhw-legs',
            gearName: 'Light-heavyweight Leg Armor Piece',
            slotType: 'Legs',
            costPerTurnIn: 4,
            rewardIlvl: 710,
          },
        ],
      },
      {
        itemId: 43545,
        name: 'Light-heavy Hologreaves',
        icon: xivIcon('026000', '026657'),
        mode: 'normal',
        sourceFloor: 'M1N–M3N',
        turnIns: [
          {
            id: 'dt-lhw-feet',
            gearName: 'Light-heavyweight Foot Armor Piece',
            slotType: 'Feet',
            costPerTurnIn: 2,
            rewardIlvl: 710,
          },
        ],
      },
      {
        itemId: 43546,
        name: 'Light-heavy Holoearring',
        icon: xivIcon('026000', '026658'),
        mode: 'normal',
        sourceFloor: 'M1N–M2N',
        turnIns: [
          {
            id: 'dt-lhw-acc',
            gearName: 'Light-heavyweight Accessory (Earring / Necklace / Bracelet / Ring)',
            slotType: 'Accessory',
            costPerTurnIn: 1,
            rewardIlvl: 710,
          },
        ],
      },
      {
        itemId: 43547,
        name: 'Light-heavy Holoblade',
        icon: xivIcon('026000', '026659'),
        mode: 'normal',
        sourceFloor: 'M4N',
        turnIns: [
          {
            id: 'dt-lhw-utome',
            gearName: 'Universal Tomestone (For ilvl 720 Quetzalli Weapon)',
            slotType: 'Weapon',
            costPerTurnIn: 4,
            rewardIlvl: 720,
          },
        ],
      },
      {
        itemId: 43549,
        name: 'AAC Illustrated: LHW Edition I',
        icon: xivIcon('026000', '026457'),
        mode: 'savage',
        sourceFloor: 'M1S (Savage)',
        turnIns: [
          {
            id: 'dt-lhw-s-acc',
            gearName: 'Dark-horse Champion Accessory',
            slotType: 'Accessory',
            costPerTurnIn: 3,
            rewardIlvl: 730,
          },
        ],
      },
      {
        itemId: 43550,
        name: 'AAC Illustrated: LHW Edition II',
        icon: xivIcon('026000', '026458'),
        mode: 'savage',
        sourceFloor: 'M2S (Savage)',
        turnIns: [
          {
            id: 'dt-lhw-s-hhf',
            gearName: 'Dark-horse Champion Head / Hands / Feet Armor',
            slotType: 'Head',
            costPerTurnIn: 4,
            rewardIlvl: 730,
          },
          {
            id: 'dt-lhw-s-glaze',
            gearName: 'Surgelight Glaze (Accessory Upgrade)',
            slotType: 'Upgrade',
            costPerTurnIn: 3,
            rewardIlvl: 730,
          },
        ],
      },
      {
        itemId: 43551,
        name: 'AAC Illustrated: LHW Edition III',
        icon: xivIcon('026000', '026459'),
        mode: 'savage',
        sourceFloor: 'M3S (Savage)',
        turnIns: [
          {
            id: 'dt-lhw-s-legs',
            gearName: 'Dark-horse Champion Leg Armor',
            slotType: 'Legs',
            costPerTurnIn: 6,
            rewardIlvl: 730,
          },
          {
            id: 'dt-lhw-s-twine',
            gearName: 'Surgelight Twine / Surgelight Solvent',
            slotType: 'Upgrade',
            costPerTurnIn: 4,
            rewardIlvl: 730,
          },
        ],
      },
      {
        itemId: 43552,
        name: 'AAC Illustrated: LHW Edition IV',
        icon: xivIcon('026000', '026460'),
        mode: 'savage',
        sourceFloor: 'M4S (Savage)',
        turnIns: [
          {
            id: 'dt-lhw-s-weapon',
            gearName: 'Dark-horse Champion Weapon Coffer',
            slotType: 'Weapon',
            costPerTurnIn: 8,
            rewardIlvl: 735,
          },
          {
            id: 'dt-lhw-s-body',
            gearName: 'Dark-horse Champion Body Armor',
            slotType: 'Body',
            costPerTurnIn: 6,
            rewardIlvl: 730,
          },
          {
            id: 'dt-lhw-s-mount',
            gearName: 'Monowheel S1 Identification Key',
            slotType: 'Mount / Misc',
            costPerTurnIn: 0,
            rewardIlvl: 1,
            notes: '4th Floor Savage Coffer / Direct Drop',
          },
        ],
      },
    ],
  },

  {
    id: 'dt-echoes-vanadiel',
    title: "Echoes of Vana'diel · Alliance Raid Coins",
    subtitle: '24-Player Alliance Raid Upgrade Currency',
    expansion: 'Dawntrail',
    patchRange: '7.1 – 7.3',
    raidType: 'Alliance Raid',
    ilvlRange: 'ilvl 730 / 760 / 790 Augmented Tomestone Upgrades',
    vendorNpc: 'Uahuka',
    vendorLocation: 'Solution Nine (X: 8.6, Y: 13.5)',
    currencies: [
      {
        itemId: 44549,
        name: 'Ordelle Coin',
        icon: xivIcon('026000', '026342'),
        mode: 'alliance',
        sourceFloor: 'Jeuno: The First Walk',
        turnIns: [
          {
            id: 'dt-alliance-ordelle-aug',
            gearName: 'Surgelight Twine / Glaze / Solvent (ilvl 730 Quetzalli Upgrade)',
            slotType: 'Upgrade',
            costPerTurnIn: 1,
            rewardIlvl: 730,
          },
        ],
      },
      {
        itemId: 46978,
        name: 'Montiont Coin',
        icon: xivIcon('026000', '026345'),
        mode: 'alliance',
        sourceFloor: "San d'Oria: The Second Walk",
        turnIns: [
          {
            id: 'dt-alliance-montiont-aug',
            gearName: 'Evercharged Twine / Glaze / Ester (ilvl 760 Historia Upgrade)',
            slotType: 'Upgrade',
            costPerTurnIn: 1,
            rewardIlvl: 760,
            notes: '1 Ordelle Coin + 1 Montiont Coin per catalyst',
          },
        ],
      },
      {
        itemId: 50888,
        name: 'Ranperre Coin',
        icon: xivIcon('026000', '026349'),
        mode: 'alliance',
        sourceFloor: "Echoes of Vana'diel Finale",
        turnIns: [
          {
            id: 'dt-alliance-ranperre-aug',
            gearName: 'Thundersteeped Twine / Glaze / Solvent (ilvl 790 Bygone Brass Upgrade)',
            slotType: 'Upgrade',
            costPerTurnIn: 1,
            rewardIlvl: 790,
            notes: '1 Ordelle + 1 Montiont + 1 Ranperre Coin per catalyst',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // ENDWALKER (6.05 – 6.5)
  // =========================================================================
  {
    id: 'ew-anabaseios',
    title: 'Pandæmonium · Anabaseios (P9–P12)',
    subtitle: 'Endwalker Final 8-Player Raid Tier',
    expansion: 'Endwalker',
    patchRange: '6.4',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 640 Normal · ilvl 660 / 665 Savage',
    vendorNpc: 'Djole / Mylenie',
    vendorLocation: 'Radz-at-Han (X: 10.3, Y: 9.7) / Labyrinthos',
    currencies: [
      {
        itemId: 40297,
        name: 'Unsung Helm of Anabaseios',
        icon: xivIcon('040000', '040043'),
        mode: 'normal',
        sourceFloor: 'P9N–P12N',
        turnIns: [
          { id: 'ew-ana-helm', gearName: 'Anabaseios Head Armor Piece', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 640 },
        ],
      },
      {
        itemId: 40298,
        name: 'Unsung Armor of Anabaseios',
        icon: xivIcon('048000', '048087'),
        mode: 'normal',
        sourceFloor: 'P11N–P12N',
        turnIns: [
          { id: 'ew-ana-body', gearName: 'Anabaseios Body Armor Piece', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 640 },
        ],
      },
      {
        itemId: 40299,
        name: 'Unsung Gauntlets of Anabaseios',
        icon: xivIcon('048000', '048662'),
        mode: 'normal',
        sourceFloor: 'P9N–P11N',
        turnIns: [
          { id: 'ew-ana-hands', gearName: 'Anabaseios Hand Armor Piece', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 640 },
        ],
      },
      {
        itemId: 40300,
        name: 'Unsung Chausses of Anabaseios',
        icon: xivIcon('047000', '047610'),
        mode: 'normal',
        sourceFloor: 'P11N–P12N',
        turnIns: [
          { id: 'ew-ana-legs', gearName: 'Anabaseios Leg Armor Piece', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 640 },
        ],
      },
      {
        itemId: 40301,
        name: 'Unsung Greaves of Anabaseios',
        icon: xivIcon('047000', '047025'),
        mode: 'normal',
        sourceFloor: 'P9N–P11N',
        turnIns: [
          { id: 'ew-ana-feet', gearName: 'Anabaseios Foot Armor Piece', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 640 },
        ],
      },
      {
        itemId: 40302,
        name: 'Unsung Ring of Anabaseios',
        icon: xivIcon('054000', '054405'),
        mode: 'normal',
        sourceFloor: 'P9N–P10N',
        turnIns: [
          { id: 'ew-ana-acc', gearName: 'Anabaseios Accessory Piece', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 640 },
        ],
      },
      {
        itemId: 40317,
        name: 'Unsung Blade of Anabaseios',
        icon: xivIcon('030000', '030534'),
        mode: 'normal',
        sourceFloor: 'P12N',
        turnIns: [
          { id: 'ew-ana-weap', gearName: 'Hermetic Tomestone (For ilvl 650 Credendum Weapon)', slotType: 'Weapon', costPerTurnIn: 4, rewardIlvl: 650, unobtainable: true, retiredPatch: '7.0' },
        ],
      },
      {
        itemId: 40303,
        name: 'Anabaseios Mythos I',
        icon: xivIcon('026000', '026450'),
        mode: 'savage',
        sourceFloor: 'P9S (Savage)',
        turnIns: [
          { id: 'ew-ana-s-acc', gearName: 'Ascension Accessory', slotType: 'Accessory', costPerTurnIn: 3, rewardIlvl: 660 },
        ],
      },
      {
        itemId: 40304,
        name: 'Anabaseios Mythos II',
        icon: xivIcon('026000', '026451'),
        mode: 'savage',
        sourceFloor: 'P10S (Savage)',
        turnIns: [
          { id: 'ew-ana-s-hhf', gearName: 'Ascension Head / Hands / Feet Armor', slotType: 'Head', costPerTurnIn: 4, rewardIlvl: 660 },
          { id: 'ew-ana-s-glaze', gearName: 'Divine Shine (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 3, rewardIlvl: 660 },
        ],
      },
      {
        itemId: 40305,
        name: 'Anabaseios Mythos III',
        icon: xivIcon('026000', '026452'),
        mode: 'savage',
        sourceFloor: 'P11S (Savage)',
        turnIns: [
          { id: 'ew-ana-s-legs', gearName: 'Ascension Leg Armor', slotType: 'Legs', costPerTurnIn: 6, rewardIlvl: 660 },
          { id: 'ew-ana-s-twine', gearName: 'Divine Twine / Divine Solvent', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 660 },
        ],
      },
      {
        itemId: 40306,
        name: 'Anabaseios Mythos IV',
        icon: xivIcon('026000', '026453'),
        mode: 'savage',
        sourceFloor: 'P12S (Savage)',
        turnIns: [
          { id: 'ew-ana-s-weapon', gearName: 'Ascension Weapon Coffer', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 665 },
          { id: 'ew-ana-s-body', gearName: 'Ascension Body Armor', slotType: 'Body', costPerTurnIn: 6, rewardIlvl: 660 },
          { id: 'ew-ana-s-mount', gearName: 'Megaloambystoma Horn', slotType: 'Mount / Misc', costPerTurnIn: 0, rewardIlvl: 1, notes: '4th Floor Savage Coffer / Direct Drop' },
        ],
      },
    ],
  },

  {
    id: 'ew-abyssos',
    title: 'Pandæmonium · Abyssos (P5–P8)',
    subtitle: 'Endwalker Second 8-Player Raid Tier',
    expansion: 'Endwalker',
    patchRange: '6.2',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 610 Normal · ilvl 630 / 635 Savage',
    vendorNpc: 'Djole / Mylenie',
    vendorLocation: 'Radz-at-Han (X: 10.3, Y: 9.7)',
    currencies: [
      { itemId: 38375, name: 'Unsung Helm of Abyssos', icon: xivIcon('040000', '040351'), mode: 'normal', sourceFloor: 'P5N–P8N', turnIns: [{ id: 'ew-aby-helm', gearName: 'Purgatory Head Armor', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 610 }] },
      { itemId: 38376, name: 'Unsung Armor of Abyssos', icon: xivIcon('043000', '043136'), mode: 'normal', sourceFloor: 'P7N–P8N', turnIns: [{ id: 'ew-aby-body', gearName: 'Purgatory Body Armor', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 610 }] },
      { itemId: 38377, name: 'Unsung Gauntlets of Abyssos', icon: xivIcon('044000', '044056'), mode: 'normal', sourceFloor: 'P5N–P7N', turnIns: [{ id: 'ew-aby-hands', gearName: 'Purgatory Hand Armor', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 610 }] },
      { itemId: 38378, name: 'Unsung Chausses of Abyssos', icon: xivIcon('045000', '045006'), mode: 'normal', sourceFloor: 'P7N–P8N', turnIns: [{ id: 'ew-aby-legs', gearName: 'Purgatory Leg Armor', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 610 }] },
      { itemId: 38379, name: 'Unsung Greaves of Abyssos', icon: xivIcon('046000', '046101'), mode: 'normal', sourceFloor: 'P5N–P7N', turnIns: [{ id: 'ew-aby-feet', gearName: 'Purgatory Foot Armor', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 610 }] },
      { itemId: 38380, name: 'Unsung Ring of Abyssos', icon: xivIcon('054000', '054568'), mode: 'normal', sourceFloor: 'P5N–P6N', turnIns: [{ id: 'ew-aby-acc', gearName: 'Purgatory Accessory', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 610 }] },
      { itemId: 38385, name: 'Unsung Blade of Abyssos', icon: xivIcon('030000', '030409'), mode: 'normal', sourceFloor: 'P8N', turnIns: [{ id: 'ew-aby-weap', gearName: 'Ultralight Tomestone (ilvl 620 Lunar Envoy Weapon)', slotType: 'Weapon', costPerTurnIn: 4, rewardIlvl: 620, unobtainable: true, retiredPatch: '7.0' }] },
      { itemId: 38381, name: 'Abyssos Mythos I', icon: xivIcon('026000', '026450'), mode: 'savage', sourceFloor: 'P5S (Savage)', turnIns: [{ id: 'ew-aby-s-acc', gearName: 'Abyssos Accessory', slotType: 'Accessory', costPerTurnIn: 4, rewardIlvl: 630 }] },
      {
        itemId: 38382,
        name: 'Abyssos Mythos II',
        icon: xivIcon('026000', '026451'),
        mode: 'savage',
        sourceFloor: 'P6S (Savage)',
        turnIns: [
          { id: 'ew-aby-s-hhf', gearName: 'Abyssos Head / Hands / Feet Armor', slotType: 'Head', costPerTurnIn: 6, rewardIlvl: 630 },
          { id: 'ew-aby-s-glaze', gearName: 'Moonshine Shine (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 630 },
        ],
      },
      {
        itemId: 38383,
        name: 'Abyssos Mythos III',
        icon: xivIcon('026000', '026452'),
        mode: 'savage',
        sourceFloor: 'P7S (Savage)',
        turnIns: [
          { id: 'ew-aby-s-legs', gearName: 'Abyssos Leg Armor', slotType: 'Legs', costPerTurnIn: 8, rewardIlvl: 630 },
          { id: 'ew-aby-s-twine', gearName: 'Moonshine Twine / Moonshine Brine', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 630 },
        ],
      },
      {
        itemId: 38384,
        name: 'Abyssos Mythos IV',
        icon: xivIcon('026000', '026453'),
        mode: 'savage',
        sourceFloor: 'P8S (Savage)',
        turnIns: [
          { id: 'ew-aby-s-weapon', gearName: 'Abyssos Weapon', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 635 },
          { id: 'ew-aby-s-body', gearName: 'Abyssos Body Armor', slotType: 'Body', costPerTurnIn: 8, rewardIlvl: 630 },
          { id: 'ew-aby-s-mount', gearName: 'Sunforged Crystal', slotType: 'Mount / Misc', costPerTurnIn: 0, rewardIlvl: 1, notes: '4th Floor Savage Coffer / Direct Drop' },
        ],
      },
    ],
  },

  {
    id: 'ew-asphodelos',
    title: 'Pandæmonium · Asphodelos (P1–P4)',
    subtitle: 'Endwalker Opening 8-Player Raid Tier',
    expansion: 'Endwalker',
    patchRange: '6.05',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 580 Normal · ilvl 600 / 605 Savage',
    vendorNpc: 'Djole / Mylenie',
    vendorLocation: 'Radz-at-Han (X: 10.3, Y: 9.7)',
    currencies: [
      { itemId: 35817, name: 'Unsung Helm of Asphodelos', icon: xivIcon('040000', '040005'), mode: 'normal', sourceFloor: 'P1N–P4N', turnIns: [{ id: 'ew-asp-helm', gearName: 'Limbo Head Armor', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 580 }] },
      { itemId: 35818, name: 'Unsung Armor of Asphodelos', icon: xivIcon('048000', '048191'), mode: 'normal', sourceFloor: 'P3N–P4N', turnIns: [{ id: 'ew-asp-body', gearName: 'Limbo Body Armor', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 580 }] },
      { itemId: 35819, name: 'Unsung Gauntlets of Asphodelos', icon: xivIcon('048000', '048305'), mode: 'normal', sourceFloor: 'P1N–P3N', turnIns: [{ id: 'ew-asp-hands', gearName: 'Limbo Hand Armor', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 580 }] },
      { itemId: 35820, name: 'Unsung Chausses of Asphodelos', icon: xivIcon('045000', '045065'), mode: 'normal', sourceFloor: 'P3N–P4N', turnIns: [{ id: 'ew-asp-legs', gearName: 'Limbo Leg Armor', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 580 }] },
      { itemId: 35821, name: 'Unsung Greaves of Asphodelos', icon: xivIcon('047000', '047009'), mode: 'normal', sourceFloor: 'P1N–P3N', turnIns: [{ id: 'ew-asp-feet', gearName: 'Limbo Foot Armor', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 580 }] },
      { itemId: 35822, name: 'Unsung Ring of Asphodelos', icon: xivIcon('054000', '054574'), mode: 'normal', sourceFloor: 'P1N–P2N', turnIns: [{ id: 'ew-asp-acc', gearName: 'Limbo Accessory', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 580 }] },
      { itemId: 35827, name: 'Unsung Blade of Asphodelos', icon: xivIcon('030000', '030509'), mode: 'normal', sourceFloor: 'P4N', turnIns: [{ id: 'ew-asp-weap', gearName: 'Discal Tomestone (ilvl 590 Radiant Weapon)', slotType: 'Weapon', costPerTurnIn: 4, rewardIlvl: 590, unobtainable: true, retiredPatch: '7.0' }] },
      { itemId: 35823, name: 'Asphodelos Mythos I', icon: xivIcon('026000', '026450'), mode: 'savage', sourceFloor: 'P1S (Savage)', turnIns: [{ id: 'ew-asp-s-acc', gearName: 'Asphodelos Accessory', slotType: 'Accessory', costPerTurnIn: 4, rewardIlvl: 600 }] },
      {
        itemId: 35824,
        name: 'Asphodelos Mythos II',
        icon: xivIcon('026000', '026451'),
        mode: 'savage',
        sourceFloor: 'P2S (Savage)',
        turnIns: [
          { id: 'ew-asp-s-hhf', gearName: 'Asphodelos Head / Hands / Feet Armor', slotType: 'Head', costPerTurnIn: 6, rewardIlvl: 600 },
          { id: 'ew-asp-s-glaze', gearName: 'Radiant Coating (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 600 },
        ],
      },
      {
        itemId: 35825,
        name: 'Asphodelos Mythos III',
        icon: xivIcon('026000', '026452'),
        mode: 'savage',
        sourceFloor: 'P3S (Savage)',
        turnIns: [
          { id: 'ew-asp-s-legs', gearName: 'Asphodelos Leg Armor', slotType: 'Legs', costPerTurnIn: 8, rewardIlvl: 600 },
          { id: 'ew-asp-s-twine', gearName: 'Radiant Twine / Radiant Roborant', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 600 },
        ],
      },
      {
        itemId: 35826,
        name: 'Asphodelos Mythos IV',
        icon: xivIcon('026000', '026453'),
        mode: 'savage',
        sourceFloor: 'P4S (Savage)',
        turnIns: [
          { id: 'ew-asp-s-weapon', gearName: 'Asphodelos Weapon', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 605 },
          { id: 'ew-asp-s-body', gearName: 'Asphodelos Body Armor', slotType: 'Body', costPerTurnIn: 8, rewardIlvl: 600 },
          { id: 'ew-asp-s-mount', gearName: 'Demi-Phoinix Horn', slotType: 'Mount / Misc', costPerTurnIn: 0, rewardIlvl: 1, notes: '4th Floor Savage Coffer / Direct Drop' },
        ],
      },
    ],
  },

  {
    id: 'ew-myths-realm',
    title: 'Myths of the Realm · Alliance Raid Coins',
    subtitle: '24-Player Alliance Raid Upgrade Currency',
    expansion: 'Endwalker',
    patchRange: '6.1 – 6.5',
    raidType: 'Alliance Raid',
    ilvlRange: 'ilvl 600 / 630 / 660 Augmented Tomestone Upgrades',
    vendorNpc: 'Nesvaaz',
    vendorLocation: 'Radz-at-Han (X: 10.6, Y: 10.0)',
    currencies: [
      {
        itemId: 36820,
        name: 'Aglaia Coin',
        icon: xivIcon('026000', '026333'),
        mode: 'alliance',
        sourceFloor: 'Aglaia',
        turnIns: [{ id: 'ew-agl-aug', gearName: 'Radiant Twine / Ester / Roborant (ilvl 600 Upgrade)', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 600 }],
      },
      {
        itemId: 38950,
        name: 'Euphrosyne Coin',
        icon: xivIcon('026000', '026336'),
        mode: 'alliance',
        sourceFloor: 'Euphrosyne',
        turnIns: [{ id: 'ew-eup-aug', gearName: 'Moonshine Twine / Polish / Brine (ilvl 630 Upgrade)', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 630 }],
      },
      {
        itemId: 41380,
        name: 'Thaleia Coin',
        icon: xivIcon('026000', '026338'),
        mode: 'alliance',
        sourceFloor: 'Thaleia',
        turnIns: [{ id: 'ew-tha-aug', gearName: 'Divine Twine / Shine / Solvent (ilvl 660 Credendum Upgrade)', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 660 }],
      },
    ],
  },

  // =========================================================================
  // SHADOWBRINGERS (5.05 – 5.5)
  // =========================================================================
  {
    id: 'shb-edens-promise',
    title: "Eden's Promise (E9–E12)",
    subtitle: 'Shadowbringers Final 8-Player Raid Tier',
    expansion: 'Shadowbringers',
    patchRange: '5.4',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 510 Normal · ilvl 530 / 535 Savage',
    vendorNpc: 'Yhal Yal / Lewrey',
    vendorLocation: 'Eulmore (X: 10.0, Y: 11.5) / Amh Araeng',
    currencies: [
      { itemId: 32133, name: 'Helm of Lost Antiquity', icon: xivIcon('040000', '040281'), mode: 'normal', sourceFloor: 'E9N–E12N', turnIns: [{ id: 'shb-ep-helm', gearName: 'Edenmete Head Armor', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 510 }] },
      { itemId: 32134, name: 'Armor of Lost Antiquity', icon: xivIcon('048000', '048193'), mode: 'normal', sourceFloor: 'E11N–E12N', turnIns: [{ id: 'shb-ep-body', gearName: 'Edenmete Body Armor', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 510 }] },
      { itemId: 32135, name: 'Gauntlets of Lost Antiquity', icon: xivIcon('048000', '048502'), mode: 'normal', sourceFloor: 'E9N–E11N', turnIns: [{ id: 'shb-ep-hands', gearName: 'Edenmete Hand Armor', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 510 }] },
      { itemId: 32136, name: 'Chausses of Lost Antiquity', icon: xivIcon('045000', '045871'), mode: 'normal', sourceFloor: 'E11N–E12N', turnIns: [{ id: 'shb-ep-legs', gearName: 'Edenmete Leg Armor', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 510 }] },
      { itemId: 32137, name: 'Greaves of Lost Antiquity', icon: xivIcon('047000', '047129'), mode: 'normal', sourceFloor: 'E9N–E11N', turnIns: [{ id: 'shb-ep-feet', gearName: 'Edenmete Foot Armor', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 510 }] },
      { itemId: 32139, name: 'Bangle of Lost Antiquity', icon: xivIcon('054000', '054625'), mode: 'normal', sourceFloor: 'E9N–E10N', turnIns: [{ id: 'shb-ep-acc', gearName: 'Edenmete Accessory', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 510 }] },
      { itemId: 32155, name: 'Blade of Lost Antiquity', icon: xivIcon('030000', '030577'), mode: 'normal', sourceFloor: 'E12N', turnIns: [{ id: 'shb-ep-weap', gearName: 'Defragmented Tomestone (ilvl 520 Cryptlurker Weapon)', slotType: 'Weapon', costPerTurnIn: 4, rewardIlvl: 520, unobtainable: true, retiredPatch: '6.0' }] },
      { itemId: 32140, name: 'Book of Umbra', icon: xivIcon('026000', '026445'), mode: 'savage', sourceFloor: 'E9S (Savage)', turnIns: [{ id: 'shb-ep-s-acc', gearName: 'Edenmorn Accessory', slotType: 'Accessory', costPerTurnIn: 4, rewardIlvl: 530 }] },
      { itemId: 32141, name: 'Book of Litany', icon: xivIcon('026000', '026446'), mode: 'savage', sourceFloor: 'E10S (Savage)', turnIns: [{ id: 'shb-ep-s-hhf', gearName: 'Edenmorn Head / Hands / Feet', slotType: 'Head', costPerTurnIn: 6, rewardIlvl: 530 }, { id: 'shb-ep-s-glaze', gearName: 'Crypt Polish (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 530 }] },
      { itemId: 32142, name: 'Book of Anamorphosis', icon: xivIcon('026000', '026447'), mode: 'savage', sourceFloor: 'E11S (Savage)', turnIns: [{ id: 'shb-ep-s-legs', gearName: 'Edenmorn Leg Armor', slotType: 'Legs', costPerTurnIn: 8, rewardIlvl: 530 }, { id: 'shb-ep-s-twine', gearName: 'Crypt Twine / Crypt Ester', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 530 }] },
      { itemId: 32143, name: 'Book of Eternity', icon: xivIcon('026000', '026448'), mode: 'savage', sourceFloor: 'E12S (Savage)', turnIns: [{ id: 'shb-ep-s-weapon', gearName: 'Edenmorn Weapon', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 535 }, { id: 'shb-ep-s-body', gearName: 'Edenmorn Body Armor', slotType: 'Body', costPerTurnIn: 8, rewardIlvl: 530 }, { id: 'shb-ep-s-mount', gearName: 'Eden Crystal', slotType: 'Mount / Misc', costPerTurnIn: 0, rewardIlvl: 1, notes: '4th Floor Savage Coffer / Direct Drop' }] },
    ],
  },

  {
    id: 'shb-edens-verse',
    title: "Eden's Verse (E5–E8)",
    subtitle: 'Shadowbringers Second 8-Player Raid Tier',
    expansion: 'Shadowbringers',
    patchRange: '5.2',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 480 Normal · ilvl 500 / 505 Savage',
    vendorNpc: 'Yhal Yal / Ghul Gul',
    vendorLocation: 'Eulmore (X: 10.0, Y: 11.5)',
    currencies: [
      { itemId: 29020, name: 'Helm of Golden Antiquity', icon: xivIcon('040000', '040212'), mode: 'normal', sourceFloor: 'E5N–E8N', turnIns: [{ id: 'shb-ev-helm', gearName: 'Edencall Head Armor', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 480 }] },
      { itemId: 29021, name: 'Armor of Golden Antiquity', icon: xivIcon('048000', '048082'), mode: 'normal', sourceFloor: 'E7N–E8N', turnIns: [{ id: 'shb-ev-body', gearName: 'Edencall Body Armor', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 480 }] },
      { itemId: 29022, name: 'Gauntlets of Golden Antiquity', icon: xivIcon('048000', '048528'), mode: 'normal', sourceFloor: 'E5N–E7N', turnIns: [{ id: 'shb-ev-hands', gearName: 'Edencall Hand Armor', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 480 }] },
      { itemId: 29023, name: 'Chausses of Golden Antiquity', icon: xivIcon('047000', '047535'), mode: 'normal', sourceFloor: 'E7N–E8N', turnIns: [{ id: 'shb-ev-legs', gearName: 'Edencall Leg Armor', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 480 }] },
      { itemId: 29024, name: 'Greaves of Golden Antiquity', icon: xivIcon('046000', '046557'), mode: 'normal', sourceFloor: 'E5N–E7N', turnIns: [{ id: 'shb-ev-feet', gearName: 'Edencall Foot Armor', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 480 }] },
      { itemId: 29026, name: 'Bangle of Golden Antiquity', icon: xivIcon('054000', '054649'), mode: 'normal', sourceFloor: 'E5N–E6N', turnIns: [{ id: 'shb-ev-acc', gearName: 'Edencall Accessory', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 480 }] },
      { itemId: 29031, name: 'Blade of Golden Antiquity', icon: xivIcon('030000', '030517'), mode: 'normal', sourceFloor: 'E8N', turnIns: [{ id: 'shb-ev-weap', gearName: 'Ultrafine Tomestone (ilvl 490 Crystarium Weapon)', slotType: 'Weapon', costPerTurnIn: 4, rewardIlvl: 490, unobtainable: true, retiredPatch: '6.0' }] },
      { itemId: 29027, name: 'Book of Fulmination', icon: xivIcon('026000', '026445'), mode: 'savage', sourceFloor: 'E5S (Savage)', turnIns: [{ id: 'shb-ev-s-acc', gearName: 'Edenchoir Accessory', slotType: 'Accessory', costPerTurnIn: 4, rewardIlvl: 500 }] },
      { itemId: 29028, name: 'Book of Furor', icon: xivIcon('026000', '026446'), mode: 'savage', sourceFloor: 'E6S (Savage)', turnIns: [{ id: 'shb-ev-s-hhf', gearName: 'Edenchoir Head / Hands / Feet', slotType: 'Head', costPerTurnIn: 6, rewardIlvl: 500 }, { id: 'shb-ev-s-glaze', gearName: 'Crystalline Glaze (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 500 }] },
      { itemId: 29029, name: 'Book of Iconoclasm', icon: xivIcon('026000', '026447'), mode: 'savage', sourceFloor: 'E7S (Savage)', turnIns: [{ id: 'shb-ev-s-legs', gearName: 'Edenchoir Leg Armor', slotType: 'Legs', costPerTurnIn: 8, rewardIlvl: 500 }, { id: 'shb-ev-s-twine', gearName: 'Crystalline Twine / Crystalline Ester', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 500 }] },
      { itemId: 29030, name: 'Book of Refulgence', icon: xivIcon('026000', '026448'), mode: 'savage', sourceFloor: 'E8S (Savage)', turnIns: [{ id: 'shb-ev-s-weapon', gearName: 'Edenchoir Weapon', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 505 }, { id: 'shb-ev-s-body', gearName: 'Edenchoir Body Armor', slotType: 'Body', costPerTurnIn: 8, rewardIlvl: 500 }, { id: 'shb-ev-s-mount', gearName: 'Ramuh Crystal', slotType: 'Mount / Misc', costPerTurnIn: 0, rewardIlvl: 1, notes: '4th Floor Savage Coffer / Direct Drop' }] },
    ],
  },

  {
    id: 'shb-edens-gate',
    title: "Eden's Gate (E1–E4)",
    subtitle: 'Shadowbringers Opening 8-Player Raid Tier',
    expansion: 'Shadowbringers',
    patchRange: '5.05',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 450 Normal · ilvl 470 / 475 Savage',
    vendorNpc: 'Yhal Yal / Ghul Gul',
    vendorLocation: 'Eulmore (X: 10.0, Y: 11.5)',
    currencies: [
      { itemId: 27393, name: 'Helm of Early Antiquity', icon: xivIcon('040000', '040243'), mode: 'normal', sourceFloor: 'E1N–E4N', turnIns: [{ id: 'shb-eg-helm', gearName: 'Edengate Head Armor', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 450 }] },
      { itemId: 27394, name: 'Armor of Early Antiquity', icon: xivIcon('048000', '048200'), mode: 'normal', sourceFloor: 'E3N–E4N', turnIns: [{ id: 'shb-eg-body', gearName: 'Edengate Body Armor', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 450 }] },
      { itemId: 27395, name: 'Gauntlets of Early Antiquity', icon: xivIcon('048000', '048614'), mode: 'normal', sourceFloor: 'E1N–E3N', turnIns: [{ id: 'shb-eg-hands', gearName: 'Edengate Hand Armor', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 450 }] },
      { itemId: 27396, name: 'Chausses of Early Antiquity', icon: xivIcon('045000', '045798'), mode: 'normal', sourceFloor: 'E3N–E4N', turnIns: [{ id: 'shb-eg-legs', gearName: 'Edengate Leg Armor', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 450 }] },
      { itemId: 27397, name: 'Greaves of Early Antiquity', icon: xivIcon('046000', '046623'), mode: 'normal', sourceFloor: 'E1N–E3N', turnIns: [{ id: 'shb-eg-feet', gearName: 'Edengate Foot Armor', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 450 }] },
      { itemId: 27399, name: 'Bangle of Early Antiquity', icon: xivIcon('054000', '054614'), mode: 'normal', sourceFloor: 'E1N–E2N', turnIns: [{ id: 'shb-eg-acc', gearName: 'Edengate Accessory', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 450 }] },
      { itemId: 27404, name: 'Blade of Early Antiquity', icon: xivIcon('030000', '030616'), mode: 'normal', sourceFloor: 'E4N', turnIns: [{ id: 'shb-eg-weap', gearName: 'Lightweight Tomestone (ilvl 460 Deepshadow Weapon)', slotType: 'Weapon', costPerTurnIn: 4, rewardIlvl: 460, unobtainable: true, retiredPatch: '6.0' }] },
      { itemId: 27400, name: 'Book of Resurrection', icon: xivIcon('026000', '026445'), mode: 'savage', sourceFloor: 'E1S (Savage)', turnIns: [{ id: 'shb-eg-s-acc', gearName: 'Edengrace Accessory', slotType: 'Accessory', costPerTurnIn: 4, rewardIlvl: 470 }] },
      { itemId: 27401, name: 'Book of Descent', icon: xivIcon('026000', '026446'), mode: 'savage', sourceFloor: 'E2S (Savage)', turnIns: [{ id: 'shb-eg-s-hhf', gearName: 'Edengrace Head / Hands / Feet', slotType: 'Head', costPerTurnIn: 6, rewardIlvl: 470 }, { id: 'shb-eg-s-glaze', gearName: 'Deepshadow Coating (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 470 }] },
      { itemId: 27402, name: 'Book of Inundation', icon: xivIcon('026000', '026447'), mode: 'savage', sourceFloor: 'E3S (Savage)', turnIns: [{ id: 'shb-eg-s-legs', gearName: 'Edengrace Leg Armor', slotType: 'Legs', costPerTurnIn: 8, rewardIlvl: 470 }, { id: 'shb-eg-s-twine', gearName: 'Deepshadow Twine / Deepshadow Solvent', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 470 }] },
      { itemId: 27403, name: 'Book of Sepulture', icon: xivIcon('026000', '026448'), mode: 'savage', sourceFloor: 'E4S (Savage)', turnIns: [{ id: 'shb-eg-s-weapon', gearName: 'Edengrace Weapon', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 475 }, { id: 'shb-eg-s-body', gearName: 'Edengrace Body Armor', slotType: 'Body', costPerTurnIn: 8, rewardIlvl: 470 }, { id: 'shb-eg-s-mount', gearName: 'Skyslipper Key', slotType: 'Mount / Misc', costPerTurnIn: 0, rewardIlvl: 1, notes: '4th Floor Savage Coffer / Direct Drop' }] },
    ],
  },

  {
    id: 'shb-yorha-alliance',
    title: 'YoRHa: Dark Apocalypse · Alliance Coins',
    subtitle: '24-Player Alliance Raid Upgrade Currency',
    expansion: 'Shadowbringers',
    patchRange: '5.1 – 5.5',
    raidType: 'Alliance Raid',
    ilvlRange: 'ilvl 470 / 500 / 530 Augmented Upgrades',
    vendorNpc: 'Fathard',
    vendorLocation: 'Eulmore (X: 10.2, Y: 11.7)',
    currencies: [
      { itemId: 28632, name: 'Manufactured Coin', icon: xivIcon('026000', '026292'), mode: 'alliance', sourceFloor: 'Copied Factory', turnIns: [{ id: 'shb-yorha-mfg', gearName: 'Deepshadow Twine / Coating / Solvent', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 470 }] },
      { itemId: 30714, name: "Puppet's Coin", icon: xivIcon('026000', '026296'), mode: 'alliance', sourceFloor: "Puppets' Bunker", turnIns: [{ id: 'shb-yorha-pup', gearName: 'Crystalline Twine / Glaze / Ester', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 500 }] },
      { itemId: 33481, name: 'Breach Coin', icon: xivIcon('026000', '026299'), mode: 'alliance', sourceFloor: 'Tower at Paradigm\'s Breach', turnIns: [{ id: 'shb-yorha-br', gearName: 'Crypt Twine / Polish / Ester', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 530 }] },
    ],
  },

  // =========================================================================
  // STORMBLOOD (4.05 – 4.5)
  // =========================================================================
  {
    id: 'sb-alphascape',
    title: 'Omega · Alphascape (O9–O12)',
    subtitle: 'Stormblood Final 8-Player Raid Tier',
    expansion: 'Stormblood',
    patchRange: '4.4',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 380 Normal · ilvl 400 / 405 Savage',
    vendorNpc: 'Gelfradus',
    vendorLocation: 'Rhalgr\'s Reach (X: 13.7, Y: 12.0)',
    currencies: [
      { itemId: 23963, name: 'Alphascape Lens', icon: xivIcon('022000', '022676'), mode: 'normal', sourceFloor: 'O9N–O12N', turnIns: [{ id: 'sb-alp-helm', gearName: 'Omicron Head Armor', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 380 }] },
      { itemId: 23964, name: 'Alphascape Shaft', icon: xivIcon('023000', '023108'), mode: 'normal', sourceFloor: 'O11N–O12N', turnIns: [{ id: 'sb-alp-body', gearName: 'Omicron Body Armor', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 380 }] },
      { itemId: 23965, name: 'Alphascape Crank', icon: xivIcon('026000', '026288'), mode: 'normal', sourceFloor: 'O9N–O11N', turnIns: [{ id: 'sb-alp-hands', gearName: 'Omicron Hand Armor', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 380 }] },
      { itemId: 23966, name: 'Alphascape Spring', icon: xivIcon('020000', '020924'), mode: 'normal', sourceFloor: 'O11N–O12N', turnIns: [{ id: 'sb-alp-legs', gearName: 'Omicron Leg Armor', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 380 }] },
      { itemId: 23967, name: 'Alphascape Pedal', icon: xivIcon('020000', '020973'), mode: 'normal', sourceFloor: 'O9N–O11N', turnIns: [{ id: 'sb-alp-feet', gearName: 'Omicron Foot Armor', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 380 }] },
      { itemId: 23969, name: 'Alphascape Bolt', icon: xivIcon('021000', '021019'), mode: 'normal', sourceFloor: 'O9N–O10N', turnIns: [{ id: 'sb-alp-acc', gearName: 'Omicron Accessory', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 380 }] },
      { itemId: 23974, name: 'Alphascape Crystalloid', icon: xivIcon('026000', '026540'), mode: 'normal', sourceFloor: 'O12N', turnIns: [{ id: 'sb-alp-weap', gearName: 'Military-grade Tomestone (ilvl 390 Scaevan Weapon)', slotType: 'Weapon', costPerTurnIn: 4, rewardIlvl: 390, unobtainable: true, retiredPatch: '5.0' }] },
      { itemId: 23970, name: 'Alphascape Datalog v1.0', icon: xivIcon('026000', '026430'), mode: 'savage', sourceFloor: 'O9S (Savage)', turnIns: [{ id: 'sb-alp-s-acc', gearName: 'Omega Accessory', slotType: 'Accessory', costPerTurnIn: 4, rewardIlvl: 400 }] },
      { itemId: 23971, name: 'Alphascape Datalog v2.0', icon: xivIcon('026000', '026431'), mode: 'savage', sourceFloor: 'O10S (Savage)', turnIns: [{ id: 'sb-alp-s-hhf', gearName: 'Omega Head / Hands / Feet', slotType: 'Head', costPerTurnIn: 6, rewardIlvl: 400 }, { id: 'sb-alp-s-glaze', gearName: 'Scaevan Polish (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 400 }] },
      { itemId: 23972, name: 'Alphascape Datalog v3.0', icon: xivIcon('026000', '026432'), mode: 'savage', sourceFloor: 'O11S (Savage)', turnIns: [{ id: 'sb-alp-s-legs', gearName: 'Omega Leg Armor', slotType: 'Legs', costPerTurnIn: 8, rewardIlvl: 400 }, { id: 'sb-alp-s-twine', gearName: 'Scaevan Weave / Scaevan Ester', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 400 }] },
      { itemId: 23973, name: 'Alphascape Datalog v4.0', icon: xivIcon('026000', '026433'), mode: 'savage', sourceFloor: 'O12S (Savage)', turnIns: [{ id: 'sb-alp-s-weapon', gearName: 'Omega Weapon', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 405 }, { id: 'sb-alp-s-body', gearName: 'Omega Body Armor', slotType: 'Body', costPerTurnIn: 8, rewardIlvl: 400 }, { id: 'sb-alp-s-mount', gearName: 'Model O Identification Key', slotType: 'Mount / Misc', costPerTurnIn: 0, rewardIlvl: 1, notes: '4th Floor Savage Coffer / Direct Drop' }] },
    ],
  },

  {
    id: 'sb-sigmascape',
    title: 'Omega · Sigmascape (O5–O8)',
    subtitle: 'Stormblood Second 8-Player Raid Tier',
    expansion: 'Stormblood',
    patchRange: '4.2',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 350 Normal · ilvl 370 / 375 Savage',
    vendorNpc: 'Gelfradus',
    vendorLocation: 'Rhalgr\'s Reach (X: 13.7, Y: 12.0)',
    currencies: [
      { itemId: 21774, name: 'Sigmascape Lens', icon: xivIcon('022000', '022672'), mode: 'normal', sourceFloor: 'O5N–O8N', turnIns: [{ id: 'sb-sig-helm', gearName: 'Carborundum Head Armor', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 350 }] },
      { itemId: 21775, name: 'Sigmascape Shaft', icon: xivIcon('023000', '023101'), mode: 'normal', sourceFloor: 'O7N–O8N', turnIns: [{ id: 'sb-sig-body', gearName: 'Carborundum Body Armor', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 350 }] },
      { itemId: 21776, name: 'Sigmascape Crank', icon: xivIcon('026000', '026287'), mode: 'normal', sourceFloor: 'O5N–O7N', turnIns: [{ id: 'sb-sig-hands', gearName: 'Carborundum Hand Armor', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 350 }] },
      { itemId: 21777, name: 'Sigmascape Spring', icon: xivIcon('020000', '020922'), mode: 'normal', sourceFloor: 'O7N–O8N', turnIns: [{ id: 'sb-sig-legs', gearName: 'Carborundum Leg Armor', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 350 }] },
      { itemId: 21778, name: 'Sigmascape Pedal', icon: xivIcon('020000', '020972'), mode: 'normal', sourceFloor: 'O5N–O7N', turnIns: [{ id: 'sb-sig-feet', gearName: 'Carborundum Foot Armor', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 350 }] },
      { itemId: 21780, name: 'Sigmascape Bolt', icon: xivIcon('021000', '021018'), mode: 'normal', sourceFloor: 'O5N–O6N', turnIns: [{ id: 'sb-sig-acc', gearName: 'Carborundum Accessory', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 350 }] },
      { itemId: 21785, name: 'Sigmascape Crystalloid', icon: xivIcon('026000', '026528'), mode: 'normal', sourceFloor: 'O8N', turnIns: [{ id: 'sb-sig-weap', gearName: 'Prototype Tomestone (ilvl 360 Ryumyaku Weapon)', slotType: 'Weapon', costPerTurnIn: 4, rewardIlvl: 360, unobtainable: true, retiredPatch: '5.0' }] },
      { itemId: 21781, name: 'Sigmascape Datalog v1.0', icon: xivIcon('026000', '026430'), mode: 'savage', sourceFloor: 'O5S (Savage)', turnIns: [{ id: 'sb-sig-s-acc', gearName: 'Diamond Accessory', slotType: 'Accessory', costPerTurnIn: 4, rewardIlvl: 370 }] },
      { itemId: 21782, name: 'Sigmascape Datalog v2.0', icon: xivIcon('026000', '026431'), mode: 'savage', sourceFloor: 'O6S (Savage)', turnIns: [{ id: 'sb-sig-s-hhf', gearName: 'Diamond Head / Hands / Feet', slotType: 'Head', costPerTurnIn: 6, rewardIlvl: 370 }, { id: 'sb-sig-s-glaze', gearName: 'Ryumyaku Polish (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 370 }] },
      { itemId: 21783, name: 'Sigmascape Datalog v3.0', icon: xivIcon('026000', '026432'), mode: 'savage', sourceFloor: 'O7S (Savage)', turnIns: [{ id: 'sb-sig-s-legs', gearName: 'Diamond Leg Armor', slotType: 'Legs', costPerTurnIn: 8, rewardIlvl: 370 }, { id: 'sb-sig-s-twine', gearName: 'Ryumyaku Weave / Ryumyaku Solvent', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 370 }] },
      { itemId: 21784, name: 'Sigmascape Datalog v4.0', icon: xivIcon('026000', '026433'), mode: 'savage', sourceFloor: 'O8S (Savage)', turnIns: [{ id: 'sb-sig-s-weapon', gearName: 'Diamond Weapon', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 375 }, { id: 'sb-sig-s-body', gearName: 'Diamond Body Armor', slotType: 'Body', costPerTurnIn: 8, rewardIlvl: 370 }, { id: 'sb-sig-s-mount', gearName: 'Air Force Identification Key', slotType: 'Mount / Misc', costPerTurnIn: 0, rewardIlvl: 1, notes: '4th Floor Savage Coffer / Direct Drop' }] },
    ],
  },

  {
    id: 'sb-deltascape',
    title: 'Omega · Deltascape (O1–O4)',
    subtitle: 'Stormblood Opening 8-Player Raid Tier',
    expansion: 'Stormblood',
    patchRange: '4.05',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 320 Normal · ilvl 340 / 345 Savage',
    vendorNpc: 'Gelfradus',
    vendorLocation: 'Rhalgr\'s Reach (X: 13.7, Y: 12.0)',
    currencies: [
      { itemId: 19111, name: 'Deltascape Lens', icon: xivIcon('022000', '022665'), mode: 'normal', sourceFloor: 'O1N–O4N', turnIns: [{ id: 'sb-del-helm', gearName: 'Genta Head Armor', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 320 }] },
      { itemId: 19112, name: 'Deltascape Shaft', icon: xivIcon('023000', '023107'), mode: 'normal', sourceFloor: 'O3N–O4N', turnIns: [{ id: 'sb-del-body', gearName: 'Genta Body Armor', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 320 }] },
      { itemId: 19113, name: 'Deltascape Crank', icon: xivIcon('026000', '026279'), mode: 'normal', sourceFloor: 'O1N–O3N', turnIns: [{ id: 'sb-del-hands', gearName: 'Genta Hand Armor', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 320 }] },
      { itemId: 19114, name: 'Deltascape Spring', icon: xivIcon('020000', '020920'), mode: 'normal', sourceFloor: 'O3N–O4N', turnIns: [{ id: 'sb-del-legs', gearName: 'Genta Leg Armor', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 320 }] },
      { itemId: 19115, name: 'Deltascape Pedal', icon: xivIcon('020000', '020971'), mode: 'normal', sourceFloor: 'O1N–O3N', turnIns: [{ id: 'sb-del-feet', gearName: 'Genta Foot Armor', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 320 }] },
      { itemId: 19117, name: 'Deltascape Bolt', icon: xivIcon('021000', '021017'), mode: 'normal', sourceFloor: 'O1N–O2N', turnIns: [{ id: 'sb-del-acc', gearName: 'Genta Accessory', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 320 }] },
      { itemId: 19122, name: 'Deltascape Crystalloid', icon: xivIcon('026000', '026508'), mode: 'normal', sourceFloor: 'O4N', turnIns: [{ id: 'sb-del-weap', gearName: 'Lost Allagan Weapon Tomestone', slotType: 'Weapon', costPerTurnIn: 4, rewardIlvl: 330, unobtainable: true, retiredPatch: '5.0' }] },
      { itemId: 19118, name: 'Deltascape Datalog v1.0', icon: xivIcon('026000', '026430'), mode: 'savage', sourceFloor: 'O1S (Savage)', turnIns: [{ id: 'sb-del-s-acc', gearName: 'Genji Accessory', slotType: 'Accessory', costPerTurnIn: 4, rewardIlvl: 340 }] },
      { itemId: 19119, name: 'Deltascape Datalog v2.0', icon: xivIcon('026000', '026431'), mode: 'savage', sourceFloor: 'O2S (Savage)', turnIns: [{ id: 'sb-del-s-hhf', gearName: 'Genji Head / Hands / Feet', slotType: 'Head', costPerTurnIn: 6, rewardIlvl: 340 }, { id: 'sb-del-s-glaze', gearName: 'Lost Allagan Glaze (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 340 }] },
      { itemId: 19120, name: 'Deltascape Datalog v3.0', icon: xivIcon('026000', '026432'), mode: 'savage', sourceFloor: 'O3S (Savage)', turnIns: [{ id: 'sb-del-s-legs', gearName: 'Genji Leg Armor', slotType: 'Legs', costPerTurnIn: 8, rewardIlvl: 340 }, { id: 'sb-del-s-twine', gearName: 'Lost Allagan Twine / Ester', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 340 }] },
      { itemId: 19121, name: 'Deltascape Datalog v4.0', icon: xivIcon('026000', '026433'), mode: 'savage', sourceFloor: 'O4S (Savage)', turnIns: [{ id: 'sb-del-s-weapon', gearName: 'Genji Weapon', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 345 }, { id: 'sb-del-s-body', gearName: 'Genji Body Armor', slotType: 'Body', costPerTurnIn: 8, rewardIlvl: 340 }, { id: 'sb-del-s-mount', gearName: 'Alte Roite Prism', slotType: 'Mount / Misc', costPerTurnIn: 0, rewardIlvl: 1, notes: '4th Floor Savage Coffer / Direct Drop' }] },
    ],
  },

  {
    id: 'sb-ivalice-alliance',
    title: 'Return to Ivalice · Alliance Raid Coins',
    subtitle: '24-Player Alliance Raid Upgrade Currency',
    expansion: 'Stormblood',
    patchRange: '4.1 – 4.5',
    raidType: 'Alliance Raid',
    ilvlRange: 'ilvl 340 / 370 / 400 Augmented Upgrades',
    vendorNpc: 'Eschina',
    vendorLocation: 'Rhalgr\'s Reach (X: 13.9, Y: 11.8)',
    currencies: [
      { itemId: 21198, name: 'Rabanastran Coin', icon: xivIcon('026000', '026281'), mode: 'alliance', sourceFloor: 'Royal City of Rabanastre', turnIns: [{ id: 'sb-rab-coin', gearName: 'Lost Allagan Twine / Glaze', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 340 }] },
      { itemId: 23174, name: 'Gougan Coin', icon: xivIcon('026000', '026282'), mode: 'alliance', sourceFloor: 'Ridorana Lighthouse', turnIns: [{ id: 'sb-goug-coin', gearName: 'Ryumyaku Weave / Polish', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 370 }] },
      { itemId: 24798, name: 'Mullondeis Coin', icon: xivIcon('026000', '026283'), mode: 'alliance', sourceFloor: 'Orbonne Monastery', turnIns: [{ id: 'sb-orbonne-coin', gearName: 'Scaevan Weave / Polish', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 400 }] },
    ],
  },

  // =========================================================================
  // HEAVENSWARD (3.05 – 3.5)
  // =========================================================================
  {
    id: 'hw-alexander-creator',
    title: 'Alexander · The Creator (A9–A12)',
    subtitle: 'Heavensward Final 8-Player Raid Tier',
    expansion: 'Heavensward',
    patchRange: '3.4',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 250 Normal · ilvl 270 / 275 Savage',
    vendorNpc: 'Sabina',
    vendorLocation: 'Idyllshire (X: 5.7, Y: 5.3)',
    currencies: [
      { itemId: 16546, name: 'Tarnished Alexandrian Lens', icon: xivIcon('022000', '022662'), mode: 'normal', sourceFloor: 'A9N–A12N', turnIns: [{ id: 'hw-cre-helm', gearName: 'Alexandrian Prototype Head Armor', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 250 }] },
      { itemId: 16547, name: 'Tarnished Alexandrian Shaft', icon: xivIcon('023000', '023106'), mode: 'normal', sourceFloor: 'A11N–A12N', turnIns: [{ id: 'hw-cre-body', gearName: 'Alexandrian Prototype Body Armor', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 250 }] },
      { itemId: 16548, name: 'Tarnished Alexandrian Crank', icon: xivIcon('026000', '026278'), mode: 'normal', sourceFloor: 'A9N–A11N', turnIns: [{ id: 'hw-cre-hands', gearName: 'Alexandrian Prototype Hand Armor', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 250 }] },
      { itemId: 16549, name: 'Tarnished Alexandrian Spring', icon: xivIcon('020000', '020918'), mode: 'normal', sourceFloor: 'A11N–A12N', turnIns: [{ id: 'hw-cre-legs', gearName: 'Alexandrian Prototype Leg Armor', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 250 }] },
      { itemId: 16550, name: 'Tarnished Alexandrian Pedal', icon: xivIcon('020000', '020970'), mode: 'normal', sourceFloor: 'A9N–A11N', turnIns: [{ id: 'hw-cre-feet', gearName: 'Alexandrian Prototype Foot Armor', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 250 }] },
      { itemId: 16552, name: 'Tarnished Alexandrian Bolt', icon: xivIcon('021000', '021016'), mode: 'normal', sourceFloor: 'A9N–A10N', turnIns: [{ id: 'hw-cre-acc', gearName: 'Alexandrian Prototype Accessory', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 250 }] },
      { itemId: 16545, name: 'Alexandrian Gear', icon: xivIcon('025000', '025995'), mode: 'normal', sourceFloor: 'A12N', turnIns: [{ id: 'hw-cre-weap', gearName: 'Micro Tomestone (ilvl 260 Shire Weapon)', slotType: 'Weapon', costPerTurnIn: 4, rewardIlvl: 260, unobtainable: true, retiredPatch: '4.0' }] },
      { itemId: 16553, name: 'Alexandrian Manifesto - Page 1', icon: xivIcon('026000', '026426'), mode: 'savage', sourceFloor: 'A9S (Savage)', turnIns: [{ id: 'hw-cre-s-acc', gearName: 'Alexandrian Accessory', slotType: 'Accessory', costPerTurnIn: 4, rewardIlvl: 270 }] },
      { itemId: 16554, name: 'Alexandrian Manifesto - Page 2', icon: xivIcon('026000', '026427'), mode: 'savage', sourceFloor: 'A10S (Savage)', turnIns: [{ id: 'hw-cre-s-hhf', gearName: 'Alexandrian Head / Hands / Feet', slotType: 'Head', costPerTurnIn: 6, rewardIlvl: 270 }, { id: 'hw-cre-s-glaze', gearName: 'Illuminati Tautest Gobcoat (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 270 }] },
      { itemId: 16555, name: 'Alexandrian Manifesto - Page 3', icon: xivIcon('026000', '026428'), mode: 'savage', sourceFloor: 'A11S (Savage)', turnIns: [{ id: 'hw-cre-s-legs', gearName: 'Alexandrian Leg Armor', slotType: 'Legs', costPerTurnIn: 8, rewardIlvl: 270 }, { id: 'hw-cre-s-twine', gearName: 'Illuminati Tautest Gobtwine / Gobdip', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 270 }] },
      { itemId: 16556, name: 'Alexandrian Manifesto - Page 4', icon: xivIcon('026000', '026429'), mode: 'savage', sourceFloor: 'A12S (Savage)', turnIns: [{ id: 'hw-cre-s-weapon', gearName: 'Alexandrian Weapon', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 275 }, { id: 'hw-cre-s-body', gearName: 'Alexandrian Body Armor', slotType: 'Body', costPerTurnIn: 8, rewardIlvl: 270 }, { id: 'hw-cre-s-mount', gearName: 'Arrhidaeus Master Key', slotType: 'Mount / Misc', costPerTurnIn: 0, rewardIlvl: 1, notes: '4th Floor Savage Coffer / Direct Drop' }] },
    ],
  },

  {
    id: 'hw-alexander-midas',
    title: 'Alexander · Midas (A5–A8)',
    subtitle: 'Heavensward Second 8-Player Raid Tier',
    expansion: 'Heavensward',
    patchRange: '3.2',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 220 Normal · ilvl 240 / 245 Savage',
    vendorNpc: 'Sabina',
    vendorLocation: 'Idyllshire (X: 5.7, Y: 5.3)',
    currencies: [
      { itemId: 14301, name: 'Tarnished Midan Lens', icon: xivIcon('022000', '022661'), mode: 'normal', sourceFloor: 'A5N–A8N', turnIns: [{ id: 'hw-mid-helm', gearName: 'Midan Prototype Head Armor', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 220 }] },
      { itemId: 14302, name: 'Tarnished Midan Shaft', icon: xivIcon('023000', '023105'), mode: 'normal', sourceFloor: 'A7N–A8N', turnIns: [{ id: 'hw-mid-body', gearName: 'Midan Prototype Body Armor', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 220 }] },
      { itemId: 14303, name: 'Tarnished Midan Crank', icon: xivIcon('026000', '026273'), mode: 'normal', sourceFloor: 'A5N–A7N', turnIns: [{ id: 'hw-mid-hands', gearName: 'Midan Prototype Hand Armor', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 220 }] },
      { itemId: 14304, name: 'Tarnished Midan Spring', icon: xivIcon('020000', '020916'), mode: 'normal', sourceFloor: 'A7N–A8N', turnIns: [{ id: 'hw-mid-legs', gearName: 'Midan Prototype Leg Armor', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 220 }] },
      { itemId: 14305, name: 'Tarnished Midan Pedal', icon: xivIcon('020000', '020969'), mode: 'normal', sourceFloor: 'A5N–A7N', turnIns: [{ id: 'hw-mid-feet', gearName: 'Midan Prototype Foot Armor', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 220 }] },
      { itemId: 14307, name: 'Tarnished Midan Bolt', icon: xivIcon('021000', '021015'), mode: 'normal', sourceFloor: 'A5N–A6N', turnIns: [{ id: 'hw-mid-acc', gearName: 'Midan Prototype Accessory', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 220 }] },
      { itemId: 14895, name: 'Midan Gear', icon: xivIcon('026000', '026271'), mode: 'normal', sourceFloor: 'A8N', turnIns: [{ id: 'hw-mid-weap', gearName: 'High-capacity Tomestone (ilvl 230 Lore Weapon)', slotType: 'Weapon', costPerTurnIn: 4, rewardIlvl: 230, unobtainable: true, retiredPatch: '4.0' }] },
      { itemId: 14308, name: 'Midan Manifesto - Page 1', icon: xivIcon('026000', '026196'), mode: 'savage', sourceFloor: 'A5S (Savage)', turnIns: [{ id: 'hw-mid-s-acc', gearName: 'Midan Accessory', slotType: 'Accessory', costPerTurnIn: 4, rewardIlvl: 240 }] },
      { itemId: 14309, name: 'Midan Manifesto - Page 2', icon: xivIcon('026000', '026197'), mode: 'savage', sourceFloor: 'A6S (Savage)', turnIns: [{ id: 'hw-mid-s-hhf', gearName: 'Midan Head / Hands / Feet', slotType: 'Head', costPerTurnIn: 6, rewardIlvl: 240 }, { id: 'hw-mid-s-glaze', gearName: 'Illuminati Deep Gobcoat (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 240 }] },
      { itemId: 14310, name: 'Midan Manifesto - Page 3', icon: xivIcon('026000', '026198'), mode: 'savage', sourceFloor: 'A7S (Savage)', turnIns: [{ id: 'hw-mid-s-legs', gearName: 'Midan Leg Armor', slotType: 'Legs', costPerTurnIn: 8, rewardIlvl: 240 }, { id: 'hw-mid-s-twine', gearName: 'Illuminati Deep Gobtwine / Gobdip', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 240 }] },
      { itemId: 14311, name: 'Midan Manifesto - Page 4', icon: xivIcon('026000', '026199'), mode: 'savage', sourceFloor: 'A8S (Savage)', turnIns: [{ id: 'hw-mid-s-weapon', gearName: 'Midan Weapon', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 245 }, { id: 'hw-mid-s-body', gearName: 'Midan Body Armor', slotType: 'Body', costPerTurnIn: 8, rewardIlvl: 240 }] },
    ],
  },

  {
    id: 'hw-alexander-gordias',
    title: 'Alexander · Gordias (A1–A4)',
    subtitle: 'Heavensward Opening 8-Player Raid Tier',
    expansion: 'Heavensward',
    patchRange: '3.05',
    raidType: 'Normal & Savage',
    ilvlRange: 'ilvl 190 Normal · ilvl 210 Savage',
    vendorNpc: 'Sabina',
    vendorLocation: 'Idyllshire (X: 5.7, Y: 5.3)',
    currencies: [
      { itemId: 12674, name: 'Tarnished Gordian Lens', icon: xivIcon('022000', '022624'), mode: 'normal', sourceFloor: 'A1N–A4N', turnIns: [{ id: 'hw-gor-helm', gearName: 'Gordian Prototype Head Armor', slotType: 'Head', costPerTurnIn: 2, rewardIlvl: 190 }] },
      { itemId: 12675, name: 'Tarnished Gordian Shaft', icon: xivIcon('023000', '023101'), mode: 'normal', sourceFloor: 'A3N–A4N', turnIns: [{ id: 'hw-gor-body', gearName: 'Gordian Prototype Body Armor', slotType: 'Body', costPerTurnIn: 4, rewardIlvl: 190 }] },
      { itemId: 12676, name: 'Tarnished Gordian Crank', icon: xivIcon('026000', '026270'), mode: 'normal', sourceFloor: 'A1N–A3N', turnIns: [{ id: 'hw-gor-hands', gearName: 'Gordian Prototype Hand Armor', slotType: 'Hands', costPerTurnIn: 2, rewardIlvl: 190 }] },
      { itemId: 12677, name: 'Tarnished Gordian Spring', icon: xivIcon('020000', '020911'), mode: 'normal', sourceFloor: 'A3N–A4N', turnIns: [{ id: 'hw-gor-legs', gearName: 'Gordian Prototype Leg Armor', slotType: 'Legs', costPerTurnIn: 4, rewardIlvl: 190 }] },
      { itemId: 12678, name: 'Tarnished Gordian Pedal', icon: xivIcon('020000', '020960'), mode: 'normal', sourceFloor: 'A1N–A3N', turnIns: [{ id: 'hw-gor-feet', gearName: 'Gordian Prototype Foot Armor', slotType: 'Feet', costPerTurnIn: 2, rewardIlvl: 190 }] },
      { itemId: 12680, name: 'Tarnished Gordian Bolt', icon: xivIcon('021000', '021014'), mode: 'normal', sourceFloor: 'A1N–A2N', turnIns: [{ id: 'hw-gor-acc', gearName: 'Gordian Prototype Accessory', slotType: 'Accessory', costPerTurnIn: 1, rewardIlvl: 190 }] },
      { itemId: 12681, name: 'Gordian Manifesto - Page 1', icon: xivIcon('026000', '026158'), mode: 'savage', sourceFloor: 'A1S (Savage)', turnIns: [{ id: 'hw-gor-s-acc', gearName: 'Gordian Accessory', slotType: 'Accessory', costPerTurnIn: 4, rewardIlvl: 210 }] },
      { itemId: 12682, name: 'Gordian Manifesto - Page 2', icon: xivIcon('026000', '026157'), mode: 'savage', sourceFloor: 'A2S (Savage)', turnIns: [{ id: 'hw-gor-s-hhf', gearName: 'Gordian Head / Hands / Feet', slotType: 'Head', costPerTurnIn: 6, rewardIlvl: 210 }, { id: 'hw-gor-s-glaze', gearName: 'Illuminati Gobcoat (Accessory Upgrade)', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 210 }] },
      { itemId: 12683, name: 'Gordian Manifesto - Page 3', icon: xivIcon('026000', '026156'), mode: 'savage', sourceFloor: 'A3S (Savage)', turnIns: [{ id: 'hw-gor-s-legs', gearName: 'Gordian Leg Armor', slotType: 'Legs', costPerTurnIn: 8, rewardIlvl: 210 }, { id: 'hw-gor-s-twine', gearName: 'Illuminati Gobtwine / Gobdip', slotType: 'Upgrade', costPerTurnIn: 4, rewardIlvl: 210 }] },
      { itemId: 12684, name: 'Gordian Manifesto - Page 4', icon: xivIcon('026000', '026160'), mode: 'savage', sourceFloor: 'A4S (Savage)', turnIns: [{ id: 'hw-gor-s-weapon', gearName: 'Gordian Weapon', slotType: 'Weapon', costPerTurnIn: 8, rewardIlvl: 210 }, { id: 'hw-gor-s-body', gearName: 'Gordian Body Armor', slotType: 'Body', costPerTurnIn: 8, rewardIlvl: 210 }, { id: 'hw-gor-s-mount', gearName: 'Gobwalker Gear', slotType: 'Mount / Misc', costPerTurnIn: 0, rewardIlvl: 1, notes: '4th Floor Savage Coffer / Direct Drop' }] },
    ],
  },

  {
    id: 'hw-mhach-alliance',
    title: 'Shadows of Mhach · Alliance Raid Coins',
    subtitle: '24-Player Alliance Raid Upgrade Currency',
    expansion: 'Heavensward',
    patchRange: '3.1 – 3.5',
    raidType: 'Alliance Raid',
    ilvlRange: 'ilvl 210 / 240 / 270 Augmented Upgrades',
    vendorNpc: 'Bertana',
    vendorLocation: 'Idyllshire (X: 5.9, Y: 5.2)',
    currencies: [
      { itemId: 13626, name: 'Mhachi Farthing', icon: xivIcon('026000', '026274'), mode: 'alliance', sourceFloor: 'The Void Ark', turnIns: [{ id: 'hw-mh-farthing', gearName: 'Illuminati Gobtwine / Gobcoat', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 210 }] },
      { itemId: 15947, name: 'Mhachi Penny', icon: xivIcon('026000', '026275'), mode: 'alliance', sourceFloor: 'Weeping City of Mhach', turnIns: [{ id: 'hw-mh-penny', gearName: 'Illuminati Deep Gobtwine / Coat / Dip', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 240 }] },
      { itemId: 17595, name: 'Mhachi Shilling', icon: xivIcon('026000', '026276'), mode: 'alliance', sourceFloor: 'Dun Scaith', turnIns: [{ id: 'hw-mh-shilling', gearName: 'Illuminati Taut Gobtwine / Ester / Coat', slotType: 'Upgrade', costPerTurnIn: 1, rewardIlvl: 270 }] },
    ],
  },
];

export const RAID_TIER_CATALOG_SORTED = [...RAID_TIER_CATALOG].sort(
  (a, b) => EXPANSION_ORDER.indexOf(a.expansion) - EXPANSION_ORDER.indexOf(b.expansion)
);

export function findRaidCurrencyByItemIdOrName(itemId?: number, name?: string): {
  tier: RaidTierDefinition;
  currency: RaidCurrencyDefinition;
} | null {
  const nameKey = (name || '').trim().toLowerCase();
  for (const tier of RAID_TIER_CATALOG) {
    for (const currency of tier.currencies) {
      if ((itemId && currency.itemId === itemId) || (nameKey && currency.name.toLowerCase() === nameKey)) {
        return { tier, currency };
      }
    }
  }
  return null;
}
