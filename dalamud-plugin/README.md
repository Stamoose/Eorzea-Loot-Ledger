# Eorzea Loot Ledger - In-Game Dalamud Plugin

Official C# native plugin for **Eorzea Loot Ledger Desktop (.exe)**. Hooks directly into FFXIV's native `InventoryManager`, UI `AddonLifecycle`, and client memory to stream real-time bags, armoury chest, chocobo saddlebag, retainers, glamour dresser, and armoire straight to **Eorzea Loot Ledger Desktop (.exe)** over local loopback (`127.0.0.1:48921`).

---

## ⚡ Step 1: Extract the Bundled Plugin Package (No Build Required)

1. Download **`EorzeaLootLedger-Plugin.zip`** from the in-app **Dalamud Real-Time Sync** modal (or from the GitHub Release / Actions artifacts).
2. Extract **`EorzeaLootLedger-Plugin.zip`** to a permanent folder on your PC (e.g. `C:\DalamudPlugins\EorzeaLootLedger`).
   - The archive includes the pre-compiled **`EorzeaLootLedger.dll`** and **`EorzeaLootLedger.json`** manifest—no Visual Studio or `.NET` build is required.

## 🎮 Step 2: Load & Enable in Dalamud

1. In Final Fantasy XIV, open **Dalamud Settings** (`/xlsettings`) → **Experimental** tab.
2. Under **Dev Plugin Locations**, add the folder containing your extracted **`EorzeaLootLedger.dll`** (e.g. `C:\DalamudPlugins\EorzeaLootLedger`) and click **Save & Close**.
3. Open `/xlplugins` → **Dev Plugins** tab, find **Eorzea Loot Ledger Sync**, and toggle it to **Enabled**.

Once enabled, data streams directly from FFXIV to **Eorzea Loot Ledger Desktop (.exe)** over local loopback (`127.0.0.1:48921`) with zero in-game slash commands required.

---

## 🛠️ Optional: Building From Source

If you want to compile from source using `.NET 9.0 / 10.0 SDK`:
```bash
cd dalamud-plugin
dotnet build -c Release
```
Then point `/xlsettings` → **Experimental** → **Dev Plugin Locations** to `dalamud-plugin\bin\x64\Release`.

---

## 🔍 Native In-Game Hooks & Behavior

- **`AddonLifecycle` Hooks**:
  - **`InventoryRetainer` / `InventoryRetainerLarge`**: Instantly captures all 7 retainer pages (`RetainerPage1`–`RetainerPage7`, 175 slots) the second you interact with a retainer bell.
  - **`InventoryBuddy`**: Captures Chocobo Saddlebag pages 1 & 2 the moment you open it.
  - **`InventoryLarge` / `InventoryExpansion`**: Captures expanded bag view openings.
- **`TerritoryChanged`**: Automatically syncs bag contents after teleporting, zoning, or finishing duties/dungeons.
- **Memory Checksum Watcher**: Runs an ultra-low-overhead (~0.002ms) FNV-1a memory hash over all bag slots and debounces background updates directly to **Eorzea Loot Ledger Desktop (.exe)** over local loopback (`127.0.0.1:48921`).
