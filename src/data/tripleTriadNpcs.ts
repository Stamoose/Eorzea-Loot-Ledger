// Auto-generated from FFXIV Collect Triple Triad NPCs & Teamcraft Aetherytes dataset

export interface FfxivAetheryteNode {
  name: string;
  x: number;
  y: number;
  isShard: boolean;
}

export interface TripleTriadNpcDirectoryEntry {
  id: number;
  name: string;
  zone: string;
  coords: string;
  nearestAetheryte?: string;
  rules: string[];
  unlockQuest?: string;
  rewardCardIds: number[];
}

export const SPECIAL_SUBZONE_AETHERYTES: Record<string, string> = {
  "The Battlehall": "The Gold Saucer · Entrance & Card Squares (Aethernet -> Duty Finder / Matchmaking)",
  "Fortemps Manor": "Foundation · The Forgotten Knight (Aethernet) -> House Fortemps Guard (The Pillars X:11.5, Y:11.2)",
  "Gangos": "The Doman Enclave (Aetheryte) -> Sjeros (X:5.1, Y:6.5)",
  "Terncliff": "The Lochs · Porta Praetoria (Aetheryte) -> Resistance Airship",
  "Lower Jeuno": "Yak T'el · Mamook (Aetheryte) -> Vana'diel Portal / Hopl's Stopple",
  "Zirgorteh the Open-armed": "Yak T'el · Mamook (Aetheryte) -> Mamool Ja Allied Society Hub"
};

export const FFXIV_AETHERYTES_BY_ZONE: Record<string, FfxivAetheryteNode[]> = {
  "The Sea of Clouds": [
    {
      "name": "Camp Cloudtop",
      "x": 10.4,
      "y": 33.4,
      "isShard": false
    },
    {
      "name": "Ok' Zundu",
      "x": 10.5,
      "y": 14.4,
      "isShard": false
    }
  ],
  "Azys Lla": [
    {
      "name": "Helix",
      "x": 8.3,
      "y": 10.7,
      "isShard": false
    }
  ],
  "The Dravanian Forelands": [
    {
      "name": "Tailfeather",
      "x": 33.5,
      "y": 23.2,
      "isShard": false
    },
    {
      "name": "Anyx Trine",
      "x": 16.6,
      "y": 23.2,
      "isShard": false
    }
  ],
  "The Dravanian Hinterlands": [
    {
      "name": "Epilogue Gate (Eastern Hinterlands)",
      "x": 18.2,
      "y": 10.6,
      "isShard": true
    },
    {
      "name": "Prologue Gate (Western Hinterlands)",
      "x": 11.9,
      "y": 12.8,
      "isShard": true
    }
  ],
  "The Churning Mists": [
    {
      "name": "Moghome",
      "x": 27.6,
      "y": 34.4,
      "isShard": false
    },
    {
      "name": "Zenith",
      "x": 11,
      "y": 28.8,
      "isShard": false
    }
  ],
  "Idyllshire": [
    {
      "name": "Idyllshire",
      "x": 7.7,
      "y": 5.5,
      "isShard": false
    },
    {
      "name": "West Idyllshire",
      "x": 4.7,
      "y": 5.7,
      "isShard": true
    }
  ],
  "Shirogane": [
    {
      "name": "Akanegumo Bridge",
      "x": 9.3,
      "y": 13.8,
      "isShard": true
    },
    {
      "name": "Northwestern Shirogane",
      "x": 9.1,
      "y": 8.9,
      "isShard": true
    },
    {
      "name": "Western Shirogane",
      "x": 9.3,
      "y": 10.5,
      "isShard": true
    },
    {
      "name": "Kobai Goten",
      "x": 10.9,
      "y": 11,
      "isShard": true
    },
    {
      "name": "Northeastern Shirogane",
      "x": 13.3,
      "y": 11.8,
      "isShard": true
    },
    {
      "name": "Southwestern Shirogane",
      "x": 8.4,
      "y": 11.3,
      "isShard": true
    },
    {
      "name": "Southern Shirogane",
      "x": 11.1,
      "y": 13.2,
      "isShard": true
    },
    {
      "name": "Southeastern Shirogane",
      "x": 12.5,
      "y": 13.5,
      "isShard": true
    }
  ],
  "The Doman Enclave": [
    {
      "name": "The Doman Enclave",
      "x": 7.5,
      "y": 6.6,
      "isShard": false
    },
    {
      "name": "The Southern Enclave",
      "x": 5.4,
      "y": 8.5,
      "isShard": true
    },
    {
      "name": "The Northern Enclave",
      "x": 6.8,
      "y": 4.8,
      "isShard": true
    },
    {
      "name": "Ferry Docks",
      "x": 8.6,
      "y": 8.4,
      "isShard": true
    }
  ],
  "The Ruby Sea": [
    {
      "name": "Tamamizu",
      "x": 28.7,
      "y": 16,
      "isShard": false
    },
    {
      "name": "Onokoro",
      "x": 23.3,
      "y": 9.7,
      "isShard": false
    },
    {
      "name": "The Ruby Price",
      "x": 38.4,
      "y": 38.4,
      "isShard": true
    }
  ],
  "Yanxia": [
    {
      "name": "Namai",
      "x": 30.2,
      "y": 19.5,
      "isShard": false
    },
    {
      "name": "The House of the Fierce",
      "x": 26.4,
      "y": 13.3,
      "isShard": false
    },
    {
      "name": "The One River",
      "x": 11.8,
      "y": 32.3,
      "isShard": true
    }
  ],
  "The Azim Steppe": [
    {
      "name": "Reunion",
      "x": 32.8,
      "y": 28.1,
      "isShard": false
    },
    {
      "name": "The Dawn Throne",
      "x": 23.3,
      "y": 22.2,
      "isShard": false
    },
    {
      "name": "Dhoro Iloh",
      "x": 6.5,
      "y": 24,
      "isShard": false
    }
  ],
  "Kugane": [
    {
      "name": "Kugane",
      "x": 12.3,
      "y": 10.3,
      "isShard": false
    },
    {
      "name": "Pier #1",
      "x": 9,
      "y": 14.2,
      "isShard": true
    },
    {
      "name": "Thavnairian Consulate",
      "x": 11.8,
      "y": 14.1,
      "isShard": true
    },
    {
      "name": "Kogane Dori Markets",
      "x": 11.8,
      "y": 12.6,
      "isShard": true
    },
    {
      "name": "Shiokaze Hostelry",
      "x": 9.7,
      "y": 9.7,
      "isShard": true
    },
    {
      "name": "Bokairo Inn",
      "x": 9.7,
      "y": 7.9,
      "isShard": true
    },
    {
      "name": "The Ruby Bazaar",
      "x": 13.8,
      "y": 12.9,
      "isShard": true
    },
    {
      "name": "Rakuza District",
      "x": 11.8,
      "y": 8.3,
      "isShard": true
    },
    {
      "name": "Sekiseigumi Barracks",
      "x": 13.6,
      "y": 9.5,
      "isShard": true
    },
    {
      "name": "Airship Landing",
      "x": 10.1,
      "y": 12.1,
      "isShard": true
    }
  ],
  "Central Shroud": [
    {
      "name": "Bentbranch Meadows",
      "x": 21.9,
      "y": 22.3,
      "isShard": false
    },
    {
      "name": "Blue Badger Gate (Central Shroud)",
      "x": 24.1,
      "y": 15.4,
      "isShard": true
    },
    {
      "name": "White Wolf Gate (Central Shroud)",
      "x": 15.4,
      "y": 15.9,
      "isShard": true
    }
  ],
  "East Shroud": [
    {
      "name": "The Hawthorne Hut",
      "x": 17.6,
      "y": 27.3,
      "isShard": false
    }
  ],
  "South Shroud": [
    {
      "name": "Quarrymill",
      "x": 25.2,
      "y": 20,
      "isShard": false
    },
    {
      "name": "Camp Tranquil",
      "x": 16.9,
      "y": 28.5,
      "isShard": false
    }
  ],
  "North Shroud": [
    {
      "name": "Fallgourd Float",
      "x": 20.9,
      "y": 26.3,
      "isShard": false
    },
    {
      "name": "Yellow Serpent Gate (North Shroud)",
      "x": 30.5,
      "y": 25.5,
      "isShard": true
    }
  ],
  "The Lavender Beds": [
    {
      "name": "Lily Hills",
      "x": 16,
      "y": 8.9,
      "isShard": true
    },
    {
      "name": "Dappled Stalls",
      "x": 12,
      "y": 9,
      "isShard": true
    },
    {
      "name": "Lavender Northwest",
      "x": 9.5,
      "y": 10.2,
      "isShard": true
    },
    {
      "name": "Wildflower Stalls",
      "x": 11,
      "y": 10.4,
      "isShard": true
    },
    {
      "name": "Lavender Southeast",
      "x": 13.3,
      "y": 13,
      "isShard": true
    },
    {
      "name": "Lavender Southwest",
      "x": 10,
      "y": 13.4,
      "isShard": true
    },
    {
      "name": "Lavender East",
      "x": 13.2,
      "y": 10.8,
      "isShard": true
    },
    {
      "name": "Amethyst Shallows",
      "x": 11.3,
      "y": 15,
      "isShard": true
    }
  ],
  "New Gridania": [
    {
      "name": "New Gridania",
      "x": 12.1,
      "y": 11.9,
      "isShard": false
    },
    {
      "name": "Archers' Guild",
      "x": 14.6,
      "y": 12.9,
      "isShard": true
    },
    {
      "name": "Airship Landing",
      "x": 11.7,
      "y": 13.2,
      "isShard": true
    }
  ],
  "Old Gridania": [
    {
      "name": "Leatherworkers' Guild & Shaded Bower",
      "x": 13.3,
      "y": 9.1,
      "isShard": true
    },
    {
      "name": "Lancers' Guild",
      "x": 13.6,
      "y": 6.6,
      "isShard": true
    },
    {
      "name": "Conjurers' Guild",
      "x": 8.3,
      "y": 11,
      "isShard": true
    },
    {
      "name": "Botanists' Guild",
      "x": 5.1,
      "y": 7.7,
      "isShard": true
    },
    {
      "name": "Mih Khetto's Amphitheatre",
      "x": 9.8,
      "y": 8.5,
      "isShard": true
    }
  ],
  "The Fringes": [
    {
      "name": "Castrum Oriens",
      "x": 8.7,
      "y": 11.3,
      "isShard": false
    },
    {
      "name": "The Peering Stones",
      "x": 30,
      "y": 26.4,
      "isShard": false
    },
    {
      "name": "Fringes Gate",
      "x": 30,
      "y": 10.9,
      "isShard": true
    }
  ],
  "The Peaks": [
    {
      "name": "Ala Gannha",
      "x": 23.7,
      "y": 6.4,
      "isShard": false
    },
    {
      "name": "Ala Ghiri",
      "x": 16,
      "y": 36.4,
      "isShard": false
    },
    {
      "name": "Peaks Gate",
      "x": 8.6,
      "y": 5.7,
      "isShard": true
    }
  ],
  "The Lochs": [
    {
      "name": "Porta Praetoria",
      "x": 8.4,
      "y": 21,
      "isShard": false
    },
    {
      "name": "The Ala Mhigan Quarter",
      "x": 33.9,
      "y": 34.5,
      "isShard": false
    }
  ],
  "Rhalgr's Reach": [
    {
      "name": "Rhalgr's Reach",
      "x": 12.9,
      "y": 13.1,
      "isShard": false
    },
    {
      "name": "Western Rhalgr's Reach",
      "x": 9.6,
      "y": 11.4,
      "isShard": true
    },
    {
      "name": "Northeastern Rhalgr's Reach",
      "x": 13.3,
      "y": 9,
      "isShard": true
    }
  ],
  "Labyrinthos": [
    {
      "name": "The Archeion",
      "x": 30.3,
      "y": 11.9,
      "isShard": false
    },
    {
      "name": "Sharlayan Hamlet",
      "x": 21.6,
      "y": 20.5,
      "isShard": false
    },
    {
      "name": "Aporia",
      "x": 7,
      "y": 27.4,
      "isShard": false
    },
    {
      "name": "The Hall of Artifice (Labyrinthos)",
      "x": 20.9,
      "y": 5.2,
      "isShard": true
    }
  ],
  "Old Sharlayan": [
    {
      "name": "Old Sharlayan",
      "x": 11.3,
      "y": 11.4,
      "isShard": false
    },
    {
      "name": "The Studium",
      "x": 5.5,
      "y": 9.8,
      "isShard": true
    },
    {
      "name": "The Baldesion Annex",
      "x": 9.4,
      "y": 11.9,
      "isShard": true
    },
    {
      "name": "The Rostra",
      "x": 10.4,
      "y": 8,
      "isShard": true
    },
    {
      "name": "The Leveilleur Estate",
      "x": 15.4,
      "y": 8.8,
      "isShard": true
    },
    {
      "name": "Journey's End",
      "x": 15.5,
      "y": 11.6,
      "isShard": true
    },
    {
      "name": "Scholar's Harbor",
      "x": 11.5,
      "y": 13.8,
      "isShard": true
    }
  ],
  "Mor Dhona": [
    {
      "name": "Revenant's Toll",
      "x": 22.4,
      "y": 8.1,
      "isShard": false
    }
  ],
  "Thavnair": [
    {
      "name": "Yedlihmad",
      "x": 25.4,
      "y": 34.2,
      "isShard": false
    },
    {
      "name": "The Great Work",
      "x": 10.9,
      "y": 22.4,
      "isShard": false
    },
    {
      "name": "Palaka's Stand",
      "x": 29.5,
      "y": 16.6,
      "isShard": false
    },
    {
      "name": "The Gate of First Sight (Thavnair)",
      "x": 31.9,
      "y": 9,
      "isShard": true
    }
  ],
  "Garlemald": [
    {
      "name": "Camp Broken Glass",
      "x": 13.3,
      "y": 31.3,
      "isShard": false
    },
    {
      "name": "Tertium",
      "x": 32,
      "y": 18,
      "isShard": false
    }
  ],
  "Radz-at-Han": [
    {
      "name": "Radz-at-Han",
      "x": 11.8,
      "y": 10.9,
      "isShard": false
    },
    {
      "name": "Meghaduta",
      "x": 3.9,
      "y": 10.7,
      "isShard": true
    },
    {
      "name": "Ruveydah Fibers",
      "x": 8,
      "y": 11.8,
      "isShard": true
    },
    {
      "name": "Airship Landing",
      "x": 8.3,
      "y": 15.2,
      "isShard": true
    },
    {
      "name": "Alzadaal's Peace",
      "x": 11.4,
      "y": 13.4,
      "isShard": true
    },
    {
      "name": "Hall of the Radiant Host",
      "x": 8.5,
      "y": 9.3,
      "isShard": true
    },
    {
      "name": "Mehryde's Meyhane",
      "x": 10.3,
      "y": 7.3,
      "isShard": true
    },
    {
      "name": "Kama",
      "x": 13.9,
      "y": 11.6,
      "isShard": true
    },
    {
      "name": "The High Crucible of Al-Kimiya",
      "x": 12.4,
      "y": 7,
      "isShard": true
    }
  ],
  "Gangos": [
    {
      "name": "Gangos",
      "x": 5.2,
      "y": 5.3,
      "isShard": true
    }
  ],
  "Lakeland": [
    {
      "name": "Fort Jobb",
      "x": 36.6,
      "y": 21.2,
      "isShard": false
    },
    {
      "name": "The Ostall Imperative",
      "x": 6.8,
      "y": 16.8,
      "isShard": false
    },
    {
      "name": "Tessellation (Lakeland)",
      "x": 38,
      "y": 29.6,
      "isShard": true
    }
  ],
  "Kholusia": [
    {
      "name": "Stilltide",
      "x": 34.9,
      "y": 27.4,
      "isShard": false
    },
    {
      "name": "Wright",
      "x": 16.6,
      "y": 29,
      "isShard": false
    },
    {
      "name": "Tomra",
      "x": 12.9,
      "y": 8.9,
      "isShard": false
    },
    {
      "name": "The Path to Glory (Kholusia)",
      "x": 25,
      "y": 38.5,
      "isShard": true
    }
  ],
  "Amh Araeng": [
    {
      "name": "Mord Souq",
      "x": 26.4,
      "y": 16.9,
      "isShard": false
    },
    {
      "name": "Twine",
      "x": 11.3,
      "y": 17,
      "isShard": false
    },
    {
      "name": "The Inn at Journey's Head",
      "x": 29.5,
      "y": 27.4,
      "isShard": false
    }
  ],
  "Il Mheg": [
    {
      "name": "Lydha Lran",
      "x": 14.4,
      "y": 31.6,
      "isShard": false
    },
    {
      "name": "Pla Enni",
      "x": 20,
      "y": 4.2,
      "isShard": false
    },
    {
      "name": "Wolekdorf",
      "x": 29.1,
      "y": 7.5,
      "isShard": false
    }
  ],
  "The Rak'tika Greatwood": [
    {
      "name": "Slitherbough",
      "x": 19.3,
      "y": 27.3,
      "isShard": false
    },
    {
      "name": "Fanow",
      "x": 29.2,
      "y": 17.4,
      "isShard": false
    }
  ],
  "The Tempest": [
    {
      "name": "The Ondo Cups",
      "x": 32.7,
      "y": 17.3,
      "isShard": false
    },
    {
      "name": "The Macarenses Angle",
      "x": 18.6,
      "y": 25.6,
      "isShard": false
    }
  ],
  "The Crystarium": [
    {
      "name": "The Crystarium",
      "x": 9.8,
      "y": 11.4,
      "isShard": false
    },
    {
      "name": "Musica Universalis Markets",
      "x": 11.1,
      "y": 14.2,
      "isShard": true
    },
    {
      "name": "Temenos Rookery",
      "x": 9.1,
      "y": 10,
      "isShard": true
    },
    {
      "name": "The Dossal Gate",
      "x": 12.5,
      "y": 10.9,
      "isShard": true
    },
    {
      "name": "The Pendants",
      "x": 11.9,
      "y": 15.6,
      "isShard": true
    },
    {
      "name": "The Amaro Launch",
      "x": 12.6,
      "y": 8.6,
      "isShard": true
    },
    {
      "name": "The Crystalline Mean",
      "x": 10.2,
      "y": 7.8,
      "isShard": true
    },
    {
      "name": "The Cabinet of Curiosity",
      "x": 10.1,
      "y": 6.5,
      "isShard": true
    }
  ],
  "Eulmore": [
    {
      "name": "Eulmore",
      "x": 11.2,
      "y": 11.5,
      "isShard": false
    },
    {
      "name": "Southeast Derelicts",
      "x": 12.7,
      "y": 12.6,
      "isShard": true
    },
    {
      "name": "The Mainstay",
      "x": 11.5,
      "y": 11.1,
      "isShard": true
    },
    {
      "name": "The Glory Gate",
      "x": 11.3,
      "y": 10.1,
      "isShard": true
    },
    {
      "name": "Nightsoil Pots",
      "x": 10.1,
      "y": 12.3,
      "isShard": true
    }
  ],
  "Elpis": [
    {
      "name": "Anagnorisis",
      "x": 24.5,
      "y": 24.2,
      "isShard": false
    },
    {
      "name": "The Twelve Wonders",
      "x": 8.6,
      "y": 32.5,
      "isShard": false
    },
    {
      "name": "Poieten Oikos",
      "x": 10.7,
      "y": 17.2,
      "isShard": false
    }
  ],
  "Coerthas Central Highlands": [
    {
      "name": "Camp Dragonhead",
      "x": 26.1,
      "y": 16.7,
      "isShard": false
    },
    {
      "name": "The Gates of Judgement (Coerthas Central Highlands)",
      "x": 18.3,
      "y": 15.1,
      "isShard": true
    }
  ],
  "Empyreum": [
    {
      "name": "Highmorn's Horizon",
      "x": 12.2,
      "y": 14.7,
      "isShard": true
    },
    {
      "name": "Empyreum Southeast",
      "x": 14.2,
      "y": 13.1,
      "isShard": true
    },
    {
      "name": "Central Empyreum",
      "x": 12.6,
      "y": 11.4,
      "isShard": true
    },
    {
      "name": "Empyreum Southwest",
      "x": 9.8,
      "y": 12.8,
      "isShard": true
    },
    {
      "name": "Ingleside",
      "x": 8.5,
      "y": 10.9,
      "isShard": true
    },
    {
      "name": "Empyreum Northwest",
      "x": 9.3,
      "y": 9,
      "isShard": true
    },
    {
      "name": "Empyreum East",
      "x": 15.2,
      "y": 11,
      "isShard": true
    },
    {
      "name": "Empyreum Northeast",
      "x": 13.5,
      "y": 9.1,
      "isShard": true
    },
    {
      "name": "The Halberd's Head",
      "x": 10.3,
      "y": 11.3,
      "isShard": true
    }
  ],
  "Coerthas Western Highlands": [
    {
      "name": "Falcon's Nest",
      "x": 31.9,
      "y": 36.5,
      "isShard": false
    }
  ],
  "Foundation": [
    {
      "name": "Foundation",
      "x": 10,
      "y": 11.9,
      "isShard": false
    },
    {
      "name": "The Brume",
      "x": 12.2,
      "y": 12.7,
      "isShard": true
    },
    {
      "name": "The Forgotten Knight",
      "x": 12.2,
      "y": 11.2,
      "isShard": true
    },
    {
      "name": "Skysteel Manufactory",
      "x": 9.1,
      "y": 10.6,
      "isShard": true
    }
  ],
  "The Pillars": [
    {
      "name": "The Last Vigil",
      "x": 11.3,
      "y": 10.5,
      "isShard": true
    },
    {
      "name": "Athenaeum Astrologicum",
      "x": 14,
      "y": 10,
      "isShard": true
    },
    {
      "name": "The Jeweled Crozier",
      "x": 8.5,
      "y": 10.8,
      "isShard": true
    },
    {
      "name": "Saint Reymanaud's Cathedral",
      "x": 9.6,
      "y": 8.8,
      "isShard": true
    },
    {
      "name": "The Tribunal",
      "x": 12.9,
      "y": 8.8,
      "isShard": true
    }
  ],
  "Middle La Noscea": [
    {
      "name": "Summerford Farms",
      "x": 26,
      "y": 16.3,
      "isShard": false
    },
    {
      "name": "Zephyr Gate (Middle La Noscea)",
      "x": 21.4,
      "y": 24.4,
      "isShard": true
    }
  ],
  "Lower La Noscea": [
    {
      "name": "Moraby Drydocks",
      "x": 24.6,
      "y": 35.1,
      "isShard": false
    },
    {
      "name": "Tempest Gate (Lower La Noscea)",
      "x": 21,
      "y": 23.6,
      "isShard": true
    }
  ],
  "Eastern La Noscea": [
    {
      "name": "Costa del Sol",
      "x": 31.3,
      "y": 31,
      "isShard": false
    },
    {
      "name": "Wineport",
      "x": 21,
      "y": 21.6,
      "isShard": false
    }
  ],
  "Western La Noscea": [
    {
      "name": "Swiftperch",
      "x": 34.5,
      "y": 31.6,
      "isShard": false
    },
    {
      "name": "Aleport",
      "x": 26.9,
      "y": 25.9,
      "isShard": false
    }
  ],
  "Upper La Noscea": [
    {
      "name": "Camp Bronze Lake",
      "x": 30.3,
      "y": 23.2,
      "isShard": false
    }
  ],
  "Outer La Noscea": [
    {
      "name": "Camp Overlook",
      "x": 19.1,
      "y": 17.1,
      "isShard": false
    }
  ],
  "Mist": [
    {
      "name": "The Topmast",
      "x": 8.3,
      "y": 10.2,
      "isShard": true
    },
    {
      "name": "Mistgate Square",
      "x": 11.1,
      "y": 9,
      "isShard": true
    },
    {
      "name": "Mist West",
      "x": 9.2,
      "y": 9.5,
      "isShard": true
    },
    {
      "name": "Mist Northeast",
      "x": 13.1,
      "y": 9.3,
      "isShard": true
    },
    {
      "name": "Seagaze Markets",
      "x": 11.5,
      "y": 11.5,
      "isShard": true
    },
    {
      "name": "Mist Southeast",
      "x": 14.2,
      "y": 12,
      "isShard": true
    },
    {
      "name": "Mist South (Docks)",
      "x": 10.1,
      "y": 12,
      "isShard": true
    },
    {
      "name": "Mist East",
      "x": 12.9,
      "y": 10.9,
      "isShard": true
    }
  ],
  "Wolves' Den Pier": [
    {
      "name": "Wolves' Den Pier",
      "x": 5.4,
      "y": 5.7,
      "isShard": false
    }
  ],
  "Limsa Lominsa Upper Decks": [
    {
      "name": "Culinarians' Guild",
      "x": 10.1,
      "y": 8.7,
      "isShard": true
    },
    {
      "name": "The Aftcastle",
      "x": 11.6,
      "y": 12.7,
      "isShard": true
    },
    {
      "name": "Marauders' Guild",
      "x": 11.2,
      "y": 6.9,
      "isShard": true
    },
    {
      "name": "Airship Landing",
      "x": 10.9,
      "y": 11.1,
      "isShard": true
    }
  ],
  "Limsa Lominsa Lower Decks": [
    {
      "name": "Limsa Lominsa Lower Decks",
      "x": 9.3,
      "y": 11.3,
      "isShard": false
    },
    {
      "name": "Arcanists' Guild",
      "x": 4.6,
      "y": 12.3,
      "isShard": true
    },
    {
      "name": "Fishermen's Guild",
      "x": 7.6,
      "y": 14.9,
      "isShard": true
    },
    {
      "name": "Hawkers' Alley",
      "x": 7,
      "y": 12.2,
      "isShard": true
    }
  ],
  "Mare Lamentorum": [
    {
      "name": "Sinus Lacrimarum",
      "x": 9.8,
      "y": 34.7,
      "isShard": false
    },
    {
      "name": "Bestways Burrow",
      "x": 21.5,
      "y": 11.5,
      "isShard": false
    }
  ],
  "Ultima Thule": [
    {
      "name": "Reah Tahra",
      "x": 10.6,
      "y": 27.1,
      "isShard": false
    },
    {
      "name": "Abode of the Ea",
      "x": 22.8,
      "y": 8.6,
      "isShard": false
    },
    {
      "name": "Base Omicron",
      "x": 31.3,
      "y": 28.3,
      "isShard": false
    }
  ],
  "The Gold Saucer": [
    {
      "name": "The Gold Saucer",
      "x": 6,
      "y": 6,
      "isShard": false
    },
    {
      "name": "Entrance & Card Squares",
      "x": 4.9,
      "y": 7.1,
      "isShard": true
    },
    {
      "name": "Wonder Square East",
      "x": 7.3,
      "y": 7.4,
      "isShard": true
    },
    {
      "name": "Wonder Square West",
      "x": 6.2,
      "y": 7.3,
      "isShard": true
    },
    {
      "name": "Event Square",
      "x": 8,
      "y": 4.8,
      "isShard": true
    },
    {
      "name": "Cactpot Board",
      "x": 8.3,
      "y": 5.4,
      "isShard": true
    },
    {
      "name": "Round Square",
      "x": 5.6,
      "y": 4.5,
      "isShard": true
    },
    {
      "name": "Chocobo Square",
      "x": 5.9,
      "y": 5.4,
      "isShard": true
    },
    {
      "name": "Minion Square",
      "x": 7.1,
      "y": 6.6,
      "isShard": true
    }
  ],
  "Western Thanalan": [
    {
      "name": "Horizon",
      "x": 23,
      "y": 16.9,
      "isShard": false
    },
    {
      "name": "Gate of the Sultana (Western Thanalan)",
      "x": 30.5,
      "y": 24.8,
      "isShard": true
    }
  ],
  "Central Thanalan": [
    {
      "name": "Black Brush Station",
      "x": 21.2,
      "y": 18.2,
      "isShard": false
    },
    {
      "name": "Gate of Nald (Central Thanalan)",
      "x": 19,
      "y": 27.7,
      "isShard": true
    },
    {
      "name": "Gate of Thal (Central Thanalan)",
      "x": 22.2,
      "y": 33,
      "isShard": true
    }
  ],
  "Eastern Thanalan": [
    {
      "name": "Camp Drybone",
      "x": 13.9,
      "y": 24.4,
      "isShard": false
    }
  ],
  "Southern Thanalan": [
    {
      "name": "Little Ala Mhigo",
      "x": 18.4,
      "y": 13.1,
      "isShard": false
    },
    {
      "name": "Forgotten Springs",
      "x": 15.1,
      "y": 29.6,
      "isShard": false
    }
  ],
  "Northern Thanalan": [
    {
      "name": "Camp Bluefog",
      "x": 22.1,
      "y": 30.6,
      "isShard": false
    },
    {
      "name": "Ceruleum Processing Plant",
      "x": 21.1,
      "y": 20.9,
      "isShard": false
    }
  ],
  "The Goblet": [
    {
      "name": "The Sultana's Breath",
      "x": 9.4,
      "y": 12.8,
      "isShard": true
    },
    {
      "name": "Goblet Exchange",
      "x": 11.1,
      "y": 8.7,
      "isShard": true
    },
    {
      "name": "Goblet Northeast",
      "x": 13.7,
      "y": 9.7,
      "isShard": true
    },
    {
      "name": "Goblet West",
      "x": 9.1,
      "y": 10.2,
      "isShard": true
    },
    {
      "name": "The Brimming Heart",
      "x": 11.2,
      "y": 11.5,
      "isShard": true
    },
    {
      "name": "Goblet Southeast",
      "x": 14.1,
      "y": 12.3,
      "isShard": true
    },
    {
      "name": "Goblet North",
      "x": 11.7,
      "y": 7.4,
      "isShard": true
    },
    {
      "name": "Goblet East",
      "x": 14.4,
      "y": 10.6,
      "isShard": true
    }
  ],
  "Ul'dah - Steps of Nald": [
    {
      "name": "Ul'dah - Steps of Nald",
      "x": 8.4,
      "y": 8,
      "isShard": false
    },
    {
      "name": "Adventurers' Guild",
      "x": 12.6,
      "y": 8.9,
      "isShard": true
    },
    {
      "name": "Thaumaturges' Guild",
      "x": 8.1,
      "y": 12.7,
      "isShard": true
    },
    {
      "name": "Airship Landing",
      "x": 10.9,
      "y": 11.1,
      "isShard": true
    }
  ],
  "Ul'dah - Steps of Thal": [
    {
      "name": "Gladiators' Guild",
      "x": 10.2,
      "y": 11.4,
      "isShard": true
    },
    {
      "name": "Miners' Guild",
      "x": 11.9,
      "y": 13.5,
      "isShard": true
    },
    {
      "name": "Alchemists' Guild",
      "x": 9.2,
      "y": 13.1,
      "isShard": true
    },
    {
      "name": "Weavers' Guild",
      "x": 13.1,
      "y": 12.5,
      "isShard": true
    },
    {
      "name": "Goldsmiths' Guild",
      "x": 10.8,
      "y": 12.8,
      "isShard": true
    },
    {
      "name": "The Chamber of Rule",
      "x": 11.4,
      "y": 10.8,
      "isShard": true
    },
    {
      "name": "Sapphire Avenue Exchange",
      "x": 13.9,
      "y": 10.6,
      "isShard": true
    }
  ],
  "Shaaloani": [
    {
      "name": "Hhusatahwi",
      "x": 29,
      "y": 30.9,
      "isShard": false
    },
    {
      "name": "Sheshenewezi Springs",
      "x": 15.5,
      "y": 19.3,
      "isShard": false
    },
    {
      "name": "Mehwahhetsoan",
      "x": 27.6,
      "y": 10.2,
      "isShard": false
    },
    {
      "name": "Xak Tural Skygate (Shaaloani)",
      "x": 27.2,
      "y": 36.9,
      "isShard": true
    }
  ],
  "Heritage Found": [
    {
      "name": "Yyasulani Station",
      "x": 31.7,
      "y": 25.8,
      "isShard": false
    },
    {
      "name": "The Outskirts",
      "x": 16.8,
      "y": 10,
      "isShard": false
    },
    {
      "name": "Electrope Strike",
      "x": 16.9,
      "y": 24.1,
      "isShard": false
    },
    {
      "name": "Scanning Port Nine (Heritage Found)",
      "x": 15.6,
      "y": 4.8,
      "isShard": true
    }
  ],
  "Living Memory": [
    {
      "name": "Leynode Mnemo",
      "x": 21.3,
      "y": 37.7,
      "isShard": false
    },
    {
      "name": "Leynode Pyro",
      "x": 34.5,
      "y": 16.1,
      "isShard": false
    },
    {
      "name": "Leynode Aero",
      "x": 16.2,
      "y": 13.8,
      "isShard": false
    }
  ],
  "Solution Nine": [
    {
      "name": "Solution Nine",
      "x": 12.4,
      "y": 14.4,
      "isShard": false
    },
    {
      "name": "Information Center",
      "x": 11.8,
      "y": 18.4,
      "isShard": true
    },
    {
      "name": "True Vue",
      "x": 20,
      "y": 15.6,
      "isShard": true
    },
    {
      "name": "Neon Stein",
      "x": 17.6,
      "y": 17.1,
      "isShard": true
    },
    {
      "name": "The Arcadion",
      "x": 19.8,
      "y": 20.7,
      "isShard": true
    },
    {
      "name": "Resolution",
      "x": 11.8,
      "y": 7.3,
      "isShard": true
    },
    {
      "name": "Nexus Arcade",
      "x": 9.3,
      "y": 14.7,
      "isShard": true
    },
    {
      "name": "Residential Sector",
      "x": 4.9,
      "y": 17,
      "isShard": true
    }
  ],
  "Urqopacha": [
    {
      "name": "Wachunpelo",
      "x": 28.3,
      "y": 13.3,
      "isShard": false
    },
    {
      "name": "Worlar's Echo",
      "x": 30.9,
      "y": 34.4,
      "isShard": false
    },
    {
      "name": "Arch of the Dawn (Urqopacha)",
      "x": 34.5,
      "y": 12.6,
      "isShard": true
    }
  ],
  "Kozama'uka": [
    {
      "name": "Ok'hanu",
      "x": 18.1,
      "y": 11.6,
      "isShard": false
    },
    {
      "name": "Many Fires",
      "x": 32.4,
      "y": 25.8,
      "isShard": false
    },
    {
      "name": "Earthenshire",
      "x": 11.7,
      "y": 27.9,
      "isShard": false
    },
    {
      "name": "Ihuykatumu (Kozama'uka)",
      "x": 36.4,
      "y": 32.8,
      "isShard": true
    },
    {
      "name": "Dock Poga",
      "x": 37.3,
      "y": 16.5,
      "isShard": false
    },
    {
      "name": "Arch of the Dawn (Kozama'uka)",
      "x": 15.8,
      "y": 5.2,
      "isShard": true
    }
  ],
  "Yak T'el": [
    {
      "name": "Iq Br'aax",
      "x": 13.7,
      "y": 12.9,
      "isShard": false
    },
    {
      "name": "Mamook",
      "x": 36.1,
      "y": 32.1,
      "isShard": false
    },
    {
      "name": "Dirigible Landing (Yak T'el)",
      "x": 21.9,
      "y": 8.2,
      "isShard": true
    }
  ],
  "Tuliyollal": [
    {
      "name": "Tuliyollal",
      "x": 12.7,
      "y": 11.2,
      "isShard": false
    },
    {
      "name": "Dirigible Landing",
      "x": 5,
      "y": 10,
      "isShard": true
    },
    {
      "name": "The Resplendent Quarter",
      "x": 9.7,
      "y": 11.1,
      "isShard": true
    },
    {
      "name": "The For'ard Cabins",
      "x": 10.4,
      "y": 14.9,
      "isShard": true
    },
    {
      "name": "Bayside Bevy Marketplace",
      "x": 13.1,
      "y": 13.8,
      "isShard": true
    },
    {
      "name": "Vollok Shoonsa",
      "x": 11.4,
      "y": 6.6,
      "isShard": true
    },
    {
      "name": "Wachumeqimeqi",
      "x": 16.7,
      "y": 11.7,
      "isShard": true
    },
    {
      "name": "Brightploom Post",
      "x": 14.7,
      "y": 4.4,
      "isShard": true
    }
  ]
};

export const TRIPLE_TRIAD_NPC_DIRECTORY: TripleTriadNpcDirectoryEntry[] = [
  {
    "id": 2293905,
    "name": "Xiisal Ja",
    "zone": "Tuliyollal",
    "coords": "X:14.6, Y:11.4",
    "nearestAetheryte": "Tuliyollal (Aetheryte)",
    "rules": [
      "Roulette",
      "Plus"
    ],
    "unlockQuest": "A Dream Realized",
    "rewardCardIds": [
      475
    ]
  },
  {
    "id": 2293904,
    "name": "Elvaan Red Mage",
    "zone": "Lower Jeuno",
    "coords": "X:6.7, Y:6.3",
    "nearestAetheryte": "Yak T'el · Mamook (Aetheryte) -> Vana'diel Portal / Hopl's Stopple",
    "rules": [
      "Plus",
      "Chaos"
    ],
    "unlockQuest": "Distant Promises",
    "rewardCardIds": [
      472
    ]
  },
  {
    "id": 2293903,
    "name": "Hume Thief",
    "zone": "Lower Jeuno",
    "coords": "X:6.4, Y:6.9",
    "nearestAetheryte": "Yak T'el · Mamook (Aetheryte) -> Vana'diel Portal / Hopl's Stopple",
    "rules": [
      "Same",
      "Swap"
    ],
    "unlockQuest": "Distant Promises",
    "rewardCardIds": [
      469,
      470
    ]
  },
  {
    "id": 2293902,
    "name": "Camalbusert",
    "zone": "Old Sharlayan",
    "coords": "X:14.6, Y:11.1",
    "nearestAetheryte": "Journey's End (Aethernet)",
    "rules": [
      "Fallen Ace",
      "Swap"
    ],
    "unlockQuest": "A Spellbinding Read",
    "rewardCardIds": [
      459,
      460
    ]
  },
  {
    "id": 2293901,
    "name": "Tokorzur",
    "zone": "Zirgorteh the Open-armed",
    "coords": "X:8, Y:4.4",
    "nearestAetheryte": "Yak T'el · Mamook (Aetheryte) -> Mamool Ja Allied Society Hub",
    "rules": [
      "Same",
      "Plus"
    ],
    "unlockQuest": "With High Spirits",
    "rewardCardIds": [
      451
    ]
  },
  {
    "id": 2293900,
    "name": "Hume Black Mage",
    "zone": "Lower Jeuno",
    "coords": "X:5.5, Y:5.7",
    "nearestAetheryte": "Yak T'el · Mamook (Aetheryte) -> Vana'diel Portal / Hopl's Stopple",
    "rules": [
      "Same",
      "Chaos"
    ],
    "unlockQuest": "Apocalypse Nigh",
    "rewardCardIds": [
      446
    ]
  },
  {
    "id": 2293899,
    "name": "Pudeel Ja",
    "zone": "Yak T'el",
    "coords": "X:33.2, Y:36.5",
    "nearestAetheryte": "Mamook (Aetheryte)",
    "rules": [
      "Same",
      "Ascension"
    ],
    "unlockQuest": "The Pride of Mamook",
    "rewardCardIds": [
      442,
      443
    ]
  },
  {
    "id": 2293898,
    "name": "Malevolent Weasel",
    "zone": "The Gold Saucer",
    "coords": "X:4.6, Y:6.2",
    "nearestAetheryte": "Entrance & Card Squares (Aethernet)",
    "rules": [
      "Plus",
      "Chaos"
    ],
    "rewardCardIds": [
      437
    ]
  },
  {
    "id": 2293897,
    "name": "Miitso",
    "zone": "Lower Jeuno",
    "coords": "X:6.4, Y:6.1",
    "nearestAetheryte": "Yak T'el · Mamook (Aetheryte) -> Vana'diel Portal / Hopl's Stopple",
    "rules": [
      "Plus",
      "Fallen Ace"
    ],
    "unlockQuest": "Jeuno",
    "rewardCardIds": [
      430,
      431
    ]
  },
  {
    "id": 2293896,
    "name": "Pawkukwe",
    "zone": "Lower Jeuno",
    "coords": "X:6.7, Y:7.1",
    "nearestAetheryte": "Yak T'el · Mamook (Aetheryte) -> Vana'diel Portal / Hopl's Stopple",
    "rules": [
      "Same",
      "Swap"
    ],
    "unlockQuest": "Jeuno",
    "rewardCardIds": [
      428,
      429
    ]
  },
  {
    "id": 2293895,
    "name": "Gavoll Ja",
    "zone": "Tuliyollal",
    "coords": "X:15.7, Y:2.9",
    "nearestAetheryte": "Brightploom Post (Aethernet)",
    "rules": [
      "Chaos",
      "Fallen Ace"
    ],
    "unlockQuest": "No Time for Tears",
    "rewardCardIds": [
      413
    ]
  },
  {
    "id": 2293894,
    "name": "Larisa",
    "zone": "Solution Nine",
    "coords": "X:5.8, Y:13.9",
    "nearestAetheryte": "Residential Sector (Aethernet)",
    "rules": [
      "All Open",
      "Plus"
    ],
    "unlockQuest": "In Serenity and Sorrow",
    "rewardCardIds": [
      412
    ]
  },
  {
    "id": 2293893,
    "name": "Uataaye",
    "zone": "Heritage Found",
    "coords": "X:19.5, Y:9.4",
    "nearestAetheryte": "The Outskirts (Aetheryte)",
    "rules": [
      "Descension",
      "Swap"
    ],
    "unlockQuest": "A Royal Welcome",
    "rewardCardIds": [
      411
    ]
  },
  {
    "id": 2293892,
    "name": "Luwyawa",
    "zone": "Shaaloani",
    "coords": "X:28.8, Y:30.3",
    "nearestAetheryte": "Hhusatahwi (Aetheryte)",
    "rules": [
      "Three Open",
      "Plus"
    ],
    "unlockQuest": "The Long Road to Xak Tural",
    "rewardCardIds": [
      410
    ]
  },
  {
    "id": 2293891,
    "name": "Br'uk Noq'",
    "zone": "Yak T'el",
    "coords": "X:12.7, Y:14.8",
    "nearestAetheryte": "Iq Br'aax (Aetheryte)",
    "rules": [
      "Ascension"
    ],
    "unlockQuest": "The Feat of the Brotherhood",
    "rewardCardIds": [
      409
    ]
  },
  {
    "id": 2293890,
    "name": "Warsowok",
    "zone": "Kozama'uka",
    "coords": "X:11.5, Y:27.1",
    "nearestAetheryte": "Earthenshire (Aetheryte)",
    "rules": [
      "Same"
    ],
    "unlockQuest": "A Leaking Workpot",
    "rewardCardIds": [
      408
    ]
  },
  {
    "id": 2293889,
    "name": "Wopli",
    "zone": "Urqopacha",
    "coords": "X:28.5, Y:12.9",
    "nearestAetheryte": "Wachunpelo (Aetheryte)",
    "rules": [
      "Three Open"
    ],
    "unlockQuest": "Knowing the Pelupelu",
    "rewardCardIds": [
      407
    ]
  },
  {
    "id": 2293888,
    "name": "Nyikweni",
    "zone": "Tuliyollal",
    "coords": "X:15, Y:13.5",
    "nearestAetheryte": "Bayside Bevy Marketplace (Aethernet)",
    "rules": [
      "All Open"
    ],
    "unlockQuest": "Knowing the Pelupelu",
    "rewardCardIds": [
      406
    ]
  },
  {
    "id": 2293887,
    "name": "Maillart",
    "zone": "Old Sharlayan",
    "coords": "X:8.5, Y:15.2",
    "nearestAetheryte": "Scholar's Harbor (Aethernet)",
    "rules": [
      "Plus",
      "Chaos"
    ],
    "unlockQuest": "Embraced by Gods",
    "rewardCardIds": [
      398,
      399
    ]
  },
  {
    "id": 2293886,
    "name": "Ylaire",
    "zone": "Old Gridania",
    "coords": "X:7.8, Y:10.9",
    "nearestAetheryte": "Conjurers' Guild (Aethernet)",
    "rules": [
      "Same",
      "Swap"
    ],
    "unlockQuest": "The Secret of the Twelve",
    "rewardCardIds": [
      394,
      395,
      396
    ]
  },
  {
    "id": 2293885,
    "name": "Tokimori",
    "zone": "Kugane",
    "coords": "X:8.9, Y:8.8",
    "nearestAetheryte": "Shiokaze Hostelry (Aethernet)",
    "rules": [
      "Plus",
      "Fallen Ace"
    ],
    "unlockQuest": "Mononoke Aware",
    "rewardCardIds": [
      378
    ]
  },
  {
    "id": 2293884,
    "name": "Ruissenaud",
    "zone": "Labyrinthos",
    "coords": "X:8.9, Y:27.3",
    "nearestAetheryte": "Aporia (Aetheryte)",
    "rules": [
      "Same",
      "Descension"
    ],
    "unlockQuest": "Guided by the Past",
    "rewardCardIds": [
      382,
      385
    ]
  },
  {
    "id": 2293883,
    "name": "Gamingway",
    "zone": "Mare Lamentorum",
    "coords": "X:18.1, Y:16.1",
    "nearestAetheryte": "Bestways Burrow (Aetheryte)",
    "rules": [
      "Swap"
    ],
    "unlockQuest": "Dreams Come True",
    "rewardCardIds": [
      369
    ]
  },
  {
    "id": 2293882,
    "name": "Kilfufu",
    "zone": "Ul'dah - Steps of Nald",
    "coords": "X:12.6, Y:8.4",
    "nearestAetheryte": "Adventurers' Guild (Aethernet)",
    "rules": [
      "Three Open",
      "Plus"
    ],
    "unlockQuest": "A Key to the Past",
    "rewardCardIds": [
      358
    ]
  },
  {
    "id": 2293880,
    "name": "Ghasa",
    "zone": "Thavnair",
    "coords": "X:19.5, Y:28.3",
    "nearestAetheryte": "Yedlihmad (Aetheryte)",
    "rules": [
      "Roulette",
      "Plus"
    ],
    "unlockQuest": "Leader to Leader",
    "rewardCardIds": [
      348
    ]
  },
  {
    "id": 2293881,
    "name": "Prudence",
    "zone": "Mor Dhona",
    "coords": "X:30.6, Y:12.3",
    "nearestAetheryte": "Revenant's Toll (Aetheryte)",
    "rules": [
      "Same",
      "Swap"
    ],
    "unlockQuest": "The Face of an Explorer",
    "rewardCardIds": [
      351,
      350
    ]
  },
  {
    "id": 2293879,
    "name": "Celia",
    "zone": "Old Sharlayan",
    "coords": "X:15.8, Y:7",
    "nearestAetheryte": "The Leveilleur Estate (Aethernet)",
    "rules": [
      "Sudden Death",
      "Plus"
    ],
    "unlockQuest": "Endwalker",
    "rewardCardIds": [
      338,
      341
    ]
  },
  {
    "id": 2293878,
    "name": "Cheatingway",
    "zone": "Old Sharlayan",
    "coords": "X:11, Y:8.9",
    "nearestAetheryte": "The Rostra (Aethernet)",
    "rules": [
      "Plus",
      "Swap"
    ],
    "unlockQuest": "Her Children, One and All",
    "rewardCardIds": [
      331,
      332
    ]
  },
  {
    "id": 2293877,
    "name": "Mehryde",
    "zone": "Radz-at-Han",
    "coords": "X:10.8, Y:7.6",
    "nearestAetheryte": "Mehryde's Meyhane (Aethernet)",
    "rules": [
      "Plus"
    ],
    "unlockQuest": "A Bond Eternal",
    "rewardCardIds": [
      330
    ]
  },
  {
    "id": 2293876,
    "name": "Worldly Imperial",
    "zone": "Garlemald",
    "coords": "X:31.7, Y:17",
    "nearestAetheryte": "Tertium (Aetheryte)",
    "rules": [
      "Roulette"
    ],
    "unlockQuest": "Strange Bedfellows",
    "rewardCardIds": [
      340
    ]
  },
  {
    "id": 2293875,
    "name": "Qetanur",
    "zone": "Thavnair",
    "coords": "X:19.7, Y:9.1",
    "nearestAetheryte": "The Gate of First Sight (Thavnair) (Aethernet)",
    "rules": [
      "Same"
    ],
    "unlockQuest": "A Boy's Errand",
    "rewardCardIds": [
      328
    ]
  },
  {
    "id": 2293874,
    "name": "Aiglephine",
    "zone": "Labyrinthos",
    "coords": "X:29.2, Y:13.2",
    "nearestAetheryte": "The Archeion (Aetheryte)",
    "rules": [
      "Three Open"
    ],
    "unlockQuest": "Glorified Ratcatcher",
    "rewardCardIds": [
      327
    ]
  },
  {
    "id": 2293873,
    "name": "Sladkey",
    "zone": "Gangos",
    "coords": "X:5.7, Y:6.7",
    "nearestAetheryte": "The Doman Enclave (Aetheryte) -> Sjeros (X:5.1, Y:6.5)",
    "rules": [
      "Same",
      "Swap"
    ],
    "unlockQuest": "March of the Bloody Queen",
    "rewardCardIds": [
      321,
      322
    ]
  },
  {
    "id": 2293871,
    "name": "Droyn",
    "zone": "Ul'dah - Steps of Thal",
    "coords": "X:11.8, Y:13",
    "nearestAetheryte": "Miners' Guild (Aethernet)",
    "rules": [
      "Same",
      "Descension"
    ],
    "unlockQuest": "Blue Cheese",
    "rewardCardIds": [
      309,
      310
    ]
  },
  {
    "id": 2293872,
    "name": "Lewto-Sue",
    "zone": "Amh Araeng",
    "coords": "X:26.8, Y:16.3",
    "nearestAetheryte": "Mord Souq (Aetheryte)",
    "rules": [
      "Plus",
      "Fallen Ace"
    ],
    "unlockQuest": "Where I Belong",
    "rewardCardIds": [
      313,
      314
    ]
  },
  {
    "id": 2293862,
    "name": "Arsieu",
    "zone": "Gangos",
    "coords": "X:5.9, Y:6.6",
    "nearestAetheryte": "The Doman Enclave (Aetheryte) -> Sjeros (X:5.1, Y:6.5)",
    "rules": [
      "Plus",
      "Ascension"
    ],
    "unlockQuest": "The Lady of Blades",
    "rewardCardIds": [
      298,
      299
    ]
  },
  {
    "id": 2293861,
    "name": "Furtive Former Imperial",
    "zone": "Terncliff",
    "coords": "X:5, Y:6.3",
    "nearestAetheryte": "The Lochs · Porta Praetoria (Aetheryte) -> Resistance Airship",
    "rules": [
      "Fallen Ace",
      "Swap"
    ],
    "unlockQuest": "Sleep Now in Sapphire",
    "rewardCardIds": [
      302
    ]
  },
  {
    "id": 2293860,
    "name": "Cobleva",
    "zone": "Lakeland",
    "coords": "X:14.3, Y:7.8",
    "nearestAetheryte": "The Ostall Imperative (Aetheryte)",
    "rules": [
      "Plus",
      "Reverse"
    ],
    "unlockQuest": "Tanks for the Memory",
    "rewardCardIds": [
      296,
      294
    ]
  },
  {
    "id": 2293859,
    "name": "Hanagasa",
    "zone": "Kugane",
    "coords": "X:10.5, Y:11.9",
    "nearestAetheryte": "Airship Landing (Aethernet)",
    "rules": [
      "Plus",
      "Descension"
    ],
    "unlockQuest": "The City of Lost Angels",
    "rewardCardIds": [
      250,
      229,
      209,
      208
    ]
  },
  {
    "id": 2293858,
    "name": "Redard",
    "zone": "The Rak'tika Greatwood",
    "coords": "X:20.4, Y:27.2",
    "nearestAetheryte": "Slitherbough (Aetheryte)",
    "rules": [
      "Same",
      "Reverse"
    ],
    "unlockQuest": "The Stewards of Note",
    "rewardCardIds": [
      287,
      284
    ]
  },
  {
    "id": 2293857,
    "name": "Eo Sigun",
    "zone": "Il Mheg",
    "coords": "X:22.2, Y:3.7",
    "nearestAetheryte": "Pla Enni (Aetheryte)",
    "rules": [
      "Plus"
    ],
    "unlockQuest": "Manic Pixie Dream Realm",
    "rewardCardIds": [
      276,
      274
    ]
  },
  {
    "id": 2293856,
    "name": "Grewenn",
    "zone": "Eulmore",
    "coords": "X:12.6, Y:10",
    "nearestAetheryte": "The Glory Gate (Aethernet)",
    "rules": [
      "Plus",
      "Swap"
    ],
    "unlockQuest": "Shadowbringers",
    "rewardCardIds": [
      270,
      266
    ]
  },
  {
    "id": 2293855,
    "name": "Saushs Koal",
    "zone": "The Tempest",
    "coords": "X:31.6, Y:17.4",
    "nearestAetheryte": "The Ondo Cups (Aetheryte)",
    "rules": [
      "All Open"
    ],
    "unlockQuest": "Pearls of the Deep",
    "rewardCardIds": [
      259
    ]
  },
  {
    "id": 2293854,
    "name": "Lamlyn",
    "zone": "Lakeland",
    "coords": "X:35.4, Y:20.3",
    "nearestAetheryte": "Fort Jobb (Aetheryte)",
    "rules": [
      "Chaos"
    ],
    "unlockQuest": "Reassuring the Masses",
    "rewardCardIds": [
      265
    ]
  },
  {
    "id": 2293853,
    "name": "Ibenart",
    "zone": "Kholusia",
    "coords": "X:19.1, Y:17.4",
    "nearestAetheryte": "Tomra (Aetheryte)",
    "rules": [
      "Three Open",
      "Fallen Ace"
    ],
    "unlockQuest": "That None Shall Ever Again",
    "rewardCardIds": [
      255
    ]
  },
  {
    "id": 2293852,
    "name": "Drery",
    "zone": "Amh Araeng",
    "coords": "X:11.9, Y:16.9",
    "nearestAetheryte": "Twine (Aetheryte)",
    "rules": [
      "Same",
      "Plus"
    ],
    "unlockQuest": "Mystery Miners",
    "rewardCardIds": [
      256,
      254
    ]
  },
  {
    "id": 2293851,
    "name": "Hargra",
    "zone": "The Rak'tika Greatwood",
    "coords": "X:18.6, Y:26",
    "nearestAetheryte": "Slitherbough (Aetheryte)",
    "rules": [
      "Roulette",
      "Same"
    ],
    "unlockQuest": "An Express Delivery",
    "rewardCardIds": [
      268,
      258
    ]
  },
  {
    "id": 2293850,
    "name": "Gyuf Uin",
    "zone": "Il Mheg",
    "coords": "X:16.2, Y:30.7",
    "nearestAetheryte": "Lydha Lran (Aetheryte)",
    "rules": [
      "Three Open",
      "Swap"
    ],
    "unlockQuest": "Acht-la Ormh Inn",
    "rewardCardIds": [
      257
    ]
  },
  {
    "id": 2293849,
    "name": "Glynard",
    "zone": "The Crystarium",
    "coords": "X:10.8, Y:15.3",
    "nearestAetheryte": "The Pendants (Aethernet)",
    "rules": [
      "Three Open"
    ],
    "unlockQuest": "Warrior of Darkness",
    "rewardCardIds": [
      253
    ]
  },
  {
    "id": 2293847,
    "name": "Ironworks Hand",
    "zone": "Rhalgr's Reach",
    "coords": "X:13.7, Y:11.3",
    "nearestAetheryte": "Rhalgr's Reach (Aetheryte)",
    "rules": [
      "Roulette"
    ],
    "unlockQuest": "To Kweh under Distant Skies",
    "rewardCardIds": [
      247,
      240,
      197
    ]
  },
  {
    "id": 2293848,
    "name": "Hetsukaze",
    "zone": "Kugane",
    "coords": "X:8, Y:13.6",
    "nearestAetheryte": "Pier #1 (Aethernet)",
    "rules": [
      "Same",
      "Plus"
    ],
    "unlockQuest": "And We Shall Call It Hydatos",
    "rewardCardIds": [
      243,
      237,
      242,
      245
    ]
  },
  {
    "id": 2293841,
    "name": "Hokushin",
    "zone": "Kugane",
    "coords": "X:14.4, Y:11.2",
    "nearestAetheryte": "The Ruby Bazaar (Aethernet)",
    "rules": [
      "Plus",
      "Swap"
    ],
    "unlockQuest": "Good Swords, Good Dogs",
    "rewardCardIds": [
      239,
      231
    ]
  },
  {
    "id": 2293845,
    "name": "Mero Roggo",
    "zone": "The Dravanian Hinterlands",
    "coords": "X:12.8, Y:36.8",
    "nearestAetheryte": "Prologue Gate (Western Hinterlands) (Aethernet)",
    "rules": [
      "Roulette",
      "Plus"
    ],
    "unlockQuest": "Prelude in Violet",
    "rewardCardIds": [
      251,
      94,
      161,
      130
    ]
  },
  {
    "id": 2293843,
    "name": "Botan",
    "zone": "Kugane",
    "coords": "X:7.8, Y:14.7",
    "nearestAetheryte": "Pier #1 (Aethernet)",
    "rules": [
      "Roulette",
      "Plus"
    ],
    "unlockQuest": "And We Shall Call It Pyros",
    "rewardCardIds": [
      227,
      236,
      223,
      226
    ]
  },
  {
    "id": 2293846,
    "name": "Ushiogi",
    "zone": "The Ruby Sea",
    "coords": "X:21.8, Y:7.9",
    "nearestAetheryte": "Onokoro (Aetheryte)",
    "rules": [
      "Order",
      "Swap"
    ],
    "unlockQuest": "On the Shoulders of Giants",
    "rewardCardIds": [
      225,
      222,
      221
    ]
  },
  {
    "id": 2293839,
    "name": "Kikimo",
    "zone": "Kugane",
    "coords": "X:8.6, Y:14",
    "nearestAetheryte": "Pier #1 (Aethernet)",
    "rules": [
      "Fallen Ace",
      "Swap"
    ],
    "unlockQuest": "By the Grace of Lord Lolorito",
    "rewardCardIds": [
      219
    ]
  },
  {
    "id": 2293838,
    "name": "Yusui",
    "zone": "The Ruby Sea",
    "coords": "X:31.5, Y:37.1",
    "nearestAetheryte": "The Ruby Price (Aethernet)",
    "rules": [
      "Plus"
    ],
    "unlockQuest": "Boys with Boats",
    "rewardCardIds": [
      214
    ]
  },
  {
    "id": 2293837,
    "name": "Isobe",
    "zone": "The Ruby Sea",
    "coords": "X:21.3, Y:19.5",
    "nearestAetheryte": "Tamamizu (Aetheryte)",
    "rules": [
      "Plus",
      "Swap"
    ],
    "unlockQuest": "The Two Princesses of Sui–no–Sato",
    "rewardCardIds": [
      212,
      220
    ]
  },
  {
    "id": 2293836,
    "name": "Masatsuchi",
    "zone": "Yanxia",
    "coords": "X:29.5, Y:20.2",
    "nearestAetheryte": "Namai (Aetheryte)",
    "rules": [
      "Same"
    ],
    "unlockQuest": "Tiger Blood",
    "rewardCardIds": [
      211,
      218
    ]
  },
  {
    "id": 2293842,
    "name": "Hachinan",
    "zone": "Yanxia",
    "coords": "X:26.5, Y:12.9",
    "nearestAetheryte": "The House of the Fierce (Aetheryte)",
    "rules": [
      "Fallen Ace",
      "Ascension"
    ],
    "unlockQuest": "The Primary Agreement",
    "rewardCardIds": [
      238,
      201
    ]
  },
  {
    "id": 2293840,
    "name": "Umber Torrent",
    "zone": "The Lochs",
    "coords": "X:16.4, Y:24.6",
    "nearestAetheryte": "Porta Praetoria (Aetheryte)",
    "rules": [
      "Same",
      "Plus"
    ],
    "unlockQuest": "Return of the Bull",
    "rewardCardIds": [
      217,
      189
    ]
  },
  {
    "id": 2293835,
    "name": "Imperial Deserter",
    "zone": "The Lochs",
    "coords": "X:32.7, Y:30.1",
    "nearestAetheryte": "The Ala Mhigan Quarter (Aetheryte)",
    "rules": [
      "Fallen Ace"
    ],
    "unlockQuest": "Stormblood",
    "rewardCardIds": [
      198,
      207,
      192
    ]
  },
  {
    "id": 2293834,
    "name": "Garima",
    "zone": "The Fringes",
    "coords": "X:28.2, Y:19.9",
    "nearestAetheryte": "The Peering Stones (Aetheryte)",
    "rules": [
      "Plus",
      "Ascension"
    ],
    "unlockQuest": "Delicate as a Flower",
    "rewardCardIds": [
      185,
      205
    ]
  },
  {
    "id": 2293833,
    "name": "Kiuka",
    "zone": "The Doman Enclave",
    "coords": "X:7, Y:5.9",
    "nearestAetheryte": "The Doman Enclave (Aetheryte)",
    "rules": [
      "Chaos"
    ],
    "unlockQuest": "The World Turned Upside Down",
    "rewardCardIds": [
      202
    ]
  },
  {
    "id": 2293832,
    "name": "Munglig",
    "zone": "The Azim Steppe",
    "coords": "X:12.2, Y:33.7",
    "nearestAetheryte": "Dhoro Iloh (Aetheryte)",
    "rules": [
      "Same",
      "Chaos"
    ],
    "unlockQuest": "The Undying Ones",
    "rewardCardIds": [
      196,
      188
    ]
  },
  {
    "id": 2293831,
    "name": "Ogodei",
    "zone": "The Azim Steppe",
    "coords": "X:22, Y:20.7",
    "nearestAetheryte": "The Dawn Throne (Aetheryte)",
    "rules": [
      "Plus",
      "Fallen Ace"
    ],
    "unlockQuest": "A Warm Welcome",
    "rewardCardIds": [
      195,
      188
    ]
  },
  {
    "id": 2293830,
    "name": "Nigen",
    "zone": "The Azim Steppe",
    "coords": "X:31.9, Y:11.6",
    "nearestAetheryte": "The Dawn Throne (Aetheryte)",
    "rules": [
      "Same",
      "Plus"
    ],
    "unlockQuest": "And Dzo It Goes",
    "rewardCardIds": [
      194,
      188
    ]
  },
  {
    "id": 2293829,
    "name": "Gyoei",
    "zone": "Yanxia",
    "coords": "X:15.7, Y:31.9",
    "nearestAetheryte": "The One River (Aethernet)",
    "rules": [
      "Plus",
      "Reverse"
    ],
    "unlockQuest": "Criminal Phrenology",
    "rewardCardIds": [
      183,
      248
    ]
  },
  {
    "id": 2293828,
    "name": "Tsuzura",
    "zone": "The Ruby Sea",
    "coords": "X:28.5, Y:16.4",
    "nearestAetheryte": "Tamamizu (Aetheryte)",
    "rules": [
      "Roulette",
      "Chaos"
    ],
    "unlockQuest": "Our Most Venerated Ancestor",
    "rewardCardIds": [
      184
    ]
  },
  {
    "id": 2293827,
    "name": "Kaizan",
    "zone": "The Ruby Sea",
    "coords": "X:22.4, Y:8.6",
    "nearestAetheryte": "Onokoro (Aetheryte)",
    "rules": [
      "Descension",
      "Swap"
    ],
    "unlockQuest": "A Dance with Snakes",
    "rewardCardIds": [
      193
    ]
  },
  {
    "id": 2293826,
    "name": "Kotokaze",
    "zone": "Kugane",
    "coords": "X:10.3, Y:10.2",
    "nearestAetheryte": "Shiokaze Hostelry (Aethernet)",
    "rules": [
      "Same"
    ],
    "unlockQuest": "By the Grace of Lord Lolorito",
    "rewardCardIds": [
      187
    ]
  },
  {
    "id": 2293825,
    "name": "Ercanbald",
    "zone": "Rhalgr's Reach",
    "coords": "X:9.8, Y:9.7",
    "nearestAetheryte": "Western Rhalgr's Reach (Aethernet)",
    "rules": [],
    "unlockQuest": "A Haven for the Bold",
    "rewardCardIds": [
      186,
      86
    ]
  },
  {
    "id": 2293824,
    "name": "Hall Overseer",
    "zone": "The Battlehall",
    "coords": "X:3.6, Y:3.6",
    "nearestAetheryte": "The Gold Saucer · Entrance & Card Squares (Aethernet -> Duty Finder / Matchmaking)",
    "rules": [
      "Chaos",
      "Fallen Ace"
    ],
    "rewardCardIds": [
      73,
      160
    ]
  },
  {
    "id": 2293823,
    "name": "Flichoirel the Lordling",
    "zone": "The Battlehall",
    "coords": "X:3.8, Y:3.7",
    "nearestAetheryte": "The Gold Saucer · Entrance & Card Squares (Aethernet -> Duty Finder / Matchmaking)",
    "rules": [],
    "rewardCardIds": [
      167,
      155
    ]
  },
  {
    "id": 2293822,
    "name": "Nell Half-full",
    "zone": "The Battlehall",
    "coords": "X:3.4, Y:3.7",
    "nearestAetheryte": "The Gold Saucer · Entrance & Card Squares (Aethernet -> Duty Finder / Matchmaking)",
    "rules": [
      "Same",
      "Plus"
    ],
    "rewardCardIds": [
      164
    ]
  },
  {
    "id": 2293821,
    "name": "Prideful Stag",
    "zone": "The Battlehall",
    "coords": "X:3.8, Y:3.4",
    "nearestAetheryte": "The Gold Saucer · Entrance & Card Squares (Aethernet -> Duty Finder / Matchmaking)",
    "rules": [
      "Plus"
    ],
    "rewardCardIds": [
      158
    ]
  },
  {
    "id": 2293820,
    "name": "Wyra “Greenhands” Lyehga",
    "zone": "The Battlehall",
    "coords": "X:3.4, Y:3.4",
    "nearestAetheryte": "The Gold Saucer · Entrance & Card Squares (Aethernet -> Duty Finder / Matchmaking)",
    "rules": [
      "All Open",
      "Same"
    ],
    "rewardCardIds": [
      154
    ]
  },
  {
    "id": 2293819,
    "name": "Mordyn",
    "zone": "Limsa Lominsa Upper Decks",
    "coords": "X:11.3, Y:7.9",
    "nearestAetheryte": "Marauders' Guild (Aethernet)",
    "rules": [
      "Same",
      "Swap"
    ],
    "unlockQuest": "Storming the Hull",
    "rewardCardIds": [
      65,
      145,
      126
    ]
  },
  {
    "id": 2293818,
    "name": "O'kalkaya",
    "zone": "Limsa Lominsa Upper Decks",
    "coords": "X:12.2, Y:14",
    "nearestAetheryte": "The Aftcastle (Aethernet)",
    "rules": [
      "Roulette",
      "Plus"
    ],
    "unlockQuest": "Storming the Hull",
    "rewardCardIds": [
      65,
      144,
      149
    ]
  },
  {
    "id": 2293817,
    "name": "Master Mogzin",
    "zone": "The Churning Mists",
    "coords": "X:15.7, Y:28.8",
    "nearestAetheryte": "Zenith (Aetheryte)",
    "rules": [
      "Same",
      "Plus"
    ],
    "unlockQuest": "The Zenith of Craftsmanship",
    "rewardCardIds": [
      153,
      146,
      43,
      124
    ]
  },
  {
    "id": 2293816,
    "name": "House Fortemps Manservant",
    "zone": "Fortemps Manor",
    "coords": "X:6, Y:6",
    "nearestAetheryte": "Foundation · The Forgotten Knight (Aethernet) -> House Fortemps Guard (The Pillars X:11.5, Y:11.2)",
    "rules": [
      "Three Open",
      "Plus"
    ],
    "unlockQuest": "Heavensward",
    "rewardCardIds": [
      121,
      133,
      134
    ]
  },
  {
    "id": 2293814,
    "name": "Klynthota",
    "zone": "Mor Dhona",
    "coords": "X:30.4, Y:13.7",
    "nearestAetheryte": "Revenant's Toll (Aetheryte)",
    "rules": [
      "Same",
      "Plus"
    ],
    "unlockQuest": "Moon Sliver and Me",
    "rewardCardIds": [
      132,
      135,
      140,
      150
    ]
  },
  {
    "id": 2293844,
    "name": "Redbill Storeboy",
    "zone": "Idyllshire",
    "coords": "X:3.8, Y:4.5",
    "nearestAetheryte": "West Idyllshire (Aethernet)",
    "rules": [
      "Chaos"
    ],
    "unlockQuest": "A Redbill Farewell",
    "rewardCardIds": [
      112,
      152,
      179,
      129
    ]
  },
  {
    "id": 2293815,
    "name": "Tapklix",
    "zone": "The Dravanian Hinterlands",
    "coords": "X:22, Y:18.8",
    "nearestAetheryte": "Epilogue Gate (Eastern Hinterlands) (Aethernet)",
    "rules": [
      "Same",
      "Swap"
    ],
    "unlockQuest": "A Gob in the Machine",
    "rewardCardIds": [
      136,
      117,
      163
    ]
  },
  {
    "id": 2293810,
    "name": "Seika",
    "zone": "Idyllshire",
    "coords": "X:6.7, Y:7.4",
    "nearestAetheryte": "Idyllshire (Aetheryte)",
    "rules": [
      "Chaos",
      "Reverse"
    ],
    "unlockQuest": "Enigma",
    "rewardCardIds": [
      106,
      107,
      117
    ]
  },
  {
    "id": 2293809,
    "name": "Voracious Vath",
    "zone": "The Dravanian Forelands",
    "coords": "X:23.7, Y:19.8",
    "nearestAetheryte": "Anyx Trine (Aetheryte)",
    "rules": [
      "Ascension",
      "Swap"
    ],
    "unlockQuest": "Yellow Stones",
    "rewardCardIds": [
      105,
      109
    ]
  },
  {
    "id": 2293808,
    "name": "Laniaitte",
    "zone": "The Sea of Clouds",
    "coords": "X:17, Y:37.3",
    "nearestAetheryte": "Camp Cloudtop (Aetheryte)",
    "rules": [
      "Same",
      "Plus"
    ],
    "unlockQuest": "Honoring the Past",
    "rewardCardIds": [
      103,
      104
    ]
  },
  {
    "id": 2293806,
    "name": "Elaisse",
    "zone": "The Pillars",
    "coords": "X:7.7, Y:10.8",
    "nearestAetheryte": "The Jeweled Crozier (Aethernet)",
    "rules": [
      "Plus",
      "Chaos"
    ],
    "unlockQuest": "Caught in the Act",
    "rewardCardIds": [
      102,
      142
    ]
  },
  {
    "id": 2293813,
    "name": "Vath Deftarm",
    "zone": "The Dravanian Forelands",
    "coords": "X:23.6, Y:19.1",
    "nearestAetheryte": "Anyx Trine (Aetheryte)",
    "rules": [
      "Roulette"
    ],
    "unlockQuest": "A Symbiotic Friendship",
    "rewardCardIds": [
      97,
      85,
      109
    ]
  },
  {
    "id": 2293812,
    "name": "Linu Vali",
    "zone": "The Sea of Clouds",
    "coords": "X:6.6, Y:14.3",
    "nearestAetheryte": "Ok' Zundu (Aetheryte)",
    "rules": [
      "Chaos",
      "Reverse"
    ],
    "unlockQuest": "The Nest of Honor",
    "rewardCardIds": [
      123,
      98,
      147
    ]
  },
  {
    "id": 2293807,
    "name": "Dominiac",
    "zone": "Coerthas Western Highlands",
    "coords": "X:16.6, Y:22.6",
    "nearestAetheryte": "Falcon's Nest (Aetheryte)",
    "rules": [
      "Order"
    ],
    "unlockQuest": "A War without End",
    "rewardCardIds": [
      101,
      86
    ]
  },
  {
    "id": 2293804,
    "name": "Mogmill",
    "zone": "The Churning Mists",
    "coords": "X:28.3, Y:35.4",
    "nearestAetheryte": "Moghome (Aetheryte)",
    "rules": [
      "Roulette"
    ],
    "unlockQuest": "A Secret from Everyone",
    "rewardCardIds": [
      82,
      83,
      115,
      108
    ]
  },
  {
    "id": 2293803,
    "name": "Idle Imperial",
    "zone": "Azys Lla",
    "coords": "X:28.1, Y:31.2",
    "nearestAetheryte": "Helix (Aetheryte)",
    "rules": [
      "Chaos",
      "Swap"
    ],
    "unlockQuest": "The First Flight of the Excelsior",
    "rewardCardIds": [
      91,
      119,
      151,
      148
    ]
  },
  {
    "id": 2293802,
    "name": "Midnight Dew",
    "zone": "Idyllshire",
    "coords": "X:5.6, Y:6.7",
    "nearestAetheryte": "West Idyllshire (Aethernet)",
    "rules": [
      "Roulette"
    ],
    "unlockQuest": "Over My Dead Gobbie",
    "rewardCardIds": [
      92,
      111
    ]
  },
  {
    "id": 2293801,
    "name": "Marielle",
    "zone": "The Sea of Clouds",
    "coords": "X:15.4, Y:37.7",
    "nearestAetheryte": "Camp Cloudtop (Aetheryte)",
    "rules": [
      "Order"
    ],
    "unlockQuest": "A Reward Long in Coming",
    "rewardCardIds": [
      93,
      143
    ]
  },
  {
    "id": 2293800,
    "name": "Marcechamp",
    "zone": "The Dravanian Forelands",
    "coords": "X:31.9, Y:22.9",
    "nearestAetheryte": "Tailfeather (Aetheryte)",
    "rules": [
      "Plus",
      "Reverse"
    ],
    "unlockQuest": "Gifts for the Outcasts",
    "rewardCardIds": [
      90
    ]
  },
  {
    "id": 2293799,
    "name": "Gibrillont",
    "zone": "Foundation",
    "coords": "X:13, Y:11.9",
    "nearestAetheryte": "The Forgotten Knight (Aethernet)",
    "rules": [
      "Roulette"
    ],
    "unlockQuest": "The Better Half",
    "rewardCardIds": [
      88
    ]
  },
  {
    "id": 2293798,
    "name": "Yayake",
    "zone": "Ul'dah - Steps of Nald",
    "coords": "X:7.3, Y:12.4",
    "nearestAetheryte": "Thaumaturges' Guild (Aethernet)",
    "rules": [
      "Roulette",
      "Chaos"
    ],
    "rewardCardIds": [
      96,
      127
    ]
  },
  {
    "id": 2293797,
    "name": "Wawalago",
    "zone": "Limsa Lominsa Lower Decks",
    "coords": "X:8.1, Y:15.3",
    "nearestAetheryte": "Fishermen's Guild (Aethernet)",
    "rules": [
      "Chaos",
      "Swap"
    ],
    "rewardCardIds": [
      89
    ]
  },
  {
    "id": 2293796,
    "name": "Yellow Moon",
    "zone": "Ul'dah - Steps of Thal",
    "coords": "X:14.1, Y:13.3",
    "nearestAetheryte": "Weavers' Guild (Aethernet)",
    "rules": [
      "Ascension",
      "Swap"
    ],
    "rewardCardIds": [
      84
    ]
  },
  {
    "id": 2293795,
    "name": "Noes",
    "zone": "Old Gridania",
    "coords": "X:10.6, Y:5.5",
    "nearestAetheryte": "Mih Khetto's Amphitheatre (Aethernet)",
    "rules": [
      "Plus",
      "Descension"
    ],
    "rewardCardIds": [
      81,
      131
    ]
  },
  {
    "id": 2293811,
    "name": "Lewena",
    "zone": "The Gold Saucer",
    "coords": "X:4.8, Y:6.1",
    "nearestAetheryte": "Entrance & Card Squares (Aethernet)",
    "rules": [
      "Chaos",
      "Fallen Ace"
    ],
    "rewardCardIds": [
      73,
      72,
      70
    ]
  },
  {
    "id": 2293793,
    "name": "R'ashaht Rhiki",
    "zone": "Limsa Lominsa Upper Decks",
    "coords": "X:13.2, Y:12.8",
    "nearestAetheryte": "The Aftcastle (Aethernet)",
    "rules": [
      "Same",
      "Plus"
    ],
    "unlockQuest": "For Coin and Country",
    "rewardCardIds": [
      65,
      54,
      49
    ]
  },
  {
    "id": 2293792,
    "name": "Gegeruju",
    "zone": "Eastern La Noscea",
    "coords": "X:33.8, Y:30.5",
    "nearestAetheryte": "Costa del Sol (Aetheryte)",
    "rules": [
      "Sudden Death",
      "Swap"
    ],
    "unlockQuest": "All Good Things",
    "rewardCardIds": [
      56,
      49
    ]
  },
  {
    "id": 2293791,
    "name": "Rowena",
    "zone": "Mor Dhona",
    "coords": "X:22, Y:5",
    "nearestAetheryte": "Revenant's Toll (Aetheryte)",
    "rules": [
      "Roulette"
    ],
    "unlockQuest": "The Weaponsmith of Legend",
    "rewardCardIds": [
      60,
      34
    ]
  },
  {
    "id": 2293790,
    "name": "Indolent Imperial",
    "zone": "Mor Dhona",
    "coords": "X:11.9, Y:17.4",
    "nearestAetheryte": "Revenant's Toll (Aetheryte)",
    "rules": [
      "Ascension"
    ],
    "rewardCardIds": [
      64,
      47,
      31,
      32
    ]
  },
  {
    "id": 2293789,
    "name": "Hab",
    "zone": "Southern Thanalan",
    "coords": "X:24.8, Y:40.9",
    "nearestAetheryte": "Forgotten Springs (Aetheryte)",
    "rules": [
      "Descension"
    ],
    "unlockQuest": "Zombies Are People Too",
    "rewardCardIds": [
      62,
      46,
      45
    ]
  },
  {
    "id": 2293788,
    "name": "Swift",
    "zone": "Ul'dah - Steps of Nald",
    "coords": "X:8.4, Y:8.9",
    "nearestAetheryte": "Ul'dah - Steps of Nald (Aetheryte)",
    "rules": [
      "Chaos"
    ],
    "unlockQuest": "For Coin and Country",
    "rewardCardIds": [
      67,
      59,
      40,
      113
    ]
  },
  {
    "id": 2293787,
    "name": "Vorsaile Heuloix",
    "zone": "New Gridania",
    "coords": "X:9.7, Y:11.1",
    "nearestAetheryte": "New Gridania (Aetheryte)",
    "rules": [
      "Ascension"
    ],
    "unlockQuest": "For Coin and Country",
    "rewardCardIds": [
      66,
      53,
      48,
      43
    ]
  },
  {
    "id": 2293786,
    "name": "King Elmer III",
    "zone": "The Gold Saucer",
    "coords": "X:3.8, Y:7.8",
    "nearestAetheryte": "Entrance & Card Squares (Aethernet)",
    "rules": [
      "Plus"
    ],
    "rewardCardIds": [
      61,
      45
    ]
  },
  {
    "id": 2293785,
    "name": "Landenel",
    "zone": "South Shroud",
    "coords": "X:16.8, Y:28.2",
    "nearestAetheryte": "Camp Tranquil (Aetheryte)",
    "rules": [
      "Chaos",
      "Fallen Ace"
    ],
    "unlockQuest": "All Good Things",
    "rewardCardIds": [
      52,
      41
    ]
  },
  {
    "id": 2293784,
    "name": "Sezul Totoloc",
    "zone": "North Shroud",
    "coords": "X:24.4, Y:23.4",
    "nearestAetheryte": "Fallgourd Float (Aetheryte)",
    "rules": [
      "Same",
      "Plus"
    ],
    "unlockQuest": "Spread Your Wings and Soar",
    "rewardCardIds": [
      58,
      38,
      33,
      162
    ]
  },
  {
    "id": 2293783,
    "name": "Buscarron",
    "zone": "South Shroud",
    "coords": "X:18.1, Y:19.8",
    "nearestAetheryte": "Quarrymill (Aetheryte)",
    "rules": [
      "Order"
    ],
    "unlockQuest": "Into the Beast's Maw",
    "rewardCardIds": [
      48,
      44,
      23
    ]
  },
  {
    "id": 2293782,
    "name": "Marcette",
    "zone": "Central Shroud",
    "coords": "X:16.6, Y:18.7",
    "nearestAetheryte": "White Wolf Gate (Central Shroud) (Aethernet)",
    "rules": [
      "Chaos"
    ],
    "rewardCardIds": [
      42,
      35
    ]
  },
  {
    "id": 2293781,
    "name": "Ruhtwyda of the Three Hearts",
    "zone": "The Gold Saucer",
    "coords": "X:3.9, Y:7.5",
    "nearestAetheryte": "Entrance & Card Squares (Aethernet)",
    "rules": [
      "Sudden Death",
      "Ascension"
    ],
    "rewardCardIds": [
      45,
      50
    ]
  },
  {
    "id": 2293780,
    "name": "Ourdilic",
    "zone": "Coerthas Central Highlands",
    "coords": "X:6.2, Y:22.6",
    "nearestAetheryte": "The Gates of Judgement (Coerthas Central Highlands) (Aethernet)",
    "rules": [
      "Order"
    ],
    "rewardCardIds": [
      38,
      26,
      11
    ]
  },
  {
    "id": 2293779,
    "name": "Helmhart",
    "zone": "Eastern Thanalan",
    "coords": "X:20.1, Y:21.4",
    "nearestAetheryte": "Camp Drybone (Aetheryte)",
    "rules": [
      "Three Open"
    ],
    "rewardCardIds": [
      22,
      34
    ]
  },
  {
    "id": 2293778,
    "name": "Fufulupa",
    "zone": "Western Thanalan",
    "coords": "X:22.6, Y:17.1",
    "nearestAetheryte": "Horizon (Aetheryte)",
    "rules": [
      "Three Open"
    ],
    "unlockQuest": "A Wild Rose by Any Other Name",
    "rewardCardIds": [
      46,
      25
    ]
  },
  {
    "id": 2293777,
    "name": "Baderon",
    "zone": "Limsa Lominsa Upper Decks",
    "coords": "X:11.6, Y:11.1",
    "nearestAetheryte": "Airship Landing (Aethernet)",
    "rules": [
      "Three Open"
    ],
    "unlockQuest": "A Wild Rose by Any Other Name",
    "rewardCardIds": [
      29,
      18
    ]
  },
  {
    "id": 2293776,
    "name": "Mimidoa",
    "zone": "Lower La Noscea",
    "coords": "X:25.1, Y:35",
    "nearestAetheryte": "Moraby Drydocks (Aetheryte)",
    "rules": [
      "Three Open"
    ],
    "unlockQuest": "History Repeating",
    "rewardCardIds": [
      33,
      21
    ]
  },
  {
    "id": 2293775,
    "name": "Trachtoum",
    "zone": "Lower La Noscea",
    "coords": "X:35.6, Y:15.9",
    "nearestAetheryte": "Tempest Gate (Lower La Noscea) (Aethernet)",
    "rules": [
      "Three Open"
    ],
    "unlockQuest": "All Good Things",
    "rewardCardIds": [
      41,
      20
    ]
  },
  {
    "id": 2293774,
    "name": "Piralnaut",
    "zone": "East Shroud",
    "coords": "X:17.4, Y:26.5",
    "nearestAetheryte": "The Hawthorne Hut (Aetheryte)",
    "rules": [
      "Three Open"
    ],
    "rewardCardIds": [
      35,
      24
    ]
  },
  {
    "id": 2293773,
    "name": "Aurifort of the Three Clubs",
    "zone": "The Gold Saucer",
    "coords": "X:4.1, Y:7.8",
    "nearestAetheryte": "Entrance & Card Squares (Aethernet)",
    "rules": [
      "Three Open",
      "Order"
    ],
    "rewardCardIds": [
      27,
      12
    ]
  },
  {
    "id": 2293772,
    "name": "Joellaut",
    "zone": "Coerthas Central Highlands",
    "coords": "X:13.3, Y:15.5",
    "nearestAetheryte": "The Gates of Judgement (Coerthas Central Highlands) (Aethernet)",
    "rules": [
      "Three Open"
    ],
    "rewardCardIds": [
      59,
      15
    ]
  },
  {
    "id": 2293771,
    "name": "Triple Triad Master",
    "zone": "The Gold Saucer",
    "coords": "X:4.2, Y:7.5",
    "nearestAetheryte": "Entrance & Card Squares (Aethernet)",
    "rules": [
      "All Open"
    ],
    "rewardCardIds": [
      4
    ]
  },
  {
    "id": 2293770,
    "name": "F'hobhas",
    "zone": "Central Thanalan",
    "coords": "X:23.5, Y:13.9",
    "nearestAetheryte": "Black Brush Station (Aetheryte)",
    "rules": [
      "Three Open"
    ],
    "rewardCardIds": [
      36
    ]
  },
  {
    "id": 2293769,
    "name": "Momodi",
    "zone": "Ul'dah - Steps of Nald",
    "coords": "X:11.6, Y:9.7",
    "nearestAetheryte": "Adventurers' Guild (Aethernet)",
    "rules": [
      "Three Open"
    ],
    "unlockQuest": "A Wild Rose by Any Other Name",
    "rewardCardIds": [
      28
    ]
  },
  {
    "id": 2293768,
    "name": "Wymond",
    "zone": "Ul'dah - Steps of Nald",
    "coords": "X:9.9, Y:8.7",
    "nearestAetheryte": "Ul'dah - Steps of Nald (Aetheryte)",
    "rules": [
      "Three Open"
    ],
    "rewardCardIds": [
      8,
      141
    ]
  },
  {
    "id": 2293767,
    "name": "Mother Miounne",
    "zone": "New Gridania",
    "coords": "X:11.7, Y:13.5",
    "nearestAetheryte": "Airship Landing (Aethernet)",
    "rules": [
      "Three Open"
    ],
    "unlockQuest": "A Wild Rose by Any Other Name",
    "rewardCardIds": [
      30,
      12
    ]
  },
  {
    "id": 2293766,
    "name": "Guhtwint of the Three Diamonds",
    "zone": "The Gold Saucer",
    "coords": "X:4.3, Y:7",
    "nearestAetheryte": "Entrance & Card Squares (Aethernet)",
    "rules": [
      "Three Open",
      "Plus"
    ],
    "rewardCardIds": [
      27,
      13
    ]
  },
  {
    "id": 2293765,
    "name": "Roger",
    "zone": "Central Thanalan",
    "coords": "X:19.5, Y:20.6",
    "nearestAetheryte": "Black Brush Station (Aetheryte)",
    "rules": [
      "All Open"
    ],
    "rewardCardIds": [
      9,
      5
    ]
  },
  {
    "id": 2293764,
    "name": "Maisenta",
    "zone": "New Gridania",
    "coords": "X:11.5, Y:11.3",
    "nearestAetheryte": "New Gridania (Aetheryte)",
    "rules": [
      "All Open"
    ],
    "rewardCardIds": [
      16,
      8
    ]
  },
  {
    "id": 2293763,
    "name": "Jonas of the Three Spades",
    "zone": "The Gold Saucer",
    "coords": "X:4.7, Y:7.3",
    "nearestAetheryte": "Entrance & Card Squares (Aethernet)",
    "rules": [
      "All Open",
      "Same"
    ],
    "rewardCardIds": [
      15,
      20
    ]
  },
  {
    "id": 2293762,
    "name": "Memeroon",
    "zone": "Upper La Noscea",
    "coords": "X:14.7, Y:24.3",
    "nearestAetheryte": "Camp Bronze Lake (Aetheryte)",
    "rules": [
      "All Open"
    ],
    "rewardCardIds": [
      37,
      14,
      2,
      128
    ]
  }
];

const NPC_BY_ID = new Map<number, TripleTriadNpcDirectoryEntry>(
  TRIPLE_TRIAD_NPC_DIRECTORY.map((entry) => [entry.id, entry])
);

const NPC_BY_NAME = new Map<string, TripleTriadNpcDirectoryEntry>(
  TRIPLE_TRIAD_NPC_DIRECTORY.map((entry) => [entry.name.toLowerCase(), entry])
);

export function resolveNearestAetheryte(zone: string, coords?: string): string | undefined {
  const cleanZone = String(zone || '').trim();
  if (!cleanZone) return undefined;
  if (SPECIAL_SUBZONE_AETHERYTES[cleanZone]) {
    return SPECIAL_SUBZONE_AETHERYTES[cleanZone];
  }
  const nodes = FFXIV_AETHERYTES_BY_ZONE[cleanZone];
  if (!nodes || nodes.length === 0) return undefined;

  const match = String(coords || '').match(/X:\s*([\d.]+).*?Y:\s*([\d.]+)/i);
  if (!match) {
    const main = nodes.find((n) => !n.isShard) || nodes[0];
    return main.isShard ? `${main.name} (Aethernet)` : `${main.name} (Aetheryte)`;
  }

  const x = parseFloat(match[1]);
  const y = parseFloat(match[2]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    const main = nodes.find((n) => !n.isShard) || nodes[0];
    return main.isShard ? `${main.name} (Aethernet)` : `${main.name} (Aetheryte)`;
  }

  let best = nodes[0];
  let bestDist = Infinity;
  for (const node of nodes) {
    const dist = Math.hypot(node.x - x, node.y - y);
    if (dist < bestDist) {
      bestDist = dist;
      best = node;
    }
  }
  return best.isShard ? `${best.name} (Aethernet)` : `${best.name} (Aetheryte)`;
}

export function lookupTripleTriadNpc(opts: {
  id?: number;
  name?: string;
}): TripleTriadNpcDirectoryEntry | undefined {
  if (opts.id && NPC_BY_ID.has(opts.id)) {
    return NPC_BY_ID.get(opts.id);
  }
  const cleanName = String(opts.name || '').trim().toLowerCase();
  if (cleanName && NPC_BY_NAME.has(cleanName)) {
    return NPC_BY_NAME.get(cleanName);
  }
  return undefined;
}
