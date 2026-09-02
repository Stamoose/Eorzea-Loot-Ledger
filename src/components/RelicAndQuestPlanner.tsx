import React, { useState, useMemo, useEffect } from 'react';
import {
  Award,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Plus,
  ArrowRight,
  ExternalLink,
  Coins,
  Shield,
  Layers,
  BookOpen,
  Zap,
  Trash2,
  Eye,
  Check,
  RotateCcw,
  Archive,
  Search,
  Filter,
  PackageCheck,
  Compass,
  MapPin,
  HelpCircle,
  Info,
} from 'lucide-react';
import { InventorySlot, FFXIVItem, StorageLocation } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ALL_REPLIC_PROJECTS, PlannerProject, ProjectRequirement } from '../data/relicProjectsData';
import { getItemLocations, getLocationBadgeStyle, STORAGE_LOCATION_NAMES } from '../utils/locationHelper';
import {
  loadTrackedProjectIds,
  saveTrackedProjectIds,
  loadCompletedProjectIds,
  saveCompletedProjectIds,
  checkItemSafeToDiscard,
} from '../utils/relicProgressManager';

interface RelicAndQuestPlannerProps {
  inventory: InventorySlot[];
  onSelectItem: (item: FFXIVItem) => void;
  isDarkMode: boolean;
}

type TabMode = 'active' | 'auto_discovered' | 'completed' | 'catalog';

export const RelicAndQuestPlanner: React.FC<RelicAndQuestPlannerProps> = ({
  inventory,
  onSelectItem,
  isDarkMode,
}) => {
  const [tabMode, setTabMode] = useState<TabMode>('active');
  const [selectedExpansion, setSelectedExpansion] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Tracked and Completed Projects IDs
  const [trackedIds, setTrackedIds] = useState<string[]>(() => loadTrackedProjectIds());
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadCompletedProjectIds());

  // Save changes to localStorage
  const handleToggleTrack = (projectId: string) => {
    setTrackedIds((prev) => {
      const next = prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId];
      saveTrackedProjectIds(next);
      return next;
    });
  };

  const handleToggleComplete = (projectId: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId];
      saveCompletedProjectIds(next);
      return next;
    });
  };

  // Calculate quantities in inventory for every item
  const inventoryCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    inventory.forEach((slot) => {
      counts[slot.itemId] = (counts[slot.itemId] || 0) + slot.quantity;
    });
    return counts;
  }, [inventory]);

  // Determine auto-discovered projects: Projects where user possesses >0 of any required item in bags/retainers/saddlebag
  const autoDiscoveredProjects = useMemo(() => {
    return ALL_REPLIC_PROJECTS.filter((project) => {
      // Must have at least 1 item in inventory
      const hasAnyItem = project.requirements.some((req) => (inventoryCounts[req.itemId] || 0) > 0);
      return hasAnyItem && !completedIds.includes(project.id);
    });
  }, [inventoryCounts, completedIds]);

  // Detect leftover / safe-to-discard items for completed projects
  const leftoverDiscardableItems = useMemo(() => {
    const leftovers: { project: PlannerProject; req: ProjectRequirement; currentCount: number }[] = [];
    
    completedIds.forEach((completedId) => {
      const proj = ALL_REPLIC_PROJECTS.find((p) => p.id === completedId);
      if (!proj) return;
      proj.requirements.forEach((req) => {
        const count = inventoryCounts[req.itemId] || 0;
        if (count > 0) {
          leftovers.push({ project: proj, req, currentCount: count });
        }
      });
    });

    return leftovers;
  }, [completedIds, inventoryCounts]);

  // Filter projects depending on active tab, expansion, and search query
  const displayedProjects = useMemo(() => {
    let list: PlannerProject[] = [];

    if (tabMode === 'active') {
      list = ALL_REPLIC_PROJECTS.filter(
        (p) => (trackedIds.includes(p.id) || autoDiscoveredProjects.some((ad) => ad.id === p.id)) && !completedIds.includes(p.id)
      );
    } else if (tabMode === 'auto_discovered') {
      list = autoDiscoveredProjects;
    } else if (tabMode === 'completed') {
      list = ALL_REPLIC_PROJECTS.filter((p) => completedIds.includes(p.id));
    } else {
      // Catalog (All)
      list = ALL_REPLIC_PROJECTS;
    }

    // Apply expansion filter
    if (selectedExpansion !== 'All') {
      list = list.filter((p) => p.expansion === selectedExpansion);
    }

    // Apply text search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.npc.toLowerCase().includes(q) ||
          p.rewardName.toLowerCase().includes(q) ||
          p.requirements.some((r) => r.name.toLowerCase().includes(q))
      );
    }

    return list;
  }, [tabMode, trackedIds, autoDiscoveredProjects, completedIds, selectedExpansion, searchQuery]);

  const expansions = ['All', 'Dawntrail', 'Endwalker', 'Shadowbringers', 'Stormblood', 'Heavensward', 'A Realm Reborn'];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div
        className={`p-6 rounded-2xl border relative overflow-hidden shadow-md transition-all ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#0C111F] via-[#1A0E2E] to-[#250F3E] border-purple-900/50 backdrop-blur-xl shadow-[0_4px_30px_rgba(168,85,247,0.2)]'
            : 'bg-gradient-to-r from-purple-50 via-indigo-50 to-white border-purple-200'
        }`}
      >
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold border tracking-wide ${
                isDarkMode
                  ? 'bg-purple-950/80 text-purple-300 border-purple-500/40 shadow-[0_0_10px_rgba(168,85,247,0.2)]'
                  : 'bg-purple-100 text-purple-800 border-purple-300'
              }`}>
                Quest & Relic Matrix
              </span>
              <span className={`text-xs ${isDarkMode ? 'text-purple-300/80 font-medium' : 'text-slate-500'}`}>
                • Auto-Detects Items Across All Bags & Retainers
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">
              Relic Weapon & Quest Material Planner
            </h2>
            <p className={`text-xs max-w-2xl ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              Scans your inventory, saddlebag, and retainers in real-time. Automatically discovers turn-in materials you own, breaks down exact bag locations, and warns you when completed relics leave safe-to-discard leftover items.
            </p>
          </div>

          {/* Quick Stats Summary Pills */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div
              className={`px-3.5 py-2 rounded-xl border flex items-center gap-3 text-xs ${
                isDarkMode ? 'bg-[#0A0E1A]/90 border-purple-900/60 shadow-sm' : 'bg-white border-purple-200'
              }`}
            >
              <div>
                <span className={`block text-[10px] uppercase font-bold ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>Active Goals</span>
                <strong className={`text-sm font-mono ${isDarkMode ? 'text-purple-200' : 'text-purple-800'}`}>
                  {trackedIds.length + autoDiscoveredProjects.length} Projects
                </strong>
              </div>
            </div>

            <div
              className={`px-3.5 py-2 rounded-xl border flex items-center gap-3 text-xs ${
                isDarkMode ? 'bg-[#0A0E1A]/90 border-emerald-900/60 shadow-sm' : 'bg-white border-slate-200'
              }`}
            >
              <div>
                <span className={`block text-[10px] uppercase font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>Completed Archive</span>
                <strong className={`text-sm font-mono ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  {completedIds.length} Finished
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Primary View Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-purple-950/60">
          <button
            onClick={() => setTabMode('active')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              tabMode === 'active'
                ? isDarkMode
                  ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                  : 'bg-purple-700 text-white shadow'
                : isDarkMode
                ? 'bg-[#07090E] text-slate-400 hover:text-slate-200 hover:bg-[#121927] border border-purple-950/60'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Active & In-Progress</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 font-mono">
              {trackedIds.length + autoDiscoveredProjects.length}
            </span>
          </button>

          <button
            onClick={() => setTabMode('auto_discovered')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              tabMode === 'auto_discovered'
                ? isDarkMode
                  ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                  : 'bg-purple-700 text-white shadow'
                : isDarkMode
                ? 'bg-[#07090E] text-purple-300 hover:text-purple-100 hover:bg-[#121927] border border-purple-950/60'
                : 'bg-white text-purple-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
            <span>⚡ Auto-Detected in Bags</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-purple-950/80 text-purple-200 font-mono border border-purple-500/40">
              {autoDiscoveredProjects.length}
            </span>
          </button>

          <button
            onClick={() => setTabMode('completed')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              tabMode === 'completed'
                ? isDarkMode
                  ? 'bg-emerald-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                  : 'bg-emerald-700 text-white shadow'
                : isDarkMode
                ? 'bg-[#07090E] text-slate-400 hover:text-slate-200 hover:bg-[#121927] border border-purple-950/60'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>✓ Completed Archive</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 font-mono">
              {completedIds.length}
            </span>
          </button>

          <button
            onClick={() => setTabMode('catalog')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              tabMode === 'catalog'
                ? isDarkMode
                  ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                  : 'bg-purple-700 text-white shadow'
                : isDarkMode
                ? 'bg-[#07090E] text-slate-400 hover:text-slate-200 hover:bg-[#121927] border border-purple-950/60'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>All Projects Directory</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 font-mono">
              {ALL_REPLIC_PROJECTS.length}
            </span>
          </button>
        </div>

        {/* Search & Expansion Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {expansions.map((exp) => (
              <button
                key={exp}
                onClick={() => setSelectedExpansion(exp)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all ${
                  selectedExpansion === exp
                    ? isDarkMode
                      ? 'bg-purple-500/25 text-purple-200 border border-purple-400/50 shadow-[0_0_10px_rgba(168,85,247,0.3)] font-bold'
                      : 'bg-purple-600 text-white shadow'
                    : isDarkMode
                    ? 'bg-[#07090E] text-slate-400 hover:bg-[#121927] hover:text-purple-200 border border-purple-950/60'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {exp}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search relic, mount, NPC, or item..."
              className={`w-full pl-8 pr-7 py-1.5 text-xs rounded-xl border outline-none transition-all ${
                isDarkMode
                  ? 'bg-[#07090E] border-purple-950/80 text-slate-100 placeholder-slate-500 focus:border-purple-400 focus:ring-1 focus:ring-purple-400'
                  : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:ring-1 focus:ring-purple-400'
              }`}
            />
            <Search className="w-3.5 h-3.5 text-purple-400 absolute left-2.5 top-2" />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1.5 text-xs text-slate-400 hover:text-slate-200"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Obsolete / Safe-to-Discard Warning Banner for Leftover Items */}
      {leftoverDiscardableItems.length > 0 && (
        <div
          className={`p-4 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-fade-in ${
            isDarkMode
              ? 'bg-gradient-to-r from-emerald-950/40 via-[#0B101B] to-emerald-950/20 border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
              <PackageCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Leftover Inventory Cleanup (Safe to Discard)
                </h3>
                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-500/40">
                  {leftoverDiscardableItems.length} Item Type{leftoverDiscardableItems.length > 1 ? 's' : ''} Detected
                </span>
              </div>
              <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                You have completed milestones in your ledger that still have unused materials sitting in your bags. These provide no further progress and are safe to vendor, discard, or desynth:
              </p>

              {/* List of discardable items */}
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {leftoverDiscardableItems.map(({ project, req, currentCount }) => {
                  const dbItem = FFXIV_DATABASE.find((i) => i.id === req.itemId);
                  const locations = getItemLocations(inventory, req.itemId);

                  return (
                    <div
                      key={req.itemId}
                      onClick={() => dbItem && onSelectItem(dbItem)}
                      className={`px-3 py-1.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-all hover:scale-105 ${
                        isDarkMode
                          ? 'bg-[#07090E] border-emerald-500/40 hover:border-emerald-400 text-emerald-300'
                          : 'bg-white border-emerald-300 text-emerald-800'
                      }`}
                      title={`Completed in «${project.title}». Click to inspect.`}
                    >
                      <FFXIVItemIcon
                        icon={req.icon}
                        name={req.name}
                        itemId={req.itemId}
                        category={dbItem?.category}
                        sizeClassName="w-6 h-6"
                      />
                      <span className="text-xs font-semibold">{req.name}</span>
                      <span className="font-mono text-xs font-bold text-amber-300">({currentCount}x)</span>
                      <span className="text-[10px] opacity-75 font-sans">
                        • Stored in {locations.map((l) => l.label).join(', ')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Projects Grid */}
      {displayedProjects.length === 0 ? (
        <div
          className={`p-12 text-center rounded-2xl border space-y-3 ${
            isDarkMode ? 'bg-[#0B101B]/60 border-cyan-950/60 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
          }`}
        >
          <Info className="w-8 h-8 mx-auto text-slate-500 opacity-60" />
          <h3 className="font-bold text-sm text-slate-200">No Projects Found</h3>
          <p className="text-xs max-w-md mx-auto">
            {tabMode === 'auto_discovered'
              ? 'No turn-in materials or totems currently detected in your bags. Items will automatically appear here when looted in-game!'
              : tabMode === 'completed'
              ? 'No completed relics or mounts in your archive yet. Mark finished milestones on any project card to archive them.'
              : 'Try changing your search keywords or expansion filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {displayedProjects.map((project) => {
            const isCompleted = completedIds.includes(project.id);
            const isTracked = trackedIds.includes(project.id);
            const isAutoDiscovered = autoDiscoveredProjects.some((ad) => ad.id === project.id);

            // Calculate overall project completion
            let totalNeeded = 0;
            let totalOwned = 0;
            let isFullyReady = true;

            project.requirements.forEach((req) => {
              totalNeeded += req.needed;
              const current = inventoryCounts[req.itemId] || 0;
              totalOwned += Math.min(req.needed, current);
              if (current < req.needed) isFullyReady = false;
            });

            const overallPercent = Math.min(100, Math.round((totalOwned / totalNeeded) * 100));

            return (
              <div
                key={project.id}
                className={`p-5 rounded-2xl border flex flex-col justify-between space-y-4 transition-all duration-300 shadow-md ${
                  isCompleted
                    ? isDarkMode
                      ? 'bg-[#0B101B]/60 border-slate-800/80 opacity-80 hover:opacity-100'
                      : 'bg-slate-50 border-slate-300'
                    : isFullyReady
                    ? isDarkMode
                      ? 'bg-[#0B101B]/90 border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.2)] ring-1 ring-emerald-500/30'
                      : 'bg-emerald-50/60 border-emerald-300'
                    : isDarkMode
                    ? 'bg-[#0A0E1A]/90 border-purple-950/70 hover:border-purple-500/50 hover:shadow-[0_0_20px_rgba(168,85,247,0.18)] backdrop-blur-md'
                    : 'bg-white border-slate-200'
                }`}
              >
                {/* Project Header */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        isDarkMode
                          ? 'bg-purple-950/70 text-purple-300 border-purple-500/40'
                          : 'bg-purple-100 text-purple-800 border-purple-300'
                      }`}>
                        {project.category}
                      </span>
                      <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        {project.expansion} {project.patchVersion ? `(${project.patchVersion})` : ''}
                      </span>

                      {isAutoDiscovered && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-950/80 text-purple-300 border border-purple-500/40 shadow-xs">
                          <Zap className="w-2.5 h-2.5 text-amber-300 animate-pulse" />
                          Auto-Detected in Bags
                        </span>
                      )}
                    </div>

                    {/* Status Badge */}
                    <div className="flex items-center gap-1.5">
                      {isCompleted ? (
                        <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/50 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Claimed / Completed
                        </span>
                      ) : isFullyReady ? (
                        <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.3)] animate-pulse">
                          ✓ Ready for Turn-In!
                        </span>
                      ) : (
                        <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
                          {overallPercent}% Progress
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="font-bold text-sm text-slate-100 flex items-center justify-between gap-2">
                    <span>{project.title}</span>
                  </h3>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    {project.description}
                  </p>

                  <div className={`text-[11px] flex items-center gap-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    <MapPin className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
                    <span>
                      Turn in to <strong className={isDarkMode ? 'text-purple-300' : 'text-slate-800'}>{project.npc}</strong> at {project.location}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Total Materials Collected:</span>
                    <span className={`font-mono font-bold ${
                      isCompleted
                        ? 'text-emerald-400'
                        : isFullyReady
                        ? 'text-emerald-400'
                        : isDarkMode
                        ? 'text-purple-300'
                        : 'text-purple-700'
                    }`}>
                      {totalOwned} / {totalNeeded} ({overallPercent}%)
                    </span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-[#07090E] border border-purple-950/60' : 'bg-slate-100'}`}>
                    <div
                      className={`h-full transition-all duration-300 ${
                        isCompleted
                          ? 'bg-slate-600'
                          : isFullyReady
                          ? 'bg-gradient-to-r from-emerald-400 to-teal-300 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                          : 'bg-gradient-to-r from-purple-500 via-fuchsia-400 to-pink-400 shadow-[0_0_10px_rgba(168,85,247,0.4)]'
                      }`}
                      style={{ width: `${overallPercent}%` }}
                    />
                  </div>
                </div>

                {/* Requirements Breakdown & Multi-Location Storage Breakdown */}
                <div className={`space-y-2 pt-2 border-t ${isDarkMode ? 'border-purple-950/60' : 'border-slate-200'}`}>
                  <div className="flex items-center justify-between">
                    <h4 className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-purple-300/80' : 'text-slate-500'}`}>
                      Required Materials & Bag Locations
                    </h4>
                  </div>

                  <div className="space-y-2.5">
                    {project.requirements.map((req) => {
                      const currentInBags = inventoryCounts[req.itemId] || 0;
                      const dbItem = FFXIV_DATABASE.find((i) => i.id === req.itemId);
                      const locations = getItemLocations(inventory, req.itemId);

                      return (
                        <div
                          key={req.itemId}
                          className={`p-3 rounded-xl border flex flex-col space-y-2 transition-colors ${
                            isDarkMode ? 'bg-[#07090E] border-purple-950/80 hover:border-purple-500/40' : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div
                              onClick={() => dbItem && onSelectItem(dbItem)}
                              className="flex items-center gap-3 cursor-pointer min-w-0 flex-1 group"
                            >
                              <FFXIVItemIcon
                                icon={req.icon}
                                name={req.name}
                                itemId={req.itemId}
                                category={dbItem?.category}
                                sizeClassName="w-9 h-9"
                              />
                              <div className="min-w-0 flex-1">
                                <div className={`font-semibold text-xs truncate transition-colors ${
                                  isDarkMode ? 'text-slate-100 group-hover:text-purple-300' : 'hover:text-purple-700'
                                }`}>
                                  {req.name}
                                </div>
                                <p className={`text-[11px] truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                  {req.purpose}
                                </p>
                              </div>
                            </div>

                            <div className="text-right flex-shrink-0">
                              <div className="font-mono font-bold text-xs">
                                <span className={currentInBags >= req.needed ? 'text-emerald-400' : isDarkMode ? 'text-purple-300' : 'text-purple-700'}>
                                  {currentInBags}
                                </span>{' '}
                                / {req.needed}
                              </div>
                              <div className="text-[10px] opacity-75 font-medium mt-0.5">
                                {currentInBags >= req.needed ? (
                                  <span className="text-emerald-400 font-bold">✓ Complete</span>
                                ) : (
                                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                                    {req.needed - currentInBags} remaining
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Multi-Location Inventory Breakdown Chips */}
                          <div className="pt-1.5 border-t border-purple-950/40 flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] text-slate-400 font-medium">Stored in:</span>
                            {locations.length === 0 ? (
                              <span className="text-[10px] italic text-slate-500">0 in bags (None currently stored)</span>
                            ) : (
                              locations.map((loc, idx) => (
                                <span
                                  key={idx}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border ${getLocationBadgeStyle(
                                    loc.location,
                                    loc.isRetainer || false,
                                    isDarkMode
                                  )}`}
                                >
                                  <span>{loc.label}:</span>
                                  <strong className="font-mono font-bold">{loc.quantity}x</strong>
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Card Footer Actions: Toggle Completion & Toggle Pin */}
                <div className="pt-3 border-t border-cyan-950/60 flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleToggleComplete(project.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      isCompleted
                        ? isDarkMode
                          ? 'bg-[#121927] text-slate-400 hover:text-slate-200 border border-slate-700'
                          : 'bg-slate-200 text-slate-700'
                        : isFullyReady
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                        : isDarkMode
                        ? 'bg-purple-950/60 hover:bg-purple-900/80 text-purple-300 border border-purple-500/40'
                        : 'bg-purple-100 hover:bg-purple-200 text-purple-800'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" /> Re-open Goal
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed & Claimed
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleToggleTrack(project.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                      isTracked
                        ? isDarkMode
                          ? 'text-cyan-300 bg-cyan-950/60 border border-cyan-500/40 hover:bg-rose-950/50 hover:text-rose-300 hover:border-rose-500/40'
                          : 'text-sky-800 bg-sky-100 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200'
                        : isDarkMode
                        ? 'text-slate-400 hover:text-slate-200 hover:bg-[#121927] border border-cyan-950/60'
                        : 'text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                    title={isTracked ? 'Click to unpin from active goals' : 'Click to pin to active goals'}
                  >
                    {isTracked ? '✕ Unpin from Active' : '+ Pin to Active'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
