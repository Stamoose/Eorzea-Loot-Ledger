import React from 'react';
import {
  Sparkles,
  RefreshCw,
  Bot,
  Layers,
  Award,
  BookOpen,
  PieChart,
  UserCheck,
  Radio,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { LodestoneCharacter, InventorySlot } from '../types/ffxiv';
import { RelayConnectionStatus } from '../types/relay';
import { AppReleaseInfo, CURRENT_APP_VERSION } from '../services/updateService';

interface HeaderProps {
  character: LodestoneCharacter;
  inventory: InventorySlot[];
  activeTab: 'inventory' | 'gear' | 'relic_planner' | 'encyclopedia' | 'analytics';
  setActiveTab: (tab: 'inventory' | 'gear' | 'relic_planner' | 'encyclopedia' | 'analytics') => void;
  isDarkMode?: boolean;
  toggleDarkMode?: () => void;
  onOpenSyncModal: () => void;
  onOpenAiAdvisor: () => void;
  onOpenLiveRelay: () => void;
  relayStatus: RelayConnectionStatus;
  isJsonAttached?: boolean;
  isGameRunning?: boolean;
  attachedFileName?: string;
  lastSyncedAt?: number | string;
  releaseInfo?: AppReleaseInfo | null;
  onOpenUpdateModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  character,
  inventory,
  activeTab,
  setActiveTab,
  onOpenSyncModal,
  onOpenAiAdvisor,
  onOpenLiveRelay,
  relayStatus,
  isJsonAttached = false,
  isGameRunning = false,
  attachedFileName,
  lastSyncedAt,
  releaseInfo,
  onOpenUpdateModal,
}) => {
  const isDarkMode = true;
  const totalItemsCount = inventory.reduce((acc, curr) => acc + curr.quantity, 0);
  const totalGoalsActive = inventory.filter((item) => (item.targetGoalQuantity || 0) > 0).length;

  const isGreenActive = isJsonAttached && isGameRunning;
  const isAwaitingGame = isJsonAttached && !isGameRunning;

  return (
    <header
      id="app-header"
      className="border-b sticky top-0 z-30 transition-all duration-200 bg-[#07090E]/90 border-cyan-950/60 text-slate-100 backdrop-blur-xl shadow-[0_4px_30px_rgba(0,0,0,0.6)]"
    >
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* App Branding */}
          <div className="flex items-center gap-3">
            <div
              id="brand-logo"
              className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#C9A227] via-[#06B6D4] to-[#E5C358] p-[1.5px] shadow-[0_0_15px_rgba(6,182,212,0.25)] flex items-center justify-center flex-shrink-0"
            >
              <div className="w-full h-full bg-[#07090E] rounded-[9px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-base sm:text-lg tracking-tight bg-gradient-to-r from-cyan-300 via-slate-100 to-amber-300 bg-clip-text text-transparent">
                  Eorzea Loot Ledger
                </h1>
                <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${
                  isDarkMode
                    ? 'bg-cyan-950/60 text-cyan-300 border-cyan-500/40 shadow-[0_0_8px_rgba(34,211,238,0.2)]'
                    : 'bg-amber-50 text-amber-800 border-amber-300'
                }`}>
                  Dawntrail 7.1
                </span>
                
                {/* Version badge button */}
                <button
                  id="header-version-badge-btn"
                  onClick={onOpenUpdateModal}
                  className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono border transition-all cursor-pointer ${
                    releaseInfo?.hasUpdate
                      ? 'bg-amber-950/90 text-amber-200 border-amber-400/90 shadow-[0_0_14px_rgba(251,191,36,0.5)] ring-1 ring-amber-400/60 hover:bg-amber-900/90 hover:scale-105'
                      : 'bg-slate-900/90 text-slate-300 hover:text-cyan-300 border-slate-700/80 hover:border-cyan-500/50'
                  }`}
                  title={releaseInfo?.hasUpdate ? `Update v${releaseInfo.version} is available! Click to view patch notes & download.` : `Installed version v${CURRENT_APP_VERSION}. Click to check for updates.`}
                >
                  {releaseInfo?.hasUpdate ? (
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400 shadow-[0_0_6px_#fbbf24]"></span>
                    </span>
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  )}
                  <span className="font-semibold">v{CURRENT_APP_VERSION}</span>
                  {releaseInfo?.hasUpdate && (
                    <span className="px-1.5 py-0.2 rounded-md font-extrabold text-[9px] bg-amber-500/30 border border-amber-400 text-amber-300 uppercase tracking-wider animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.6)]">
                      NEW
                    </span>
                  )}
                </button>
              </div>
              <p className={`text-[11px] tracking-wide ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                FFXIV Loot, Utility & Lodestone Inventory Tracker
              </p>
            </div>
          </div>

          {/* Center / Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live In-Game Relay (Dalamud) Status Action Button */}
            <button
              id="live-relay-trigger-btn"
              onClick={onOpenLiveRelay}
              className={`group flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer shadow-sm ${
                relayStatus === 'in_game_active' || relayStatus === 'simulated'
                  ? 'bg-emerald-950/70 hover:bg-emerald-900/80 border-emerald-500/60 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.3)] ring-1 ring-emerald-500/40'
                  : 'bg-amber-950/40 hover:bg-amber-900/60 border-amber-500/50 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.2)] ring-1 ring-amber-500/30'
              }`}
              title={
                relayStatus === 'in_game_active' || relayStatus === 'simulated'
                  ? 'Dalamud Live Relay: Connected & actively syncing'
                  : 'Dalamud Live Relay: Waiting for FFXIV in-game connection'
              }
            >
              <span
                className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  relayStatus === 'in_game_active' || relayStatus === 'simulated'
                    ? 'bg-emerald-400 animate-pulse ring-2 ring-emerald-400/40'
                    : 'bg-amber-400 animate-pulse ring-2 ring-amber-400/40'
                }`}
              />
              <Radio
                className={`w-3.5 h-3.5 flex-shrink-0 ${
                  relayStatus === 'in_game_active' || relayStatus === 'simulated'
                    ? 'animate-pulse text-emerald-400'
                    : 'text-amber-400'
                }`}
              />
              <div className="flex flex-col text-left leading-tight hidden sm:flex">
                <span className="font-bold text-[11px] text-slate-100">
                  Dalamud Live Relay
                </span>
                <span
                  className={`text-[9px] font-mono ${
                    relayStatus === 'in_game_active' || relayStatus === 'simulated'
                      ? 'text-emerald-300'
                      : 'text-amber-300/90'
                  }`}
                >
                  {relayStatus === 'in_game_active'
                    ? 'In-Game Synced'
                    : relayStatus === 'simulated'
                    ? 'Simulated Stream'
                    : 'Waiting for Game'}
                </span>
              </div>
              <span
                className={`text-[10px] px-2 py-0.5 rounded font-mono uppercase font-bold tracking-tight ${
                  relayStatus === 'in_game_active' || relayStatus === 'simulated'
                    ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_8px_rgba(251,191,36,0.25)]'
                }`}
              >
                {relayStatus === 'in_game_active' ? 'LIVE' : relayStatus === 'simulated' ? 'SIM' : 'WAITING'}
              </span>
              <ChevronRight className="w-3 h-3 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all text-current hidden md:inline" />
            </button>

            {/* AI Advisor Button */}
            <button
              id="ai-advisor-trigger-btn"
              onClick={onOpenAiAdvisor}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-xl transition-all shadow-sm ${
                isDarkMode
                  ? 'bg-gradient-to-r from-purple-950/50 to-cyan-950/50 hover:from-purple-900/60 hover:to-cyan-900/60 border border-cyan-500/30 hover:border-cyan-400/60 text-cyan-200 shadow-[0_0_10px_rgba(6,182,212,0.15)]'
                  : 'bg-gradient-to-r from-amber-100 to-indigo-100 hover:from-amber-200 hover:to-indigo-200 border border-amber-300/60 text-amber-900'
              }`}
              title="Tataru's Inventory Optimizer & Ironworks AI"
            >
              <Bot className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span className="hidden md:inline font-medium">Tataru AI</span>
            </button>

            {/* Lodestone Character Badge */}
            <button
              id="character-sync-btn"
              onClick={onOpenSyncModal}
              className={`flex items-center gap-2.5 px-2.5 py-1 rounded-xl border transition-all ${
                isDarkMode
                  ? 'bg-[#0B101B]/80 hover:bg-[#101726] border-cyan-950/80 hover:border-cyan-500/40 text-slate-100 shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
              }`}
              title="Click to change, customize photo, or sync Lodestone character"
            >
              <div className="relative">
                <img
                  src={character.avatar}
                  alt={character.name}
                  className="w-7 h-7 rounded-full object-cover border border-cyan-400/50 bg-[#07090E] shadow-[0_0_8px_rgba(34,211,238,0.3)]"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(character.name)}`;
                  }}
                />
                <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#07090E] flex items-center justify-center shadow-xs">
                  <UserCheck className="w-2 h-2 text-white" />
                </span>
              </div>
              <div className="text-left hidden md:block">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-semibold text-xs truncate max-w-[120px] text-slate-100">{character.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-bold ${
                    isDarkMode ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/30' : 'bg-indigo-500/20 text-indigo-700'
                  }`}>
                    Lv{character.activeJob.level} {character.activeJob.name}
                  </span>
                </div>
                <div className={`text-[10px] leading-tight mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
                  {character.server} <span className={isDarkMode ? 'text-slate-600' : 'text-slate-600'}>•</span> {character.datacenter}
                </div>
              </div>
              <RefreshCw className={`w-3.5 h-3.5 transition-colors ml-0.5 ${
                isDarkMode ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-400 hover:text-sky-500'
              }`} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className={`flex items-center justify-between border-t pt-1 pb-2 overflow-x-auto gap-2 ${
          isDarkMode ? 'border-cyan-950/50' : 'border-slate-200/50'
        }`}>
          <nav className="flex space-x-1 sm:space-x-2" aria-label="Tabs">
            <button
              id="nav-tab-inventory"
              onClick={() => setActiveTab('inventory')}
              className={`relative flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'inventory'
                  ? isDarkMode
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/40 shadow-[0_0_12px_rgba(34,211,238,0.25)]'
                    : 'bg-amber-50 text-amber-800 border border-amber-200 font-semibold'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Layers className={`w-4 h-4 ${activeTab === 'inventory' ? 'text-cyan-400' : 'text-slate-400'}`} />
              <span>Inventory & Bags</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'inventory'
                  ? isDarkMode ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40' : 'bg-amber-200 text-amber-900'
                  : isDarkMode ? 'bg-[#0B101B] text-slate-400' : 'bg-slate-200 text-slate-600'
              }`}>
                {inventory.length}
              </span>
            </button>

            <button
              id="nav-tab-gear"
              onClick={() => setActiveTab('gear')}
              className={`relative flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'gear'
                  ? isDarkMode
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 shadow-[0_0_14px_rgba(34,211,238,0.35)]'
                    : 'bg-cyan-50 text-cyan-800 border border-cyan-300 font-semibold'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-cyan-300 hover:bg-slate-800/40'
                  : 'text-slate-600 hover:text-cyan-700 hover:bg-slate-100'
              }`}
            >
              <Shield className="w-4 h-4 text-cyan-400" />
              <span>Gear & Upgrades</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'gear'
                  ? isDarkMode ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/50 shadow-[0_0_8px_rgba(34,211,238,0.4)]' : 'bg-cyan-200 text-cyan-900'
                  : isDarkMode ? 'bg-[#0B101B] text-cyan-400' : 'bg-slate-200 text-slate-600'
              }`}>
                Armory
              </span>
            </button>

            <button
              id="nav-tab-relic-planner"
              onClick={() => setActiveTab('relic_planner')}
              className={`relative flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'relic_planner'
                  ? isDarkMode
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-400/50 shadow-[0_0_12px_rgba(168,85,247,0.3)]'
                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-purple-300 hover:bg-slate-800/40'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Award className={`w-4 h-4 ${activeTab === 'relic_planner' ? 'text-purple-400' : 'text-slate-400'}`} />
              <span>Relic & Quest Planner</span>
              {totalGoalsActive > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  isDarkMode ? 'bg-purple-950 text-purple-300 border border-purple-500/40' : 'bg-amber-100 text-amber-800'
                }`}>
                  {totalGoalsActive} goals
                </span>
              )}
            </button>

            <button
              id="nav-tab-encyclopedia"
              onClick={() => setActiveTab('encyclopedia')}
              className={`relative flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'encyclopedia'
                  ? isDarkMode
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                    : 'bg-amber-50 text-amber-700 border border-amber-200 font-semibold'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-amber-300 hover:bg-slate-800/40'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <BookOpen className={`w-4 h-4 ${activeTab === 'encyclopedia' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>Loot Database</span>
            </button>

            <button
              id="nav-tab-analytics"
              onClick={() => setActiveTab('analytics')}
              className={`relative flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'analytics'
                  ? isDarkMode
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-emerald-300 hover:bg-slate-800/40'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <PieChart className={`w-4 h-4 ${activeTab === 'analytics' ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span>Storage & Gil</span>
            </button>
          </nav>

          {/* Quick Summary Pill on right */}
          <div className="hidden lg:flex items-center gap-2.5 text-xs">
            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'} title="Occupied slots across all storage locations and total cumulative item quantity">
              Tracked: <strong className={isDarkMode ? 'text-slate-100' : 'text-slate-800'}>{inventory.length} Slots</strong> <span className="opacity-75">({totalItemsCount} Total Items)</span>
            </span>
            {totalGoalsActive > 0 && (
              <>
                <span className={isDarkMode ? 'text-slate-700' : 'text-slate-400'}>•</span>
                <span className={isDarkMode ? 'text-purple-300' : 'text-purple-700'}>
                  <strong>{totalGoalsActive} Active Goals</strong>
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
