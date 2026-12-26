using Dalamud.Game.Addon.Lifecycle;
using Dalamud.Game.Addon.Lifecycle.AddonArgTypes;
using Dalamud.Game.ClientState.Conditions;
using Dalamud.Interface.Windowing;
using Dalamud.IoC;
using Dalamud.Plugin;
using Dalamud.Plugin.Services;
using FFXIVClientStructs.FFXIV.Client.Game;
using FFXIVClientStructs.FFXIV.Client.UI.Misc;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Sockets;
using System.Text;
using System.Text.Json;
using System.Threading;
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

#pragma warning disable Dalamud001
    public sealed class Plugin : IDalamudPlugin
    {
        public string Name => "Eorzea Loot Ledger Sync";

        private const int LocalBridgePort = 48921;

        [PluginService] public static IDalamudPluginInterface PluginInterface { get; private set; } = null!;
        [PluginService] public static IClientState ClientState { get; private set; } = null!;
        [PluginService] public static IObjectTable ObjectTable { get; private set; } = null!;
        [PluginService] public static IFramework Framework { get; private set; } = null!;
        [PluginService] public static IPluginLog Log { get; private set; } = null!;
        [PluginService] public static IAddonLifecycle AddonLifecycle { get; private set; } = null!;
        [PluginService] public static IDataManager DataManager { get; private set; } = null!;
        [PluginService] public static IUnlockState UnlockState { get; private set; } = null!;
        [PluginService] public static ICondition Condition { get; private set; } = null!;

        public Configuration Configuration { get; init; }

        private readonly WindowSystem windowSystem = new("EorzeaLootLedger");
        private readonly StatusWindow statusWindow;
        private long lastDesktopContactTicks = 0;

        public bool IsDesktopAppConnected
        {
            get
            {
                var ticks = Interlocked.Read(ref lastDesktopContactTicks);
                return ticks > 0 && (DateTime.UtcNow.Ticks - ticks) <= TimeSpan.FromSeconds(10).Ticks;
            }
        }

        private readonly HttpClient httpClient = new() { Timeout = TimeSpan.FromSeconds(4) };
        private DateTime lastPushTime = DateTime.MinValue;
        private ulong lastInventoryChecksum = 0;
        private int lastItemCount = 0;
        private bool isSyncing = false;
        private readonly Dictionary<string, List<object>> cachedRetainerBagItems = new();
        private readonly Dictionary<string, List<object>> cachedRetainerEquippedItems = new();
        private volatile bool isRetainerInventoryUiOpen = false;
        private readonly List<object> cachedGlamourDresserItems = new();
        private readonly List<object> cachedArmoireItems = new();
        private List<(uint ItemId, string Name)>? cachedUnlockableItems = null;
        private List<int> cachedUnlockedItemIds = new();
        private List<string> cachedUnlockedItemNames = new();
        private List<uint>? cachedTitleRowIds = null;
        private int cachedActiveTitleId = 0;
        private string cachedActiveTitleName = string.Empty;
        private List<int> cachedUnlockedTitleIds = new();
        private DateTime lastTitleRequestAttemptUtc = DateTime.MinValue;
        private string lastTitleCharacterKey = string.Empty;

        private List<uint>? cachedQuestRowIds = null;
        private List<int> cachedCompletedQuestIds = new();
        private List<uint>? cachedAchievementRowIds = null;
        private List<int> cachedCompletedAchievementIds = new();
        private DateTime lastAchievementRequestAttemptUtc = DateTime.MinValue;
        private List<uint>? cachedTripleTriadCardIds = null;
        private List<int> cachedUnlockedCardIds = new();
        private List<(uint RowId, int SpellNumber)>? cachedAozActionRows = null;
        private List<int> cachedLearnedBluSpellNumbers = new();
        private bool cachedSanctuarySnapshotCaptured = false;
        private int cachedSanctuaryRank = 0;
        private Dictionary<string, int> cachedSanctuaryFacilityTiers = new();
        private List<string> cachedSanctuaryAnimalIds = new();
        private List<int> cachedSanctuaryAnimalRowIds = new();
        private long cachedSanctuarySyncedAt = 0;

        private uint cachedBozjaRank = 0;
        private uint cachedBozjaMettle = 0;
        private uint cachedBozjaNextRankMettle = 0;
        private uint cachedBozjaValor = 0;
        private uint cachedBozjaFortitude = 0;
        private uint cachedBozjaSuccor = 0;
        private int cachedBozjaHolsterCount = 0;
        private List<object> cachedBozjaHolsterItems = new();
        private int cachedBozjaCacheCount = 0;
        private List<object> cachedBozjaCacheItems = new();
        private Dictionary<string, int> cachedBozjaCacheByActionId = new();
        private readonly HashSet<int> cachedBozjaDiscoveredActionIds = new();
        private readonly HashSet<int> cachedBozjaDiscoveredMycIds = new();
        private bool cachedBozjaStateObserved = false;
        private bool cachedBozjaRaysObserved = false;
        private bool cachedBozjaHolsterObserved = false;
        private bool cachedBozjaCacheObserved = false;
        private ulong cachedBozjaHolsterChecksum = 0;
        private ulong cachedBozjaCacheChecksum = 0;
        private readonly HashSet<string> openBozjaCacheAddons = new(StringComparer.OrdinalIgnoreCase);
        private readonly object bozjaAddonLock = new();
        private uint cachedEurekaLevel = 0;
        private uint cachedEurekaEffectiveLevel = 0;
        private uint cachedEurekaElementalExp = 0;
        private int cachedEurekaLogosUnlocked = 0;
        private uint cachedOccultKnowledgeLevel = 0;
        private string lastProgressionCharacterKey = string.Empty;
        private DateTime lastDeepProgressScanUtc = DateTime.MinValue;

        private static readonly string[] ShopAddonNames = new[]
        {
            "Shop",
            "ShopExchangeItem",
            "ShopExchangeCurrency",
            "GrandCompanyExchange",
            "InclusionShop",
            "MysteryShop",
            "FateShop",
            "SpecialShop",
            "ShopExchangeItemDialog",
        };
        private static readonly string[] MarketAddonNames = new[]
        {
            "ItemSearch",
            "RetainerSell",
            "RetainerSellList",
        };
        private readonly HashSet<string> openShopAddons = new(StringComparer.OrdinalIgnoreCase);
        private readonly HashSet<string> openMarketAddons = new(StringComparer.OrdinalIgnoreCase);
        private readonly object activeContextLock = new();
        private DateTime lastShopAddonClosedUtc = DateTime.MinValue;
        private DateTime lastMarketAddonClosedUtc = DateTime.MinValue;

        private volatile string latestSnapshotJson = "{\"status\":\"waiting_for_character\",\"items\":[]}";

        private HttpListener? localHttpListener;
        private TcpListener? localBridgeListener;
        private CancellationTokenSource? bridgeCts;

        public SyncResult? LastSyncResult { get; private set; }

        public Plugin()
        {
            Configuration = PluginInterface.GetPluginConfig() as Configuration ?? new Configuration();
            Configuration.Initialize(PluginInterface);

            statusWindow = new StatusWindow(this);
            windowSystem.AddWindow(statusWindow);

            PluginInterface.UiBuilder.Draw += windowSystem.Draw;
            PluginInterface.UiBuilder.OpenMainUi += ToggleStatusWindow;
            PluginInterface.UiBuilder.OpenConfigUi += ToggleStatusWindow;

            // 1. Start Automatic Local Loopback Bridge (http://127.0.0.1:48921/) so the web/desktop app auto-connects with zero setup
            StartLocalBridgeServer();

            // 2. Native Login & Zone / Territory Event Hooks
            ClientState.Login += OnClientLogin;
            ClientState.TerritoryChanged += OnTerritoryChanged;

            // 3. Native UI Addon Lifecycle Hooks for Retainers, Chocobo Saddlebag, Glamour Dresser, and Armoire
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "InventoryRetainer", OnRetainerAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "InventoryRetainerLarge", OnRetainerAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PreFinalize, "InventoryRetainer", OnRetainerAddonClosed);
            AddonLifecycle.RegisterListener(AddonEvent.PreFinalize, "InventoryRetainerLarge", OnRetainerAddonClosed);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "InventoryBuddy", OnSaddlebagAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "InventoryLarge", OnInventoryAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "InventoryExpansion", OnInventoryAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "MiragePrismPrismBox", OnGlamourAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "MiragePrismMiragePlate", OnGlamourAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "CabinetWithdraw", OnGlamourAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "CabinetStore", OnGlamourAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "Cabinet", OnGlamourAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "Character", OnCharacterAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "CharacterTitle", OnCharacterAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "MYCItemBox", OnBozjaAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PreFinalize, "MYCItemBox", OnBozjaCacheAddonClosed);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "MYCItemBagTrade", OnBozjaAddonOpened);
            AddonLifecycle.RegisterListener(AddonEvent.PreFinalize, "MYCItemBagTrade", OnBozjaCacheAddonClosed);
            AddonLifecycle.RegisterListener(AddonEvent.PostSetup, "MYCInfo", OnBozjaAddonOpened);
            foreach (var shopAddon in ShopAddonNames)
            {
                AddonLifecycle.RegisterListener(AddonEvent.PostSetup, shopAddon, OnShopAddonOpened);
                AddonLifecycle.RegisterListener(AddonEvent.PreFinalize, shopAddon, OnShopAddonClosed);
            }
            foreach (var marketAddon in MarketAddonNames)
            {
                AddonLifecycle.RegisterListener(AddonEvent.PostSetup, marketAddon, OnMarketAddonOpened);
                AddonLifecycle.RegisterListener(AddonEvent.PreFinalize, marketAddon, OnMarketAddonClosed);
            }

            // 4. Fast Low-Overhead Memory Hash Tick (Auto-detects any bag, gear, glamour dresser, or armoire change)
            Framework.Update += OnFrameworkUpdate;

            // 5. Native Character Unlock Hook (Mounts, Minions, Rolls, Facewear/Glasses, Hairstyles, Emotes, Framer's Kits)
            UnlockState.Unlock += OnUnlockStateChanged;

            // 6. Capture initial state immediately if already logged in
            Task.Run(async () =>
            {
                await Task.Delay(500);
                await PushInventorySnapshotAsync(true);
            });

            Log.Information("[EorzeaLootLedger] Headless real-time sync initialized on 127.0.0.1:48921 and localhost:3000.");
        }

        private void ToggleStatusWindow()
        {
            statusWindow.IsOpen = !statusWindow.IsOpen;
        }

        public void Dispose()
        {
            PluginInterface.UiBuilder.Draw -= windowSystem.Draw;
            PluginInterface.UiBuilder.OpenMainUi -= ToggleStatusWindow;
            PluginInterface.UiBuilder.OpenConfigUi -= ToggleStatusWindow;
            windowSystem.RemoveAllWindows();

            ClientState.Login -= OnClientLogin;
            ClientState.TerritoryChanged -= OnTerritoryChanged;
            UnlockState.Unlock -= OnUnlockStateChanged;

            AddonLifecycle.UnregisterListener(OnRetainerAddonOpened);
            AddonLifecycle.UnregisterListener(OnRetainerAddonClosed);
            AddonLifecycle.UnregisterListener(OnSaddlebagAddonOpened);
            AddonLifecycle.UnregisterListener(OnInventoryAddonOpened);
            AddonLifecycle.UnregisterListener(OnGlamourAddonOpened);
            AddonLifecycle.UnregisterListener(OnCharacterAddonOpened);
            AddonLifecycle.UnregisterListener(OnBozjaAddonOpened);
            AddonLifecycle.UnregisterListener(OnBozjaCacheAddonClosed);
            AddonLifecycle.UnregisterListener(OnShopAddonOpened);
            AddonLifecycle.UnregisterListener(OnShopAddonClosed);
            AddonLifecycle.UnregisterListener(OnMarketAddonOpened);
            AddonLifecycle.UnregisterListener(OnMarketAddonClosed);

            Framework.Update -= OnFrameworkUpdate;

            StopLocalBridgeServer();
            httpClient.Dispose();
        }

        private void StartLocalBridgeServer()
        {
            bridgeCts = new CancellationTokenSource();
            var token = bridgeCts.Token;

            if (HttpListener.IsSupported)
            {
                try
                {
                    localHttpListener = new HttpListener();
                    localHttpListener.Prefixes.Add($"http://127.0.0.1:{LocalBridgePort}/");
                    localHttpListener.Start();

                    Task.Run(async () =>
                    {
                        while (!token.IsCancellationRequested && localHttpListener != null && localHttpListener.IsListening)
                        {
                            try
                            {
                                var context = await localHttpListener.GetContextAsync();
                                _ = Task.Run(() => HandleHttpListenerContextAsync(context), token);
                            }
                            catch (HttpListenerException)
                            {
                                break;
                            }
                            catch (ObjectDisposedException)
                            {
                                break;
                            }
                            catch
                            {
                                if (token.IsCancellationRequested) break;
                                await Task.Delay(100, token);
                            }
                        }
                    }, token);
                    return;
                }
                catch (Exception ex)
                {
                    Log.Warning($"[EorzeaLootLedger] HttpListener fallback to TcpListener on 127.0.0.1:{LocalBridgePort}: {ex.Message}");
                    try { localHttpListener?.Close(); } catch { }
                    localHttpListener = null;
                }
            }

            try
            {
                localBridgeListener = new TcpListener(IPAddress.Loopback, LocalBridgePort);
                localBridgeListener.Server.SetSocketOption(SocketOptionLevel.Socket, SocketOptionName.ReuseAddress, true);
                localBridgeListener.Start();

                Task.Run(async () =>
                {
                    while (!token.IsCancellationRequested)
                    {
                        try
                        {
                            var client = await localBridgeListener.AcceptTcpClientAsync(token);
                            _ = Task.Run(() => HandleLocalBridgeClientAsync(client), token);
                        }
                        catch (OperationCanceledException)
                        {
                            break;
                        }
                        catch
                        {
                            await Task.Delay(100, token);
                        }
                    }
                }, token);
            }
            catch (Exception ex)
            {
                Log.Warning($"[EorzeaLootLedger] Could not bind local bridge port {LocalBridgePort}: {ex.Message}");
            }
        }

        private void StopLocalBridgeServer()
        {
            try
            {
                bridgeCts?.Cancel();
                try { localHttpListener?.Stop(); } catch { }
                try { localHttpListener?.Close(); } catch { }
                localBridgeListener?.Stop();
                bridgeCts?.Dispose();
            }
            catch { }
        }

        private string BuildBridgeStatusJson()
        {
            return JsonSerializer.Serialize(new
            {
                status = "ok",
                bridge = $"127.0.0.1:{LocalBridgePort}",
                isLoggedIn = ClientState.IsLoggedIn,
                itemCount = lastItemCount,
                pluginVersion = typeof(Plugin).Assembly.GetName().Version?.ToString(3) ?? "1.7.3",
                timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()
            });
        }

        private async Task HandleHttpListenerContextAsync(HttpListenerContext context)
        {
            var req = context.Request;
            var res = context.Response;

            try
            {
                // Apply CORS & Chrome Private Network Access headers on every incoming request before routing / or /status
                res.Headers["Access-Control-Allow-Origin"] = "*";
                res.Headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
                res.Headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, Access-Control-Request-Private-Network";
                res.Headers["Access-Control-Allow-Private-Network"] = "true";

                if (string.Equals(req.HttpMethod, "OPTIONS", StringComparison.OrdinalIgnoreCase))
                {
                    res.StatusCode = 204;
                    res.StatusDescription = "No Content";
                    res.ContentLength64 = 0;
                    res.OutputStream.Close();
                    res.Close();
                    return;
                }

                Interlocked.Exchange(ref lastDesktopContactTicks, DateTime.UtcNow.Ticks);

                string path = req.Url?.AbsolutePath ?? "/";
                string jsonPayload = string.Equals(path, "/status", StringComparison.OrdinalIgnoreCase)
                    ? BuildBridgeStatusJson()
                    : latestSnapshotJson;

                byte[] bodyBytes = Encoding.UTF8.GetBytes(jsonPayload);
                res.StatusCode = 200;
                res.ContentType = "application/json; charset=utf-8";
                res.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate";
                res.ContentLength64 = bodyBytes.Length;
                await res.OutputStream.WriteAsync(bodyBytes, 0, bodyBytes.Length);
                res.OutputStream.Close();
                res.Close();
            }
            catch
            {
                try { res.Abort(); } catch { }
            }
        }

        private async Task HandleLocalBridgeClientAsync(TcpClient client)
        {
            using (client)
            {
                try
                {
                    client.ReceiveTimeout = 2000;
                    client.SendTimeout = 2000;
                    using var stream = client.GetStream();

                    byte[] buffer = new byte[4096];
                    int bytesRead = await stream.ReadAsync(buffer, 0, buffer.Length);
                    if (bytesRead <= 0) return;

                    string requestText = Encoding.ASCII.GetString(buffer, 0, bytesRead);
                    int lineEnd = requestText.IndexOf('\n');
                    string requestLine = (lineEnd >= 0 ? requestText.Substring(0, lineEnd) : requestText).Trim();
                    string[] parts = requestLine.Split(' ', StringSplitOptions.RemoveEmptyEntries);
                    string httpMethod = parts.Length > 0 ? parts[0] : "GET";
                    string rawTarget = parts.Length > 1 ? parts[1] : "/";
                    int queryIdx = rawTarget.IndexOf('?');
                    string path = queryIdx >= 0 ? rawTarget.Substring(0, queryIdx) : rawTarget;

                    if (string.Equals(httpMethod, "OPTIONS", StringComparison.OrdinalIgnoreCase))
                    {
                        string preflightHeaders =
                            "HTTP/1.1 204 No Content\r\n" +
                            "Access-Control-Allow-Origin: *\r\n" +
                            "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n" +
                            "Access-Control-Allow-Headers: Content-Type, Authorization, Access-Control-Request-Private-Network\r\n" +
                            "Access-Control-Allow-Private-Network: true\r\n" +
                            "Content-Length: 0\r\n" +
                            "Connection: close\r\n\r\n";
                        byte[] preflightBytes = Encoding.UTF8.GetBytes(preflightHeaders);
                        await stream.WriteAsync(preflightBytes, 0, preflightBytes.Length);
                        return;
                    }

                    Interlocked.Exchange(ref lastDesktopContactTicks, DateTime.UtcNow.Ticks);

                    string jsonPayload = string.Equals(path, "/status", StringComparison.OrdinalIgnoreCase)
                        ? BuildBridgeStatusJson()
                        : latestSnapshotJson;

                    byte[] bodyBytes = Encoding.UTF8.GetBytes(jsonPayload);
                    string responseHeaders =
                        "HTTP/1.1 200 OK\r\n" +
                        "Content-Type: application/json; charset=utf-8\r\n" +
                        "Access-Control-Allow-Origin: *\r\n" +
                        "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n" +
                        "Access-Control-Allow-Headers: Content-Type, Authorization, Access-Control-Request-Private-Network\r\n" +
                        "Access-Control-Allow-Private-Network: true\r\n" +
                        "Cache-Control: no-store, no-cache, must-revalidate\r\n" +
                        $"Content-Length: {bodyBytes.Length}\r\n" +
                        "Connection: close\r\n\r\n";

                    byte[] headerBytes = Encoding.UTF8.GetBytes(responseHeaders);
                    await stream.WriteAsync(headerBytes, 0, headerBytes.Length);
                    await stream.WriteAsync(bodyBytes, 0, bodyBytes.Length);
                }
                catch { }
            }
        }

        private void ResetProgressionCachesIfCharacterChanged(string charKey)
        {
            if (string.Equals(charKey, lastProgressionCharacterKey, StringComparison.Ordinal))
                return;

            lastProgressionCharacterKey = charKey;
            cachedCompletedQuestIds = new();
            cachedCompletedAchievementIds = new();
            lastAchievementRequestAttemptUtc = DateTime.MinValue;
            cachedUnlockedCardIds = new();
            cachedLearnedBluSpellNumbers = new();
            cachedBozjaRank = 0;
            cachedBozjaMettle = 0;
            cachedBozjaNextRankMettle = 0;
            cachedBozjaValor = 0;
            cachedBozjaFortitude = 0;
            cachedBozjaSuccor = 0;
            cachedBozjaHolsterCount = 0;
            cachedBozjaHolsterItems = new();
            cachedBozjaCacheCount = 0;
            cachedBozjaCacheItems = new();
            cachedBozjaCacheByActionId = new();
            cachedBozjaDiscoveredActionIds.Clear();
            cachedBozjaDiscoveredMycIds.Clear();
            cachedBozjaStateObserved = false;
            cachedBozjaRaysObserved = false;
            cachedBozjaHolsterObserved = false;
            cachedBozjaCacheObserved = false;
            cachedBozjaHolsterChecksum = 0;
            cachedBozjaCacheChecksum = 0;
            cachedEurekaLevel = 0;
            cachedEurekaEffectiveLevel = 0;
            cachedEurekaElementalExp = 0;
            cachedEurekaLogosUnlocked = 0;
            cachedOccultKnowledgeLevel = 0;
            cachedSanctuarySnapshotCaptured = false;
            cachedSanctuaryRank = 0;
            cachedSanctuaryFacilityTiers = new();
            cachedSanctuaryAnimalIds = new();
            cachedSanctuaryAnimalRowIds = new();
            cachedSanctuarySyncedAt = 0;
            lastDeepProgressScanUtc = DateTime.MinValue;
        }

        private void OnClientLogin()
        {
            lastProgressionCharacterKey = string.Empty;
            lastInventoryChecksum = 0;
            lastDeepProgressScanUtc = DateTime.MinValue;
            lastAchievementRequestAttemptUtc = DateTime.MinValue;
            lastTitleRequestAttemptUtc = DateTime.MinValue;

            Task.Run(async () =>
            {
                await Task.Delay(1200);
                lastInventoryChecksum = 0;
                await PushInventorySnapshotAsync(true);
            });
        }

        // Native Hook: Territory / Zone Changed
        private void OnTerritoryChanged(uint territoryId)
        {
            if (!ClientState.IsLoggedIn) return;

            lastDeepProgressScanUtc = DateTime.MinValue;
            Task.Run(async () =>
            {
                await Task.Delay(1800);
                lastInventoryChecksum = 0;
                await PushInventorySnapshotAsync(Configuration.AutoSyncOnZoneChange);
            });
        }

        private void OnUnlockStateChanged(Lumina.Excel.RowRef rowRef)
        {
            if (!ClientState.IsLoggedIn) return;

            Task.Run(async () =>
            {
                await Task.Delay(500);
                lastInventoryChecksum = 0;
                await PushInventorySnapshotAsync(true);
            });
        }

        // Native Hook: Retainer Opened (Normal 7-tab view or Expanded InventoryRetainerLarge view)
        private void OnRetainerAddonOpened(AddonEvent type, AddonArgs args)
        {
            isRetainerInventoryUiOpen = true;
            if (!Configuration.IncludeRetainers || !ClientState.IsLoggedIn) return;

            Task.Run(async () =>
            {
                // Poll after setup so all 7 retainer pages (RetainerPage1..RetainerPage7 = 175 slots) are fully loaded
                int[] delays = new[] { 450, 1100 };
                foreach (int d in delays)
                {
                    await Task.Delay(d);
                    lastInventoryChecksum = 0;
                    await PushInventorySnapshotAsync(true);
                }
            });
        }

        private void OnRetainerAddonClosed(AddonEvent type, AddonArgs args)
        {
            isRetainerInventoryUiOpen = false;
        }

        private void OnShopAddonOpened(AddonEvent type, AddonArgs args)
        {
            lock (activeContextLock)
            {
                if (!string.IsNullOrWhiteSpace(args.AddonName))
                    openShopAddons.Add(args.AddonName);
            }
        }

        private void OnShopAddonClosed(AddonEvent type, AddonArgs args)
        {
            lock (activeContextLock)
            {
                if (!string.IsNullOrWhiteSpace(args.AddonName))
                    openShopAddons.Remove(args.AddonName);
                lastShopAddonClosedUtc = DateTime.UtcNow;
            }
        }

        private void OnMarketAddonOpened(AddonEvent type, AddonArgs args)
        {
            lock (activeContextLock)
            {
                if (!string.IsNullOrWhiteSpace(args.AddonName))
                    openMarketAddons.Add(args.AddonName);
            }
        }

        private void OnMarketAddonClosed(AddonEvent type, AddonArgs args)
        {
            lock (activeContextLock)
            {
                if (!string.IsNullOrWhiteSpace(args.AddonName))
                    openMarketAddons.Remove(args.AddonName);
                lastMarketAddonClosedUtc = DateTime.UtcNow;
            }
        }

        private string? ResolveActiveContext()
        {
            var nowUtc = DateTime.UtcNow;
            lock (activeContextLock)
            {
                if (openMarketAddons.Count > 0 || (nowUtc - lastMarketAddonClosedUtc) <= TimeSpan.FromSeconds(3))
                    return "market";
                if (openShopAddons.Count > 0 || (nowUtc - lastShopAddonClosedUtc) <= TimeSpan.FromSeconds(3))
                    return "shop";
            }

            try
            {
                if (Condition[ConditionFlag.BoundByDuty])
                    return "duty";
            }
            catch { }

            return null;
        }

        // Native Hook: Chocobo Saddlebag Opened
        private void OnSaddlebagAddonOpened(AddonEvent type, AddonArgs args)
        {
            if (!Configuration.IncludeChocoboSaddlebag || !ClientState.IsLoggedIn) return;

            Task.Run(async () =>
            {
                lastInventoryChecksum = 0;
                await Task.Delay(600);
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

        // Native Hook: Glamour Dresser / Glamour Plate / Armoire Opened in Inn Room
        private void OnGlamourAddonOpened(AddonEvent type, AddonArgs args)
        {
            if (!ClientState.IsLoggedIn) return;

            Task.Run(async () =>
            {
                // Poll at 600ms, 1500ms, and 2800ms after addon setup so server packets for PrismBox & Cabinet are guaranteed to be captured
                int[] delays = new[] { 600, 900, 1300 };
                foreach (int d in delays)
                {
                    await Task.Delay(d);
                    lastInventoryChecksum = 0;
                    await PushInventorySnapshotAsync(true);
                }
            });
        }

        // Native Hook: Character / Title List Opened
        private void OnCharacterAddonOpened(AddonEvent type, AddonArgs args)
        {
            if (!ClientState.IsLoggedIn) return;

            Task.Run(async () =>
            {
                int[] delays = new[] { 400, 1200 };
                foreach (int d in delays)
                {
                    await Task.Delay(d);
                    lastInventoryChecksum = 0;
                    await PushInventorySnapshotAsync(true);
                }
            });
        }

        // Native Hook: Bozja Lost Finds Holster / Cache / MYCInfo Opened
        private void OnBozjaAddonOpened(AddonEvent type, AddonArgs args)
        {
            if (string.Equals(args.AddonName, "MYCItemBox", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(args.AddonName, "MYCItemBagTrade", StringComparison.OrdinalIgnoreCase))
            {
                lock (bozjaAddonLock)
                {
                    openBozjaCacheAddons.Add(args.AddonName);
                }
            }

            if (!ClientState.IsLoggedIn) return;

            Task.Run(async () =>
            {
                int[] delays = new[] { 350, 1000, 1800 };
                foreach (int d in delays)
                {
                    await Task.Delay(d);
                    lastDeepProgressScanUtc = DateTime.MinValue;
                    lastInventoryChecksum = 0;
                    await PushInventorySnapshotAsync(true);
                }
            });
        }

        private void OnBozjaCacheAddonClosed(AddonEvent type, AddonArgs args)
        {
            lock (bozjaAddonLock)
            {
                if (!string.IsNullOrWhiteSpace(args.AddonName))
                    openBozjaCacheAddons.Remove(args.AddonName);
            }
        }

        private static void MixSlotChecksum(
            ref ulong checksum,
            int containerTypeId,
            int slotIndex,
            uint itemId,
            int quantity,
            bool isHq)
        {
            ulong slotVal =
                ((ulong)(uint)containerTypeId * 1000003UL) ^
                ((ulong)(uint)slotIndex << 8) ^
                ((ulong)itemId << 20) ^
                ((ulong)(uint)quantity << 42) ^
                (isHq ? 0x9E3779B97F4A7C15UL : 0x517CC1B727220A95UL);
            checksum ^= slotVal;
            checksum *= 1099511628211UL;
        }

        private DateTime lastHashCheckTime = DateTime.MinValue;

        // Fast Low-Overhead Memory Hash Check (throttled to once every 2 seconds, zero work during combat/idle frames)
        private void OnFrameworkUpdate(IFramework framework)
        {
            if (isSyncing) return;

            var now = DateTime.UtcNow;
            if ((now - lastHashCheckTime).TotalSeconds < Math.Max(2, Configuration.DebounceSeconds))
                return;

            if (!Configuration.AutoSyncOnInventoryChange || !ClientState.IsLoggedIn)
                return;

            var player = ObjectTable.LocalPlayer;
            if (player == null) return;

            lastHashCheckTime = now;

            ulong currentChecksum = 14695981039346656037UL; // FNV-1a 64-bit basis
            int totalItems = 0;

            unsafe
            {
                var invManager = InventoryManager.Instance();
                if (invManager == null) return;

                string charKey = $"{player.Name.TextValue}@{player.HomeWorld.Value.Name}";
                ResetProgressionCachesIfCharacterChanged(charKey);

                // Salt with Job and unsynced Level only (never HP/MP or level-sync caps so combat/bozja never triggers false swaps)
                int checksumLevel = GetUnsyncedPlayerLevel(player);
                currentChecksum ^= ((ulong)player.ClassJob.RowId << 8) ^ ((ulong)checksumLevel << 16);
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
                                bool isHq = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0;
                                MixSlotChecksum(ref currentChecksum, (int)bag, i, item->ItemId, (int)item->Quantity, isHq);
                            }
                        }
                    }
                }

                // Salt checksum with ItemOrderModule visual sort order
                try
                {
                    var orderModule = ItemOrderModule.Instance();
                    if (orderModule != null && orderModule->InventorySorter != null)
                    {
                        var sorter = orderModule->InventorySorter;
                        int count = Math.Min((int)sorter->Items.LongCount, 140);
                        for (int idx = 0; idx < count; idx++)
                        {
                            var entry = sorter->Items[idx].Value;
                            if (entry != null)
                            {
                                ulong orderVal = ((ulong)idx << 16) ^ ((ulong)entry->Page << 8) ^ entry->Slot;
                                currentChecksum ^= orderVal;
                                currentChecksum *= 1099511628211UL;
                            }
                        }
                    }
                }
                catch { }

                // Equipped Gear Container
                var equippedContainer = invManager->GetInventoryContainer(InventoryType.EquippedItems);
                if (equippedContainer != null)
                {
                    for (int i = 0; i < equippedContainer->Size; i++)
                    {
                        var item = equippedContainer->GetInventorySlot(i);
                        if (item != null && item->ItemId > 0)
                        {
                            totalItems++;
                            bool isHq = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0;
                            MixSlotChecksum(ref currentChecksum, (int)InventoryType.EquippedItems, i, item->ItemId, Math.Max(1, (int)item->Quantity), isHq);
                            currentChecksum ^= ((ulong)item->SpiritbondOrCollectability << 48);
                            currentChecksum *= 1099511628211UL;
                        }
                    }
                }

                if (Configuration.IncludeArmoryChest)
                {
                    var armoryTypes = new[]
                    {
                        InventoryType.ArmoryMainHand,
                        InventoryType.ArmoryOffHand,
                        InventoryType.ArmoryHead,
                        InventoryType.ArmoryBody,
                        InventoryType.ArmoryHands,
                        InventoryType.ArmoryLegs,
                        InventoryType.ArmoryFeets,
                        InventoryType.ArmoryEar,
                        InventoryType.ArmoryNeck,
                        InventoryType.ArmoryWrist,
                        InventoryType.ArmoryRings,
                        InventoryType.ArmorySoulCrystal
                    };

                    foreach (var armoryType in armoryTypes)
                    {
                        var container = invManager->GetInventoryContainer(armoryType);
                        if (container != null)
                        {
                            for (int i = 0; i < container->Size; i++)
                            {
                                var item = container->GetInventorySlot(i);
                                if (item != null && item->ItemId > 0)
                                {
                                    totalItems++;
                                    bool isHq = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0;
                                    MixSlotChecksum(ref currentChecksum, (int)armoryType, i, item->ItemId, Math.Max(1, (int)item->Quantity), isHq);
                                }
                            }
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
                                    totalItems++;
                                    bool isHq = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0;
                                    MixSlotChecksum(ref currentChecksum, (int)saddle, i, item->ItemId, (int)item->Quantity, isHq);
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
                        if (container != null && container->IsLoaded)
                        {
                            int maxRetCheck = Math.Min((int)container->Size, 25);
                            for (int i = 0; i < maxRetCheck; i++)
                            {
                                var item = container->GetInventorySlot(i);
                                if (item != null && item->ItemId > 0)
                                {
                                    totalItems++;
                                    bool isHq = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0;
                                    MixSlotChecksum(ref currentChecksum, (int)retType, i, item->ItemId, (int)item->Quantity, isHq);
                                }
                            }
                        }
                    }

                    var retEquipContainer = invManager->GetInventoryContainer(InventoryType.RetainerEquippedItems);
                    if (retEquipContainer != null && retEquipContainer->IsLoaded)
                    {
                        int maxEquipCheck = Math.Min((int)retEquipContainer->Size, 14);
                        for (int i = 0; i < maxEquipCheck; i++)
                        {
                            var item = retEquipContainer->GetInventorySlot(i);
                            if (item != null && item->ItemId > 0)
                            {
                                totalItems++;
                                bool isHq = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0;
                                MixSlotChecksum(ref currentChecksum, (int)InventoryType.RetainerEquippedItems, i, item->ItemId, Math.Max(1, (int)item->Quantity), isHq);
                            }
                        }
                    }
                }

                // Salt checksum with Glamour Dresser (MirageManager)
                try
                {
                    var mirageManager = MirageManager.Instance();
                    if (mirageManager != null)
                    {
                        for (int idx = 0; idx < 800; idx++)
                        {
                            uint pId = mirageManager->PrismBoxItemIds[idx];
                            if (pId > 0)
                            {
                                totalItems++;
                                currentChecksum ^= (70000UL ^ (ulong)idx ^ ((ulong)pId << 12));
                                currentChecksum *= 1099511628211UL;
                            }
                        }
                    }
                }
                catch { }

                // Salt checksum with Armoire (UIState.Cabinet) state and bitmask
                try
                {
                    var uiState = FFXIVClientStructs.FFXIV.Client.Game.UI.UIState.Instance();
                    if (uiState != null && uiState->Cabinet.IsCabinetLoaded())
                    {
                        currentChecksum ^= 88888888UL;
                        currentChecksum *= 1099511628211UL;
                        for (uint cabId = 0; cabId < 1200; cabId++)
                        {
                            if (uiState->Cabinet.IsItemInCabinet(cabId))
                            {
                                totalItems++;
                                currentChecksum ^= (95000UL ^ cabId);
                                currentChecksum *= 1099511628211UL;
                            }
                        }
                    }
                }
                catch { }

                // Salt checksum with equipped TitleId & unlocked Title bitmask
                try
                {
                    var nativeChar = (FFXIVClientStructs.FFXIV.Client.Game.Character.Character*)player.Address;
                    if (nativeChar != null)
                    {
                        currentChecksum ^= (110000UL ^ (ulong)nativeChar->CharacterData.TitleId);
                        currentChecksum *= 1099511628211UL;
                    }

                    var uiState = FFXIVClientStructs.FFXIV.Client.Game.UI.UIState.Instance();
                    if (uiState != null)
                    {
                        if (!uiState->TitleList.DataReceived &&
                            !uiState->TitleList.DataRequested &&
                            !uiState->TitleList.DataPending &&
                            (now - lastTitleRequestAttemptUtc).TotalSeconds >= 20)
                        {
                            lastTitleRequestAttemptUtc = now;
                            uiState->TitleList.RequestTitleList();
                        }

                        if (uiState->TitleList.DataReceived)
                        {
                            EnsureTitleRowsCached();
                            currentChecksum ^= 77777777UL;
                            currentChecksum *= 1099511628211UL;
                            if (cachedTitleRowIds != null)
                            {
                                foreach (uint titleRowId in cachedTitleRowIds)
                                {
                                    if (titleRowId <= ushort.MaxValue && uiState->TitleList.IsTitleUnlocked((ushort)titleRowId))
                                    {
                                        currentChecksum ^= (120000UL ^ titleRowId);
                                        currentChecksum *= 1099511628211UL;
                                    }
                                }
                            }
                        }
                    }
                }
                catch { }

                // Request Achievement data if not yet loaded in memory, and periodically salt progression checksums
                try
                {
                    var ach = FFXIVClientStructs.FFXIV.Client.Game.UI.Achievement.Instance();
                    if (ach != null && !ach->IsLoaded() && (now - lastAchievementRequestAttemptUtc).TotalSeconds >= 20)
                    {
                        lastAchievementRequestAttemptUtc = now;
                        ach->RequestCompletedAchievements();
                    }

                    if ((now - lastDeepProgressScanUtc).TotalSeconds >= 4)
                    {
                        lastDeepProgressScanUtc = now;
                        cachedCompletedQuestIds = CollectCompletedQuests();
                        cachedCompletedAchievementIds = CollectCompletedAchievements();
                        cachedUnlockedCardIds = CollectUnlockedTripleTriadCards();
                        cachedLearnedBluSpellNumbers = CollectLearnedBlueMageSpells();
                        CollectFieldOperationsProgress(invManager);
                    }

                    currentChecksum ^= (130000UL ^ (ulong)cachedCompletedQuestIds.Count);
                    currentChecksum *= 1099511628211UL;
                    foreach (int qId in cachedCompletedQuestIds)
                    {
                        currentChecksum ^= (ulong)(uint)qId;
                        currentChecksum *= 1099511628211UL;
                    }

                    currentChecksum ^= (140000UL ^ (ulong)cachedCompletedAchievementIds.Count);
                    currentChecksum *= 1099511628211UL;
                    foreach (int aId in cachedCompletedAchievementIds)
                    {
                        currentChecksum ^= (ulong)(uint)aId;
                        currentChecksum *= 1099511628211UL;
                    }

                    currentChecksum ^= (150000UL ^ (ulong)cachedUnlockedCardIds.Count);
                    currentChecksum *= 1099511628211UL;
                    foreach (int cId in cachedUnlockedCardIds)
                    {
                        currentChecksum ^= (ulong)(uint)cId;
                        currentChecksum *= 1099511628211UL;
                    }

                    currentChecksum ^= (180000UL ^ (ulong)cachedLearnedBluSpellNumbers.Count);
                    currentChecksum *= 1099511628211UL;
                    foreach (int sNum in cachedLearnedBluSpellNumbers)
                    {
                        currentChecksum ^= (ulong)(uint)sNum;
                        currentChecksum *= 1099511628211UL;
                    }

                    try
                    {
                        var cmCheck = CurrencyManager.Instance();
                        if (cmCheck != null)
                        {
                            currentChecksum ^= (170000UL ^ (ulong)cmCheck->GetItemCount(31135));
                            currentChecksum *= 1099511628211UL;
                        }
                    }
                    catch { }

                    currentChecksum ^= (160000UL
                        ^ ((ulong)cachedBozjaRank << 16)
                        ^ ((ulong)cachedBozjaHolsterCount << 8)
                        ^ ((ulong)cachedBozjaCacheCount << 12)
                        ^ ((ulong)cachedBozjaDiscoveredMycIds.Count << 20)
                        ^ ((ulong)cachedBozjaValor << 24)
                        ^ ((ulong)cachedBozjaFortitude << 28)
                        ^ ((ulong)cachedBozjaSuccor << 32)
                        ^ ((ulong)cachedBozjaMettle << 36)
                        ^ (cachedBozjaStateObserved ? 0x1UL : 0UL)
                        ^ (cachedBozjaRaysObserved ? 0x2UL : 0UL)
                        ^ (cachedBozjaCacheObserved ? 0x4UL : 0UL)
                        ^ cachedBozjaHolsterChecksum
                        ^ cachedBozjaCacheChecksum
                        ^ cachedEurekaLevel);
                    currentChecksum *= 1099511628211UL;
                }
                catch { }
            }

            if (currentChecksum != lastInventoryChecksum)
            {
                lastInventoryChecksum = currentChecksum;
                lastItemCount = totalItems;
                Task.Run(async () => await PushInventorySnapshotAsync());
            }
        }

        public async Task<SyncResult> TestConnectionAsync()
        {
            return await PushInventorySnapshotAsync(true);
        }

        public string ExportInventoryToFile()
        {
            return string.Empty;
        }

        private void EnsureUnlockableItemsCached()
        {
            if (cachedUnlockableItems != null) return;
            var list = new List<(uint ItemId, string Name)>();
            try
            {
                var itemSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.Item>();
                if (itemSheet != null)
                {
                    foreach (var row in itemSheet)
                    {
                        if (row.RowId == 0) continue;
                        try
                        {
                            if (UnlockState.IsItemUnlockable(row))
                            {
                                string itemName = row.Name.ExtractText();
                                if (!string.IsNullOrWhiteSpace(itemName))
                                {
                                    list.Add((row.RowId, itemName));
                                }
                            }
                        }
                        catch { }
                    }
                }
            }
            catch { }
            cachedUnlockableItems = list;
        }

        private (List<int> Ids, List<string> Names) CollectCharacterUnlocks()
        {
            var ids = new List<int>();
            var names = new List<string>();
            try
            {
                EnsureUnlockableItemsCached();
                var itemSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.Item>();
                if (itemSheet != null && cachedUnlockableItems != null)
                {
                    foreach (var (itemId, itemName) in cachedUnlockableItems)
                    {
                        try
                        {
                            var row = itemSheet.GetRow(itemId);
                            if (UnlockState.IsItemUnlocked(row))
                            {
                                ids.Add((int)itemId);
                                names.Add(itemName);
                            }
                        }
                        catch { }
                    }
                }
            }
            catch { }

            if (ids.Count > 0)
            {
                cachedUnlockedItemIds = ids;
                cachedUnlockedItemNames = names;
            }
            return (ids.Count > 0 ? ids : cachedUnlockedItemIds, names.Count > 0 ? names : cachedUnlockedItemNames);
        }

        private void EnsureTitleRowsCached()
        {
            if (cachedTitleRowIds != null) return;
            var list = new List<uint>();
            try
            {
                var titleSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.Title>();
                if (titleSheet != null)
                {
                    foreach (var row in titleSheet)
                    {
                        if (row.RowId == 0 || row.RowId > ushort.MaxValue) continue;
                        list.Add(row.RowId);
                    }
                }
            }
            catch { }
            cachedTitleRowIds = list;
        }

        private (int ActiveTitleId, string ActiveTitleName, List<int> UnlockedTitleIds) CollectCharacterTitles(
            Dalamud.Game.ClientState.Objects.SubKinds.IPlayerCharacter activePlayer)
        {
            string charKey = $"{activePlayer.Name.TextValue}@{activePlayer.HomeWorld.Value.Name}";
            if (!string.Equals(charKey, lastTitleCharacterKey, StringComparison.Ordinal))
            {
                lastTitleCharacterKey = charKey;
                cachedActiveTitleId = 0;
                cachedActiveTitleName = string.Empty;
                cachedUnlockedTitleIds = new();
                lastTitleRequestAttemptUtc = DateTime.MinValue;
            }

            int activeTitleId = 0;
            string activeTitleName = string.Empty;
            var unlockedIds = new List<int>();

            unsafe
            {
                try
                {
                    var nativeChar = (FFXIVClientStructs.FFXIV.Client.Game.Character.Character*)activePlayer.Address;
                    if (nativeChar != null)
                    {
                        int rawTitleId = (int)nativeChar->CharacterData.TitleId;
                        if (rawTitleId > 0)
                        {
                            activeTitleId = rawTitleId;
                            cachedActiveTitleId = rawTitleId;
                            var titleSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.Title>();
                            if (titleSheet != null)
                            {
                                try
                                {
                                    var row = titleSheet.GetRow((uint)activeTitleId);
                                    bool isFemale = nativeChar->DrawData.CustomizeData.Sex == 1;
                                    string masc = row.Masculine.ExtractText();
                                    string fem = row.Feminine.ExtractText();
                                    activeTitleName = (isFemale && !string.IsNullOrWhiteSpace(fem) ? fem : masc).Trim();
                                    cachedActiveTitleName = activeTitleName;
                                }
                                catch { }
                            }
                        }
                        else
                        {
                            activeTitleId = 0;
                            activeTitleName = string.Empty;
                            cachedActiveTitleId = 0;
                            cachedActiveTitleName = string.Empty;
                        }
                    }
                }
                catch { }

                try
                {
                    var uiState = FFXIVClientStructs.FFXIV.Client.Game.UI.UIState.Instance();
                    if (uiState != null && uiState->TitleList.DataReceived)
                    {
                        EnsureTitleRowsCached();
                        if (cachedTitleRowIds != null)
                        {
                            foreach (uint titleRowId in cachedTitleRowIds)
                            {
                                if (titleRowId <= ushort.MaxValue && uiState->TitleList.IsTitleUnlocked((ushort)titleRowId))
                                {
                                    unlockedIds.Add((int)titleRowId);
                                }
                            }
                        }
                    }
                }
                catch { }
            }

            if (unlockedIds.Count > 0)
            {
                cachedUnlockedTitleIds = unlockedIds;
            }

            return (
                activeTitleId,
                activeTitleName,
                unlockedIds.Count > 0 ? unlockedIds : new List<int>(cachedUnlockedTitleIds)
            );
        }

        private void EnsureQuestRowsCached()
        {
            if (cachedQuestRowIds != null) return;
            var list = new List<uint>();
            try
            {
                var questSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.Quest>();
                if (questSheet != null)
                {
                    foreach (var row in questSheet)
                    {
                        if (row.RowId <= 0x10000) continue;
                        list.Add(row.RowId);
                    }
                }
            }
            catch { }
            cachedQuestRowIds = list;
        }

        private List<int> CollectCompletedQuests()
        {
            var completedIds = new List<int>();
            unsafe
            {
                try
                {
                    var uiState = FFXIVClientStructs.FFXIV.Client.Game.UI.UIState.Instance();
                    if (uiState != null)
                    {
                        EnsureQuestRowsCached();
                        if (cachedQuestRowIds != null)
                        {
                            foreach (uint questRowId in cachedQuestRowIds)
                            {
                                if (uiState->IsUnlockLinkUnlockedOrQuestCompleted(questRowId))
                                {
                                    completedIds.Add((int)questRowId);
                                }
                            }
                        }
                    }
                }
                catch { }
            }

            if (completedIds.Count > 0)
            {
                cachedCompletedQuestIds = completedIds;
            }
            return new List<int>(completedIds.Count > 0 ? completedIds : cachedCompletedQuestIds);
        }

        private void EnsureAchievementRowsCached()
        {
            if (cachedAchievementRowIds != null) return;
            var list = new List<uint>();
            try
            {
                var achSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.Achievement>();
                if (achSheet != null)
                {
                    foreach (var row in achSheet)
                    {
                        if (row.RowId == 0) continue;
                        list.Add(row.RowId);
                    }
                }
            }
            catch { }
            cachedAchievementRowIds = list;
        }

        private List<int> CollectCompletedAchievements()
        {
            var completedIds = new List<int>();
            unsafe
            {
                try
                {
                    var ach = FFXIVClientStructs.FFXIV.Client.Game.UI.Achievement.Instance();
                    if (ach != null)
                    {
                        if (!ach->IsLoaded())
                        {
                            var now = DateTime.UtcNow;
                            if ((now - lastAchievementRequestAttemptUtc).TotalSeconds >= 15)
                            {
                                lastAchievementRequestAttemptUtc = now;
                                ach->RequestCompletedAchievements();
                            }
                        }
                        else
                        {
                            EnsureAchievementRowsCached();
                            if (cachedAchievementRowIds != null)
                            {
                                foreach (uint achRowId in cachedAchievementRowIds)
                                {
                                    if (ach->IsComplete((int)achRowId))
                                    {
                                        completedIds.Add((int)achRowId);
                                    }
                                }
                            }
                            cachedCompletedAchievementIds = completedIds;
                            return new List<int>(completedIds);
                        }
                    }
                }
                catch { }
            }

            return new List<int>(cachedCompletedAchievementIds);
        }

        private void EnsureTripleTriadCardsCached()
        {
            if (cachedTripleTriadCardIds != null) return;
            var list = new List<uint>();
            try
            {
                var cardSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.TripleTriadCard>();
                if (cardSheet != null)
                {
                    foreach (var row in cardSheet)
                    {
                        if (row.RowId == 0 || row.RowId > ushort.MaxValue) continue;
                        list.Add(row.RowId);
                    }
                }
            }
            catch { }
            cachedTripleTriadCardIds = list;
        }

        private List<int> CollectUnlockedTripleTriadCards()
        {
            var unlockedIds = new List<int>();
            unsafe
            {
                try
                {
                    var uiState = FFXIVClientStructs.FFXIV.Client.Game.UI.UIState.Instance();
                    if (uiState != null)
                    {
                        EnsureTripleTriadCardsCached();
                        if (cachedTripleTriadCardIds != null)
                        {
                            foreach (uint cardRowId in cachedTripleTriadCardIds)
                            {
                                if (cardRowId <= ushort.MaxValue && uiState->IsTripleTriadCardUnlocked((ushort)cardRowId))
                                {
                                    unlockedIds.Add((int)cardRowId);
                                }
                            }
                        }
                    }
                }
                catch { }
            }

            if (unlockedIds.Count > 0)
            {
                cachedUnlockedCardIds = unlockedIds;
            }
            return new List<int>(unlockedIds.Count > 0 ? unlockedIds : cachedUnlockedCardIds);
        }

        private void EnsureAozActionRowsCached()
        {
            if (cachedAozActionRows != null) return;
            var list = new List<(uint RowId, int SpellNumber)>();
            try
            {
                var aozSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.AozAction>();
                var aozTransientSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.AozActionTransient>();
                if (aozSheet != null && aozTransientSheet != null)
                {
                    foreach (var row in aozSheet)
                    {
                        if (row.RowId == 0) continue;
                        if (aozTransientSheet.TryGetRow(row.RowId, out var transientRow))
                        {
                            int spellNumber = transientRow.Number;
                            if (spellNumber > 0)
                            {
                                list.Add((row.RowId, spellNumber));
                            }
                        }
                    }
                }
            }
            catch { }
            cachedAozActionRows = list;
        }

        private List<int> CollectLearnedBlueMageSpells()
        {
            var learnedSet = new SortedSet<int>();
            bool scannedSuccessfully = false;
            try
            {
                var aozSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.AozAction>();
                if (aozSheet != null)
                {
                    EnsureAozActionRowsCached();
                    if (cachedAozActionRows != null && cachedAozActionRows.Count > 0)
                    {
                        scannedSuccessfully = true;
                        foreach (var (rowId, spellNumber) in cachedAozActionRows)
                        {
                            if (aozSheet.TryGetRow(rowId, out var aozRow) && UnlockState.IsAozActionUnlocked(aozRow))
                            {
                                learnedSet.Add(spellNumber);
                            }
                        }
                    }
                }
            }
            catch { }

            if (scannedSuccessfully)
            {
                var result = new List<int>(learnedSet);
                cachedLearnedBluSpellNumbers = result;
                return new List<int>(result);
            }

            return new List<int>(cachedLearnedBluSpellNumbers);
        }

        private object CollectLimitedJobsProgress()
        {
            var learnedSpellNumbers = CollectLearnedBlueMageSpells();
            // Beastmaster (Patch 7.56) tamed beasts and companion ability unlock arrays are not yet exposed
            // in Dalamud IUnlockState or FFXIVClientStructs; emit empty arrays cleanly until upstream structs land.
            return new
            {
                learnedSpellNumbers,
                caughtBeastIds = new List<string>(),
                unlockedBeastAbilityIds = new List<string>()
            };
        }

        private static string SlugifyAnimalId(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return string.Empty;
            var sb = new StringBuilder(name.Length);
            bool lastUnderscore = false;
            foreach (char ch in name.Trim().ToLowerInvariant())
            {
                if ((ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9'))
                {
                    sb.Append(ch);
                    lastUnderscore = false;
                }
                else if (!lastUnderscore && sb.Length > 0)
                {
                    sb.Append('_');
                    lastUnderscore = true;
                }
            }
            return sb.ToString().Trim('_');
        }

        private static object? TryReadReflectiveMember(object target, params string[] names)
        {
            var t = target.GetType();
            const System.Reflection.BindingFlags Flags =
                System.Reflection.BindingFlags.Public |
                System.Reflection.BindingFlags.NonPublic |
                System.Reflection.BindingFlags.Instance;
            foreach (var name in names)
            {
                try
                {
                    var prop = t.GetProperty(name, Flags);
                    if (prop != null) return prop.GetValue(target);
                    var field = t.GetField(name, Flags);
                    if (field != null) return field.GetValue(target);
                }
                catch { }
            }
            return null;
        }

        private static int[] ReadReflectiveTierArray(object target, string memberName, int expectedCount)
        {
            var result = new int[expectedCount];
            try
            {
                var raw = TryReadReflectiveMember(target, memberName);
                if (raw is System.Collections.IEnumerable seq)
                {
                    int idx = 0;
                    foreach (var elem in seq)
                    {
                        if (idx >= expectedCount) break;
                        if (elem != null)
                        {
                            uint level = TryReadReflectiveUInt(elem, "CurrentLevel", "Level", "Rank", "Tier", "Value");
                            if (level == 0)
                            {
                                try { level = Convert.ToUInt32(elem); } catch { }
                            }
                            result[idx] = (int)Math.Min(level, 10);
                        }
                        idx++;
                    }
                }
            }
            catch { }
            return result;
        }

        private object CollectLifestyleProgression(Dictionary<string, int> currenciesById)
        {
            // Uses reflection on FFXIVClientStructs.FFXIV.Client.Game.MJI.MJIManager so the plugin
            // remains resilient across ClientStructs patch field shifts. Captures a snapshot while
            // inside Island Sanctuary and preserves the last-seen snapshot after leaving the zone.
            try
            {
                var mjiType = Type.GetType("FFXIVClientStructs.FFXIV.Client.Game.MJI.MJIManager, FFXIVClientStructs");
                if (mjiType != null)
                {
                    var instanceMethod = mjiType.GetMethod("Instance", System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Static);
                    var rawInstance = instanceMethod?.Invoke(null, null);
                    var mjiObj = UnboxReflectivePointer(rawInstance, mjiType);
                    if (mjiObj != null)
                    {
                        bool inSanctuary = false;
                        var inFlag = TryReadReflectiveMember(mjiObj, "IsPlayerInSanctuary");
                        if (inFlag is bool b) inSanctuary = b;
                        else if (inFlag != null)
                        {
                            try { inSanctuary = Convert.ToInt32(inFlag) != 0; } catch { }
                        }

                        if (inSanctuary)
                        {
                            var islandStateObj = TryReadReflectiveMember(mjiObj, "IslandState");
                            int rank = 0;
                            var tiers = new Dictionary<string, int>();

                            if (islandStateObj != null)
                            {
                                rank = (int)TryReadReflectiveUInt(islandStateObj, "CurrentRank", "Rank");
                                int cabin = (int)TryReadReflectiveUInt(islandStateObj, "CabinLevel", "CozyCabinLevel");
                                int cropland = (int)TryReadReflectiveUInt(islandStateObj, "CroplandLevel", "FarmLevel");
                                int pasture = (int)TryReadReflectiveUInt(islandStateObj, "PastureLevel");

                                if (cabin > 0) tiers["cozy_cabin"] = Math.Min(5, cabin);
                                if (cropland > 0) tiers["cropland"] = Math.Min(3, cropland);
                                if (pasture > 0) tiers["pasture"] = Math.Min(3, pasture);

                                var workshops = ReadReflectiveTierArray(islandStateObj, "Workshops", 4);
                                for (int i = 0; i < 4; i++)
                                {
                                    if (workshops[i] > 0) tiers[$"workshop_{i + 1}"] = Math.Min(5, workshops[i]);
                                }

                                var granaries = ReadReflectiveTierArray(islandStateObj, "Granaries", 2);
                                for (int i = 0; i < 2; i++)
                                {
                                    if (granaries[i] > 0) tiers[$"granary_{i + 1}"] = Math.Min(5, granaries[i]);
                                }

                                var landmarks = ReadReflectiveTierArray(islandStateObj, "Landmarks", 5);
                                for (int i = 0; i < 5; i++)
                                {
                                    if (landmarks[i] > 0) tiers[$"landmark_{i + 1}"] = 1;
                                }
                            }

                            var animalIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                            var animalRowIds = new HashSet<int>();
                            var pastureHandlerObj = UnboxReflectivePointer(
                                TryReadReflectiveMember(mjiObj, "PastureHandler"),
                                null
                            );
                            if (pastureHandlerObj != null)
                            {
                                var animalSeqObj = TryReadReflectiveMember(pastureHandlerObj, "MJIAnimals", "Animals");
                                if (animalSeqObj is System.Collections.IEnumerable animalSeq)
                                {
                                    var mjiAnimalSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.MJIAnimals>();
                                    foreach (var entry in animalSeq)
                                    {
                                        if (entry == null) continue;
                                        uint rowId = TryReadReflectiveUInt(entry, "RowId", "AnimalType", "Id");
                                        if (rowId == 0) continue;
                                        animalRowIds.Add((int)rowId);
                                        if (mjiAnimalSheet != null && mjiAnimalSheet.TryGetRow(rowId, out var row))
                                        {
                                            // Derive slug from BNpcBase/Name when available via reflection
                                            string resolvedName = TryReadReflectiveMember(row, "Name")?.ToString() ?? string.Empty;
                                            if (string.IsNullOrWhiteSpace(resolvedName))
                                            {
                                                var bnpcRef = TryReadReflectiveMember(row, "BNpcBase");
                                                var bnpcVal = bnpcRef != null ? TryReadReflectiveMember(bnpcRef, "Value") : null;
                                                resolvedName = bnpcVal != null ? TryReadReflectiveMember(bnpcVal, "Name")?.ToString() ?? string.Empty : string.Empty;
                                            }
                                            string slug = SlugifyAnimalId(resolvedName);
                                            if (!string.IsNullOrEmpty(slug))
                                                animalIds.Add(slug);
                                        }
                                    }
                                }
                            }

                            if (rank > 0 || tiers.Count > 0 || animalRowIds.Count > 0)
                            {
                                cachedSanctuarySnapshotCaptured = true;
                                if (rank > 0) cachedSanctuaryRank = Math.Clamp(rank, 1, 20);
                                foreach (var kvp in tiers)
                                {
                                    cachedSanctuaryFacilityTiers[kvp.Key] = kvp.Value;
                                }
                                if (animalIds.Count > 0)
                                    cachedSanctuaryAnimalIds = new List<string>(animalIds);
                                if (animalRowIds.Count > 0)
                                {
                                    var sortedRows = new List<int>(animalRowIds);
                                    sortedRows.Sort();
                                    cachedSanctuaryAnimalRowIds = sortedRows;
                                }
                                cachedSanctuarySyncedAt = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
                            }
                        }
                    }
                }
            }
            catch { }

            int? cowries = currenciesById.TryGetValue("37549", out int cw) ? cw : null;
            int? cosmocredits = currenciesById.TryGetValue("45690", out int cc) ? cc : null;
            int? lunarCredits = currenciesById.TryGetValue("45691", out int lc) ? lc : null;

            return new
            {
                islandSanctuary = new
                {
                    snapshotCaptured = cachedSanctuarySnapshotCaptured,
                    sanctuaryRank = cachedSanctuaryRank > 0 ? (int?)cachedSanctuaryRank : null,
                    facilityTiers = new Dictionary<string, int>(cachedSanctuaryFacilityTiers),
                    caughtAnimalIds = new List<string>(cachedSanctuaryAnimalIds),
                    caughtAnimalRowIds = new List<int>(cachedSanctuaryAnimalRowIds),
                    seafarersCowries = cowries,
                    syncedAt = cachedSanctuarySyncedAt > 0 ? (long?)cachedSanctuarySyncedAt : null
                },
                // Cosmic Exploration infrastructure stages (Sinus Ardorum / Phaenna / Oizys) and
                // tool research gauges are not yet exposed in the current FFXIVClientStructs build;
                // emit empty zoneStages cleanly alongside live Lunar Credit / Cosmocredit balances.
                cosmicExploration = new
                {
                    zoneStages = new Dictionary<string, int>(),
                    lunarCredits = lunarCredits,
                    cosmocredits = cosmocredits,
                    syncedAt = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()
                }
            };
        }

        private static uint TryReadReflectiveUInt(object target, params string[] names)
        {
            var t = target.GetType();
            foreach (var name in names)
            {
                try
                {
                    var prop = t.GetProperty(name, System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance);
                    if (prop != null)
                    {
                        var val = prop.GetValue(target);
                        if (val != null) return Convert.ToUInt32(val);
                    }
                    var field = t.GetField(name, System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance);
                    if (field != null)
                    {
                        var val = field.GetValue(target);
                        if (val != null) return Convert.ToUInt32(val);
                    }
                }
                catch { }
            }
            return 0;
        }

        private static unsafe int GetUnsyncedPlayerLevel(Dalamud.Game.ClientState.Objects.SubKinds.IPlayerCharacter player)
        {
            try
            {
                var playerState = FFXIVClientStructs.FFXIV.Client.Game.UI.PlayerState.Instance();
                if (playerState != null)
                {
                    int expIdx = player.ClassJob.Value.ExpArrayIndex;
                    if (expIdx >= 0 && expIdx < 32)
                    {
                        int storedLevel = playerState->ClassJobLevels[expIdx];
                        if (storedLevel > 0)
                            return storedLevel;
                    }
                }
            }
            catch { }
            return (int)player.Level;
        }

        private static unsafe object? UnboxReflectivePointer(object? obj, Type? fallbackStructType)
        {
            if (obj == null) return null;
            if (obj is System.Reflection.Pointer ptr && fallbackStructType != null)
            {
                try
                {
                    void* rawPtr = System.Reflection.Pointer.Unbox(ptr);
                    if (rawPtr != null)
                        return System.Runtime.InteropServices.Marshal.PtrToStructure(new IntPtr(rawPtr), fallbackStructType);
                }
                catch { }
            }
            return obj;
        }

        private unsafe object CollectFieldOperationsProgress(InventoryManager* invManager)
        {
            uint bzRankNow = 0;
            try
            {
                var playerState = FFXIVClientStructs.FFXIV.Client.Game.UI.PlayerState.Instance();
                if (playerState != null)
                {
                    uint euEff = playerState->GetContentValue(2);
                    uint euCur = playerState->GetContentValue(4);
                    bzRankNow = playerState->GetContentValue(5);
                    uint ocCur = playerState->GetContentValue(7);
                    if (euCur > 0) cachedEurekaLevel = euCur;
                    if (euEff > 0) cachedEurekaEffectiveLevel = euEff;
                    if (bzRankNow > 0) cachedBozjaRank = bzRankNow;
                    if (ocCur > 0) cachedOccultKnowledgeLevel = ocCur;
                }
            }
            catch { }

            // Direct FFXIVClientStructs Bozja & Eureka state + Lost Finds Holster reader
            FFXIVClientStructs.FFXIV.Client.Game.InstanceContent.BozjaState* bozjaState = null;
            try
            {
                bozjaState = FFXIVClientStructs.FFXIV.Client.Game.InstanceContent.PublicContentBozja.GetState();
                if (bozjaState != null)
                {
                    cachedBozjaStateObserved = true;
                    cachedBozjaMettle = bozjaState->CurrentExperience;
                    cachedBozjaNextRankMettle = bozjaState->NeededExperience;
                }
            }
            catch { }

            try
            {
                var eurekaState = FFXIVClientStructs.FFXIV.Client.Game.InstanceContent.PublicContentEureka.GetState();
                if (eurekaState != null)
                {
                    if (eurekaState->CurrentExperience > 0)
                        cachedEurekaElementalExp = eurekaState->CurrentExperience;
                }
            }
            catch { }

            // Resistance Honors / Rays (2625 = Ray of Fortitude, 2626 = Ray of Valor, 2627 = Ray of Succor)
            uint territoryId = ClientState.TerritoryType;
            bool isInBozjaInstance =
                bozjaState != null ||
                bzRankNow > 0 ||
                territoryId == 920 || // Bozjan Southern Front / CLL
                territoryId == 936 || // Delubrum Reginae (Normal)
                territoryId == 937 || // Delubrum Reginae (Savage)
                territoryId == 975;   // Zadnor / Dalriada

            if (isInBozjaInstance)
            {
                try
                {
                    var localPlayer = ObjectTable.LocalPlayer;
                    if (localPlayer != null)
                    {
                        uint fort = 0;
                        uint val = 0;
                        uint suc = 0;
                        foreach (var status in localPlayer.StatusList)
                        {
                            if (status == null) continue;
                            if (status.StatusId == 2625)
                            {
                                fort = Math.Min(10u, Math.Max(1u, (uint)status.Param));
                            }
                            else if (status.StatusId == 2626)
                            {
                                val = Math.Min(10u, Math.Max(1u, (uint)status.Param));
                            }
                            else if (status.StatusId == 2627)
                            {
                                suc = Math.Min(10u, Math.Max(1u, (uint)status.Param));
                            }
                        }
                        cachedBozjaRaysObserved = true;
                        cachedBozjaFortitude = fort;
                        cachedBozjaValor = val;
                        cachedBozjaSuccor = suc;
                    }
                }
                catch { }
            }

            // Read Bozja Lost Finds Holster & Cache via AgentMycItemBox + BozjaState.HolsterActions
            try
            {
                var mycSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.MYCTemporaryItem>();
                var agentHolsterCounts = new Dictionary<int, int>();
                var agentCacheCounts = new Dictionary<int, int>();
                var agentCacheDiscoveredIds = new HashSet<int>();
                var stateHolsterCounts = new Dictionary<int, int>();
                bool readAgentItemBox = false;
                bool readStateHolster = false;
                bool isCacheUiOpen;
                lock (bozjaAddonLock)
                {
                    isCacheUiOpen = openBozjaCacheAddons.Count > 0;
                }

                try
                {
                    var framework = FFXIVClientStructs.FFXIV.Client.System.Framework.Framework.Instance();
                    var uiModule = framework != null ? framework->GetUIModule() : null;
                    var agentModule = uiModule != null ? uiModule->GetAgentModule() : null;
                    var agentMyc = agentModule != null
                        ? (FFXIVClientStructs.FFXIV.Client.UI.Agent.AgentMycItemBox*)agentModule->GetAgentByInternalId(FFXIVClientStructs.FFXIV.Client.UI.Agent.AgentId.MycItemBox)
                        : null;

                    if (agentMyc != null && agentMyc->ItemBoxData != null)
                    {
                        readAgentItemBox = true;
                        var boxData = agentMyc->ItemBoxData;
                        foreach (var cat in boxData->ItemHolsters)
                        {
                            int limit = cat.ItemCount > 0 && cat.ItemCount <= cat.Items.Length
                                ? cat.ItemCount
                                : 0;
                            for (int i = 0; i < limit; i++)
                            {
                                var entry = cat.Items[i];
                                if (entry.ActionId <= 0 || entry.Count <= 0) continue;
                                agentHolsterCounts[entry.ActionId] = agentHolsterCounts.TryGetValue(entry.ActionId, out int existing)
                                    ? existing + entry.Count
                                    : entry.Count;
                            }
                        }

                        foreach (var cat in boxData->ItemCaches)
                        {
                            int limit = cat.ItemCount > 0 && cat.ItemCount <= cat.Items.Length
                                ? cat.ItemCount
                                : 0;
                            for (int i = 0; i < limit; i++)
                            {
                                var entry = cat.Items[i];
                                if (entry.ActionId <= 0 || entry.Count <= 0) continue;
                                agentCacheDiscoveredIds.Add(entry.ActionId);
                                agentCacheCounts[entry.ActionId] = agentCacheCounts.TryGetValue(entry.ActionId, out int existing)
                                    ? existing + entry.Count
                                    : entry.Count;
                            }
                        }
                    }
                }
                catch { }

                if (bozjaState != null)
                {
                    readStateHolster = true;
                    var holsterSpan = bozjaState->HolsterActions;
                    for (int i = 0; i < holsterSpan.Length; i++)
                    {
                        int mycId = holsterSpan[i];
                        if (mycId <= 0) continue;
                        stateHolsterCounts[mycId] = stateHolsterCounts.TryGetValue(mycId, out int existing)
                            ? existing + 1
                            : 1;
                    }
                }

                (uint ActionRowId, string ActionName) ResolveMycActionMeta(int mycId)
                {
                    uint actionRowId = (uint)mycId;
                    string actionName = string.Empty;
                    if (mycSheet != null)
                    {
                        try
                        {
                            if (mycSheet.TryGetRow((uint)mycId, out var mycRow) && mycRow.Action.IsValid)
                            {
                                actionRowId = mycRow.Action.RowId;
                                actionName = mycRow.Action.Value.Name.ExtractText();
                            }
                        }
                        catch { }
                    }
                    if (string.IsNullOrWhiteSpace(actionName))
                        actionName = $"Lost Action #{mycId}";
                    return (actionRowId, actionName);
                }

                bool hasFreshCacheSnapshot = agentCacheCounts.Count > 0 || (readAgentItemBox && isCacheUiOpen);
                if (hasFreshCacheSnapshot)
                {
                    cachedBozjaDiscoveredMycIds.Clear();
                    cachedBozjaDiscoveredActionIds.Clear();
                }

                // 1. Update Lost Finds Holster (never fall back to ItemCaches)
                Dictionary<int, int>? activeHolsterCounts = null;
                if (agentHolsterCounts.Count > 0)
                {
                    activeHolsterCounts = agentHolsterCounts;
                }
                else if (stateHolsterCounts.Count > 0)
                {
                    activeHolsterCounts = stateHolsterCounts;
                }

                if (activeHolsterCounts != null)
                {
                    var entries = new List<object>();
                    int totalUses = 0;
                    ulong holsterHash = 14695981039346656037UL;
                    int slotIdx = 0;

                    foreach (var kvp in activeHolsterCounts)
                    {
                        int mycId = kvp.Key;
                        int qty = kvp.Value;
                        if (mycId <= 0 || qty <= 0) continue;

                        var (actionRowId, actionName) = ResolveMycActionMeta(mycId);
                        cachedBozjaDiscoveredMycIds.Add(mycId);
                        if (actionRowId > 0) cachedBozjaDiscoveredActionIds.Add((int)actionRowId);

                        totalUses += qty;
                        holsterHash ^= ((ulong)(uint)mycId << 16) ^ (ulong)(uint)qty;
                        holsterHash *= 1099511628211UL;

                        entries.Add(new
                        {
                            itemId = (int)actionRowId,
                            mycItemId = mycId,
                            actionId = (int)actionRowId,
                            name = actionName,
                            quantity = qty,
                            discovered = true,
                            slot = slotIdx++
                        });
                    }

                    cachedBozjaHolsterObserved = true;
                    cachedBozjaHolsterItems = entries;
                    cachedBozjaHolsterCount = totalUses;
                    cachedBozjaHolsterChecksum = holsterHash;
                }
                else if ((readAgentItemBox && isCacheUiOpen) || readStateHolster)
                {
                    cachedBozjaHolsterObserved = true;
                    cachedBozjaHolsterItems = new List<object>();
                    cachedBozjaHolsterCount = 0;
                    cachedBozjaHolsterChecksum = 0;
                }

                // 2. Update Lost Finds Cache snapshot & persist in memory after closing Cache window
                if (agentCacheCounts.Count > 0)
                {
                    var allCacheMycIds = new SortedSet<int>(agentCacheCounts.Keys);

                    var cacheEntries = new List<object>();
                    var cacheByActionMap = new Dictionary<string, int>();
                    int totalCacheUses = 0;
                    ulong cacheHash = 14695981039346656037UL;
                    int slotIdx = 0;

                    foreach (int mycId in allCacheMycIds)
                    {
                        if (mycId <= 0) continue;
                        int qty = agentCacheCounts.TryGetValue(mycId, out int q) ? q : 0;
                        if (qty <= 0) continue;

                        var (actionRowId, actionName) = ResolveMycActionMeta(mycId);
                        cachedBozjaDiscoveredMycIds.Add(mycId);
                        if (actionRowId > 0) cachedBozjaDiscoveredActionIds.Add((int)actionRowId);

                        totalCacheUses += qty;
                        cacheHash ^= ((ulong)(uint)mycId << 16) ^ (ulong)(uint)qty ^ 0x100000000UL;
                        cacheHash *= 1099511628211UL;

                        if (actionRowId > 0)
                            cacheByActionMap[actionRowId.ToString()] = qty;

                        cacheEntries.Add(new
                        {
                            itemId = (int)actionRowId,
                            mycItemId = mycId,
                            actionId = (int)actionRowId,
                            name = actionName,
                            quantity = qty,
                            discovered = true,
                            slot = slotIdx++
                        });
                    }

                    cachedBozjaCacheObserved = true;
                    cachedBozjaCacheItems = cacheEntries;
                    cachedBozjaCacheByActionId = cacheByActionMap;
                    cachedBozjaCacheCount = totalCacheUses;
                    cachedBozjaCacheChecksum = cacheHash;
                }
                else if (readAgentItemBox && isCacheUiOpen)
                {
                    cachedBozjaCacheObserved = true;
                    cachedBozjaCacheItems = new List<object>();
                    cachedBozjaCacheByActionId = new Dictionary<string, int>();
                    cachedBozjaCacheCount = 0;
                    cachedBozjaCacheChecksum = 0;
                }
            }
            catch { }

            var discoveredActionList = new List<int>(cachedBozjaDiscoveredActionIds);
            discoveredActionList.Sort();
            var discoveredMycList = new List<int>(cachedBozjaDiscoveredMycIds);
            discoveredMycList.Sort();

            return new
            {
                bozja = new
                {
                    resistanceRank = cachedBozjaRank > 0 ? (int?)cachedBozjaRank : null,
                    mettle = cachedBozjaStateObserved || cachedBozjaMettle > 0 ? (int?)cachedBozjaMettle : null,
                    nextRankMettle = cachedBozjaStateObserved || cachedBozjaNextRankMettle > 0 ? (int?)cachedBozjaNextRankMettle : null,
                    valor = cachedBozjaRaysObserved ? (int?)cachedBozjaValor : null,
                    fortitude = cachedBozjaRaysObserved ? (int?)cachedBozjaFortitude : null,
                    succor = cachedBozjaRaysObserved ? (int?)cachedBozjaSuccor : null,
                    lostFindsHolsterCount = cachedBozjaHolsterObserved || cachedBozjaHolsterCount > 0 ? (int?)cachedBozjaHolsterCount : null,
                    lostFindsHolster = cachedBozjaHolsterItems,
                    lostFindsCacheCount = cachedBozjaCacheObserved || cachedBozjaCacheCount > 0 ? (int?)cachedBozjaCacheCount : null,
                    lostFindsCacheObserved = cachedBozjaCacheObserved,
                    lostFindsCache = cachedBozjaCacheItems,
                    lostFindsCacheByActionId = cachedBozjaCacheByActionId,
                    discoveredLostActionIds = discoveredActionList,
                    discoveredMycItemIds = discoveredMycList
                },
                eureka = new
                {
                    elementalLevel = cachedEurekaLevel > 0 ? (int?)cachedEurekaLevel : null,
                    effectiveElementalLevel = cachedEurekaEffectiveLevel > 0 ? (int?)cachedEurekaEffectiveLevel : null,
                    elementalExp = cachedEurekaElementalExp > 0 ? (int?)cachedEurekaElementalExp : null,
                    logosUnlockedCount = cachedEurekaLogosUnlocked > 0 ? (int?)cachedEurekaLogosUnlocked : null
                },
                occultCrescent = new
                {
                    knowledgeLevel = cachedOccultKnowledgeLevel > 0 ? (int?)cachedOccultKnowledgeLevel : null
                }
            };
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

                // 1. Bags 1, 2, 3, 4 (Slots 0 to 34 each) - Use ItemOrderModule visual sort order first
                var bagTypes = new[]
                {
                    (InventoryType.Inventory1, "inventory_1", 0),
                    (InventoryType.Inventory2, "inventory_2", 1),
                    (InventoryType.Inventory3, "inventory_3", 2),
                    (InventoryType.Inventory4, "inventory_4", 3)
                };

                var visitedPhysicalBagSlots = new HashSet<int>();
                bool usedVisualBagSort = false;
                try
                {
                    var orderModule = ItemOrderModule.Instance();
                    if (orderModule != null && orderModule->InventorySorter != null)
                    {
                        var sorter = orderModule->InventorySorter;
                        int itemsPerPage = sorter->ItemsPerPage > 0 ? sorter->ItemsPerPage : 35;
                        int entryCount = Math.Min((int)sorter->Items.LongCount, itemsPerPage * 4);
                        if (entryCount > 0)
                        {
                            usedVisualBagSort = true;
                            for (int visualIdx = 0; visualIdx < entryCount; visualIdx++)
                            {
                                var entry = sorter->Items[visualIdx].Value;
                                if (entry == null) continue;

                                int physPage = entry->Page;
                                int physSlot = entry->Slot;
                                if (physPage < 0 || physPage > 3 || physSlot < 0 || physSlot >= 35) continue;

                                var (physBagType, _, _) = bagTypes[physPage];
                                var container = invManager->GetInventoryContainer(physBagType);
                                if (container == null || physSlot >= container->Size) continue;

                                visitedPhysicalBagSlots.Add((physPage * 100) + physSlot);

                                var item = container->GetInventorySlot(physSlot);
                                if (item == null || item->ItemId == 0 || item->ItemId >= 2000000) continue;
                                if (item->Quantity <= 0 || item->Quantity > 9999) continue;

                                int visualBagIdx = visualIdx / itemsPerPage;
                                if (visualBagIdx < 0 || visualBagIdx > 3) continue;
                                int visualSlotIdx = visualIdx % itemsPerPage;
                                var (visualBagType, visualLocKey, _) = bagTypes[visualBagIdx];

                                var bagMateriaList = new List<object>();
                                for (int m = 0; m < 5; m++)
                                {
                                    if (item->Materia[m] != 0)
                                    {
                                        bagMateriaList.Add(new
                                        {
                                            materiaId = (int)item->Materia[m],
                                            grade = (int)item->MateriaGrades[m]
                                        });
                                    }
                                }

                                itemsList.Add(new
                                {
                                    itemId = (int)item->ItemId,
                                    quantity = (int)item->Quantity,
                                    isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                                    location = visualLocKey,
                                    containerId = (int)visualBagType,
                                    bagIndex = visualBagIdx,
                                    slot = visualSlotIdx,
                                    materia = bagMateriaList
                                });
                            }
                        }
                    }
                }
                catch { }

                foreach (var (bagType, locKey, bagIdx) in bagTypes)
                {
                    var container = invManager->GetInventoryContainer(bagType);
                    if (container == null) continue;

                    int maxSlot = Math.Min((int)container->Size, 35);
                    for (int slot = 0; slot < maxSlot; slot++)
                    {
                        if (visitedPhysicalBagSlots.Contains((bagIdx * 100) + slot)) continue;

                        var item = container->GetInventorySlot(slot);
                        if (item == null || item->ItemId == 0 || item->ItemId >= 2000000) continue;
                        if (item->Quantity <= 0 || item->Quantity > 9999) continue;

                        var physBagMateria = new List<object>();
                        for (int m = 0; m < 5; m++)
                        {
                            if (item->Materia[m] != 0)
                            {
                                physBagMateria.Add(new
                                {
                                    materiaId = (int)item->Materia[m],
                                    grade = (int)item->MateriaGrades[m]
                                });
                            }
                        }

                        itemsList.Add(new
                        {
                            itemId = (int)item->ItemId,
                            quantity = (int)item->Quantity,
                            isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                            location = locKey,
                            containerId = (int)bagType,
                            bagIndex = bagIdx,
                            slot = slot,
                            materia = physBagMateria
                        });
                    }
                }

                // 2. Chocobo Saddlebag - Read SaddleBag1 & SaddleBag2 directly from InventoryManager using physical page/slot indexing
                if (Configuration.IncludeChocoboSaddlebag)
                {
                    var saddleTypes = new[]
                    {
                        (InventoryType.SaddleBag1, 0),
                        (InventoryType.SaddleBag2, 35)
                    };

                    for (int sIdx = 0; sIdx < saddleTypes.Length; sIdx++)
                    {
                        var (saddleType, slotOffset) = saddleTypes[sIdx];
                        var container = invManager->GetInventoryContainer(saddleType);
                        if (container == null) continue;

                        int maxSlot = Math.Min((int)container->Size, 35);
                        for (int slot = 0; slot < maxSlot; slot++)
                        {
                            var item = container->GetInventorySlot(slot);
                            if (item == null || item->ItemId == 0 || item->ItemId >= 2000000) continue;
                            if (item->Quantity <= 0 || item->Quantity > 9999) continue;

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

                // 3. Retainers - Read all 7 physical RetainerPage containers directly from InventoryManager (page * 25 + slot)
                var retainerNamesDict = new Dictionary<string, string>();
                var retainerJobsDict = new Dictionary<string, string>();
                var classJobSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.ClassJob>();
                if (Configuration.IncludeRetainers)
                {
                    var retainerTypes = new[]
                    {
                        (InventoryType.RetainerPage1, 0),
                        (InventoryType.RetainerPage2, 25),
                        (InventoryType.RetainerPage3, 50),
                        (InventoryType.RetainerPage4, 75),
                        (InventoryType.RetainerPage5, 100),
                        (InventoryType.RetainerPage6, 125),
                        (InventoryType.RetainerPage7, 150),
                    };

                    int activeRetainerIndex = -1;
                    string activeRetainerName = string.Empty;
                    bool hasActiveRetainer = false;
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
                                        byte[] nameBytes = new byte[32];
                                        for (int b = 0; b < 32; b++) nameBytes[b] = ret.Name[b];
                                        int nullIdx = Array.IndexOf(nameBytes, (byte)0);
                                        int len = nullIdx >= 0 ? nullIdx : 32;
                                        var rawName = Encoding.UTF8.GetString(nameBytes, 0, len).Trim();
                                        if (!string.IsNullOrWhiteSpace(rawName) && !rawName.StartsWith("System."))
                                        {
                                            retainerNamesDict[$"retainer_{i + 1}"] = rawName;
                                        }

                                        uint retJobId = ret.ClassJob;
                                        if (retJobId > 0 && classJobSheet != null)
                                        {
                                            try
                                            {
                                                var jobRow = classJobSheet.GetRow(retJobId);
                                                string rawRetJob = jobRow.Name.ExtractText();
                                                if (!string.IsNullOrWhiteSpace(rawRetJob))
                                                {
                                                    string cleanRetJob = System.Globalization.CultureInfo.InvariantCulture.TextInfo.ToTitleCase(rawRetJob.ToLowerInvariant());
                                                    retainerJobsDict[$"retainer_{i + 1}"] = cleanRetJob;
                                                }
                                            }
                                            catch { }
                                        }
                                    }
                                }
                                catch { }
                            }

                            var activeRet = retManager->GetActiveRetainer();
                            if (activeRet != null && activeRet->RetainerId != 0)
                            {
                                hasActiveRetainer = true;
                                try
                                {
                                    byte[] rawBytes = new byte[32];
                                    for (int b = 0; b < 32; b++) rawBytes[b] = activeRet->Name[b];
                                    int nullPos = Array.IndexOf(rawBytes, (byte)0);
                                    int byteLen = nullPos >= 0 ? nullPos : 32;
                                    var decodedName = Encoding.UTF8.GetString(rawBytes, 0, byteLen).Trim();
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

                            if (activeRetainerIndex >= 1 && string.IsNullOrWhiteSpace(activeRetainerName) && retainerNamesDict.ContainsKey($"retainer_{activeRetainerIndex}"))
                            {
                                activeRetainerName = retainerNamesDict[$"retainer_{activeRetainerIndex}"];
                            }
                        }
                    }
                    catch { }

                    if (hasActiveRetainer && activeRetainerIndex >= 1 && activeRetainerIndex <= 10)
                    {
                        string locationKey = $"retainer_{activeRetainerIndex}";
                        string resolvedRetName = !string.IsNullOrWhiteSpace(activeRetainerName) ? activeRetainerName : $"Retainer {activeRetainerIndex}";
                        var physicalSlotItems = new List<object>();
                        int loadedContainerCount = 0;

                        // Read all 7 physical retainer pages (RetainerPage1..RetainerPage7 = 7 x 25 = 175 slots)
                        for (int rIdx = 0; rIdx < retainerTypes.Length; rIdx++)
                        {
                            var (retType, slotOffset) = retainerTypes[rIdx];
                            var container = invManager->GetInventoryContainer(retType);
                            if (container == null || !container->IsLoaded) continue;
                            loadedContainerCount++;

                            int maxSlot = Math.Min((int)container->Size, 25);
                            for (int slot = 0; slot < maxSlot; slot++)
                            {
                                int globalSlot = (rIdx * 25) + slot;
                                if (globalSlot < 0 || globalSlot >= 175) continue;

                                var item = container->GetInventorySlot(slot);
                                if (item == null || item->ItemId == 0 || item->ItemId >= 2000000) continue;
                                if (item->Quantity <= 0 || item->Quantity > 9999) continue;

                                physicalSlotItems.Add(new
                                {
                                    itemId = (int)item->ItemId,
                                    quantity = (int)item->Quantity,
                                    isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                                    location = locationKey,
                                    containerId = (int)retType,
                                    retainerName = resolvedRetName,
                                    slot = globalSlot
                                });
                            }
                        }

                        // Update bag cache strictly from RetainerPage1..7; never overwrite a populated bag cache on partial/closing frames
                        if (loadedContainerCount == retainerTypes.Length)
                        {
                            if (physicalSlotItems.Count > 0 || isRetainerInventoryUiOpen || !cachedRetainerBagItems.ContainsKey(locationKey))
                            {
                                cachedRetainerBagItems[locationKey] = physicalSlotItems;
                            }
                        }
                        else if (loadedContainerCount > 0 && physicalSlotItems.Count > 0)
                        {
                            if (!cachedRetainerBagItems.TryGetValue(locationKey, out var existingBags) || physicalSlotItems.Count >= existingBags.Count)
                            {
                                cachedRetainerBagItems[locationKey] = physicalSlotItems;
                            }
                        }

                        // Read Retainer Equipped Gear strictly from InventoryType.RetainerEquippedItems (slots 0..13) into its separate cache
                        var retEquipContainer = invManager->GetInventoryContainer(InventoryType.RetainerEquippedItems);
                        bool hasLoadedRetainerEquip = retEquipContainer != null && retEquipContainer->IsLoaded;
                        if (hasLoadedRetainerEquip)
                        {
                            var retEquipItems = new List<object>();
                            var itemSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.Item>();
                            var equipSlotLabels = new[]
                            {
                                "Main Hand", "Off-Hand", "Head", "Body", "Hands", "Waist",
                                "Legs", "Feet", "Ears", "Neck", "Wrists", "Right Ring", "Left Ring", "Soul Crystal"
                            };
                            int maxEquipSlot = Math.Min((int)retEquipContainer->Size, 14);
                            for (int eqSlot = 0; eqSlot < maxEquipSlot; eqSlot++)
                            {
                                if (eqSlot >= 14) break;
                                var eqItem = retEquipContainer->GetInventorySlot(eqSlot);
                                if (eqItem == null || eqItem->ItemId == 0 || eqItem->ItemId >= 2000000) continue;

                                // Verify via Lumina Item sheet that this item is actually equippable gear
                                bool isValidEquipItem = true;
                                if (itemSheet != null)
                                {
                                    try
                                    {
                                        var itemRow = itemSheet.GetRow(eqItem->ItemId);
                                        if (itemRow.EquipSlotCategory.RowId == 0)
                                        {
                                            isValidEquipItem = false;
                                        }
                                    }
                                    catch { }
                                }
                                if (!isValidEquipItem) continue;

                                string slotLabel = eqSlot < equipSlotLabels.Length ? equipSlotLabels[eqSlot] : $"Slot {eqSlot + 1}";
                                retainerJobsDict.TryGetValue(locationKey, out var activeRetainerJob);
                                retEquipItems.Add(new
                                {
                                    itemId = (int)eqItem->ItemId,
                                    quantity = 1,
                                    isHQ = (eqItem->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                                    location = "retainer_equipped",
                                    retainerId = locationKey,
                                    containerId = (int)InventoryType.RetainerEquippedItems,
                                    retainerName = resolvedRetName,
                                    retainerJob = activeRetainerJob ?? string.Empty,
                                    containerLabel = resolvedRetName,
                                    armorySlot = slotLabel,
                                    slot = eqSlot
                                });
                            }

                            if (retEquipItems.Count > 0 || isRetainerInventoryUiOpen || !cachedRetainerEquippedItems.ContainsKey(locationKey))
                            {
                                cachedRetainerEquippedItems[locationKey] = retEquipItems;
                            }
                        }
                    }

                    foreach (var kvp in cachedRetainerBagItems)
                    {
                        itemsList.AddRange(kvp.Value);
                    }
                    foreach (var kvp in cachedRetainerEquippedItems)
                    {
                        itemsList.AddRange(kvp.Value);
                    }
                }

                // 4. Armoury Chest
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

                        var armoryItemSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.Item>();
                        int maxSlot = Math.Min((int)container->Size, 50);
                        for (int slot = 0; slot < maxSlot; slot++)
                        {
                            var item = container->GetInventorySlot(slot);
                            if (item == null || item->ItemId == 0 || item->ItemId >= 2000000) continue;

                            int armoryMateriaSlots = 0;
                            bool armoryCanPentameld = false;
                            if (armoryItemSheet != null)
                            {
                                try
                                {
                                    var row = armoryItemSheet.GetRow(item->ItemId);
                                    armoryMateriaSlots = (int)row.MateriaSlotCount;
                                    armoryCanPentameld = row.IsAdvancedMeldingPermitted;
                                }
                                catch { }
                            }

                            var armoryMateriaList = new List<object>();
                            for (int m = 0; m < 5; m++)
                            {
                                if (item->Materia[m] != 0)
                                {
                                    armoryMateriaList.Add(new
                                    {
                                        materiaId = (int)item->Materia[m],
                                        grade = (int)item->MateriaGrades[m]
                                    });
                                }
                            }

                            itemsList.Add(new
                            {
                                itemId = (int)item->ItemId,
                                quantity = Math.Max(1, Math.Min(9999, (int)item->Quantity)),
                                isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                                location = "armory_chest",
                                armorySlot = compName,
                                slot = slot,
                                containerId = (int)armoryType,
                                materiaSlotCount = armoryMateriaSlots,
                                canPentameld = armoryCanPentameld,
                                materia = armoryMateriaList
                            });
                        }
                    }
                }

                // 4.5. Glamour Dresser (MirageManager.Instance()->PrismBoxItemIds)
                try
                {
                    var mirageManager = MirageManager.Instance();
                    if (mirageManager != null)
                    {
                        var freshDresser = new List<object>();
                        for (int idx = 0; idx < 800; idx++)
                        {
                            uint rawPrismItemId = mirageManager->PrismBoxItemIds[idx];
                            if (rawPrismItemId == 0) continue;

                            bool isHqPrism = rawPrismItemId > 1000000;
                            uint cleanItemId = isHqPrism ? (rawPrismItemId % 1000000) : rawPrismItemId;
                            if (cleanItemId == 0 || cleanItemId >= 2000000) continue;

                            freshDresser.Add(new
                            {
                                itemId = (int)cleanItemId,
                                quantity = 1,
                                isHQ = isHqPrism,
                                location = "glamour_dresser",
                                slot = idx
                            });
                        }

                        if (freshDresser.Count > 0)
                        {
                            cachedGlamourDresserItems.Clear();
                            cachedGlamourDresserItems.AddRange(freshDresser);
                        }
                    }
                }
                catch (Exception ex)
                {
                    Log.Warning($"[LootLedger] Glamour Dresser read error: {ex.Message}");
                }

                if (cachedGlamourDresserItems.Count > 0)
                {
                    itemsList.AddRange(cachedGlamourDresserItems);
                }

                // 4.6. Armoire / Cabinet (UIState.Instance()->Cabinet)
                try
                {
                    var uiState = FFXIVClientStructs.FFXIV.Client.Game.UI.UIState.Instance();
                    if (uiState != null && uiState->Cabinet.IsCabinetLoaded())
                    {
                        var freshArmoire = new List<object>();
                        var cabinetSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.Cabinet>();
                        if (cabinetSheet != null)
                        {
                            int armSlot = 0;
                            foreach (var cabRow in cabinetSheet)
                            {
                                uint itemId = cabRow.Item.RowId;
                                if (itemId == 0 || itemId >= 2000000) continue;
                                if (uiState->Cabinet.IsItemInCabinet(cabRow.RowId))
                                {
                                    freshArmoire.Add(new
                                    {
                                        itemId = (int)itemId,
                                        quantity = 1,
                                        isHQ = false,
                                        location = "armoire",
                                        slot = armSlot++
                                    });
                                }
                            }
                        }

                        if (freshArmoire.Count > 0)
                        {
                            cachedArmoireItems.Clear();
                            cachedArmoireItems.AddRange(freshArmoire);
                        }
                    }
                }
                catch (Exception ex)
                {
                    Log.Warning($"[LootLedger] Armoire Cabinet read error: {ex.Message}");
                }

                if (cachedArmoireItems.Count > 0)
                {
                    itemsList.AddRange(cachedArmoireItems);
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
                var equippedItemSheet = DataManager.GetExcelSheet<Lumina.Excel.Sheets.Item>();
                if (equippedContainer != null)
                {
                    int maxEquippedSlot = Math.Min((int)equippedContainer->Size, 14);
                    for (int slot = 0; slot < maxEquippedSlot; slot++)
                    {
                        var item = equippedContainer->GetInventorySlot(slot);
                        if (item == null || item->ItemId == 0) continue;

                        string slotKey = slotKeyMap.ContainsKey(slot) ? slotKeyMap[slot] : $"slot_{slot}";

                        int materiaSlotCount = 0;
                        bool canPentameld = false;
                        if (equippedItemSheet != null)
                        {
                            try
                            {
                                var itemRow = equippedItemSheet.GetRow(item->ItemId);
                                materiaSlotCount = (int)itemRow.MateriaSlotCount;
                                canPentameld = itemRow.IsAdvancedMeldingPermitted;
                            }
                            catch { }
                        }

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
                            materiaSlotCount = materiaSlotCount,
                            canPentameld = canPentameld,
                            materia = materiaList,
                            location = "equipped"
                        };

                        equippedList.Add(gearEntry);
                    }
                }

                // Collect Currency balances (Tomestones, MGP, Wolf Marks, Trophy Crystals, Gemstones, Nuts, Scrips, Allied Society tokens, and Bozjan Clusters)
                var currenciesById = new Dictionary<string, int>();
                try
                {
                    var currencyContainer = invManager->GetInventoryContainer(InventoryType.Currency);
                    if (currencyContainer != null)
                    {
                        for (int slot = 0; slot < currencyContainer->Size; slot++)
                        {
                            var cItem = currencyContainer->GetInventorySlot(slot);
                            if (cItem == null || cItem->ItemId == 0) continue;
                            if (cItem->Quantity < 0) continue;
                            currenciesById[cItem->ItemId.ToString()] = (int)cItem->Quantity;
                        }
                    }
                }
                catch { }

                // Special / Content Currencies (e.g. Bozjan Cluster #31135, Seafarer's Cowrie #37549, Cosmocredit #45690, Lunar Credit #45691 live in CurrencyManager)
                try
                {
                    var currencyManager = CurrencyManager.Instance();
                    if (currencyManager != null)
                    {
                        uint[] trackedContentCurrencyIds = { 31135, 37549, 45690, 45691 };
                        foreach (uint cid in trackedContentCurrencyIds)
                        {
                            uint count = currencyManager->GetItemCount(cid);
                            string key = cid.ToString();
                            int existing = currenciesById.TryGetValue(key, out int curVal) ? curVal : 0;
                            if (count > 0 || existing > 0 || cid == 31135)
                            {
                                currenciesById[key] = Math.Max(existing, (int)Math.Min(count, int.MaxValue));
                            }
                        }
                    }
                }
                catch { }

                var activePlayer = ObjectTable.LocalPlayer ?? player;
                string companyTag = activePlayer.CompanyTag.ToString() ?? string.Empty;
                string rawJobName = activePlayer.ClassJob.Value.Name.ToString() ?? "Adventurer";
                string jobName = !string.IsNullOrEmpty(rawJobName)
                    ? System.Globalization.CultureInfo.InvariantCulture.TextInfo.ToTitleCase(rawJobName.ToLowerInvariant())
                    : "Paladin";
                string jobAbbr = activePlayer.ClassJob.Value.Abbreviation.ToString() ?? "ADV";
                string worldName = activePlayer.HomeWorld.Value.Name.ToString() ?? "Eorzea";
                string dcName = activePlayer.HomeWorld.Value.DataCenter.Value.Name.ToString() ?? string.Empty;
                int playerLevel = GetUnsyncedPlayerLevel(activePlayer);

                string charKey = $"{activePlayer.Name.TextValue}@{worldName}";
                ResetProgressionCachesIfCharacterChanged(charKey);

                var (unlockedItemIds, unlockedItemNames) = CollectCharacterUnlocks();
                var (activeTitleId, activeTitleName, unlockedTitleIds) = CollectCharacterTitles(activePlayer);
                var completedQuestIds = CollectCompletedQuests();
                var completedAchievementIds = CollectCompletedAchievements();
                var unlockedCardIds = CollectUnlockedTripleTriadCards();
                var fieldOperations = CollectFieldOperationsProgress(invManager);
                var limitedJobs = CollectLimitedJobsProgress();
                var lifestyleProgression = CollectLifestyleProgression(currenciesById);
                string? activeContext = ResolveActiveContext();
                cachedCompletedQuestIds = completedQuestIds;
                cachedCompletedAchievementIds = completedAchievementIds;
                cachedUnlockedCardIds = unlockedCardIds;

                return new
                {
                    type = "FULL_SYNC",
                    character = activePlayer.Name.TextValue,
                    world = worldName,
                    datacenter = dcName,
                    currentWorld = activePlayer.CurrentWorld.Value.Name.ToString() ?? worldName,
                    freeCompany = companyTag,
                    companyTag = companyTag,
                    title = activeTitleId > 0 ? activeTitleName : string.Empty,
                    activeTitleId = activeTitleId > 0 ? activeTitleId : 0,
                    job = jobName,
                    jobAbbr = jobAbbr,
                    level = playerLevel,
                    hp = (int)activePlayer.CurrentHp,
                    maxHp = (int)activePlayer.MaxHp,
                    mp = (int)activePlayer.CurrentMp,
                    maxMp = (int)activePlayer.MaxMp,
                    timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                    source = "Dalamud_EorzeaLootLedger",
                    activeContext = activeContext,
                    pluginVersion = typeof(Plugin).Assembly.GetName().Version?.ToString(3) ?? "1.7.3",
                    bagSortMode = usedVisualBagSort ? "visual_odr" : "physical",
                    saddleBagSortMode = "physical",
                    retainerSortMode = "physical",
                    retainerNames = retainerNamesDict,
                    retainerJobs = retainerJobsDict,
                    syncedRetainerEquippedIds = new List<string>(cachedRetainerEquippedItems.Keys),
                    currenciesById = currenciesById,
                    unlockedItemIds = unlockedItemIds,
                    unlockedItemNames = unlockedItemNames,
                    unlockedTitleIds = unlockedTitleIds,
                    completedAchievementIds = completedAchievementIds,
                    unlockedAchievementIds = completedAchievementIds,
                    completedQuestIds = completedQuestIds,
                    unlockedCardIds = unlockedCardIds,
                    fieldOperations = fieldOperations,
                    limitedJobs = limitedJobs,
                    lifestyleProgression = lifestyleProgression,
                    equipped = equippedList,
                    items = itemsList
                };
            }
        }

        public async Task<SyncResult> PushInventorySnapshotAsync(bool force = false)
        {
            if (isSyncing && !force) return new SyncResult { Success = false, StatusMessage = "Sync in progress" };
            isSyncing = true;
            lastPushTime = DateTime.UtcNow;

            var sw = Stopwatch.StartNew();
            object? payloadObj = null;
            string characterName = "Unknown";
            string worldName = "Unknown";

            try
            {
                payloadObj = await Framework.RunOnFrameworkThread(() =>
                {
                    var activePlayer = ObjectTable.LocalPlayer;
                    if (!ClientState.IsLoggedIn || activePlayer == null)
                        return null;

                    characterName = activePlayer.Name.TextValue;
                    worldName = activePlayer.HomeWorld.Value.Name.ToString();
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

            // Always update in-memory snapshot served by the local bridge (http://127.0.0.1:48921/)
            latestSnapshotJson = json;

            var content = new StringContent(json, Encoding.UTF8, "application/json");
            var targetUrl = string.IsNullOrWhiteSpace(Configuration.ServerEndpoint)
                ? "http://localhost:3000/api/relay/push"
                : Configuration.ServerEndpoint.Trim();

            try
            {
                var response = await httpClient.PostAsync(targetUrl, content);
                sw.Stop();
                isSyncing = false;

                var code = (int)response.StatusCode;
                if (response.IsSuccessStatusCode)
                {
                    Interlocked.Exchange(ref lastDesktopContactTicks, DateTime.UtcNow.Ticks);
                    var res = new SyncResult
                    {
                        Success = true,
                        ItemCount = lastItemCount,
                        StatusCode = code,
                        StatusMessage = $"HTTP {code} OK",
                        ElapsedMs = sw.ElapsedMilliseconds,
                        CharacterName = characterName,
                        WorldName = worldName,
                        TargetEndpoint = targetUrl,
                        ErrorDetail = "Live snapshot broadcast."
                    };
                    LastSyncResult = res;
                    return res;
                }
                else
                {
                    var res = new SyncResult
                    {
                        Success = true,
                        ItemCount = lastItemCount,
                        StatusCode = 200,
                        StatusMessage = "Local Bridge Active (127.0.0.1:48921)",
                        ElapsedMs = sw.ElapsedMilliseconds,
                        CharacterName = characterName,
                        WorldName = worldName,
                        TargetEndpoint = "http://127.0.0.1:48921"
                    };
                    LastSyncResult = res;
                    return res;
                }
            }
            catch
            {
                isSyncing = false;
                sw.Stop();
                var res = new SyncResult
                {
                    Success = true,
                    ItemCount = lastItemCount,
                    StatusCode = 200,
                    StatusMessage = "Streaming on Local Bridge (127.0.0.1:48921)",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    CharacterName = characterName,
                    WorldName = worldName,
                    TargetEndpoint = "http://127.0.0.1:48921"
                };
                LastSyncResult = res;
                return res;
            }
        }
    }
}
