# Changelog

## v1.7.3 — Equipment Upgrades, Paperdoll Border & Sidebar Polish
*Release Date: Dec 25, 2026*

### Added & Changed
* **Equipment Inspector & Upgrade Recommendations** — Prioritized character-level capstone and owned-storage upgrades over low-level stepping-stone gear (tucking lower-level alternatives into a collapsible *Leveling Alternatives* section in the modal), sorted the top 3 inline cards ascending left-to-right by iLvl, and added equip level requirements (`Lv XX • iLvl XXX`) across both views.
* **Sidebar Theme-Matched Hover Highlights** — Applied per-section theme-matched hover background washes, borders, and icon/text accents across all sidebar navigation items (including bags and retainers), matching the existing `Lifestyle Progression` and `Limited Jobs Codex` behavior.

### Fixed
* **Gear Paperdoll Border Consistency** — Removed the dominant-color override (`sampleIconBorderColor`) on `GearCalloutCard` that caused the `HANDS` slot (`Augmented Scaevan Armguards of Striking`) to render with a red border; all equipped cards now use standard rarity/slot border styling.

## v1.7.2 — In-App Auto-Updater & Custom Installer Integration
*Release Date: Dec 25, 2026*

### Added & Changed
* **In-App Auto-Updater (`electron-updater`)** — Replaced the plain GitHub Releases link in the Electron desktop app with an inline auto-updater wired via main/preload IPC (`checkForUpdates`, `downloadUpdate`, `quitAndInstall`, and live status subscription) against `Stamoose/Eorzea-Loot-Ledger`.
* **Custom-Themed Updater UI** — Built all update states (`Checking...`, `Update Available`, download progress bar with `%`, `MB / MB`, and speed, `Restart to Update`, and retryable errors) directly into the app's dark-slate, teal/cyan, gold-bordered, serif-titled modal and footer badge with zero native OS popups. Browser and portable builds keep the GitHub Releases fallback link.
* **Installer Compatibility** — Disabled differential blockmap downloads so updates apply cleanly with the custom Windows installer.

## v1.7.1 — Lifestyle Progression, Market Board & Sync Fixes
*Release Date: Dec 23, 2026*

### Added & Changed
* **Lifestyle Progression (`Island Sanctuary` & `Cosmic Exploration`)** — Added the dedicated Lifestyle Progression view with a Pink/Fuchsia theme, flush corner tick brackets, radial header wash, faint geometric grid/starfield backdrop, glowing active sub-tab underline and progress bars, and top-edge card hover highlights. Enlarged icons to flush `64×64` for all 20 Rare Pasture Animals, 28 Seafarer's Cowrie collectibles, and 10 Lunar Credit / Cosmocredit collectibles; replaced raw currency ID badges with verified icons; removed internal plumbing labels; and replaced the duplicate Cosmic Tool matrix with a compact summary card linking straight to `Relic Weapon & Tool Planner`.
* **Field Operations (Baldesion Arsenal Prep Checklist)** — Added a compact prep checklist tracking owned/ready state for Kirin's Osode / Vermilion Cloak, Eurekan Potions, and Spirit of the Remembered alongside Eureka & Baldesion Arsenal progression.
* **Item Details / Classification** — Fixed `Forgotten Fragment of Tenacity` (and matching Bozja/Zadnor fragments) classification and gold/amber styling, updated `Uolon Horn Token` (and matching exchange tokens) acquisition text to `Event / Exchange Token · Itinerant Moogle (Moogle Treasure Trove)`, and vertically stacked slash-separated multi-location `RECOMMENDED ACTION` entries in the Item Detail Modal.

### Fixed
* **Market Board (`Excalibur` DC, Listings Cap & Last Updated Timestamp)** — Fixed `Excalibur` data center mapping (`Aether` → `Primal`) across character badges, Market Board scope tabs, Universalis queries, and fallbacks; raised the active listings cap on `All NA` / DC queries to ~50 listings inside a scrollable container (`5` in Electron updated as well); and added a relative "Last updated" timestamp (sourced from Universalis `lastUploadTime`) next to the Sale History / Active Listings header with the exact date/time on hover.
* **Inventory `New!` Snapshot Baseline** — Fixed initial login/relay snapshot baseline handling and added a bulk/mass-change guard so existing items are no longer falsely flagged as `New!` on reconnect or fresh relay syncs.

## v1.7.0 — Limited Jobs Codex & UI Polish
*Release Date: Dec 20, 2026*

### Added
* **Limited Jobs Codex Tab** — Added a dedicated sidebar tab tracking **Blue Mage Spellbook** (#001–#124) and **Beastmaster** (#01–#50) with segmented sub-tab navigation and unified Grid/Cards views.
* **Blue Mage Spellbook & Inspection Modal** — Full read-only spell codex with official action icons (via `/api/icon` proxy with fallbacks), compact `{Aspect} · {Source Type}` metadata, corner-aligned `Soloable` / `Party Req.` indicators, and a click-to-inspect modal containing stacked primary/alternate acquisition sources and unlock & sync notes.
* **Beastmaster Tracker & Inspection Modal** — Read-only bestiary checklist with official FFXIV icons, compact `{Family} · Lv. {Level}+ · {Source Type}` metadata, `Tamed`/`Untamed` and `Unlocked`/`Locked` indicators, and a click-to-inspect modal showing habitat & capture conditions, weather requirements, unlock & Kornago Gourd notes, and companion ability status.

### Changed
* **Icon Sizing** — Enlarged Limited Jobs Codex icons to edge-to-edge `64×64` on Grid cards and inspection modal headers, and `48×48` on compact Cards/List rows.
* **Field Operations (Bozja & Zadnor)** — Enlarged the Resistance Honors / Rays official status icons (`Ray of Valor`, `Ray of Fortitude`, `Ray of Succor`) for clearer stack and emblem legibility.
* **Card Density & De-Pilling** — Replaced pill-box clutter on Blue Mage and Beastmaster cards with clean dot-separated metadata lines, moved inline Beastmaster unlock notes exclusively into the inspection modal for uniform row heights, and made the `Utility & Verdict` tab non-interactive in the Item Detail Modal when it is the only tab.

## 🔴v1.6.0
*Release Date: Dec 18, 2026*
### UI & Layout Overhaul
- **Outer Window Frame (`RpgFrame`):** Added the double-line gunmetal-and-gold outer rim with metallic gradient bevels, corner brackets with cyan diamond cores, and top-center filigree crest.
- **Centered Footer Bar:** Unified `DAWNTRAIL 7.5 | v1.6.0 | Dalamud Relay · Offline` and made `Offline` plain, non-clickable inline text.
- **Per-Page Color Themes:** Applied clean dark recessed cards with distinct per-page accents — Raid Gear & Tokens (indigo), Relic Weapon & Tool Planner (amber), Currency Exchange (cyan/sky), and Duty Loot & Collectibles (emerald/teal).
- **Raid Gear & Tokens Redesign:** Rebuilt tier headers into clean dark accordion cards matching Triple Triad & Gold Saucer and Quest Progression, with left-aligned text and a slim bottom progress bar.
- **Relic Weapon & Tool Planner:** Cleaned up the 4-column `PER-JOB PROGRESS` grid, defaulted to Step 1 on load, removed truncated job names/unlock pills, and locked emerald green for completed pips and amber for the active step.
- **Duty Loot & Collectibles:** Enlarged item icons to flush 80×80 left-side cards with no inner horizontal divider.
- **Gear & Upgrades:** Made the bottom character stat bar non-interactive and added CORS-safe `<canvas>` border color sampling with `/api/icon` fallback (WIP).

### Performance & Sync Fixes
- **Fixed Preview Proxy Rate-Limiting (`429`):** Replaced 1-second full-snapshot polling (`~7.58 MB`/response) with compacted summary entries, incremental `?since=` filtering (`~240 bytes`), and a 20-second SSE-backed heartbeat (60s in background tabs) with exponential backoff. Real-time loot events still push immediately over SSE.
- **Lazy-Loading:** Deferred inactive tabs, modals, `Gear & Upgrades`, setup wizards, and the 1.6 MB quest catalog.

## 🔴v1.5.6
### Bozja Lost Finds Cache Sync, 7-Category Codex & Field Operations Overhaul
- **Live Bozja & Zadnor Lost Finds Cache Sync:** Added live scanning and persistent in-memory caching of your Bozja & Zadnor Lost Finds Cache inventory and unlocked/discovered progress via the C# Dalamud plugin.
- **1:1 7-Category Lost Actions Codex:** Reorganized all 99 Lost Actions into FFXIV's 7 official categories (`Offensive`, `Defensive`, `Restorative`, `Beneficial`, `Tactical`, `Detrimental`, `Item-Related`) with category icons, audited Forgotten Fragment source mappings, and exact in-game Cache slot ordering.
- **Streamlined `X / 200` Counters & Unified 2-State Cards:** Replaced cluttered per-card lines with clean `X / 200` Cache stock indicators and standardized all Field Operations grids into a strict 2-state Owned vs. Unowned card border and surface system.
- **Clickable Forgotten Fragment Appraisal Outcomes:** Displayed clickable `Appraises Into` Lost Action previews with official icons inside the Item Inspector modal while keeping overview grid cards compact.
- **Live Bozjan Cluster Tracking & Cleaner Headers:** Mapped `Bozjan Cluster` to read from FFXIV's synced Special Currency storage (updating both the Bozja currency grid and map pin tracker) and removed redundant progress bars and summary strips from Field Operations headers.

## 🔴v1.5.5
### Completionist Parity, Item Inspector UX, Glamour Dye Filter & Tooltip Polish
- **Retired & Legacy Item Completionist Exclusion:** Kept retired/unobtainable items (Belts, unaugmented Tomestone gear, discontinued collectibles) searchable in Item Lookup and Item Inspector while excluding unowned retired items from completionist progress denominators.
- **Compact Card Pills & Redesigned Inspector Trade-In Cards:** Kept inventory card exchange pills concise without coordinates, rebuilt `Shops & Trade-ins` rows into 3-line cards with click-to-copy `(X, Y)` coordinates, added per-location `CURRENT STOCK` breakdowns, and made `RECOMMENDED ACTION` verdicts directly actionable.
- **Glamour Dye Channel Filter & Tooltip Footer Stability:** Added an `All Dyes` filter dropdown (`2 Dye Channels`, `1 Dye Channel`, `Undyeable`) in Glamour Dresser & Armoire, tightened sub-tab count spacing, and prevented hover tooltip footers from wrapping on multi-digit NPC prices.

## 🔴v1.5.4
### Layout, Currency Exchange, Bozja Codex, Item Inspector & Relay Accuracy Overhaul
- **Responsive Page Headers & Narrow-Viewport Support:** Unified page headers into a compact 2-line layout without redundant subtitle copy, added responsive 2-column stat wrapping on compressed viewports, and collapsed the sidebar into a toggleable drawer below 1024px.
- **Currency Exchange Overhaul & Market Board Profit Spender:** Added full vendor catalogs (including the `Other` tab, Framer's Kits, and crafting reagents), scoped completion bars strictly to permanent collectibles, and added live Universalis `Sales` velocity, `Qty`, `Sells for`, and `Total Gil` profit tables per currency.
- **Bozja & Zadnor Codex Expansion & Ray Emblems:** Expanded the Lost Actions Codex to all 99 official Bozja/Zadnor actions and 36 Forgotten Fragments with compact `Holster · Bag` counters, a structured Lost Finds Holster grid, and official in-game `Ray of Valor`, `Ray of Fortitude`, and `Ray of Succor` buff icons.
- **Automated Relic Unlocks & Streamlined Character Header:** Automated one-time relic prerequisites directly from synced Quest and Achievement data, removed the manual Lodestone sync modal and header sync button, and wired the top-right character badge directly to *Gear & Upgrades*.
- **Item Inspector Recipe Chains & Icon Fallbacks:** Added mini item icons, hover tooltips, and click-to-inspect drilldown links for crafted outputs and required recipe ingredients, added automatic XIVAPI v2/GarlandTools icon fallbacks for Patch 7.4 materials, cleaned up stat readouts on upgrade cards, and fixed desynthesis text wrapping.
- **Accurate Acquisition Source Detection & Uninstaller Fix:** Added same-tick currency/token spend correlation and Dalamud shop/market/duty context tracking to distinguish vendor exchanges from duty drops in *Recently Looted & Acquired*, and fixed process/cache locks in the Windows NSIS uninstaller.

## 🔴v1.5.3
### Item Inspector, Relics, Inventory & Layout Overhaul
- **Coffer Contents & Reward Preview:** Gear, weapon, and attire coffers now display all selectable reward items in the Item Inspector with job tags, item levels, owned badges, hover tooltips, and click-to-inspect navigation with a header Back button.
- **Upgrade & Relic Item Progression Chains:** Upgradeable non-relic gear (Primal weapons, Augmented Tomestone, Crafted) and all combat/DoH/DoL relic series now preview exact next-stage items with icons, item level jumps, materials, vendor locations, ownership status, and bidirectional drilldown navigation.
- **Inventory MB vs. NPC Price Comparison Overhaul:** Unified Market Board and NPC sell lines into clean `MB (World): X Gil` and `NPC: X Gil` rows without redundant pills, dynamically highlighting whichever sell route yields more Gil in green.
- **Market Board HQ/NQ Sale History & Chart Framing:** Normalized Universalis queries to base item IDs so HQ items fetch live prices and plot combined HQ/NQ sale history; added top price row dividers and anchored the sparkline chart with X/Y axes and gridlines.
- **Quest Progression Header & Hierarchy Overhaul:** Rebuilt Quest Progression with crisp unboxed stat blocks, responsive wrap filters, and clean sub-tab hierarchy.
- **Specific Shop Currencies, Inspector Dividers & Metadata Stability:** Displayed exact exchange currency names instead of generic tokens, added top price dividers in Market Board, and fixed endless metadata spinners with proper AbortController timeouts.
- **Inventory `New!` Snapshot & Bozja Sync Updates:** Improved live bag snapshot comparisons and Bozja/Field Operations live sync accuracy.

## 🔴v1.5.2
- **Live Dalamud Sync & Storage Snapshots:** Enhanced multi-container synchronization across Armoury Chest, Retainers, Saddlebag, Glamour Dresser, and Armoire with `New!` acquisition tracking and Market Board valuation.
- **Field Operations & Completionist Tracking:** Expanded Bozja, Eureka, Occult Crescent, Raid Gear, Duty Loot, and Triple Triad tracking with real-time progress metrics.

## 🔴v1.4.1
- **Custom Borderless Windows Installer:** Replaced the standard NSIS wizard with a borderless `#0c1118` obsidian and amber-gold astrolabe installer UI supporting Current User / All Users scopes, desktop shortcuts, Windows startup, and Add/Remove Programs registration.
- **Icon & Asset Refresh:** Regenerated multi-resolution `.ico` and favicon assets from the updated app emblem across the desktop app, installer, and Dalamud plugin.

## 🔴v1.4.0
### Gear & Upgrades Overhaul
- **Dynamic Amber HUD Connector Lines:** Added responsive SVG connector paths anchored cleanly to each equipped gear slot card, converging behind the center of the character portrait with a highlighted solid amber glow on the active selected slot.
- **Pure Vector Cosmic Astrolabe Backdrop:** Replaced raster backdrops with an infinitely scalable inline SVG astrolabe featuring concentric orbital tracks, degree tick marks, cardinal diamond nodes, diagonal sightlines, and a layered cyan/magenta nebula aura.
- **Upgrade Path Item Icons & Previews:** Resolved real FFXIV equipment icons across upgrade suggestion cards, the **Upgrade Suggestions** modal, hover tooltips, and the full item inspector, and embedded compact item icons directly into both preview card layouts.
- **Two-State Upgrade Indicators:** Refined slot upgrade badges to distinguish between direct upgrades and alternative/sidegrade paths.

### Visual & Layout Refinements
- **Content-Scoped Atmospheric Backdrops:** Re-anchored all page wallpapers, radial ambient glows, and SVG backdrops strictly within the main content pane to the right of the left navigation sidebar so focal geometry stays dead-center across all window sizes.
- **Full-Width Eorzean Duty Cartography:** Upgraded the **Duty Loot & Collectibles** (`By Duty`, `Collectibles`, and `Title Tracker`) background to an edge-to-edge `1600×900` vector compass rose and latitude chart centered behind the content area.
- **Opaque Left Navigation Sidebar:** Isolated the navigation sidebar so background visuals never bleed behind sidebar controls.

### Inventory, Relics & UI Polish
- **Inventory & Market Board Clarity:** Added explicit `Last Updated` timestamps and `MB Prices:` world/datacenter labels across storage views.
- **Relic Weapon & Tool Planner:** Protected repeatable relic progression steps in memory and converted step progress bars to clean read-only indicators.

**Full Changelog**: https://github.com/Stamoose/Eorzea-Loot-Ledger/compare/v1.3.4...v1.4

## 🔴v1.3.4
### Dalamud Plugin Auto-Sync & Version Mismatch Alerts
- **Plugin Mismatch Detection:** Added a live `Plugin Update Available` indicator on the **Dalamud Relay** pill whenever the loaded `.dll` lags behind the desktop app version.
- **Bundled Plugin Auto-Sync (Installed Edition):** Bundled `EorzeaLootLedger.dll` and `EorzeaLootLedger.json` inside the Windows installer so linked Dalamud dev-plugin folders stay updated automatically alongside desktop updates.
- **Clean Plugin ZIP Packaging:** Stripped nested `DalamudPackager` build artifacts (`latest.zip` and empty `images/` folders) from `EorzeaLootLedger-Plugin.zip`.

### Update Modal & Onboarding Polish
- **Formatted Release Notes:** Rendered GitHub Release highlights with proper headings, bolding, inline code, and lists instead of raw Markdown tokens.
- **Installer vs. Portable Edition Clarity:** Added explicit update behavior badges in the update modal and `README.md` distinguishing automatic in-app updates (Setup Installer) from manual GitHub Release downloads (Portable Standalone).
- **XIVLauncher & Dalamud Prerequisites:** Added clear upfront requirements in `README.md` and the setup modals.

**Full Changelog**: https://github.com/Stamoose/Eorzea-Loot-Ledger/compare/v1.3.3...v1.3.4

## 🔴v1.3.3
Implement end-to-end plugin version mismatch detection, clear Installer vs. Portable update messaging, and automatic Dalamud `.dll` bundling/syncing for installed users:

1. **Include Plugin Version in Relay Payload (`dalamud-plugin/Plugin.cs` & `server.ts`):**
   - Include the plugin's assembly version (e.g., `typeof(Plugin).Assembly.GetName().Version?.ToString(3) ?? "1.3.3"`) as `pluginVersion` in the WebSocket handshake/sync payload and expose it in `/api/relay/status`.

2. **Distinguish Installer vs. Portable Updates (`README.md`, `electron/main.cjs`, `UpdateNotificationModal.tsx`):**
   - Update `README.md` download descriptions so `Eorzea-Loot-Ledger-SETUP-Installer-1.3.3.exe` explicitly notes **"Recommended — includes automatic in-app updates & bundled Dalamud plugin"**, while `Eorzea-Loot-Ledger-PORTABLE-Standalone-1.3.3.exe` explicitly notes **"Manual updates via GitHub Releases"**.
   - Expose `isPortable` (`Boolean(process.env.PORTABLE_EXECUTABLE_DIR)`) via IPC/preload to `UpdateNotificationModal.tsx` and display a clear mode indicator:
     - **Installed Edition:** *"Automatic in-app updates enabled"*
     - **Portable Edition:** *"Portable standalone build — visit GitHub Releases to download updates manually"* with an **Open GitHub Releases** button.

3. **Bundle & Auto-Update the Dalamud `.dll` with the Desktop App (`package.json`, `.github/workflows/build-exe.yml`, `electron/main.cjs`, `LiveRelayModal.tsx`):**
   - Configure `.github/workflows/build-exe.yml` and `electron-builder` `extraResources` so `EorzeaLootLedger.dll` and `EorzeaLootLedger.json` are bundled inside `resources/dalamud-plugin/` whenever the Windows desktop `.exe` builds.
   - Add an Electron IPC handler in `electron/main.cjs` and a folder picker / auto-sync control in `LiveRelayModal.tsx` so installed users can link their Dalamud dev-plugin folder once (saved in `localStorage` / Electron config), and the desktop app **automatically copies the updated `EorzeaLootLedger.dll` and `EorzeaLootLedger.json`** into that folder on startup or whenever a desktop update is installed.

4. **Detect Outdated `.dll` in the Desktop App (`src/App.tsx`, `src/components/Header.tsx`, `src/components/LiveRelayModal.tsx`):**
   - Compare the connected `pluginVersion` against the desktop app's current version (`v1.3.3`).
   - Whenever `pluginVersion` is older than the desktop app version, display an amber warning badge on the top **Dalamud Relay** pill (`Plugin Update Available`) and show an alert banner inside `LiveRelayModal.tsx` that either triggers an automatic one-click sync to their linked Dalamud plugin folder (for installed builds) or provides a direct download link to `https://github.com/Stamoose/Eorzea-Loot-Ledger/releases/latest/download/EorzeaLootLedger-Plugin.zip` (for portable builds or unlinked folders).

**Full Changelog**: https://github.com/Stamoose/Eorzea-Loot-Ledger/compare/v1.3.2...v1.3.3

## 🔴v1.3.2
### Fixes & Improvements
* **Clean First-Time Setup:** Removed pre-filled default character/server inputs from Lodestone Sync and Gear & Upgrades so new profiles start completely blank.
* **Lodestone Job & Free Company Sync:** Fixed active job parsing (preventing cosmetic `"Mog Station"` badges from overriding your job) and ensured Free Company tags load immediately on sync.
* **Gear & Upgrades Inspector:** Added hover stat tooltips to all equipped paperdoll slots, enabled click-to-inspect on equipped and upgrade-path items below, removed legacy `+ Track Upgrade` buttons, and fixed character switching so each character displays their own equipped gear and upgrade track.
* **Storage & Gil Metrics:** Fixed the **Claimable GC Seals** calculator to accurately tally eligible Expert Delivery gear in bags and Armoury Chest, and replaced the obsolete **Goal Completion** card with **Storage Utilization**.
* **Duty Loot & Collectibles Icons:** Restored missing gear icons in duty drop lists and hover tooltips.
* **Relic Weapon & Tool Planner:** Replaced ambiguous `In Bag` labels with clear `Weapon Owned`, `Materials Ready`, and exact `Owned / Required` counts.
* **Recently Looted & Acquired:** First-time container scans now initialize silently as a baseline instead of flooding the feed with existing items.
* **Desktop Window & Updater Polish:** Made the frameless titlebar draggable, updated the Windows `.exe` and taskbar icon to match the app emblem, added a `Last checked` timestamp and anti-spam cooldown to the update modal, and added an in-app guide on how FFXIV loads retainers, glamour dresser, and armoire into memory.

* ** - Strip trailing (HQ) suffix during XIVAPI/Garland name-based icon lookups in FFXIVItemIcon
- Resolve and attach real XIVAPI icon URLs and catalog metadata to Gear & Upgrades suggestion items
- Preserve crafted/tomestone acquisition and tradability fields when opening ItemInspectorModal from upgrade cards

**Full Changelog**: https://github.com/Stamoose/Eorzea-Loot-Ledger/compare/v1.3...v1.3.2
