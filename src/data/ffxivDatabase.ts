import { FFXIVItem, StorageLocation, InventorySlot } from '../types/ffxiv';

interface RawItemDef {
  id: number;
  name: string;
  icon: string;
  itemLevel: number;
  equipLevel: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'relic';
  category: any;
  description: string;
  stackSize: number;
  canBeHQ: boolean;
  utility: any;
}

const RAW_CATALOG: RawItemDef[] = [
  {
    "id": 15340,
    "name": "Yafaemi Belt of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54159.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Belt of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15358,
    "name": "Yafaemi Belt of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/54159.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Belt of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15322,
    "name": "Yafaemi Belt of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/54159.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Belt of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15352,
    "name": "Yafaemi Belt of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/54159.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Belt of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15328,
    "name": "Yafaemi Belt of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54159.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Belt of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15346,
    "name": "Yafaemi Belt of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/54159.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Belt of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15334,
    "name": "Yafaemi Belt of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/54159.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Belt of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15339,
    "name": "Yafaemi Boots of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/46618.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Boots of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15357,
    "name": "Yafaemi Boots of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/46620.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Boots of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15351,
    "name": "Yafaemi Boots of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/46619.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Boots of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15338,
    "name": "Yafaemi Brais of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/45793.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Brais of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15320,
    "name": "Yafaemi Chain Hose of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/45789.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Chain Hose of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15326,
    "name": "Yafaemi Chain Hose of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/45790.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Chain Hose of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15317,
    "name": "Yafaemi Circlet of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/40716.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Circlet of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15323,
    "name": "Yafaemi Circlet of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/40717.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Circlet of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15341,
    "name": "Yafaemi Circlet of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/40719.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Circlet of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15329,
    "name": "Yafaemi Circlet of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/40718.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Circlet of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15342,
    "name": "Yafaemi Cyclas of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/43298.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Cyclas of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15330,
    "name": "Yafaemi Cyclas of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/43297.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Cyclas of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15344,
    "name": "Yafaemi Gaskins of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/45792.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Gaskins of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15332,
    "name": "Yafaemi Gaskins of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/45791.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Gaskins of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15319,
    "name": "Yafaemi Gauntlets of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/48549.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Gauntlets of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15325,
    "name": "Yafaemi Gauntlets of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/48550.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Gauntlets of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15343,
    "name": "Yafaemi Gloves of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/48552.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Gloves of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15331,
    "name": "Yafaemi Gloves of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/48551.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Gloves of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15337,
    "name": "Yafaemi Halfgloves of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/44454.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Halfgloves of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15355,
    "name": "Yafaemi Halfgloves of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/48554.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Halfgloves of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15349,
    "name": "Yafaemi Halfgloves of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/48553.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Halfgloves of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15353,
    "name": "Yafaemi Hat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/41325.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Hat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15347,
    "name": "Yafaemi Hat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/41324.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Hat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15354,
    "name": "Yafaemi Jacket of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/43718.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Jacket of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15348,
    "name": "Yafaemi Jacket of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/43717.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Jacket of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15318,
    "name": "Yafaemi Mail of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/48106.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Mail of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15324,
    "name": "Yafaemi Mail of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/48107.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Mail of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15321,
    "name": "Yafaemi Sabatons of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/47053.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Sabatons of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15327,
    "name": "Yafaemi Sabatons of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/47054.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Sabatons of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15345,
    "name": "Yafaemi Sandals of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/46617.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Sandals of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15333,
    "name": "Yafaemi Sandals of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/46616.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Sandals of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15336,
    "name": "Yafaemi Tabard of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/43299.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Tabard of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15356,
    "name": "Yafaemi Trousers of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/45795.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Trousers of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15350,
    "name": "Yafaemi Trousers of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/45794.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Trousers of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 15335,
    "name": "Yafaemi Turban of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/41652.png",
    "itemLevel": 230,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Turban of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 10097,
    "name": "Yafaemi Wildgrass",
    "icon": "https://www.garlandtools.org/files/icons/item/25009.png",
    "itemLevel": 30,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Yafaemi Wildgrass).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17366,
    "name": "Diabolic Belt of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54163.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Belt of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17384,
    "name": "Diabolic Belt of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/54163.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Belt of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17348,
    "name": "Diabolic Belt of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/54163.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Belt of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17378,
    "name": "Diabolic Belt of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/54163.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Belt of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17354,
    "name": "Diabolic Belt of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54163.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Belt of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17372,
    "name": "Diabolic Belt of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/54163.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Belt of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17360,
    "name": "Diabolic Belt of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/54163.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Belt of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17365,
    "name": "Diabolic Boots of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/46675.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Boots of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17383,
    "name": "Diabolic Boots of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/46673.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Boots of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17377,
    "name": "Diabolic Boots of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/46674.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Boots of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17364,
    "name": "Diabolic Bottoms of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/45861.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Bottoms of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17382,
    "name": "Diabolic Bottoms of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/45856.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Bottoms of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17346,
    "name": "Diabolic Bottoms of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/45857.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Bottoms of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17352,
    "name": "Diabolic Bottoms of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/45859.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Bottoms of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17370,
    "name": "Diabolic Bottoms of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/45862.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Bottoms of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17358,
    "name": "Diabolic Bottoms of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/45860.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Bottoms of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17349,
    "name": "Diabolic Circlet of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/40246.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Circlet of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17362,
    "name": "Diabolic Coat of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/43751.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Coat of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17380,
    "name": "Diabolic Coat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/43749.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Coat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17374,
    "name": "Diabolic Coat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/43750.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Coat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17368,
    "name": "Diabolic Dolman of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/43313.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Dolman of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17356,
    "name": "Diabolic Dolman of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/43314.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Dolman of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17375,
    "name": "Diabolic Dress Gloves of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/44497.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Dress Gloves of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17345,
    "name": "Diabolic Gauntlets of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/48568.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Gauntlets of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17351,
    "name": "Diabolic Gauntlets of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/48569.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Gauntlets of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17369,
    "name": "Diabolic Gloves of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/48571.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Gloves of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17357,
    "name": "Diabolic Gloves of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/48570.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Gloves of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17363,
    "name": "Diabolic Halfgloves of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/44498.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Halfgloves of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17381,
    "name": "Diabolic Halfgloves of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/44496.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Halfgloves of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17361,
    "name": "Diabolic Hat of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/41348.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Hat of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17379,
    "name": "Diabolic Hat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/41345.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Hat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17373,
    "name": "Diabolic Hat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/41346.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Hat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17343,
    "name": "Diabolic Helm of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/40245.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Helm of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17344,
    "name": "Diabolic Mail of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/48117.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Mail of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17350,
    "name": "Diabolic Mail of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/48118.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Mail of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17347,
    "name": "Diabolic Sabatons of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/47065.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Sabatons of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17353,
    "name": "Diabolic Sabatons of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/47066.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Sabatons of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17371,
    "name": "Diabolic Thighboots of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/47068.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Thighboots of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17359,
    "name": "Diabolic Thighboots of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/47067.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Thighboots of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17376,
    "name": "Diabolic Trousers of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/45858.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Trousers of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17367,
    "name": "Diabolic Turban of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/41349.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Turban of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 17355,
    "name": "Diabolic Turban of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/41347.png",
    "itemLevel": 260,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Diabolic Turban of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13120,
    "name": "Void Ark Armor of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/48090.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Armor of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13142,
    "name": "Void Ark Belt of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54157.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Belt of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13160,
    "name": "Void Ark Belt of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/54157.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Belt of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13124,
    "name": "Void Ark Belt of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/54157.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Belt of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13154,
    "name": "Void Ark Belt of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/54157.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Belt of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13130,
    "name": "Void Ark Belt of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54157.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Belt of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13148,
    "name": "Void Ark Belt of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/54157.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Belt of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13136,
    "name": "Void Ark Belt of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/54157.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Belt of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13141,
    "name": "Void Ark Boots of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/46549.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Boots of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13159,
    "name": "Void Ark Boots of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/46552.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Boots of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13153,
    "name": "Void Ark Boots of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/46551.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Boots of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13135,
    "name": "Void Ark Boots of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/46548.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Boots of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13140,
    "name": "Void Ark Breeches of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/45702.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Breeches of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13158,
    "name": "Void Ark Breeches of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/45705.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Breeches of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13152,
    "name": "Void Ark Breeches of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/45704.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Breeches of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13128,
    "name": "Void Ark Breeches of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/45700.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Breeches of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13146,
    "name": "Void Ark Breeches of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/45703.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Breeches of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13137,
    "name": "Void Ark Cap of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/41648.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Cap of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13143,
    "name": "Void Ark Cap of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/41649.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Cap of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13132,
    "name": "Void Ark Coat of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/42477.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Coat of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13121,
    "name": "Void Ark Gauntlets of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/48525.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Gauntlets of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13127,
    "name": "Void Ark Gauntlets of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/48526.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Gauntlets of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13139,
    "name": "Void Ark Gloves of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/44398.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Gloves of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13157,
    "name": "Void Ark Gloves of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/44401.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Gloves of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13151,
    "name": "Void Ark Gloves of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/44400.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Gloves of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13145,
    "name": "Void Ark Gloves of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/44399.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Gloves of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13129,
    "name": "Void Ark Greaves of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/47029.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Greaves of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13133,
    "name": "Void Ark Halfgloves of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/44397.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Halfgloves of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13131,
    "name": "Void Ark Halfmask of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/41647.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Halfmask of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13155,
    "name": "Void Ark Hat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/41279.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Hat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13149,
    "name": "Void Ark Hat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/41278.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Hat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13119,
    "name": "Void Ark Helm of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/40223.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Helm of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13125,
    "name": "Void Ark Helm of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/40224.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Helm of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13138,
    "name": "Void Ark Jacket of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/42478.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Jacket of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13144,
    "name": "Void Ark Jacket of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/42479.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Jacket of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13126,
    "name": "Void Ark Mail of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/48091.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Mail of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13156,
    "name": "Void Ark Robe of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/43696.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Robe of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13150,
    "name": "Void Ark Robe of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/43695.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Robe of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13123,
    "name": "Void Ark Sabatons of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/47028.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Sabatons of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13147,
    "name": "Void Ark Shoes of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/46550.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Shoes of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13122,
    "name": "Void Ark Skirt of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/45699.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Skirt of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13134,
    "name": "Void Ark Trousers of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/45701.png",
    "itemLevel": 200,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Void Ark Trousers of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28361,
    "name": "YoRHa Type-51 Boots of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49205.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Boots of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28379,
    "name": "YoRHa Type-51 Boots of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/49200.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Boots of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28343,
    "name": "YoRHa Type-51 Boots of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/49201.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Boots of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28373,
    "name": "YoRHa Type-51 Boots of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/49202.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Boots of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28349,
    "name": "YoRHa Type-51 Boots of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49203.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Boots of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28367,
    "name": "YoRHa Type-51 Boots of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/49206.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Boots of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28355,
    "name": "YoRHa Type-51 Boots of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/49204.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Boots of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28375,
    "name": "YoRHa Type-51 Cap of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/41481.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Cap of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28369,
    "name": "YoRHa Type-51 Cap of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/41482.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Cap of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28351,
    "name": "YoRHa Type-51 Cap of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/41483.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Cap of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28358,
    "name": "YoRHa Type-51 Coat of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/42680.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Coat of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28359,
    "name": "YoRHa Type-51 Gloves of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/44764.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Gloves of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28377,
    "name": "YoRHa Type-51 Gloves of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/44759.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Gloves of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28341,
    "name": "YoRHa Type-51 Gloves of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/44760.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Gloves of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28371,
    "name": "YoRHa Type-51 Gloves of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/44761.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Gloves of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28347,
    "name": "YoRHa Type-51 Gloves of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/44762.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Gloves of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28365,
    "name": "YoRHa Type-51 Gloves of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/44765.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Gloves of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28353,
    "name": "YoRHa Type-51 Gloves of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/44763.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Gloves of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28348,
    "name": "YoRHa Type-51 Halfslops of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/47664.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Halfslops of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28366,
    "name": "YoRHa Type-51 Halfslops of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/47667.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Halfslops of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28354,
    "name": "YoRHa Type-51 Halfslops of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/47665.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Halfslops of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28339,
    "name": "YoRHa Type-51 Headband of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/40843.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Headband of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28345,
    "name": "YoRHa Type-51 Headband of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/40844.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Headband of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28357,
    "name": "YoRHa Type-51 Hood of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/41787.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Hood of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28363,
    "name": "YoRHa Type-51 Hood of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/41788.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Hood of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28340,
    "name": "YoRHa Type-51 Jacket of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/42676.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Jacket of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28370,
    "name": "YoRHa Type-51 Jacket of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/42677.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Jacket of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28346,
    "name": "YoRHa Type-51 Jacket of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/42678.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Jacket of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28364,
    "name": "YoRHa Type-51 Jacket of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/42681.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Jacket of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28352,
    "name": "YoRHa Type-51 Jacket of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/42679.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Jacket of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28376,
    "name": "YoRHa Type-51 Robe of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/42675.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Robe of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28360,
    "name": "YoRHa Type-51 Trousers of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/47666.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Trousers of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28378,
    "name": "YoRHa Type-51 Trousers of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/47661.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Trousers of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28342,
    "name": "YoRHa Type-51 Trousers of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/47662.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Trousers of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 28372,
    "name": "YoRHa Type-51 Trousers of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/47663.png",
    "itemLevel": 460,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-51 Trousers of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30698,
    "name": "YoRHa Type-53 Boots of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49249.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Boots of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30683,
    "name": "YoRHa Type-53 Boots of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/49245.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Boots of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30688,
    "name": "YoRHa Type-53 Boots of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49247.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Boots of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30703,
    "name": "YoRHa Type-53 Boots of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/49250.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Boots of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30693,
    "name": "YoRHa Type-53 Boots of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/49248.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Boots of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30712,
    "name": "YoRHa Type-53 Bottoms of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/47699.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Bottoms of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30707,
    "name": "YoRHa Type-53 Bottoms of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/47701.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Bottoms of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30682,
    "name": "YoRHa Type-53 Breeches of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/47700.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Breeches of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30687,
    "name": "YoRHa Type-53 Breeches of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/47702.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Breeches of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30692,
    "name": "YoRHa Type-53 Breeches of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/47703.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Breeches of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30695,
    "name": "YoRHa Type-53 Cloak of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/43522.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Cloak of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30700,
    "name": "YoRHa Type-53 Cloak of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/43523.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Cloak of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30680,
    "name": "YoRHa Type-53 Coat of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/43518.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Coat of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30685,
    "name": "YoRHa Type-53 Coat of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/43520.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Coat of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30690,
    "name": "YoRHa Type-53 Cyclas of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/43521.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Cyclas of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30696,
    "name": "YoRHa Type-53 Gloves of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/44791.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Gloves of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30711,
    "name": "YoRHa Type-53 Gloves of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/44786.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Gloves of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30681,
    "name": "YoRHa Type-53 Gloves of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/44787.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Gloves of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30706,
    "name": "YoRHa Type-53 Gloves of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/44788.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Gloves of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30686,
    "name": "YoRHa Type-53 Gloves of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/44789.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Gloves of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30701,
    "name": "YoRHa Type-53 Gloves of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/44792.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Gloves of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30691,
    "name": "YoRHa Type-53 Gloves of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/44790.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Gloves of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30710,
    "name": "YoRHa Type-53 Halfrobe of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/43517.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Halfrobe of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30705,
    "name": "YoRHa Type-53 Halfrobe of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/43519.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Halfrobe of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30697,
    "name": "YoRHa Type-53 Halfslops of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/47704.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Halfslops of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30702,
    "name": "YoRHa Type-53 Halfslops of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/47705.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Halfslops of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30694,
    "name": "YoRHa Type-53 Hat of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/41798.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Hat of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30709,
    "name": "YoRHa Type-53 Hat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/41793.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Hat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30704,
    "name": "YoRHa Type-53 Hat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/41795.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Hat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30679,
    "name": "YoRHa Type-53 Headband of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/41794.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Headband of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30684,
    "name": "YoRHa Type-53 Headband of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/41796.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Headband of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30689,
    "name": "YoRHa Type-53 Headband of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/41797.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Headband of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30699,
    "name": "YoRHa Type-53 Hood of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/41799.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Hood of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30713,
    "name": "YoRHa Type-53 Thighboots of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/49244.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Thighboots of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 30708,
    "name": "YoRHa Type-53 Thighboots of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/49246.png",
    "itemLevel": 490,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-53 Thighboots of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 33565,
    "name": "YoRHa Type-55 Bottoms of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/47796.png",
    "itemLevel": 520,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-55 Bottoms of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 33570,
    "name": "YoRHa Type-55 Bottoms of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/47798.png",
    "itemLevel": 520,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-55 Bottoms of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 33562,
    "name": "YoRHa Type-55 Cap of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/41819.png",
    "itemLevel": 520,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-55 Cap of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 33567,
    "name": "YoRHa Type-55 Cap of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/41821.png",
    "itemLevel": 520,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-55 Cap of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 33564,
    "name": "YoRHa Type-55 Gloves of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/44846.png",
    "itemLevel": 520,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-55 Gloves of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 33569,
    "name": "YoRHa Type-55 Gloves of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/44848.png",
    "itemLevel": 520,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-55 Gloves of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 33563,
    "name": "YoRHa Type-55 Jacket of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/42732.png",
    "itemLevel": 520,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-55 Jacket of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 33568,
    "name": "YoRHa Type-55 Jacket of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/42734.png",
    "itemLevel": 520,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-55 Jacket of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 33566,
    "name": "YoRHa Type-55 Thighboots of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/49319.png",
    "itemLevel": 520,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-55 Thighboots of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 33571,
    "name": "YoRHa Type-55 Thighboots of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49321.png",
    "itemLevel": 520,
    "equipLevel": 80,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (YoRHa Type-55 Thighboots of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Shadowbringers",
      "patchVersion": "5.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Shadowbringers.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 42924,
    "name": "Archeo Kingdom Armguards of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/56268.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Armguards of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42914,
    "name": "Archeo Kingdom Armguards of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/56270.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Armguards of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42904,
    "name": "Archeo Kingdom Armguards of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/56269.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Armguards of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42907,
    "name": "Archeo Kingdom Beret of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56763.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Beret of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42917,
    "name": "Archeo Kingdom Beret of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/56762.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Beret of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42874,
    "name": "Archeo Kingdom Bow",
    "icon": "https://www.garlandtools.org/files/icons/item/32046.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Bow).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42870,
    "name": "Archeo Kingdom Broadsword",
    "icon": "https://www.garlandtools.org/files/icons/item/30683.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Broadsword).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42875,
    "name": "Archeo Kingdom Candelarod",
    "icon": "https://www.garlandtools.org/files/icons/item/32476.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Candelarod).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42886,
    "name": "Archeo Kingdom Chakrams",
    "icon": "https://www.garlandtools.org/files/icons/item/36300.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Chakrams).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42934,
    "name": "Archeo Kingdom Choker of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55091.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Choker of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42936,
    "name": "Archeo Kingdom Choker of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55091.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Choker of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42932,
    "name": "Archeo Kingdom Choker of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55091.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Choker of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42935,
    "name": "Archeo Kingdom Choker of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55091.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Choker of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42933,
    "name": "Archeo Kingdom Choker of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55091.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Choker of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42880,
    "name": "Archeo Kingdom Claymore",
    "icon": "https://www.garlandtools.org/files/icons/item/34012.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Claymore).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42923,
    "name": "Archeo Kingdom Coat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/57147.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Coat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42918,
    "name": "Archeo Kingdom Coat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/57150.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Coat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42878,
    "name": "Archeo Kingdom Codex",
    "icon": "https://www.garlandtools.org/files/icons/item/37817.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Codex).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42893,
    "name": "Archeo Kingdom Cuirass of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/57148.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Cuirass of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42898,
    "name": "Archeo Kingdom Cuirass of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57149.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Cuirass of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42881,
    "name": "Archeo Kingdom Culverin",
    "icon": "https://www.garlandtools.org/files/icons/item/34505.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Culverin).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42879,
    "name": "Archeo Kingdom Daggers",
    "icon": "https://www.garlandtools.org/files/icons/item/33633.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Daggers).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42929,
    "name": "Archeo Kingdom Earrings of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55539.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Earrings of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42931,
    "name": "Archeo Kingdom Earrings of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55539.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Earrings of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42927,
    "name": "Archeo Kingdom Earrings of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55539.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Earrings of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42930,
    "name": "Archeo Kingdom Earrings of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55539.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Earrings of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42928,
    "name": "Archeo Kingdom Earrings of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55539.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Earrings of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42909,
    "name": "Archeo Kingdom Gloves of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56274.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Gloves of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42919,
    "name": "Archeo Kingdom Gloves of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/56273.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Gloves of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42885,
    "name": "Archeo Kingdom Gunblade",
    "icon": "https://www.garlandtools.org/files/icons/item/36103.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Gunblade).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42892,
    "name": "Archeo Kingdom Helm of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/56760.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Helm of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42897,
    "name": "Archeo Kingdom Helm of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56761.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Helm of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42922,
    "name": "Archeo Kingdom Hood of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/56757.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Hood of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42912,
    "name": "Archeo Kingdom Hood of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/56759.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Hood of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42902,
    "name": "Archeo Kingdom Hood of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/56758.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Hood of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42877,
    "name": "Archeo Kingdom Index",
    "icon": "https://www.garlandtools.org/files/icons/item/37816.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Index).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42908,
    "name": "Archeo Kingdom Jacket of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57152.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Jacket of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42913,
    "name": "Archeo Kingdom Jacket of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/57153.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Jacket of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42903,
    "name": "Archeo Kingdom Jacket of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/57151.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Jacket of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42872,
    "name": "Archeo Kingdom Labrys",
    "icon": "https://www.garlandtools.org/files/icons/item/31256.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Labrys).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42888,
    "name": "Archeo Kingdom Milpreves",
    "icon": "https://www.garlandtools.org/files/icons/item/37066.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Milpreves).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42873,
    "name": "Archeo Kingdom Partisan",
    "icon": "https://www.garlandtools.org/files/icons/item/31658.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Partisan).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42871,
    "name": "Archeo Kingdom Patas",
    "icon": "https://www.garlandtools.org/files/icons/item/30847.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Patas).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42882,
    "name": "Archeo Kingdom Planisphere",
    "icon": "https://www.garlandtools.org/files/icons/item/34705.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Planisphere).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42910,
    "name": "Archeo Kingdom Poleyns of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57678.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Poleyns of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42925,
    "name": "Archeo Kingdom Poleyns of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/57673.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Poleyns of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42895,
    "name": "Archeo Kingdom Poleyns of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/57674.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Poleyns of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42920,
    "name": "Archeo Kingdom Poleyns of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/57675.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Poleyns of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42900,
    "name": "Archeo Kingdom Poleyns of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57676.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Poleyns of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42915,
    "name": "Archeo Kingdom Poleyns of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/57679.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Poleyns of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42905,
    "name": "Archeo Kingdom Poleyns of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/57677.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Poleyns of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42944,
    "name": "Archeo Kingdom Ring of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54741.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Ring of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42946,
    "name": "Archeo Kingdom Ring of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/54741.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Ring of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42942,
    "name": "Archeo Kingdom Ring of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/54741.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Ring of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42945,
    "name": "Archeo Kingdom Ring of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/54741.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Ring of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42943,
    "name": "Archeo Kingdom Ring of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/54741.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Ring of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42890,
    "name": "Archeo Kingdom Round Brush",
    "icon": "https://www.garlandtools.org/files/icons/item/37631.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Round Brush).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42911,
    "name": "Archeo Kingdom Sabatons of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49768.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Sabatons of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42896,
    "name": "Archeo Kingdom Sabatons of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/49766.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Sabatons of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42901,
    "name": "Archeo Kingdom Sabatons of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49767.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Sabatons of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42916,
    "name": "Archeo Kingdom Sabatons of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/49769.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Sabatons of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42883,
    "name": "Archeo Kingdom Samurai Blade",
    "icon": "https://www.garlandtools.org/files/icons/item/36559.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Samurai Blade).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42876,
    "name": "Archeo Kingdom Scepter",
    "icon": "https://www.garlandtools.org/files/icons/item/32892.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Scepter).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42891,
    "name": "Archeo Kingdom Scutum",
    "icon": "https://www.garlandtools.org/files/icons/item/30272.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Scutum).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42926,
    "name": "Archeo Kingdom Shoes of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/49770.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Shoes of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42921,
    "name": "Archeo Kingdom Shoes of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/49771.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Shoes of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42906,
    "name": "Archeo Kingdom Shoes of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/49772.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Shoes of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42887,
    "name": "Archeo Kingdom Sickle",
    "icon": "https://www.garlandtools.org/files/icons/item/37270.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Sickle).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42884,
    "name": "Archeo Kingdom Tuck",
    "icon": "https://www.garlandtools.org/files/icons/item/36860.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Tuck).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42889,
    "name": "Archeo Kingdom Twinfangs",
    "icon": "https://www.garlandtools.org/files/icons/item/37425.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Twinfangs).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42894,
    "name": "Archeo Kingdom Vambraces of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/56271.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Vambraces of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42899,
    "name": "Archeo Kingdom Vambraces of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56272.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Vambraces of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42939,
    "name": "Archeo Kingdom Wristband of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55890.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Wristband of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42941,
    "name": "Archeo Kingdom Wristband of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55890.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Wristband of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42937,
    "name": "Archeo Kingdom Wristband of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55890.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Wristband of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42940,
    "name": "Archeo Kingdom Wristband of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55890.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Wristband of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42938,
    "name": "Archeo Kingdom Wristband of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55890.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Archeo Kingdom Wristband of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44798,
    "name": "Augmented Archeo Kingdom Armguards of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/56268.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Armguards of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44788,
    "name": "Augmented Archeo Kingdom Armguards of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/56270.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Armguards of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44778,
    "name": "Augmented Archeo Kingdom Armguards of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/56269.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Armguards of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44781,
    "name": "Augmented Archeo Kingdom Beret of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56763.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Beret of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44791,
    "name": "Augmented Archeo Kingdom Beret of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/56762.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Beret of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44748,
    "name": "Augmented Archeo Kingdom Bow",
    "icon": "https://www.garlandtools.org/files/icons/item/32046.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Bow).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44744,
    "name": "Augmented Archeo Kingdom Broadsword",
    "icon": "https://www.garlandtools.org/files/icons/item/30683.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Broadsword).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44749,
    "name": "Augmented Archeo Kingdom Candelarod",
    "icon": "https://www.garlandtools.org/files/icons/item/32476.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Candelarod).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44760,
    "name": "Augmented Archeo Kingdom Chakrams",
    "icon": "https://www.garlandtools.org/files/icons/item/36300.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Chakrams).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44808,
    "name": "Augmented Archeo Kingdom Choker of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55091.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Choker of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44810,
    "name": "Augmented Archeo Kingdom Choker of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55091.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Choker of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44806,
    "name": "Augmented Archeo Kingdom Choker of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55091.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Choker of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44809,
    "name": "Augmented Archeo Kingdom Choker of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55091.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Choker of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44807,
    "name": "Augmented Archeo Kingdom Choker of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55091.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Choker of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44754,
    "name": "Augmented Archeo Kingdom Claymore",
    "icon": "https://www.garlandtools.org/files/icons/item/34012.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Claymore).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44797,
    "name": "Augmented Archeo Kingdom Coat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/57147.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Coat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44792,
    "name": "Augmented Archeo Kingdom Coat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/57150.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Coat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44752,
    "name": "Augmented Archeo Kingdom Codex",
    "icon": "https://www.garlandtools.org/files/icons/item/37817.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Codex).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44767,
    "name": "Augmented Archeo Kingdom Cuirass of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/57148.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Cuirass of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44772,
    "name": "Augmented Archeo Kingdom Cuirass of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57149.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Cuirass of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44755,
    "name": "Augmented Archeo Kingdom Culverin",
    "icon": "https://www.garlandtools.org/files/icons/item/34505.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Culverin).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44753,
    "name": "Augmented Archeo Kingdom Daggers",
    "icon": "https://www.garlandtools.org/files/icons/item/33633.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Daggers).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44803,
    "name": "Augmented Archeo Kingdom Earrings of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55539.png",
    "itemLevel": 720,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Augmented Archeo Kingdom Earrings of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42750,
    "name": "Neo Kingdom Armlets of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/56200.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Armlets of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42745,
    "name": "Neo Kingdom Armlets of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/56199.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Armlets of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42765,
    "name": "Neo Kingdom Bangles of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55886.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Bangles of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42767,
    "name": "Neo Kingdom Bangles of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55886.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Bangles of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42763,
    "name": "Neo Kingdom Bangles of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55886.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Bangles of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42766,
    "name": "Neo Kingdom Bangles of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55886.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Bangles of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42764,
    "name": "Neo Kingdom Bangles of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55886.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Bangles of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42709,
    "name": "Neo Kingdom Blade",
    "icon": "https://www.garlandtools.org/files/icons/item/36552.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Blade).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42737,
    "name": "Neo Kingdom Boots of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49699.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Boots of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42752,
    "name": "Neo Kingdom Boots of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/49697.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Boots of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42747,
    "name": "Neo Kingdom Boots of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/49696.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Boots of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42742,
    "name": "Neo Kingdom Boots of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/49698.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Boots of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42721,
    "name": "Neo Kingdom Brayettes of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/57600.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Brayettes of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42726,
    "name": "Neo Kingdom Brayettes of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57601.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Brayettes of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42751,
    "name": "Neo Kingdom Breeches of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/57603.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Breeches of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42746,
    "name": "Neo Kingdom Breeches of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/57602.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Breeches of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42731,
    "name": "Neo Kingdom Breeches of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/57604.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Breeches of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42701,
    "name": "Neo Kingdom Cane",
    "icon": "https://www.garlandtools.org/files/icons/item/32469.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Cane).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42733,
    "name": "Neo Kingdom Chapeau of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56696.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Chapeau of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42738,
    "name": "Neo Kingdom Chapeau of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/56695.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Chapeau of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42760,
    "name": "Neo Kingdom Choker of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55087.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Choker of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42762,
    "name": "Neo Kingdom Choker of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55087.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Choker of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42758,
    "name": "Neo Kingdom Choker of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55087.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Choker of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42761,
    "name": "Neo Kingdom Choker of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55087.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Choker of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42759,
    "name": "Neo Kingdom Choker of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55087.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Choker of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42734,
    "name": "Neo Kingdom Coat of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57076.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Coat of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42749,
    "name": "Neo Kingdom Coat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/57075.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Coat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42744,
    "name": "Neo Kingdom Coat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/57074.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Coat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42704,
    "name": "Neo Kingdom Codex",
    "icon": "https://www.garlandtools.org/files/icons/item/37801.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Codex).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42700,
    "name": "Neo Kingdom Composite Bow",
    "icon": "https://www.garlandtools.org/files/icons/item/32039.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Composite Bow).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42755,
    "name": "Neo Kingdom Earrings of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55535.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Earrings of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42757,
    "name": "Neo Kingdom Earrings of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55535.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Earrings of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42753,
    "name": "Neo Kingdom Earrings of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55535.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Earrings of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42756,
    "name": "Neo Kingdom Earrings of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55535.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Earrings of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42754,
    "name": "Neo Kingdom Earrings of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55535.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Earrings of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42735,
    "name": "Neo Kingdom Gloves of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56203.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Gloves of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42720,
    "name": "Neo Kingdom Gloves of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/56197.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Gloves of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42725,
    "name": "Neo Kingdom Gloves of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56198.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Gloves of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42740,
    "name": "Neo Kingdom Gloves of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/56202.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Gloves of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42730,
    "name": "Neo Kingdom Gloves of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/56201.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Gloves of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42706,
    "name": "Neo Kingdom Greatsword",
    "icon": "https://www.garlandtools.org/files/icons/item/34005.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Greatsword).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42711,
    "name": "Neo Kingdom Gunblade",
    "icon": "https://www.garlandtools.org/files/icons/item/36096.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Gunblade).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42699,
    "name": "Neo Kingdom Halberd",
    "icon": "https://www.garlandtools.org/files/icons/item/31651.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Halberd).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42710,
    "name": "Neo Kingdom Hanger",
    "icon": "https://www.garlandtools.org/files/icons/item/36852.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Hanger).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42748,
    "name": "Neo Kingdom Hat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/56694.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Hat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42743,
    "name": "Neo Kingdom Hat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/56693.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Hat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42718,
    "name": "Neo Kingdom Hood of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/56690.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Hood of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42723,
    "name": "Neo Kingdom Hood of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56691.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Hood of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42728,
    "name": "Neo Kingdom Hood of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/56692.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Hood of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42703,
    "name": "Neo Kingdom Index",
    "icon": "https://www.garlandtools.org/files/icons/item/37800.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Index).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42736,
    "name": "Neo Kingdom Kecks of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57606.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Kecks of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42741,
    "name": "Neo Kingdom Kecks of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/57605.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Kecks of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42717,
    "name": "Neo Kingdom Kite Shield",
    "icon": "https://www.garlandtools.org/files/icons/item/30264.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Kite Shield).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42697,
    "name": "Neo Kingdom Knuckles",
    "icon": "https://www.garlandtools.org/files/icons/item/30840.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Knuckles).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44122,
    "name": "Neo Kingdom Lamppost",
    "icon": "https://www.garlandtools.org/files/icons/item/52399.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "uncommon",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Lamppost).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42707,
    "name": "Neo Kingdom Musketoon",
    "icon": "https://www.garlandtools.org/files/icons/item/34498.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Musketoon).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42708,
    "name": "Neo Kingdom Planisphere",
    "icon": "https://www.garlandtools.org/files/icons/item/34996.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Planisphere).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42770,
    "name": "Neo Kingdom Ring of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54737.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Ring of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42772,
    "name": "Neo Kingdom Ring of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/54737.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Ring of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42768,
    "name": "Neo Kingdom Ring of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/54737.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Ring of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42771,
    "name": "Neo Kingdom Ring of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/54737.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Ring of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42769,
    "name": "Neo Kingdom Ring of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/54737.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Ring of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42702,
    "name": "Neo Kingdom Rod",
    "icon": "https://www.garlandtools.org/files/icons/item/32884.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Rod).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42716,
    "name": "Neo Kingdom Round Brush",
    "icon": "https://www.garlandtools.org/files/icons/item/37611.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Round Brush).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42713,
    "name": "Neo Kingdom Sickle",
    "icon": "https://www.garlandtools.org/files/icons/item/37263.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Sickle).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42705,
    "name": "Neo Kingdom Sword Breakers",
    "icon": "https://www.garlandtools.org/files/icons/item/33625.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Sword Breakers).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42714,
    "name": "Neo Kingdom Syrinxi",
    "icon": "https://www.garlandtools.org/files/icons/item/37061.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Syrinxi).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42719,
    "name": "Neo Kingdom Tabard of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/57072.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Tabard of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42724,
    "name": "Neo Kingdom Tabard of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57073.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Tabard of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42712,
    "name": "Neo Kingdom Terpna",
    "icon": "https://www.garlandtools.org/files/icons/item/36294.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Terpna).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42722,
    "name": "Neo Kingdom Thighboots of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/49693.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Thighboots of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42727,
    "name": "Neo Kingdom Thighboots of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49694.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Thighboots of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42732,
    "name": "Neo Kingdom Thighboots of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/49695.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Thighboots of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42696,
    "name": "Neo Kingdom Tulwar",
    "icon": "https://www.garlandtools.org/files/icons/item/30675.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Tulwar).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42739,
    "name": "Neo Kingdom Tunic of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/57077.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Tunic of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42729,
    "name": "Neo Kingdom Tunic of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/57078.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Tunic of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42715,
    "name": "Neo Kingdom Twinfangs",
    "icon": "https://www.garlandtools.org/files/icons/item/37408.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom Twinfangs).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42698,
    "name": "Neo Kingdom War Axe",
    "icon": "https://www.garlandtools.org/files/icons/item/31249.png",
    "itemLevel": 700,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Neo Kingdom War Axe).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43113,
    "name": "Dark Horse Champion's Astrometer",
    "icon": "https://www.garlandtools.org/files/icons/item/34998.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Astrometer).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43123,
    "name": "Dark Horse Champion's Bandana of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/56704.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Bandana of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43128,
    "name": "Dark Horse Champion's Bandana of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56705.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Bandana of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43170,
    "name": "Dark Horse Champion's Bangle of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55887.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Bangle of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43172,
    "name": "Dark Horse Champion's Bangle of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55887.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Bangle of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43168,
    "name": "Dark Horse Champion's Bangle of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55887.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Bangle of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43171,
    "name": "Dark Horse Champion's Bangle of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55887.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Bangle of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43169,
    "name": "Dark Horse Champion's Bangle of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55887.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Bangle of Slaying).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43142,
    "name": "Dark Horse Champion's Boots of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49719.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Boots of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43147,
    "name": "Dark Horse Champion's Boots of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/49720.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Boots of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43137,
    "name": "Dark Horse Champion's Boots of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/49718.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Boots of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43535,
    "name": "Dark Horse Champion's Bracelet Coffer (IL 730)",
    "icon": "https://www.garlandtools.org/files/icons/item/26566.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Bracelet Coffer (IL 730)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43141,
    "name": "Dark Horse Champion's Brais of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57626.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Brais of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43156,
    "name": "Dark Horse Champion's Brais of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/57624.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Brais of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43151,
    "name": "Dark Horse Champion's Brais of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/57623.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Brais of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43146,
    "name": "Dark Horse Champion's Brais of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/57627.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Brais of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43136,
    "name": "Dark Horse Champion's Brais of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/57625.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Brais of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43126,
    "name": "Dark Horse Champion's Breeches of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/57621.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Breeches of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43131,
    "name": "Dark Horse Champion's Breeches of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57622.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Breeches of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43106,
    "name": "Dark Horse Champion's Cane",
    "icon": "https://www.garlandtools.org/files/icons/item/32471.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Cane).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43529,
    "name": "Dark Horse Champion's Chest Gear Coffer (IL 730)",
    "icon": "https://www.garlandtools.org/files/icons/item/26559.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Chest Gear Coffer (IL 730)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43165,
    "name": "Dark Horse Champion's Choker of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55088.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Choker of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43167,
    "name": "Dark Horse Champion's Choker of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55088.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Choker of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43163,
    "name": "Dark Horse Champion's Choker of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55088.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Choker of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43166,
    "name": "Dark Horse Champion's Choker of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55088.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Choker of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43164,
    "name": "Dark Horse Champion's Choker of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55088.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Choker of Slaying).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43154,
    "name": "Dark Horse Champion's Coat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/57096.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Coat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43124,
    "name": "Dark Horse Champion's Coat of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/57093.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Coat of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43149,
    "name": "Dark Horse Champion's Coat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/57095.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Coat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43129,
    "name": "Dark Horse Champion's Coat of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57094.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Coat of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43144,
    "name": "Dark Horse Champion's Coat of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/57099.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Coat of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43134,
    "name": "Dark Horse Champion's Coat of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/57097.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Coat of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43109,
    "name": "Dark Horse Champion's Codex",
    "icon": "https://www.garlandtools.org/files/icons/item/37805.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Codex).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43533,
    "name": "Dark Horse Champion's Earring Coffer (IL 730)",
    "icon": "https://www.garlandtools.org/files/icons/item/26564.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Earring Coffer (IL 730)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43160,
    "name": "Dark Horse Champion's Earring of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55536.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Earring of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43162,
    "name": "Dark Horse Champion's Earring of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55536.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Earring of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43158,
    "name": "Dark Horse Champion's Earring of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55536.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Earring of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43161,
    "name": "Dark Horse Champion's Earring of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55536.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Earring of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43159,
    "name": "Dark Horse Champion's Earring of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55536.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Earring of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43115,
    "name": "Dark Horse Champion's Foil",
    "icon": "https://www.garlandtools.org/files/icons/item/36854.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Foil).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43532,
    "name": "Dark Horse Champion's Foot Gear Coffer (IL 730)",
    "icon": "https://www.garlandtools.org/files/icons/item/26562.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Foot Gear Coffer (IL 730)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43140,
    "name": "Dark Horse Champion's Gloves of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56223.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Gloves of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43145,
    "name": "Dark Horse Champion's Gloves of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/56224.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Gloves of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43135,
    "name": "Dark Horse Champion's Gloves of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/56222.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Gloves of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43111,
    "name": "Dark Horse Champion's Greatsword",
    "icon": "https://www.garlandtools.org/files/icons/item/34007.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Greatsword).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43127,
    "name": "Dark Horse Champion's Greaves of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/49714.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Greaves of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43132,
    "name": "Dark Horse Champion's Greaves of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49715.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Greaves of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43116,
    "name": "Dark Horse Champion's Gunblade",
    "icon": "https://www.garlandtools.org/files/icons/item/36097.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Gunblade).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43155,
    "name": "Dark Horse Champion's Halfgloves of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/56221.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Halfgloves of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43125,
    "name": "Dark Horse Champion's Halfgloves of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/56218.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Halfgloves of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43150,
    "name": "Dark Horse Champion's Halfgloves of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/56220.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Halfgloves of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43130,
    "name": "Dark Horse Champion's Halfgloves of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56219.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Halfgloves of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43530,
    "name": "Dark Horse Champion's Hand Gear Coffer (IL 730)",
    "icon": "https://www.garlandtools.org/files/icons/item/26560.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Hand Gear Coffer (IL 730)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43153,
    "name": "Dark Horse Champion's Hat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/56707.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Hat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43148,
    "name": "Dark Horse Champion's Hat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/56706.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Hat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43528,
    "name": "Dark Horse Champion's Head Gear Coffer (IL 730)",
    "icon": "https://www.garlandtools.org/files/icons/item/26558.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Head Gear Coffer (IL 730)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43143,
    "name": "Dark Horse Champion's Hood of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/56710.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Hood of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43133,
    "name": "Dark Horse Champion's Hood of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/56708.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Hood of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43108,
    "name": "Dark Horse Champion's Index",
    "icon": "https://www.garlandtools.org/files/icons/item/37804.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Index).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43139,
    "name": "Dark Horse Champion's Jacket of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57098.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Jacket of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43102,
    "name": "Dark Horse Champion's Jamadhars",
    "icon": "https://www.garlandtools.org/files/icons/item/30842.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Jamadhars).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43122,
    "name": "Dark Horse Champion's Kite Shield",
    "icon": "https://www.garlandtools.org/files/icons/item/30266.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Kite Shield).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43110,
    "name": "Dark Horse Champion's Knives",
    "icon": "https://www.garlandtools.org/files/icons/item/33627.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Knives).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43103,
    "name": "Dark Horse Champion's Labrys",
    "icon": "https://www.garlandtools.org/files/icons/item/31251.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Labrys).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43531,
    "name": "Dark Horse Champion's Leg Gear Coffer (IL 730)",
    "icon": "https://www.garlandtools.org/files/icons/item/26561.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Leg Gear Coffer (IL 730)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43105,
    "name": "Dark Horse Champion's Longbow",
    "icon": "https://www.garlandtools.org/files/icons/item/32041.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Longbow).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43138,
    "name": "Dark Horse Champion's Mask of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56709.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Mask of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43119,
    "name": "Dark Horse Champion's Milpreves",
    "icon": "https://www.garlandtools.org/files/icons/item/37062.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Milpreves).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43112,
    "name": "Dark Horse Champion's Musketoon",
    "icon": "https://www.garlandtools.org/files/icons/item/34500.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Musketoon).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43534,
    "name": "Dark Horse Champion's Necklace Coffer (IL 730)",
    "icon": "https://www.garlandtools.org/files/icons/item/26565.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Necklace Coffer (IL 730)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43536,
    "name": "Dark Horse Champion's Ring Coffer (IL 730)",
    "icon": "https://www.garlandtools.org/files/icons/item/26567.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Ring Coffer (IL 730)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43175,
    "name": "Dark Horse Champion's Ring of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54738.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Ring of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43177,
    "name": "Dark Horse Champion's Ring of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/54738.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Ring of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43173,
    "name": "Dark Horse Champion's Ring of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/54738.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Ring of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43176,
    "name": "Dark Horse Champion's Ring of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/54738.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Ring of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43174,
    "name": "Dark Horse Champion's Ring of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/54738.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Ring of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43107,
    "name": "Dark Horse Champion's Rod",
    "icon": "https://www.garlandtools.org/files/icons/item/32886.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Rod).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43121,
    "name": "Dark Horse Champion's Round Brush",
    "icon": "https://www.garlandtools.org/files/icons/item/37612.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Round Brush).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43114,
    "name": "Dark Horse Champion's Samurai Blade",
    "icon": "https://www.garlandtools.org/files/icons/item/36554.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Samurai Blade).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43157,
    "name": "Dark Horse Champion's Shoes of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/49717.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Shoes of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43152,
    "name": "Dark Horse Champion's Shoes of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/49716.png",
    "itemLevel": 730,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Shoes of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43104,
    "name": "Dark Horse Champion's Spear",
    "icon": "https://www.garlandtools.org/files/icons/item/31653.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Spear).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43101,
    "name": "Dark Horse Champion's Sword",
    "icon": "https://www.garlandtools.org/files/icons/item/30677.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Sword).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43117,
    "name": "Dark Horse Champion's Tathlums",
    "icon": "https://www.garlandtools.org/files/icons/item/36295.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Tathlums).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43120,
    "name": "Dark Horse Champion's Twinfangs",
    "icon": "https://www.garlandtools.org/files/icons/item/37409.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Twinfangs).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43118,
    "name": "Dark Horse Champion's War Scythe",
    "icon": "https://www.garlandtools.org/files/icons/item/37264.png",
    "itemLevel": 735,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's War Scythe).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43527,
    "name": "Dark Horse Champion's Weapon Coffer (IL 735)",
    "icon": "https://www.garlandtools.org/files/icons/item/26557.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Dark Horse Champion's Weapon Coffer (IL 735)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 44240,
    "name": "Paladin's Dark Horse Champion's Arms (IL 735)",
    "icon": "https://www.garlandtools.org/files/icons/item/26634.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Paladin's Dark Horse Champion's Arms (IL 735)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42815,
    "name": "Light-heavy Bandana of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/56704.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Bandana of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42820,
    "name": "Light-heavy Bandana of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56705.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Bandana of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42862,
    "name": "Light-heavy Bangle of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55887.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Bangle of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42864,
    "name": "Light-heavy Bangle of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55887.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Bangle of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42860,
    "name": "Light-heavy Bangle of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55887.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Bangle of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42863,
    "name": "Light-heavy Bangle of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55887.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Bangle of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42861,
    "name": "Light-heavy Bangle of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55887.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Light-heavy Bangle of Slaying).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42834,
    "name": "Light-heavy Boots of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49719.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Boots of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42839,
    "name": "Light-heavy Boots of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/49720.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Boots of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42829,
    "name": "Light-heavy Boots of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/49718.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Boots of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42833,
    "name": "Light-heavy Brais of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57626.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Brais of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42848,
    "name": "Light-heavy Brais of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/57624.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Brais of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42843,
    "name": "Light-heavy Brais of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/57623.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Brais of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42838,
    "name": "Light-heavy Brais of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/57627.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Brais of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42828,
    "name": "Light-heavy Brais of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/57625.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Brais of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42818,
    "name": "Light-heavy Breeches of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/57621.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Breeches of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42823,
    "name": "Light-heavy Breeches of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57622.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Breeches of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42857,
    "name": "Light-heavy Choker of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55088.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Choker of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42859,
    "name": "Light-heavy Choker of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55088.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Choker of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42855,
    "name": "Light-heavy Choker of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55088.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Choker of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42858,
    "name": "Light-heavy Choker of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55088.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Choker of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42856,
    "name": "Light-heavy Choker of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55088.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Light-heavy Choker of Slaying).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42846,
    "name": "Light-heavy Coat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/57096.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Coat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42816,
    "name": "Light-heavy Coat of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/57093.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Coat of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42841,
    "name": "Light-heavy Coat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/57095.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Coat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42821,
    "name": "Light-heavy Coat of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57094.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Coat of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42836,
    "name": "Light-heavy Coat of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/57099.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Coat of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42826,
    "name": "Light-heavy Coat of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/57097.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Coat of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42852,
    "name": "Light-heavy Earring of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55536.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Earring of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42854,
    "name": "Light-heavy Earring of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55536.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Earring of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42850,
    "name": "Light-heavy Earring of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55536.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Earring of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42853,
    "name": "Light-heavy Earring of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55536.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Earring of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42851,
    "name": "Light-heavy Earring of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55536.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Earring of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42832,
    "name": "Light-heavy Gloves of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56223.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Gloves of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42837,
    "name": "Light-heavy Gloves of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/56224.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Gloves of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42827,
    "name": "Light-heavy Gloves of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/56222.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Gloves of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42819,
    "name": "Light-heavy Greaves of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/49714.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Greaves of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42824,
    "name": "Light-heavy Greaves of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/49715.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Greaves of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42847,
    "name": "Light-heavy Halfgloves of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/56221.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Halfgloves of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42817,
    "name": "Light-heavy Halfgloves of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/56218.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Halfgloves of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42842,
    "name": "Light-heavy Halfgloves of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/56220.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Halfgloves of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42822,
    "name": "Light-heavy Halfgloves of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56219.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Halfgloves of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42845,
    "name": "Light-heavy Hat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/56707.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Hat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42840,
    "name": "Light-heavy Hat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/56706.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Hat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43542,
    "name": "Light-heavy Holoarmor",
    "icon": "https://www.garlandtools.org/files/icons/item/26654.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "uncommon",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Holoarmor).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43547,
    "name": "Light-heavy Holoblade",
    "icon": "https://www.garlandtools.org/files/icons/item/26659.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "uncommon",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Holoblade).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43544,
    "name": "Light-heavy Holochausses",
    "icon": "https://www.garlandtools.org/files/icons/item/26656.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "common",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Light-heavy Holochausses).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 15000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43546,
    "name": "Light-heavy Holoearring",
    "icon": "https://www.garlandtools.org/files/icons/item/26658.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "uncommon",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Holoearring).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43543,
    "name": "Light-heavy Hologauntlets",
    "icon": "https://www.garlandtools.org/files/icons/item/26655.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "uncommon",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Hologauntlets).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43545,
    "name": "Light-heavy Hologreaves",
    "icon": "https://www.garlandtools.org/files/icons/item/26657.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "uncommon",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Hologreaves).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 43541,
    "name": "Light-heavy Holohelm",
    "icon": "https://www.garlandtools.org/files/icons/item/26653.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "uncommon",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Holohelm).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42835,
    "name": "Light-heavy Hood of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/56710.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Hood of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42825,
    "name": "Light-heavy Hood of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/56708.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Hood of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42831,
    "name": "Light-heavy Jacket of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/57098.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Jacket of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42830,
    "name": "Light-heavy Mask of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/56709.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Mask of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42867,
    "name": "Light-heavy Ring of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54738.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Ring of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42869,
    "name": "Light-heavy Ring of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/54738.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Ring of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42865,
    "name": "Light-heavy Ring of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/54738.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Ring of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42868,
    "name": "Light-heavy Ring of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/54738.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Ring of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42866,
    "name": "Light-heavy Ring of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/54738.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Ring of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42849,
    "name": "Light-heavy Shoes of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/49717.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Shoes of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 42844,
    "name": "Light-heavy Shoes of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/49716.png",
    "itemLevel": 710,
    "equipLevel": 100,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Light-heavy Shoes of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Dawntrail",
      "patchVersion": "7.0",
      "verdict": "gc_turnin",
      "verdictLabel": "Equipment / GC Seals",
      "verdictReason": "Authentic in-game Gear & Glamour item from Dawntrail.",
      "marketBoard": {
        "isTradable": true,
        "marketEstimateGil": 35000,
        "vendorSellPrice": 120
      }
    }
  },
  {
    "id": 11524,
    "name": "Gordian Armet of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/40185.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Armet of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11541,
    "name": "Gordian Armguards of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/48465.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Armguards of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11542,
    "name": "Gordian Armguards of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/48466.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Armguards of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11522,
    "name": "Gordian Astrometer",
    "icon": "https://www.garlandtools.org/files/icons/item/34849.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Astrometer).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11512,
    "name": "Gordian Axe",
    "icon": "https://www.garlandtools.org/files/icons/item/31500.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Axe).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11515,
    "name": "Gordian Baselards",
    "icon": "https://www.garlandtools.org/files/icons/item/33886.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Baselards).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11548,
    "name": "Gordian Belt of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54147.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Belt of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11551,
    "name": "Gordian Belt of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/54147.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Belt of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11550,
    "name": "Gordian Belt of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/54147.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Belt of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11549,
    "name": "Gordian Belt of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/54147.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Belt of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11510,
    "name": "Gordian Blade",
    "icon": "https://www.garlandtools.org/files/icons/item/30530.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Blade).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11558,
    "name": "Gordian Brayettes of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/45549.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Brayettes of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11557,
    "name": "Gordian Brayettes of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/45548.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Brayettes of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11552,
    "name": "Gordian Breeches of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/45543.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Breeches of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11553,
    "name": "Gordian Breeches of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/45544.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Breeches of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11554,
    "name": "Gordian Breeches of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/45545.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Breeches of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 12104,
    "name": "Gordian Bureau",
    "icon": "https://www.garlandtools.org/files/icons/item/51647.png",
    "itemLevel": 185,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Bureau).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11518,
    "name": "Gordian Cane",
    "icon": "https://www.garlandtools.org/files/icons/item/32677.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Cane).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11511,
    "name": "Gordian Cesti",
    "icon": "https://www.garlandtools.org/files/icons/item/31101.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Cesti).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 12106,
    "name": "Gordian Chair",
    "icon": "https://www.garlandtools.org/files/icons/item/52570.png",
    "itemLevel": 185,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Chair).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 35906,
    "name": "Gordian Chest Gear Coffer (IL 210)",
    "icon": "https://www.garlandtools.org/files/icons/item/26559.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Gordian Chest Gear Coffer (IL 210)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11521,
    "name": "Gordian Codex",
    "icon": "https://www.garlandtools.org/files/icons/item/33514.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Codex).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11534,
    "name": "Gordian Corselet of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/43226.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Corselet of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11535,
    "name": "Gordian Corselet of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/43227.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Corselet of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11530,
    "name": "Gordian Crown of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/40680.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Crown of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11529,
    "name": "Gordian Crown of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/40679.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Crown of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11568,
    "name": "Gordian Earrings of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55345.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Earrings of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11570,
    "name": "Gordian Earrings of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55345.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Earrings of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11566,
    "name": "Gordian Earrings of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55345.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Earrings of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11569,
    "name": "Gordian Earrings of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55345.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Earrings of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11567,
    "name": "Gordian Earrings of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55345.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Earrings of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 35909,
    "name": "Gordian Foot Gear Coffer (IL 210)",
    "icon": "https://www.garlandtools.org/files/icons/item/26562.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Gordian Foot Gear Coffer (IL 210)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11565,
    "name": "Gordian Gambieras of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/46450.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Gambieras of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11564,
    "name": "Gordian Gambieras of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/46449.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Gambieras of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11538,
    "name": "Gordian Gauntlets of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/48462.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Gauntlets of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11539,
    "name": "Gordian Gauntlets of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/48463.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Gauntlets of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11540,
    "name": "Gordian Gauntlets of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/48464.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Gauntlets of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 12254,
    "name": "Gordian Gear",
    "icon": "https://www.garlandtools.org/files/icons/item/26270.png",
    "itemLevel": 150,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Gear).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11544,
    "name": "Gordian Gloves of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/44309.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Gloves of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11543,
    "name": "Gordian Gloves of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/44308.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Gloves of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11537,
    "name": "Gordian Gown of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/43664.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Gown of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11536,
    "name": "Gordian Gown of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/43663.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Gown of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11516,
    "name": "Gordian Greatsword",
    "icon": "https://www.garlandtools.org/files/icons/item/34247.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Greatsword).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11520,
    "name": "Gordian Grimoire",
    "icon": "https://www.garlandtools.org/files/icons/item/33513.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Grimoire).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 35907,
    "name": "Gordian Hand Gear Coffer (IL 210)",
    "icon": "https://www.garlandtools.org/files/icons/item/26560.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Gordian Hand Gear Coffer (IL 210)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 35905,
    "name": "Gordian Head Gear Coffer (IL 210)",
    "icon": "https://www.garlandtools.org/files/icons/item/26558.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Gordian Head Gear Coffer (IL 210)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11527,
    "name": "Gordian Hood of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/41632.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Hood of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11528,
    "name": "Gordian Hood of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/41633.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Hood of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 20448,
    "name": "Gordian Katana",
    "icon": "https://www.garlandtools.org/files/icons/item/36406.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Katana).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 35908,
    "name": "Gordian Leg Gear Coffer (IL 210)",
    "icon": "https://www.garlandtools.org/files/icons/item/26561.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Gordian Leg Gear Coffer (IL 210)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11514,
    "name": "Gordian Longbow",
    "icon": "https://www.garlandtools.org/files/icons/item/32297.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Longbow).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11532,
    "name": "Gordian Mail of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/48074.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Mail of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11533,
    "name": "Gordian Mail of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/43225.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Mail of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 12681,
    "name": "Gordian Manifesto - Page 1",
    "icon": "https://www.garlandtools.org/files/icons/item/26158.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Manifesto - Page 1).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 12682,
    "name": "Gordian Manifesto - Page 2",
    "icon": "https://www.garlandtools.org/files/icons/item/26157.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Manifesto - Page 2).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 12683,
    "name": "Gordian Manifesto - Page 3",
    "icon": "https://www.garlandtools.org/files/icons/item/26156.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Manifesto - Page 3).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 12684,
    "name": "Gordian Manifesto - Page 4",
    "icon": "https://www.garlandtools.org/files/icons/item/26160.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Manifesto - Page 4).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11517,
    "name": "Gordian Musketoon",
    "icon": "https://www.garlandtools.org/files/icons/item/34640.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Musketoon).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11573,
    "name": "Gordian Neckband of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54934.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Neckband of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11575,
    "name": "Gordian Neckband of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/54934.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Neckband of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11571,
    "name": "Gordian Neckband of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/54934.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Neckband of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11574,
    "name": "Gordian Neckband of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/54934.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Neckband of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11572,
    "name": "Gordian Neckband of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/54934.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Neckband of Slaying).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11531,
    "name": "Gordian Plate Mail of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/48073.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Plate Mail of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11555,
    "name": "Gordian Poleyns of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/45546.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Poleyns of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11556,
    "name": "Gordian Poleyns of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/45547.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Poleyns of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 20449,
    "name": "Gordian Rapier",
    "icon": "https://www.garlandtools.org/files/icons/item/36740.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Rapier).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11583,
    "name": "Gordian Ring of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54589.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Ring of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11585,
    "name": "Gordian Ring of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/54589.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Ring of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11581,
    "name": "Gordian Ring of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/54589.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Ring of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11584,
    "name": "Gordian Ring of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/54589.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Ring of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11582,
    "name": "Gordian Ring of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/54589.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Ring of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11562,
    "name": "Gordian Sabatons of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/46979.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Sabatons of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11560,
    "name": "Gordian Sabatons of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/46977.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Sabatons of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11563,
    "name": "Gordian Sabatons of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/46980.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Sabatons of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11561,
    "name": "Gordian Sabatons of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/46978.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Sabatons of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11525,
    "name": "Gordian Sallet of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/40186.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Sallet of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11526,
    "name": "Gordian Sallet of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/41631.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Sallet of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11523,
    "name": "Gordian Shield",
    "icon": "https://www.garlandtools.org/files/icons/item/30126.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Shield).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11559,
    "name": "Gordian Sollerets of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/46976.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Sollerets of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11519,
    "name": "Gordian Staff",
    "icon": "https://www.garlandtools.org/files/icons/item/33045.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Staff).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11545,
    "name": "Gordian Tassets of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/54147.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Tassets of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11546,
    "name": "Gordian Tassets of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54147.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Tassets of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11547,
    "name": "Gordian Tassets of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/54147.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Tassets of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11513,
    "name": "Gordian Trident",
    "icon": "https://www.garlandtools.org/files/icons/item/31902.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Trident).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 35904,
    "name": "Gordian Weapon Coffer (IL 210)",
    "icon": "https://www.garlandtools.org/files/icons/item/26557.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Gordian Weapon Coffer (IL 210)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11578,
    "name": "Gordian Wristband of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55739.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Wristband of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11580,
    "name": "Gordian Wristband of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55739.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Wristband of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11576,
    "name": "Gordian Wristband of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55739.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Wristband of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11579,
    "name": "Gordian Wristband of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55739.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Gordian Wristband of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11577,
    "name": "Gordian Wristband of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55739.png",
    "itemLevel": 210,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Gordian Wristband of Slaying).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 12255,
    "name": "Large Gordian Gear",
    "icon": "https://www.garlandtools.org/files/icons/item/26270.png",
    "itemLevel": 160,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Large Gordian Gear).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 38488,
    "name": "Paladin's Gordian Arms (IL 210)",
    "icon": "https://www.garlandtools.org/files/icons/item/26634.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Paladin's Gordian Arms (IL 210)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13581,
    "name": "Precision Gordian Bolt",
    "icon": "https://www.garlandtools.org/files/icons/item/21014.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Precision Gordian Bolt).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13583,
    "name": "Precision Gordian Lens",
    "icon": "https://www.garlandtools.org/files/icons/item/22624.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Precision Gordian Lens).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13587,
    "name": "Precision Gordian Shaft",
    "icon": "https://www.garlandtools.org/files/icons/item/23101.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Precision Gordian Shaft).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 13585,
    "name": "Precision Gordian Spring",
    "icon": "https://www.garlandtools.org/files/icons/item/20911.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Precision Gordian Spring).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11448,
    "name": "Prototype Gordian Armet of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/40185.png",
    "itemLevel": 190,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Prototype Gordian Armet of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11465,
    "name": "Prototype Gordian Armguards of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/48465.png",
    "itemLevel": 190,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Prototype Gordian Armguards of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 11466,
    "name": "Prototype Gordian Armguards of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/48466.png",
    "itemLevel": 190,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Prototype Gordian Armguards of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14612,
    "name": "Midan Belt of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54158.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Belt of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14615,
    "name": "Midan Belt of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/54158.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Belt of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14609,
    "name": "Midan Belt of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/54158.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Belt of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14614,
    "name": "Midan Belt of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/54158.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Belt of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14610,
    "name": "Midan Belt of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/54158.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Belt of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14613,
    "name": "Midan Belt of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/54158.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Belt of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14611,
    "name": "Midan Belt of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/54158.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Belt of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14626,
    "name": "Midan Boots of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/46587.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Boots of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14629,
    "name": "Midan Boots of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/46589.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Boots of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14628,
    "name": "Midan Boots of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/46588.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Boots of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14624,
    "name": "Midan Boots of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/47042.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Boots of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14627,
    "name": "Midan Boots of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/46586.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Boots of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14625,
    "name": "Midan Boots of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/47043.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Boots of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14642,
    "name": "Midan Bracelets of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55744.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Bracelets of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14644,
    "name": "Midan Bracelets of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55744.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Bracelets of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14640,
    "name": "Midan Bracelets of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55744.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Bracelets of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14643,
    "name": "Midan Bracelets of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55744.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Bracelets of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14641,
    "name": "Midan Bracelets of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55744.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Bracelets of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14616,
    "name": "Midan Breeches of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/45744.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Breeches of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14617,
    "name": "Midan Breeches of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/45745.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Breeches of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14618,
    "name": "Midan Breeches of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/45746.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Breeches of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 35916,
    "name": "Midan Chest Gear Coffer (IL 240)",
    "icon": "https://www.garlandtools.org/files/icons/item/26559.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Midan Chest Gear Coffer (IL 240)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14598,
    "name": "Midan Coat of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/43292.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Coat of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14601,
    "name": "Midan Coat of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/43711.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Coat of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14595,
    "name": "Midan Coat of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/43288.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Coat of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14600,
    "name": "Midan Coat of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/43710.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Coat of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14599,
    "name": "Midan Coat of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/43291.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Coat of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14632,
    "name": "Midan Earrings of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/55362.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Earrings of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14634,
    "name": "Midan Earrings of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/55362.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Earrings of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14630,
    "name": "Midan Earrings of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/55362.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Earrings of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14633,
    "name": "Midan Earrings of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/55362.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Earrings of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14631,
    "name": "Midan Earrings of Slaying",
    "icon": "https://www.garlandtools.org/files/icons/item/55362.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Earrings of Slaying).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 35919,
    "name": "Midan Foot Gear Coffer (IL 240)",
    "icon": "https://www.garlandtools.org/files/icons/item/26562.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Midan Foot Gear Coffer (IL 240)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14602,
    "name": "Midan Gauntlets of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/48538.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Gauntlets of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14895,
    "name": "Midan Gear",
    "icon": "https://www.garlandtools.org/files/icons/item/26271.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Midan Gear).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14605,
    "name": "Midan Gloves of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/48540.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Gloves of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14608,
    "name": "Midan Gloves of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/44430.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Gloves of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14607,
    "name": "Midan Gloves of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/44429.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Gloves of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14603,
    "name": "Midan Gloves of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/44427.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Gloves of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14606,
    "name": "Midan Gloves of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/48539.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Gloves of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14604,
    "name": "Midan Gloves of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/44428.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Gloves of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14591,
    "name": "Midan Goggles of Aiming",
    "icon": "https://www.garlandtools.org/files/icons/item/40477.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Goggles of Aiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14592,
    "name": "Midan Goggles of Scouting",
    "icon": "https://www.garlandtools.org/files/icons/item/40476.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Goggles of Scouting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 35917,
    "name": "Midan Hand Gear Coffer (IL 240)",
    "icon": "https://www.garlandtools.org/files/icons/item/26560.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Midan Hand Gear Coffer (IL 240)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 35915,
    "name": "Midan Head Gear Coffer (IL 240)",
    "icon": "https://www.garlandtools.org/files/icons/item/26558.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Midan Head Gear Coffer (IL 240)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14588,
    "name": "Midan Headband of Fending",
    "icon": "https://www.garlandtools.org/files/icons/item/40710.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Headband of Fending).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14594,
    "name": "Midan Horn of Casting",
    "icon": "https://www.garlandtools.org/files/icons/item/40712.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Horn of Casting).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14593,
    "name": "Midan Horn of Healing",
    "icon": "https://www.garlandtools.org/files/icons/item/40711.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Horn of Healing).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14596,
    "name": "Midan Jacket of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/43289.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Jacket of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14597,
    "name": "Midan Jacket of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/43290.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Jacket of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 35918,
    "name": "Midan Leg Gear Coffer (IL 240)",
    "icon": "https://www.garlandtools.org/files/icons/item/26561.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Raid Totem & Token",
    "description": "Official Final Fantasy XIV item (Midan Leg Gear Coffer (IL 240)).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Mount & Weapon Exchange",
      "verdictReason": "Authentic in-game Raid Totem & Token item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14308,
    "name": "Midan Manifesto - Page 1",
    "icon": "https://www.garlandtools.org/files/icons/item/26196.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Midan Manifesto - Page 1).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14309,
    "name": "Midan Manifesto - Page 2",
    "icon": "https://www.garlandtools.org/files/icons/item/26197.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Midan Manifesto - Page 2).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14310,
    "name": "Midan Manifesto - Page 3",
    "icon": "https://www.garlandtools.org/files/icons/item/26198.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Midan Manifesto - Page 3).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14311,
    "name": "Midan Manifesto - Page 4",
    "icon": "https://www.garlandtools.org/files/icons/item/26199.png",
    "itemLevel": 1,
    "equipLevel": 0,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Midan Manifesto - Page 4).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14589,
    "name": "Midan Mask of Maiming",
    "icon": "https://www.garlandtools.org/files/icons/item/40474.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Mask of Maiming).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14590,
    "name": "Midan Mask of Striking",
    "icon": "https://www.garlandtools.org/files/icons/item/40475.png",
    "itemLevel": 240,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Mask of Striking).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14586,
    "name": "Midan Metal Astrometer",
    "icon": "https://www.garlandtools.org/files/icons/item/34867.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Astrometer).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14576,
    "name": "Midan Metal Axe",
    "icon": "https://www.garlandtools.org/files/icons/item/31513.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Axe).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14578,
    "name": "Midan Metal Bow",
    "icon": "https://www.garlandtools.org/files/icons/item/32307.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Bow).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14582,
    "name": "Midan Metal Cane",
    "icon": "https://www.garlandtools.org/files/icons/item/32686.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Cane).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14585,
    "name": "Midan Metal Codex",
    "icon": "https://www.garlandtools.org/files/icons/item/33549.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Codex).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14579,
    "name": "Midan Metal Daggers",
    "icon": "https://www.garlandtools.org/files/icons/item/33894.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Daggers).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14580,
    "name": "Midan Metal Greatsword",
    "icon": "https://www.garlandtools.org/files/icons/item/34268.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Greatsword).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14584,
    "name": "Midan Metal Grimoire",
    "icon": "https://www.garlandtools.org/files/icons/item/33544.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Grimoire).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 20450,
    "name": "Midan Metal Katana",
    "icon": "https://www.garlandtools.org/files/icons/item/36411.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Midan Metal Katana).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14575,
    "name": "Midan Metal Knuckles",
    "icon": "https://www.garlandtools.org/files/icons/item/31109.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Knuckles).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14581,
    "name": "Midan Metal Musketoon",
    "icon": "https://www.garlandtools.org/files/icons/item/34670.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Midan Metal Musketoon).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 20451,
    "name": "Midan Metal Rapier",
    "icon": "https://www.garlandtools.org/files/icons/item/36713.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Rapier).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14583,
    "name": "Midan Metal Rod",
    "icon": "https://www.garlandtools.org/files/icons/item/33054.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Rod).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14587,
    "name": "Midan Metal Shield",
    "icon": "https://www.garlandtools.org/files/icons/item/30136.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Miscellany & Salvage",
    "description": "Official Final Fantasy XIV item (Midan Metal Shield).",
    "stackSize": 999,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "high_value_craft",
      "verdictLabel": "High Value Crafting Material",
      "verdictReason": "Authentic in-game Miscellany & Salvage item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
  {
    "id": 14577,
    "name": "Midan Metal Spear",
    "icon": "https://www.garlandtools.org/files/icons/item/31913.png",
    "itemLevel": 245,
    "equipLevel": 60,
    "rarity": "rare",
    "category": "Gear & Glamour",
    "description": "Official Final Fantasy XIV item (Midan Metal Spear).",
    "stackSize": 1,
    "canBeHQ": false,
    "utility": {
      "expansion": "Heavensward",
      "patchVersion": "3.5",
      "verdict": "raid_exchange",
      "verdictLabel": "Raid Gear / Glamour",
      "verdictReason": "Authentic in-game Gear & Glamour item from Heavensward.",
      "marketBoard": {
        "isTradable": false,
        "marketEstimateGil": 0,
        "vendorSellPrice": 0
      }
    }
  },
];

export const FFXIV_DATABASE: FFXIVItem[] = RAW_CATALOG as FFXIVItem[];

export const INITIAL_DEFAULT_INVENTORY: InventorySlot[] = FFXIV_DATABASE.slice(0, 36).map((item, idx) => ({
  id: `inv-init-${idx + 1}`,
  itemId: item.id,
  xœTMKÃPE÷ùwcû^ÁX»I‰‚¸¨ H	]…P¦yCl_4oü¨à7±]Øİœ¹‡{EyGÀÛ;yİgş“¥ú¥oÆ5RÜà‘ô9Ù‰7§i#îg˜á©ÅS‹éĞ(a±<¶Õäoy±Äh„ƒ>Eç¸´m[“Jë3˜r,şƒ½¶İ~cüÃË9·å5t¬$»Ş¬@EïQÃÇº²²åaëªú›¡ «WGÊ.ƒçOÜõ§±‰¶÷ÅS¡øÆØ8ú±vı  ÿÿ ©Tè