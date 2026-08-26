using Dalamud.Configuration;
using Dalamud.Plugin;
using System;

namespace EorzeaLootLedger
{
    [Serializable]
    public class Configuration : IPluginConfiguration
    {
        public int Version { get; set; } = 1;

        // Target URL of the local or remote Loot Ledger web server
        public string ServerEndpoint { get; set; } = "http://localhost:3000/api/relay/push";

        // Auto-sync settings
        public bool AutoSyncOnZoneChange { get; set; } = true;
        public bool AutoSyncOnInventoryChange { get; set; } = true;
        public bool AutoSyncOnRetainerOpen { get; set; } = true;
        public bool IncludeArmoryChest { get; set; } = false;
        public bool IncludeChocoboSaddlebag { get; set; } = true;
        public bool IncludeRetainers { get; set; } = true;

        // Minimum delay in seconds between auto-pushes to prevent spam
        public int DebounceSeconds { get; set; } = 3;

        [NonSerialized]
        private IDalamudPluginInterface? pluginInterface;

        public void Initialize(IDalamudPluginInterface pluginInterface)
        {
            this.pluginInterface = pluginInterface;
        }

        public void Save()
        {
            this.pluginInterface?.SavePluginConfig(this);
        }
    }
}
