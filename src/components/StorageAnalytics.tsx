import React from 'react';
import {
  PieChart,
  Coins,
  Shield,
  Award,
  Layers,
  Sparkles,
  Download,
  Upload,
  RefreshCw,
  HardDrive,
  CheckCircle2,
} from 'lucide-react';
import { InventorySlot, StorageLocation } from '../types/ffxiv';

interface StorageAnalyticsProps {
  inventory: InventorySlot[];
  onImportBackup: (backup: InventorySlot[]) => void;
  isDarkMode: boolean;
}

const BAG_CAPACITIES: { id: StorageLocation; label: string; maxSlots: number }[] = [
  { id: 'inventory_1', label: 'Bag 1', maxSlots: 35 },
  { id: 'inventory_2', label: 'Bag 2', maxSlots: 35 },
  { id: 'inventory_3', label: 'Bag 3', maxSlots: 35 },
  { id: 'inventory_4', label: 'Bag 4', maxSlots: 35 },
  { id: 'saddlebag', label: 'Chocobo Saddlebag', maxSlots: 70 },
  { id: 'retainer_1', label: 'Retainer 1', maxSlots: 175 },
  { id: 'retainer_2', label: 'Retainer 2', maxSlots: 175 },
];

export const StorageAnalytics: React.FC<StorageAnalyticsProps> = ({
  inventory,
  onImportBackup,
  isDarkMode,
}) => {
  const [importStatus, setImportStatus] = React.useState<string | null>(null);

  // Aggregate Metrics
  const totalItemsCount = inventory.reduce((acc, curr) => acc + (curr?.quantity || 0), 0);
  const totalGilValue = inventory.reduce((acc, curr) => {
    if (curr?.item?.utility?.marketBoard?.isTradable) {
      return acc + (curr.item.utility.marketBoard.marketEstimateGil || 15000) * (curr.quantity || 1);
    }
    return acc;
  }, 0);

  const totalGcSeals = inventory.reduce((acc, curr) => {
    if (curr?.item?.utility?.grandCompany?.sealValue) {
      return acc + curr.item.utility.grandCompany.sealValue * (curr.quantity || 1);
    }
    return acc;
  }, 0);

  const goalsList = inventory.filter((s) => (s?.targetGoalQuantity || 0) > 0);
  const completedGoals = goalsList.filter((s) => (s?.quantity || 0) >= (s?.targetGoalQuantity || 0));

  // Category distribution
  const categoryStats: Record<string, { count: number; items: number }> = {};
  inventory.forEach((s) => {
    if (!s || !s.item) return;
    const cat = s.item.category || 'Other';
    if (!categoryStats[cat]) {
      categoryStats[cat] = { count: 0, items: 0 };
    }
    categoryStats[cat].count += s.quantity || 1;
    categoryStats[cat].items += 1;
  });

  // Export JSON backup
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(inventory, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `ffxiv-inventory-backup-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import JSON backup
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          onImportBackup(parsed);
          setImportStatus(`Successfully restored ${parsed.length} slots from backup.`);
          setTimeout(() => setImportStatus(null), 4000);
        }
      } catch (err) {
        setImportStatus('Failed to parse backup JSON file.');
        setTimeout(() => setImportStatus(null), 4000);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {importStatus && (
        <div className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-semibold ${
          isDarkMode ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{importStatus}</span>
        </div>
      )}

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Estimated Market Gil */}
        <div
          className={`p-5 rounded-2xl border transition-all duration-300 ${
            isDarkMode ? 'bg-[#0B101B]/85 border-cyan-950/70 hover:border-amber-500/40 hover:shadow-[0_0_20px_rgba(245,158,11,0.15)] shadow-md backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Total Market Value</span>
            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-amber-950/50 text-amber-300 border border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-amber-500/10 text-amber-600'}`}>
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-bold font-mono ${isDarkMode ? 'text-amber-300' : 'text-amber-600'}`}>
              ~{totalGilValue.toLocaleString()}{' '}
              <span className={`text-xs font-sans font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>Gil</span>
            </h3>
            <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>Across all tradable materials & tokens</p>
          </div>
        </div>

        {/* Metric 2: Grand Company Seals */}
        <div
          className={`p-5 rounded-2xl border transition-all duration-300 ${
            isDarkMode ? 'bg-[#0B101B]/85 border-cyan-950/70 hover:border-emerald-500/40 hover:shadow-[0_0_20px_rgba(16,185,129,0.15)] shadow-md backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Claimable GC Seals</span>
            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 'bg-emerald-500/15 text-emerald-400'}`}>
              <Shield className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold font-mono text-emerald-400">
              {totalGcSeals.toLocaleString()}{' '}
              <span className={`text-xs font-sans font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>Seals</span>
            </h3>
            <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>From Expert Delivery dungeon gear</p>
          </div>
        </div>

        {/* Metric 3: Active Goals */}
        <div
          className={`p-5 rounded-2xl border transition-all duration-300 ${
            isDarkMode ? 'bg-[#0B101B]/85 border-cyan-950/70 hover:border-purple-500/40 hover:shadow-[0_0_20px_rgba(168,85,247,0.15)] shadow-md backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Goal Completion</span>
            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-purple-950/50 text-purple-300 border border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.2)]' : 'bg-purple-500/15 text-purple-300'}`}>
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold font-mono text-purple-300">
              {completedGoals.length} / {goalsList.length}{' '}
              <span className={`text-xs font-sans font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>Ready</span>
            </h3>
            <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
              {goalsList.length > 0
                ? `${Math.round((completedGoals.length / goalsList.length) * 100)}% active targets achieved`
                : 'No target goals set'}
            </p>
          </div>
        </div>

        {/* Metric 4: Total Tracked Slots */}
        <div
          className={`p-5 rounded-2xl border transition-all duration-300 ${
            isDarkMode ? 'bg-[#0B101B]/85 border-cyan-950/70 hover:border-cyan-500/40 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)] shadow-md backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Total Tracked Items</span>
            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-cyan-950/50 text-cyan-300 border border-cyan-500/30 shadow-[0_0_10px_rgba(6,182,212,0.2)]' : 'bg-sky-500/10 text-sky-600'}`}>
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-bold font-mono ${isDarkMode ? 'text-cyan-300' : 'text-slate-900'}`}>
              {totalItemsCount.toLocaleString()}{' '}
              <span className={`text-xs font-sans font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>Units</span>
            </h3>
            <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>In {inventory.length} unique inventory slots</p>
          </div>
        </div>
      </div>

      {/* Bag Capacity & Category Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Bag Occupancy Matrix */}
        <div
          className={`p-6 rounded-2xl border space-y-4 shadow-md ${
            isDarkMode ? 'bg-[#0B101B]/85 border-cyan-950/70 backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HardDrive className={`w-4 h-4 ${isDarkMode ? 'text-cyan-400' : 'text-amber-600'}`} />
              <h4 className="font-bold text-sm text-slate-100">Bag Occupancy & Capacity</h4>
            </div>
            <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>140 Main Bag Slots</span>
          </div>

          <div className="space-y-3.5">
            {BAG_CAPACITIES.map((bag) => {
              const currentSlots = inventory.filter((s) => s.location === bag.id).length;
              const percent = Math.min(100, Math.round((currentSlots / bag.maxSlots) * 100));

              return (
                <div key={bag.id} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className={`font-medium ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{bag.label}</span>
                    <span className={`font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
                      <strong className={isDarkMode ? 'text-cyan-300' : 'text-slate-700'}>{currentSlots}</strong> / {bag.maxSlots} slots ({percent}%)
                    </span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-[#07090E] border border-cyan-950/60' : 'bg-slate-100'}`}>
                    <div
                      className={`h-full transition-all duration-300 ${
                        percent >= 90
                          ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]'
                          : percent >= 60
                          ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.4)]'
                          : 'bg-gradient-to-r from-cyan-500 to-indigo-400 shadow-[0_0_10px_rgba(6,182,212,0.4)]'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category Breakdown & Backup Controls */}
        <div
          className={`p-6 rounded-2xl border space-y-4 flex flex-col justify-between shadow-md ${
            isDarkMode ? 'bg-[#0B101B]/85 border-cyan-950/70 backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PieChart className={`w-4 h-4 ${isDarkMode ? 'text-purple-400' : 'text-amber-600'}`} />
                <h4 className="font-bold text-sm text-slate-100">Item Category Breakdown</h4>
              </div>
              <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>{Object.keys(categoryStats).length} Types</span>
            </div>

            <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1">
              {Object.entries(categoryStats).map(([cat, stat]) => (
                <div
                  key={cat}
                  className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition-colors ${
                    isDarkMode ? 'bg-[#07090E] border-cyan-950/80 hover:border-cyan-500/40' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>{cat}</span>
                  <div className="text-right">
                    <span className={`font-mono font-bold ${isDarkMode ? 'text-cyan-300' : 'text-amber-700'}`}>{stat.count} pcs</span>
                    <span className={`text-[11px] ml-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>({stat.items} slots)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Backup & Export Actions */}
          <div className={`pt-4 border-t space-y-2.5 ${isDarkMode ? 'border-cyan-950/60' : 'border-slate-200'}`}>
            <h5 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
              Inventory Backup & Sync
            </h5>
            <div className="flex items-center gap-3">
              <button
                onClick={handleExportJSON}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all ${
                  isDarkMode
                    ? 'border-cyan-500/40 bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                    : 'border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700'
                }`}
              >
                <Download className="w-4 h-4" />
                <span>Export JSON Backup</span>
              </button>

              <label className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                isDarkMode
                  ? 'border-cyan-950/80 bg-[#07090E] hover:bg-[#121927] hover:border-cyan-500/40 text-slate-200'
                  : 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}>
                <Upload className="w-4 h-4" />
                <span>Restore Backup</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
