# Eorzea Loot Ledger - In-Game Dalamud Plugin

Official C# native plugin for **Eorzea Loot Ledger 2.0**. Hooks directly into FFXIV's native `InventoryManager`, UI `AddonLifecycle`, and client memory to stream real-time bag, saddlebag, and retainer contents straight to your Loot Ledger web interface.

---

## ⚡ Option B: Automated GitHub CI/CD Build (Recommended)

When you push this repository to GitHub, a GitHub Actions workflow (`.github/workflows/build-plugin.yml`) automatically compiles the plugin with the official Dalamud SDK and packages it for you.

### 1. Downloading the Pre-Built Plugin from GitHub Actions:
1. Go to your GitHub repository in your web browser.
2. Click the **"Actions"** tab at the top.
3. Click the latest workflow run: **"Build Dalamud Plugin"**.
4. Scroll to the bottom under **Artifacts** and download `EorzeaLootLedger-Dalamud-Plugin.zip`.
5. Extract the `.zip` into a folder on your PC (e.g. `C:\DalamudPlugins\EorzeaLootLedger`).

### 2. Loading the Plugin in FFXIV:
1. In FFXIV, type `/xlsettings` or open `/xlplugins` -> click the **Settings gear**.
2. Navigate to the **Experimental** tab.
3. Under **Custom Plugin Repositories / Dev Plugin Locations**, add the path where you extracted the plugin (e.g. `C:\DalamudPlugins\EorzeaLootLedger`).
4. Click **Save & Close**.
5. In `/xlplugins`, select the **Dev Plugins** tab on the left sidebar, find **Eorzea Loot Ledger Sync**, and click **Enable**.

---

## 🛠️ Option A: Local One-Command Build

If you have `.NET 8.0+ / .NET 10.0 SDK` installed on your machine:
```bash
cd dalamud-plugin
dotnet build -c Release
```
Then point XIVLauncher's Dev Plugin Location to `dalamud-plugin\bin\x64\Release`.

---

## 🎮 Native In-Game Hooks & Behavior

- **`AddonLifecycle` Hooks**:
  - **`InventoryRetainer`**: Instantly captures all 175 retainer slots the second you interact with a retainer bell.
  - **`InventoryBuddy`**: Captures Chocobo Saddlebag pages 1 & 2 the moment you open it.
  - **`InventoryLarge` / `InventoryExpansion`**: Captures expanded bag view openings.
- **`TerritoryChanged`**: Automatically syncs bag contents after teleporting, zoning, or finishing duties/dungeons.
- **Memory Checksum Watcher**: Runs an ultra-low-overhead (~0.002ms) FNV-1a memory hash over all 140 bag slots. If you loot, split, craft, or move an item, it debounces by 1.5 seconds and dispatches an asynchronous background push to `http://localhost:3000/api/relay/push`. Zero frame drops, zero network spam.

---

## ⌨️ In-Game Commands

| Command | Action |
| :--- | :--- |
| `/lootledger` or `/ell` | Opens the Live Sync configuration window |
| `/loot sync` or `/ell sync` | Forces an immediate manual sync push |
