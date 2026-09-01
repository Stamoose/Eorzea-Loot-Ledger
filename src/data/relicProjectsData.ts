export interface ProjectRequirement {
  itemId: number;
  name: string;
  icon: string;
  needed: number;
  purpose: string;
}

export interface PlannerProject {
  id: string;
  title: string;
  category: 'Dawntrail Raid & Ex' | 'Manderville Relic' | 'Resistance Relic' | 'Eureka & Anima Relic' | 'Zodiac Relic' | 'Custom Delivery & Allied' | 'Master Crafting' | 'Trial Mounts';
  expansion: 'Dawntrail' | 'Endwalker' | 'Shadowbringers' | 'Stormblood' | 'Heavensward' | 'A Realm Reborn';
  patchVersion?: string;
  npc: string;
  location: string;
  rewardName: string;
  rewardType: 'Weapon' | 'Mount' | 'Minion' | 'Armor' | 'Title / Scrips' | 'Crafting Batch';
  description: string;
  requirements: ProjectRequirement[];
  isDefaultTracked?: boolean;
}

export const ALL_REPLIC_PROJECTS: PlannerProject[] = [
  // --- DAWNTRAIL (7.x) ---
  {
    id: 'dt-valigarmanda-mount',
    title: 'Wings of Resolve Mount (Valigarmanda Extreme)',
    category: 'Dawntrail Raid & Ex',
    expansion: 'Dawntrail',
    patchVersion: '7.0',
    npc: 'Uahuka',
    location: 'Solution Nine (X: 8.6, Y: 13.5)',
    rewardName: 'Wings of Resolve Whistle (Mount)',
    rewardType: 'Mount',
    description: 'Collect 99 Totems from Mountainfire (Valigarmanda Ex) for the guaranteed trial mount.',
    requirements: [
      {
        itemId: 43201,
        name: 'Wings of Resolve Totem',
        icon: 'https://xivapi.com/i/026000/026168.png',
        needed: 99,
        purpose: 'Exchange 99 at Uahuka in Solution Nine for the Mount Whistle',
      },
    ],
    isDefaultTracked: true,
  },
  {
    id: 'dt-zoraalja-mount',
    title: 'Wings of Ruin Mount (Zoraal Ja Extreme)',
    category: 'Dawntrail Raid & Ex',
    expansion: 'Dawntrail',
    patchVersion: '7.0',
    npc: 'Uahuka',
    location: 'Solution Nine (X: 8.6, Y: 13.5)',
    rewardName: 'Wings of Ruin Whistle (Mount)',
    rewardType: 'Mount',
    description: 'Collect 99 Resplendent Feathers from Everkeep (Extreme) for the glowing trial mount.',
    requirements: [
      {
        itemId: 43202,
        name: 'Resplendent Feather Totem',
        icon: 'https://xivapi.com/i/026000/026169.png',
        needed: 99,
        purpose: 'Exchange 99 at Uahuka for Wings of Ruin Whistle',
      },
    ],
    isDefaultTracked: true,
  },
  {
    id: 'dt-queen-eternal-mount',
    title: 'Wings of Radiance Mount (Queen Eternal Extreme)',
    category: 'Dawntrail Raid & Ex',
    expansion: 'Dawntrail',
    patchVersion: '7.1',
    npc: 'Uahuka',
    location: 'Solution Nine (X: 8.6, Y: 13.5)',
    rewardName: 'Wings of Radiance Whistle (Mount)',
    rewardType: 'Mount',
    description: 'Collect 99 Wings of Radiance Totems from Spire of Trial (Queen Eternal Ex) for the trial mount.',
    requirements: [
      {
        itemId: 43203,
        name: 'Wings of Radiance Totem',
        icon: 'https://xivapi.com/i/026000/026168.png',
        needed: 99,
        purpose: 'Exchange 99 at Uahuka for Wings of Radiance Whistle',
      },
    ],
    isDefaultTracked: true,
  },
  {
    id: 'dt-savage-bis-weapon',
    title: 'Dark-Horse Champion i735 Savage BiS Weapon',
    category: 'Dawntrail Raid & Ex',
    expansion: 'Dawntrail',
    patchVersion: '7.05',
    npc: 'Hhihwi',
    location: 'Solution Nine (X: 8.7, Y: 13.4)',
    rewardName: 'Dark-Horse Champion Weapon Coffer (i735)',
    rewardType: 'Weapon',
    description: 'Exchange 8 AAC M4S Holosleeve Books for your job\'s top item level 735 weapon coffer.',
    requirements: [
      {
        itemId: 43203,
        name: 'AAC Light-heavyweight Holosleeve S4',
        icon: 'https://xivapi.com/i/026000/026175.png',
        needed: 8,
        purpose: '8 required for i735 Dark-Horse Weapon Coffer at Hhihwi in Solution Nine',
      },
    ],
    isDefaultTracked: true,
  },
  {
    id: 'crafting-raid-prep-batch',
    title: 'Dawntrail Raid Crafting Batch (710 Weapons & Food)',
    category: 'Master Crafting',
    expansion: 'Dawntrail',
    patchVersion: '7.05',
    npc: 'Master Crafter XI',
    location: 'Solution Nine Market',
    rewardName: 'IL710 Archeo Kingdom Raid Gear & Pots',
    rewardType: 'Crafting Batch',
    description: 'Collect Ra\'Kaznar Ingots and Endlaurel Aethersand for pentamelded raid gear and Grade 2 pots.',
    requirements: [
      {
        itemId: 42101,
        name: 'Ra\'Kaznar Ingot',
        icon: 'https://xivapi.com/i/021000/021287.png',
        needed: 30,
        purpose: 'Crafting 710 Archeo Kingdom Raid Weapons & Armor Set',
      },
      {
        itemId: 42104,
        name: 'Endlaurel Aethersand',
        icon: 'https://xivapi.com/i/022000/022634.png',
        needed: 50,
        purpose: 'Crafting Grade 2 Gemdraughts of Strength/Dexterity/Mind',
      },
    ],
    isDefaultTracked: true,
  },

  // --- ENDWALKER (6.x) ---
  {
    id: 'manderville-final-step',
    title: 'Mandervillous Final Relic Weapon (i665)',
    category: 'Manderville Relic',
    expansion: 'Endwalker',
    patchVersion: '6.55',
    npc: 'Gerolt & Jubrunnah',
    location: 'Radz-at-Han (X: 12.0, Y: 7.1)',
    rewardName: 'Mandervillous Weapon (i665 Glowing Relic)',
    rewardType: 'Weapon',
    description: 'Purchase 3 Cosmic Meteorites with 1,500 Poetics to complete the ultimate glowing Manderville weapon.',
    requirements: [
      {
        itemId: 39501,
        name: 'Cosmic Meteorite',
        icon: 'https://xivapi.com/i/026000/026543.png',
        needed: 3,
        purpose: '3x purchased for 500 Allagan Tomestones of Poetics each from Jubrunnah in Radz-at-Han',
      },
    ],
    isDefaultTracked: true,
  },
  {
    id: 'manderville-majestic-step',
    title: 'Majestic Manderville Relic Weapon (i645)',
    category: 'Manderville Relic',
    expansion: 'Endwalker',
    patchVersion: '6.45',
    npc: 'Gerolt & Jubrunnah',
    location: 'Radz-at-Han (X: 12.0, Y: 7.1)',
    rewardName: 'Majestic Manderville Weapon (i645)',
    rewardType: 'Weapon',
    description: 'Purchase 3 Complementary Chondrites with 1,500 Poetics for the Majestic weapon step.',
    requirements: [
      {
        itemId: 38801,
        name: 'Complementary Chondrite',
        icon: 'https://xivapi.com/i/026000/026540.png',
        needed: 3,
        purpose: '3x purchased for 500 Poetics each from Jubrunnah in Radz-at-Han',
      },
    ],
    isDefaultTracked: false,
  },
  {
    id: 'margrat-weekly-deliveries',
    title: 'Margrat Weekly Custom Deliveries (Max Satisfaction)',
    category: 'Custom Delivery & Allied',
    expansion: 'Endwalker',
    patchVersion: '6.5',
    npc: 'Margrat',
    location: 'Labyrinthos (X: 20.4, Y: 20.4)',
    rewardName: 'Margrat Satisfaction & Scrips',
    rewardType: 'Title / Scrips',
    description: 'Deliver 6 Specimen Casks every Tuesday reset for huge Orange/Purple Crafter Scrips and Gil.',
    requirements: [
      {
        itemId: 41901,
        name: 'Margrat\'s Specimen Cask',
        icon: 'https://xivapi.com/i/020000/020612.png',
        needed: 6,
        purpose: '6 weekly turn-ins for maximum scrips & satisfaction title',
      },
    ],
    isDefaultTracked: true,
  },
  {
    id: 'ew-hydaelyn-lynx-mount',
    title: 'Lynx of Divine Light Mount (Hydaelyn Extreme)',
    category: 'Trial Mounts',
    expansion: 'Endwalker',
    patchVersion: '6.0',
    npc: 'Nesvaaz',
    location: 'Radz-at-Han (X: 10.6, Y: 10.0)',
    rewardName: 'Lynx of Divine Light Flute (Mount)',
    rewardType: 'Mount',
    description: 'Collect 99 Astral Totems from The Minstrel\'s Ballad: Hydaelyn\'s Call for the Divine Light Lynx mount.',
    requirements: [
      {
        itemId: 36701,
        name: 'Astral Totem',
        icon: 'https://xivapi.com/i/026000/026164.png',
        needed: 99,
        purpose: 'Exchange 99 for Lynx of Divine Light Flute at Nesvaaz in Radz-at-Han',
      },
    ],
    isDefaultTracked: false,
  },
  {
    id: 'ew-zodiark-lynx-mount',
    title: 'Lynx of Eternal Darkness Mount (Zodiark Extreme)',
    category: 'Trial Mounts',
    expansion: 'Endwalker',
    patchVersion: '6.0',
    npc: 'Nesvaaz',
    location: 'Radz-at-Han (X: 10.6, Y: 10.0)',
    rewardName: 'Lynx of Eternal Darkness Flute (Mount)',
    rewardType: 'Mount',
    description: 'Collect 99 Umbral Totems from The Minstrel\'s Ballad: Zodiark\'s Fall for the Eternal Darkness Lynx mount.',
    requirements: [
      {
        itemId: 36702,
        name: 'Umbral Totem',
        icon: 'https://xivapi.com/i/026000/026165.png',
        needed: 99,
        purpose: 'Exchange 99 for Lynx of Eternal Darkness Flute at Nesvaaz in Radz-at-Han',
      },
    ],
    isDefaultTracked: false,
  },

  // --- SHADOWBRINGERS (5.x) ---
  {
    id: 'resistance-timeworn-step',
    title: 'Augmented Law\'s Order Resistance Relic (i515)',
    category: 'Resistance Relic',
    expansion: 'Shadowbringers',
    patchVersion: '5.45',
    npc: 'Zlatan',
    location: 'Gangos (X: 6.1, Y: 4.9)',
    rewardName: 'Augmented Law\'s Order Weapon (i515 Glowing Relic)',
    rewardType: 'Weapon',
    description: 'Obtain 15 Timeworn Artifacts from Delubrum Reginae or Palace of the Dead.',
    requirements: [
      {
        itemId: 33401,
        name: 'Timeworn Artifact',
        icon: 'https://xivapi.com/i/026000/026410.png',
        needed: 15,
        purpose: 'Delubrum Reginae clears (3 per run) or PotD floor 51-100',
      },
    ],
    isDefaultTracked: true,
  },
  {
    id: 'resistance-final-blades-step',
    title: 'Blade\'s Final Resistance Relic Weapon (i535)',
    category: 'Resistance Relic',
    expansion: 'Shadowbringers',
    patchVersion: '5.55',
    npc: 'Gerolt & Zlatan',
    location: 'Gangos (X: 6.1, Y: 4.9)',
    rewardName: 'Blade\'s Weapon (i535 Relic Final Step)',
    rewardType: 'Weapon',
    description: 'Collect 15 Raw Emotion crystals from Dalriada, Delubrum Reginae, or Level 70 Dungeons.',
    requirements: [
      {
        itemId: 33701,
        name: 'Raw Emotion',
        icon: 'https://xivapi.com/i/026000/026411.png',
        needed: 15,
        purpose: '15 Raw Emotion crystals for the final Blade\'s weapon step',
      },
    ],
    isDefaultTracked: false,
  },
  {
    id: 'shb-hades-gwiber-mount',
    title: 'Shadow Gwiber Mount (Hades Extreme)',
    category: 'Trial Mounts',
    expansion: 'Shadowbringers',
    patchVersion: '5.1',
    npc: 'Fhilsfath',
    location: 'Eulmore (X: 10.2, Y: 11.7)',
    rewardName: 'Shadow Gwiber Trumpet (Mount)',
    rewardType: 'Mount',
    description: 'Collect 99 Hades Totems from Minstrel\'s Ballad: Hades\'s Elegy for the dragon mount.',
    requirements: [
      {
        itemId: 28101,
        name: 'Hades Totem',
        icon: 'https://xivapi.com/i/026000/026159.png',
        needed: 99,
        purpose: 'Exchange 99 for Shadow Gwiber Trumpet at Fhilsfath in Eulmore',
      },
    ],
    isDefaultTracked: false,
  },

  // --- STORMBLOOD (4.x) ---
  {
    id: 'sb-eureka-pyros-relic',
    title: 'Eureka Pyros Elemental Weapon (i385)',
    category: 'Eureka & Anima Relic',
    expansion: 'Stormblood',
    patchVersion: '4.45',
    npc: 'Gerolt',
    location: 'The Forbidden Land, Eureka Pyros',
    rewardName: 'Pyros Elemental Weapon (i385 Glowing)',
    rewardType: 'Weapon',
    description: 'Collect 650 Pyros Crystals from Notorious Monsters and 5 Penthesilea\'s Flames.',
    requirements: [
      {
        itemId: 24301,
        name: 'Pyros Crystal',
        icon: 'https://xivapi.com/i/026000/026214.png',
        needed: 650,
        purpose: 'Forging Pyros Weapon upgrades at Gerolt',
      },
      {
        itemId: 24302,
        name: 'Penthesilea\'s Flame',
        icon: 'https://xivapi.com/i/026000/026215.png',
        needed: 5,
        purpose: 'Acquired from Penthesilea NM in Pyros',
      },
    ],
    isDefaultTracked: false,
  },
  {
    id: 'sb-tsukuyomi-dog-mount',
    title: 'Lunar Kamuy Mount (Tsukuyomi Extreme)',
    category: 'Trial Mounts',
    expansion: 'Stormblood',
    patchVersion: '4.3',
    npc: 'Eschina',
    location: 'Rhalgr\'s Reach (X: 13.8, Y: 11.8)',
    rewardName: 'Lunar Kamuy Fife (Mount)',
    rewardType: 'Mount',
    description: 'Collect 99 Lunar Totems from Castrum Fluminis (Extreme) for the Lunar Kamuy wolf dog mount.',
    requirements: [
      {
        itemId: 22701,
        name: 'Lunar Totem',
        icon: 'https://xivapi.com/i/026000/026154.png',
        needed: 99,
        purpose: 'Exchange 99 for Lunar Kamuy Fife at Eschina in Rhalgr\'s Reach',
      },
    ],
    isDefaultTracked: false,
  },

  // --- HEAVENSWARD (3.x) ---
  {
    id: 'hw-anima-lux-final-step',
    title: 'Anima Lux Weapon (i275 Final Glowing Step)',
    category: 'Eureka & Anima Relic',
    expansion: 'Heavensward',
    patchVersion: '3.55',
    npc: 'Ardashir & Gerolt',
    location: 'Azys Lla (X: 7.4, Y: 11.5)',
    rewardName: 'Anima Lux Weapon (i275 Ultimate Glow)',
    rewardType: 'Weapon',
    description: 'Obtain 1 Ink Vessel crafted from 3 Aether Oil or Singing Clusters and defeat the primal trials.',
    requirements: [
      {
        itemId: 17501,
        name: 'Singing Cluster',
        icon: 'https://xivapi.com/i/026000/026135.png',
        needed: 50,
        purpose: 'Purchased with Poetics or weekly quests in Idyllshire',
      },
      {
        itemId: 17502,
        name: 'Pneumite',
        icon: 'https://xivapi.com/i/026000/026136.png',
        needed: 15,
        purpose: 'Purchased for 100 Poetics or 4,000 GC Seals each',
      },
    ],
    isDefaultTracked: false,
  },

  // --- A REALM REBORN (2.x) ---
  {
    id: 'arr-zodiac-zeta-step',
    title: 'Zodiac Weapon Zeta (i135 Final ARR Relic)',
    category: 'Zodiac Relic',
    expansion: 'A Realm Reborn',
    patchVersion: '2.51',
    npc: 'Jalzahn',
    location: 'North Shroud (X: 29.5, Y: 19.6)',
    rewardName: 'Zodiac Zeta Weapon (i135)',
    rewardType: 'Weapon',
    description: 'Infuse your Zodiac weapon with 12 Mahatma stones using Poetics and dungeon light.',
    requirements: [
      {
        itemId: 9501,
        name: 'Mahatma Stones (Set of 12)',
        icon: 'https://xivapi.com/i/026000/026110.png',
        needed: 12,
        purpose: 'Purchased from Remon in Western La Noscea (50 Poetics each)',
      },
    ],
    isDefaultTracked: false,
  },
];
