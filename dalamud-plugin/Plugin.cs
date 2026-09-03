using Dalamud.Game.Addon.Lifecycle;
using Dalamud.Game.Addon.Lifecycle.AddonArgTypes;
using Dalamud.Game.Command;
using Dalamud.IoC;
using Dalamud.Plugin;
using Dalamud.Plugin.Services;
using FFXIVClientStructs.FFXIV.Client.Game;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace EorzeaLootLedger
{
    public class SyncResult
    {
        public bool Success { get; set; }
        public int ItemCount { get; set; }
        public int StatusCode { get; set; }
        public string StatusMessage { get; set; } = string.Empty;
        public string ErrorDetail { get; set; } = string.Empty;
        public long ElapsedMs { get; set; }
        public string CharacterName { get; set; } = string.Empty;
        public string WorldName { get; set; } = string.Empty;
        public string TargetEndpoint { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    }

    public sealed class Plugin : IDalamudPlugin
    {
        public string Name => "Eorzea Loot Ledger Sync";

        private const string CommandName = "/eloot";

        [PluginService] public static IDalamudPluginInterface PluginInterface { get; private set; } = null!;
        [PluginService] public static ICommandManager CommandManager { get; private set; } = null!;
        [PluginService] public static IClientState ClientState { get; private set; } = null!;
        [PluginService] public static IObjectTable ObjectTable { get; private set; } = null!;
        [PluginService] public static IFramework Framework { get; private set; } = null!;
        [PluginService] public static IChatGui ChatGui { get; private set; } = null!;
        [PluginService] public static IPluginLog Log { get; private set; } = null!;
        [PluginService] public static IAddonLifecycle AddonLifecycle { get; private set; } = null!;

        public Configuration Configuration { get; init; }
        public PluginUI PluginUi { get; init; }

        private readonly HttpClient httpClient = new() { Timeout = TimeSpan.FromSeconds(6) };
        private DateTime lastPushTime = DateTime.MinValue;
        private ulong lastInventoryChecksum = 0;
        private int lastItemCount = 0;
        private bool isSyncing = false;
        public SyncResult? LastSyncResult { get; private set; }

        public Plugin()
        {
            Configuration = PluginInterface.GetPluginConfig() as Configuration ?? new Configuration();
            Configuration.Initialize(PluginInterface);

            PluginUi = new PluginUI(this);

            var cmdInfo = new CommandInfo(OnCommand)
            {
                HelpMessage = "Opens the Eorzea Loot Ledger sync settings."
            };

            CommandManager.AddHandler(CommandName, cmdInfo);

            PluginInterface.UiBuilder.Draw += DrawUI;
            PluginInterface.UiBuilder.OpenConfigUi += DrawConfigUI;
            PluginInterface.UiBuilder.OpenMainUi += DrawConfigUI;

            // 1. Native Zone / Territory Event Hook
            ClientState.TerritoryChanged += OnTerritoryChanged;

            // 2. Native UI Addon Lifecycle Hooks for Retainers & Chocobo Saddlebag
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "InventoryRetainer", OnRetainerAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "InventoryBuddy", OnSaddlebagAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "InventoryLarge", OnInventoryAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "InventoryExpansion", OnInventoryAddonOpened);

            // 3. Fast Low-Overhead Memory Hash Tick (1.5s Debounced)
            Framework.Update += OnFrameworkUpdate;

            Log.Information("[EorzeaLootLedger] Native Dalamud hooks initialized (AddonLifecycle + Memory Hash + Territory).");
        }

        public void Dispose()
        {
            PluginInterface.UiBuilder.Draw -= DrawUI;
            PluginInterface.UiBuilder.OpenConfigUi -= DrawConfigUI;
            PluginInterface.UiBuilder.OpenMainUi -= DrawConfigUI;

            ClientState.TerritoryChanged -= OnTerritoryChanged;

            AddonLifecycle.UnregisterListener(OnRetainerAddonOpened);
            AddonLifecycle.UnregisterListener(OnSaddlebagAddonOpened);
            AddonLifecycle.UnregisterListener(OnInventoryAddonOpened);

            Framework.Update -= OnFrameworkUpdate;

            CommandManager.RemoveHandler(CommandName);

            PluginUi.Dispose();
            httpClient.Dispose();
        }

        private void OnCommand(string command, string args)
        {
            PluginUi.Visible = !PluginUi.Visible;
        }

        // Native Hook: Territory / Zone Changed
        private void OnTerritoryChanged(uint territoryId)
        {
            if (Configuration.AutoSyncOnZoneChange && ClientState.IsLoggedIn)
            {
                Task.Run(async () =>
                {
                    await Task.Delay(2000); // Allow game world and bag memory to settle
                    await PushInventorySnapshotAsync();
                });
            }
        }

        // Native Hook: Retainer Opened
        private void OnRetainerAddonOpened(AddonEvent type, AddonArgs args)
        {
            if (!Configuration.IncludeRetainers || !ClientState.IsLoggedIn) return;

            Task.Run(async () =>
            {
                lastInventoryChecksum = 0; // Force sync on retainer interaction
                await Task.Delay(800); // Allow retainer container structures to populate
                await PushInventorySnapshotAsync(true);
            });
        }

        // Native Hook: Chocobo Saddlebag Opened
        private void OnSaddlebagAddonOpened(AddonEvent type, AddonArgs args)
        {
            if (!Configuration.IncludeChocoboSaddlebag || !ClientState.IsLoggedIn) return;

            Task.Run(async () =>
            {
                lastInventoryChecksum = 0;
                await Task.Delay(600); // Allow saddlebag container structures to populate
                await PushInventorySnapshotAsync(true);
            });
        }

        // Native Hook: Main Bags Opened / Toggled
        private void OnInventoryAddonOpened(AddonEvent type, AddonArgs args)
        {
            if (!Configuration.AutoSyncOnInventoryChange || !ClientState.IsLoggedIn) return;

            Task.Run(async () =>
            {
                await Task.Delay(400);
                await PushInventorySnapshotAsync();
            });
        }

        // Fast Low-Overhead Memory Hash Check (~0.002ms execution time per tick)
        private void OnFrameworkUpdate(IFramework framework)
        {
            if (!Configuration.AutoSyncOnInventoryChange || !ClientState.IsLoggedIn)
                return;

            var player = ObjectTable.LocalPlayer;
            if (player == null) return;

            if ((DateTime.UtcNow - lastPushTime).TotalSeconds < Configuration.DebounceSeconds)
                return;

            if (isSyncing) return;

            ulong currentChecksum = 14695981039346656037UL; // FNV-1a 64-bit basis
            int totalItems = 0;

            unsafe
            {
                var invManager = InventoryManager.Instance();
                if (invManager == null) return;

                // Salt with Job, Level, and Current HP
                currentChecksum ^= ((ulong)player.ClassJob.RowId << 8) ^ ((ulong)player.Level << 16) ^ ((ulong)player.CurrentHp);
                currentChecksum *= 1099511628211UL;

                var bagTypes = new[]
                {
                    InventoryType.Inventory1,
                    InventoryType.Inventory2,
                    InventoryType.Inventory3,
                    InventoryType.Inventory4
                };

                foreach (var bag in bagTypes)
                {
                    var container = invManager->GetInventoryContainer(bag);
                    if (container != null)
                    {
                        for (int i = 0; i < container->Size; i++)
                        {
                            var item = container->GetInventorySlot(i);
                            if (item != null && item->ItemId > 0)
                            {
                                totalItems++;
                                // Salt with (ulong)bag * 1000UL to ensure moving between bags triggers different checksum
                                ulong slotVal = ((ulong)bag * 1000UL) ^ (ulong)i ^ ((ulong)item->ItemId << 16) ^ ((ulong)item->Quantity << 32) ^ ((ulong)item->Flags << 48);
                                currentChecksum ^= slotVal;
                                currentChecksum *= 1099511628211UL;
                            }
                        }
                    }
                }

                // Equipped Gear Container (detect live gear swaps on the fly)
                var equippedContainer = invManager->GetInventoryContainer(InventoryType.EquippedItems);
                if (equippedContainer != null)
                {
                    for (int i = 0; i < equippedContainer->Size; i++)
                    {
                        var item = equippedContainer->GetInventorySlot(i);
                        if (item != null && item->ItemId > 0)
                        {
                            totalItems++;
                            ulong slotVal = 90000UL ^ (ulong)i ^ ((ulong)item->ItemId << 16) ^ ((ulong)item->Flags << 32) ^ ((ulong)item->SpiritbondOrCollectability << 48);
                            currentChecksum ^= slotVal;
                            currentChecksum *= 1099511628211UL;
                        }
                    }
                }

                if (Configuration.IncludeChocoboSaddlebag)
                {
                    var saddleTypes = new[] { InventoryType.SaddleBag1, InventoryType.SaddleBag2 };
                    foreach (var saddle in saddleTypes)
                    {
                        var container = invManager->GetInventoryContainer(saddle);
                        if (container != null)
                        {
                            for (int i = 0; i < container->Size; i++)
                            {
                                var item = container->GetInventorySlot(i);
                                if (item != null && item->ItemId > 0)
                                {
                                    ulong slotVal = 20000UL ^ ((ulong)saddle * 1000UL) ^ (ulong)i ^ ((ulong)item->ItemId << 16) ^ ((ulong)item->Quantity << 32);
                                    currentChecksum ^= slotVal;
                                    currentChecksum *= 1099511628211UL;
                                }
                            }
                        }
                    }
                }

                if (Configuration.IncludeRetainers)
                {
                    var retainerTypes = new[]
                    {
                        InventoryType.RetainerPage1,
                        InventoryType.RetainerPage2,
                        InventoryType.RetainerPage3,
                        InventoryType.RetainerPage4,
                        InventoryType.RetainerPage5,
                        InventoryType.RetainerPage6,
                        InventoryType.RetainerPage7,
                    };

                    foreach (var retType in retainerTypes)
                    {
                        var container = invManager->GetInventoryContainer(retType);
                        if (container != null)
                        {
                            for (int i = 0; i < container->Size; i++)
                            {
                                var item = container->GetInventorySlot(i);
                                if (item != null && item->ItemId > 0)
                                {
                                    ulong slotVal = 50000UL ^ ((ulong)retType * 1000UL) ^ (ulong)i ^ ((ulong)item->ItemId << 16) ^ ((ulong)item->Quantity << 32);
                                    currentChecksum ^= slotVal;
                                    currentChecksum *= 1099511628211UL;
                                }
                            }
                        }
                    }
                }
            }

            // Only fire async push when memory checksum actually changes
            if (currentChecksum != lastInventoryChecksum && totalItems > 0)
            {
                lastInventoryChecksum = currentChecksum;
                lastItemCount = totalItems;
                Task.Run(async () => await PushInventorySnapshotAsync());
            }
        }

        public async Task<SyncResult> TestConnectionAsync()
        {
            var targetUrl = string.IsNullOrWhiteSpace(Configuration.ServerEndpoint)
                ? "http://localhost:3000/api/relay/push"
                : Configuration.ServerEndpoint.Trim();

            var sw = Stopwatch.StartNew();
            try
            {
                var testUrl = targetUrl.Contains("/api/relay/push")
                    ? targetUrl.Replace("/api/relay/push", "/api/health")
                    : targetUrl;

                var response = await httpClient.GetAsync(testUrl);
                sw.Stop();

                var code = (int)response.StatusCode;
                if (response.IsSuccessStatusCode)
                {
                    return new SyncResult
                    {
                        Success = true,
                        StatusCode = code,
                        StatusMessage = $"HTTP {code} OK",
                        ElapsedMs = sw.ElapsedMilliseconds,
                        TargetEndpoint = targetUrl,
                        ErrorDetail = "Connected successfully to Eorzea Loot Ledger server!"
                    };
                }

                if (code == 302 || code == 301 || code == 403 || code == 401)
                {
                    return new SyncResult
                    {
                        Success = false,
                        StatusCode = code,
                        StatusMessage = $"HTTP {code} (Cloud Auth / Redirect)",
                        ElapsedMs = sw.ElapsedMilliseconds,
                        TargetEndpoint = targetUrl,
                        ErrorDetail = "The cloud preview endpoint requires authentication. For seamless automatic background sync, run the web app on localhost:3000."
                    };
                }

                return new SyncResult
                {
                    Success = false,
                    StatusCode = code,
                    StatusMessage = $"HTTP {code} {response.ReasonPhrase}",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    TargetEndpoint = targetUrl,
                    ErrorDetail = $"Server responded with HTTP {code}"
                };
            }
            catch (TaskCanceledException)
            {
                sw.Stop();
                return new SyncResult
                {
                    Success = false,
                    StatusCode = 408,
                    StatusMessage = "Connection Timed Out",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    TargetEndpoint = targetUrl,
                    ErrorDetail = "Request timed out after 6 seconds. Check if localhost server is running."
                };
            }
            catch (Exception ex)
            {
                sw.Stop();
                return new SyncResult
                {
                    Success = false,
                    StatusCode = 0,
                    StatusMessage = "Connection Refused / Failed",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    TargetEndpoint = targetUrl,
                    ErrorDetail = ex.Message
                };
            }
        }

        public string ExportInventoryToFile()
        {
            try
            {
                var payload = CollectInventoryPayload();
                if (payload == null) return string.Empty;

                var configDir = PluginInterface.ConfigDirectory.FullName;
                if (!Directory.Exists(configDir)) Directory.CreateDirectory(configDir);

                var filePath = Path.Combine(configDir, "inventory.json");
                var json = JsonSerializer.Serialize(payload, new JsonSerializerOptions { WriteIndented = true });
                File.WriteAllText(filePath, json);

                Log.Information($"[LootLedger] Exported inventory snapshot to {filePath}");
                return filePath;
            }
            catch (Exception ex)
            {
                Log.Error($"[LootLedger] Failed to export inventory: {ex.Message}");
                return string.Empty;
            }
        }

        private object? CollectInventoryPayload()
        {
            var player = ObjectTable.LocalPlayer;
            if (!ClientState.IsLoggedIn || player == null) return null;

            unsafe
            {
                var invManager = InventoryManager.Instance();
                if (invManager == null) return null;

                var itemsList = new List<object>();

                // 1. Bags 1, 2, 3, 4 (Slots 0 to 34 each)
                var bagTypes = new[]
                {
                    (InventoryType.Inventory1, "inventory_1", 0),
                    (InventoryType.Inventory2, "inventory_2", 1),
                    (InventoryType.Inventory3, "inventory_3", 2),
                    (InventoryType.Inventory4, "inventory_4", 3)
                };

                foreach (var (bagType, locKey, bagIdx) in bagTypes)
                {
                    var container = invManager->GetInventoryContainer(bagType);
                    if (container == null) continue;

                    for (int slot = 0; slot < container->Size; slot++)
                    {
                        var item = container->GetInventorySlot(slot);
                        if (item == null || item->ItemId == 0) continue;

                        itemsList.Add(new
                        {
                            itemId = (int)item->ItemId,
                            quantity = (int)item->Quantity,
                            isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                            location = locKey,
                            containerId = (int)bagType,
                            bagIndex = bagIdx,
                            slot = slot
                        });
                    }
                }

                // 2. Chocobo Saddlebag (Page 1: 0..34, Page 2: 35..69)
                if (Configuration.IncludeChocoboSaddlebag)
                {
                    var saddleTypes = new[]
                    {
                        (InventoryType.SaddleBag1, 0),
                        (InventoryType.SaddleBag2, 35)
                    };

                    foreach (var (saddleType, slotOffset) in saddleTypes)
                    {
                        var container = invManager->GetInventoryContainer(saddleType);
                        if (container == null) continue;

                        for (int slot = 0; slot < container->Size; slot++)
                        {
                            var item = container->GetInventorySlot(slot);
                            if (item == null || item->ItemId == 0) continue;

                            itemsList.Add(new
                            {
                                itemId = (int)item->ItemId,
                                quantity = (int)item->Quantity,
                                isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                                location = "saddlebag",
                                containerId = (int)saddleType,
                                slot = slot + slotOffset
                            });
                        }
                    }
                }

                // 3. Retainers (Pages 1 to 7 with 35 slots each: 0, 35, 70, 105, 140, 175, 210)
                var retainerNamesDict = new Dictionary<string, string>();
                if (Configuration.IncludeRetainers)
                {
                    var retainerTypes = new[]
                    {
                        (InventoryType.RetainerPage1, 0),
                        (InventoryType.RetainerPage2, 35),
                        (InventoryType.RetainerPage3, 70),
                        (InventoryType.RetainerPage4, 105),
                        (InventoryType.RetainerPage5, 140),
                        (InventoryType.RetainerPage6, 175),
                        (InventoryType.RetainerPage7, 210),
                    };

                    int activeRetainerIndex = 1;
                    string activeRetainerName = string.Empty;
                    try
                    {
                        var retManager = RetainerManager.Instance();
                        if (retManager != null)
                        {
                            for (int i = 0; i < 10; i++)
                            {
                                try
                                {
                                    var ret = retManager->Retainers[i];
                                    if (ret.RetainerId != 0)
                                    {
                                        var rawName = ret.Name.ToString();
                                        if (!string.IsNullOrWhiteSpace(rawName) && !rawName.StartsWith("System."))
                                        {
                                            retainerNamesDict[$"retainer_{i + 1}"] = rawName;
                                        }
                                    }
                                }
                                catch { }
                            }

                            var activeRet = retManager->GetActiveRetainer();
                            if (activeRet != null && activeRet->RetainerId != 0)
                            {
                                try
                                {
                                    var decodedName = activeRet->Name.ToString();
                                    if (!string.IsNullOrWhiteSpace(decodedName) && !decodedName.StartsWith("System."))
                                    {
                                        activeRetainerName = decodedName;
                                    }
                                }
                                catch
                                {
                                    activeRetainerName = string.Empty;
                                }

                                for (int i = 0; i < 10; i++)
                                {
                                    if (retManager->Retainers[i].RetainerId == activeRet->RetainerId)
                                    {
                                        activeRetainerIndex = i + 1;
                                        break;
                                    }
                                }
                            }

                            if (string.IsNullOrWhiteSpace(activeRetainerName) && retainerNamesDict.ContainsKey($"retainer_{activeRetainerIndex}"))
                            {
                                activeRetainerName = retainerNamesDict[$"retainer_{activeRetainerIndex}"];
                            }
                        }
                    }
                    catch { /* Fallback to default index 1 */ }

                    string locationKey = $"retainer_{activeRetainerIndex}";

                    foreach (var (retType, slotOffset) in retainerTypes)
                    {
                        var container = invManager->GetInventoryContainer(retType);
                        if (container == null) continue;

                        for (int slot = 0; slot < container->Size; slot++)
                        {
                            var item = container->GetInventorySlot(slot);
                            if (item == null || item->ItemId == 0) continue;

                            itemsList.Add(new
                            {
                                itemId = (int)item->ItemId,
                                quantity = (int)item->Quantity,
                                isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                                location = locationKey,
                                containerId = (int)retType,
                                retainerName = !string.IsNullOrWhiteSpace(activeRetainerName) ? activeRetainerName : $"Retainer {activeRetainerIndex}",
                                slot = slot + slotOffset
                            });
                        }
                    }
                }

                // 4. Armoury Chest (All 12 gear compartments: Weapons, Off-Hand, Head, Body, Hands, Legs, Feet, Accessories, Soul Crystal)
                if (Configuration.IncludeArmoryChest)
                {
                    var armoryContainers = new (InventoryType Type, string CompartmentName)[]
                    {
                        (InventoryType.ArmoryMainHand, "Main Hand"),
                        (InventoryType.ArmoryOffHand, "Off Hand"),
                        (InventoryType.ArmoryHead, "Head"),
                        (InventoryType.ArmoryBody, "Body"),
                        (InventoryType.ArmoryHands, "Hands"),
                        (InventoryType.ArmoryLegs, "Legs"),
                        (InventoryType.ArmoryFeets, "Feet"),
                        (InventoryType.ArmoryEar, "Ears"),
                        (InventoryType.ArmoryNeck, "Neck"),
                        (InventoryType.ArmoryWrist, "Wrists"),
                        (InventoryType.ArmoryRings, "Rings"),
                        (InventoryType.ArmorySoulCrystal, "Soul Crystal"),
                    };

                    var armoryEnumTypes = new Dictionary<InventoryType, string>();
                    foreach (var (t, name) in armoryContainers)
                    {
                        armoryEnumTypes[t] = name;
                    }
                    foreach (InventoryType invType in Enum.GetValues(typeof(InventoryType)))
                    {
                        var typeName = invType.ToString();
                        if (typeName.StartsWith("Armory") && !typeName.Contains("Waist") && !armoryEnumTypes.ContainsKey(invType))
                        {
                            var friendlyName = typeName.Replace("Armory", "");
                            if (friendlyName == "Feets") friendlyName = "Feet";
                            if (friendlyName == "Ear") friendlyName = "Ears";
                            armoryEnumTypes[invType] = friendlyName;
                        }
                    }

                    foreach (var kvp in armoryEnumTypes)
                    {
                        var armoryType = kvp.Key;
                        var compName = kvp.Value;
                        var container = invManager->GetInventoryContainer(armoryType);
                        if (container == null) continue;

                        for (int slot = 0; slot < container->Size; slot++)
                        {
                            var item = container->GetInventorySlot(slot);
                            if (item == null || item->ItemId == 0) continue;

                            itemsList.Add(new
                            {
                                itemId = (int)item->ItemId,
                                quantity = (int)item->Quantity,
                                isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                                location = "armory_chest",
                                armorySlot = compName,
                                slot = slot,
                                containerId = (int)armoryType
                            });
                        }
                    }
                }

                // 5. Equipped Gear (InventoryType.EquippedItems)
                var equippedList = new List<object>();
                var slotKeyMap = new Dictionary<int, string>
                {
                    { 0, "main_hand" },
                    { 1, "off_hand" },
                    { 2, "head" },
                    { 3, "body" },
                    { 4, "hands" },
                    { 5, "waist" },
                    { 6, "legs" },
                    { 7, "feet" },
                    { 8, "ears" },
                    { 9, "neck" },
                    { 10, "wrists" },
                    { 11, "right_ring" },
                    { 12, "left_ring" },
                    { 13, "soul_crystal" }
                };

                var equippedContainer = invManager->GetInventoryContainer(InventoryType.EquippedItems);
                if (equippedContainer != null)
                {
                    for (int slot = 0; slot < equippedContainer->Size; slot++)
                    {
                        var item = equippedContainer->GetInventorySlot(slot);
                        if (item == null || item->ItemId == 0) continue;

                        string slotKey = slotKeyMap.ContainsKey(slot) ? slotKeyMap[slot] : $"slot_{slot}";

                        var materiaList = new List<object>();
                        for (int m = 0; m < 5; m++)
                        {
                            if (item->Materia[m] != 0)
                            {
                                materiaList.Add(new
                                {
                                    materiaId = (int)item->Materia[m],
                                    grade = (int)item->MateriaGrades[m]
                                });
                            }
                        }

                        var gearEntry = new
                        {
                            itemId = (int)item->ItemId,
                            slot = slotKey,
                            slotIndex = slot,
                            quantity = 1,
                            isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                            condition = (int)item->Condition,
                            spiritbond = (int)item->SpiritbondOrCollectability,
                            materia = materiaList,
                            location = "equipped"
                        };

                        equippedList.Add(gearEntry);
                    }
                }

                string companyTag = player.CompanyTag.ToString() ?? string.Empty;
                string rawJobName = player.ClassJob.Value.Name.ToString() ?? "Adventurer";
                string jobName = !string.IsNullOrEmpty(rawJobName)
                    ? System.Globalization.CultureInfo.InvariantCulture.TextInfo.ToTitleCase(rawJobName.ToLowerInvariant())
                    : "Paladin";
                string jobAbbr = player.ClassJob.Value.Abbreviation.ToString() ?? "ADV";
                string worldName = player.HomeWorld.Value.Name.ToString() ?? "Eorzea";
                string dcName = player.HomeWorld.Value.DataCenter.Value.Name.ToString() ?? "Aether";

                return new
                {
                    type = "FULL_SYNC",
                    character = player.Name.TextValue,
                    world = worldName,
                    datacenter = dcName,
                    currentWorld = player.CurrentWorld.Value.Name.ToString() ?? worldName,
                    freeCompany = companyTag,
                    companyTag = companyTag,
                    job = jobName,
                    jobAbbr = jobAbbr,
                    level = (int)player.Level,
                    hp = (int)player.CurrentHp,
                    maxHp = (int)player.MaxHp,
                    mp = (int)player.CurrentMp,
                    maxMp = (int)player.MaxMp,
                    timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                    source = "Dalamud_EorzeaLootLedger",
                    retainerNames = retainerNamesDict,
                    equipped = equippedList,
                    items = itemsList
                };
            }
        }

        public async Task<SyncResult> PushInventorySnapshotAsync(bool force = false)
        {
            if (isSyncing && !force) return new SyncResult { Success = false, StatusMessage = "Sync in progress" };
            isSyncing = true;

            var sw = Stopwatch.StartNew();
            object? payloadObj = null;
            string characterName = "Unknown";
            string worldName = "Unknown";

            try
            {
                payloadObj = await Framework.RunOnFrameworkThread(() =>
                {
                    if (!ClientState.IsLoggedIn || ObjectTable.LocalPlayer == null)
                        return null;

                    characterName = ObjectTable.LocalPlayer.Name.TextValue;
                    worldName = ObjectTable.LocalPlayer.HomeWorld.Value.Name.ToString();
                    return CollectInventoryPayload();
                });
            }
            catch (Exception ex)
            {
                Log.Warning($"[LootLedger] Error capturing memory on framework thread: {ex.Message}");
            }

            if (payloadObj == null)
            {
                isSyncing = false;
                sw.Stop();
                var res = new SyncResult
                {
                    Success = false,
                    StatusCode = 0,
                    StatusMessage = "Not Logged In / World Loading",
                    ErrorDetail = "Character is not logged in or game world is still loading.",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    CharacterName = characterName,
                    WorldName = worldName
                };
                LastSyncResult = res;
                return res;
            }

            var json = JsonSerializer.Serialize(payloadObj);

            // Auto-refresh local inventory.json on disk for easy local drag/drop if needed
            try
            {
                var configDir = PluginInterface.ConfigDirectory.FullName;
                if (!Directory.Exists(configDir)) Directory.CreateDirectory(configDir);
                var filePath = Path.Combine(configDir, "inventory.json");
                File.WriteAllText(filePath, JsonSerializer.Serialize(payloadObj, new JsonSerializerOptions { WriteIndented = true }));
            }
            catch { /* non-fatal */ }

            var content = new StringContent(json, Encoding.UTF8, "application/json");

            var targetUrl = string.IsNullOrWhiteSpace(Configuration.ServerEndpoint)
                ? "http://localhost:3000/api/relay/push"
                : Configuration.ServerEndpoint.Trim();

            try
            {
                var response = await httpClient.PostAsync(targetUrl, content);
                sw.Stop();
                lastPushTime = DateTime.UtcNow;
                isSyncing = false;

                var code = (int)response.StatusCode;
                if (response.IsSuccessStatusCode)
                {
                    var doc = JsonDocument.Parse(json);
                    int count = doc.RootElement.GetProperty("items").GetArrayLength();

                    var res = new SyncResult
                    {
                        Success = true,
                        ItemCount = count,
                        StatusCode = code,
                        StatusMessage = $"HTTP {code} OK",
                        ElapsedMs = sw.ElapsedMilliseconds,
                        CharacterName = characterName,
                        WorldName = worldName,
                        TargetEndpoint = targetUrl,
                        ErrorDetail = "Live snapshot accepted and broadcast to web clients."
                    };
                    LastSyncResult = res;
                    Log.Information($"[LootLedger] Successfully pushed {count} items to {targetUrl} in {sw.ElapsedMilliseconds}ms");
                    return res;
                }
                else
                {
                    var responseBody = await response.Content.ReadAsStringAsync();
                    var res = new SyncResult
                    {
                        Success = false,
                        ItemCount = 0,
                        StatusCode = code,
                        StatusMessage = code == 302 ? "HTTP 302 (Auth Redirect)" : $"HTTP {code} {response.ReasonPhrase}",
                        ElapsedMs = sw.ElapsedMilliseconds,
                        CharacterName = characterName,
                        WorldName = worldName,
                        TargetEndpoint = targetUrl,
                        ErrorDetail = code == 302
                            ? "Google Cloud dev preview intercepted the request for login. Use localhost:3000."
                            : (string.IsNullOrWhiteSpace(responseBody) ? response.ReasonPhrase ?? "Server error" : responseBody.Substring(0, Math.Min(200, responseBody.Length)))
                    };
                    LastSyncResult = res;
                    Log.Warning($"[LootLedger] Push returned status {code}: {res.ErrorDetail}");
                    return res;
                }
            }
            catch (TaskCanceledException)
            {
                isSyncing = false;
                sw.Stop();
                var res = new SyncResult
                {
                    Success = false,
                    StatusCode = 408,
                    StatusMessage = "Request Timed Out",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    CharacterName = characterName,
                    WorldName = worldName,
                    TargetEndpoint = targetUrl,
                    ErrorDetail = "Request to web relay timed out after 6 seconds."
                };
                LastSyncResult = res;
                return res;
            }
            catch (Exception ex)
            {
                isSyncing = false;
                sw.Stop();
                var res = new SyncResult
                {
                    Success = false,
                    StatusCode = 0,
                    StatusMessage = "Network Connection Failed",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    CharacterName = characterName,
                    WorldName = worldName,
                    TargetEndpoint = targetUrl,
                    ErrorDetail = ex.Message
                };
                LastSyncResult = res;
                return res;
            }
        }

        private void DrawUI() => PluginUi.Draw();
        private void DrawConfigUI() => PluginUi.Visible = true;
    }
}
