using System;

namespace EorzeaLootLedger
{
    public class PluginUI : IDisposable
    {
        public bool Visible { get; set; } = false;

        public PluginUI(Plugin plugin)
        {
        }

        public void Dispose()
        {
        }

        public void Draw()
        {
            // Headless automatic sync plugin - no in-game windows or slash commands required.
        }
    }
}
