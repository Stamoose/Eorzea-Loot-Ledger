import React, { useState, useEffect } from 'react';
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
  Shirt,
  Minus,
  Square,
  Copy,
  X,
} from 'lucide-react';
import { LodestoneCharacter, InventorySlot } from '../types/ffxiv';
import { RelayConnectionStatus } from '../types/relay';
import { AppReleaseInfo, CURRENT_APP_VERSION } from '../services/updateService';
import { formatJobName } from '../utils/jobHelper';

interface HeaderProps {
  character: LodestoneCharacter;
  inventory: InventorySlot[];
  activeTab: 'inventory' | 'gear' | 'relic_planner' | 'encyclopedia' | 'glamour' | 'analytics';
  setActiveTab: (tab: 'inventory' | 'gear' | 'relic_planner' | 'encyclopedia' | 'glamour' | 'analytics') => void;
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

  const [isMaximized, setIsMaximized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isElectron = typeof window !== 'undefined' && Boolean((window as any).electronAPI?.isElectron);

  useEffect(() => {
    if (isElectron && (window as any).electronAPI?.isMaximized) {
      (window as any).electronAPI.isMaximized().then((max: boolean) => {
        setIsMaximized(max);
      });
    }

    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [isElectron]);

  const handleMinimize = () => {
    if (isElectron && (window as any).electronAPI?.minimizeWindow) {
      (window as any).electronAPI.minimizeWindow();
    }
  };

  const handleMaximize = () => {
    if (isElectron && (window as any).electronAPI?.maximizeWindow) {
      (window as any).electronAPI.maximizeWindow();
      setIsMaximized(!isMaximized);
    } else {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  const handleClose = () => {
    if (isElectron && (window as any).electronAPI?.closeWindow) {
      (window as any).electronAPI.closeWindow();
    }
  };

  return (
    <header
      id="app-header"
      className="border-b sticky top-0 z-50 transition-all duration-200 bg-[#07090E]/95 border-cyan-950/70 text-slate-100 backdrop-blur-xl shadow-[0_4px_30px_rgba(0,0,0,0.7)] select-none app-drag-region"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      {/* Top Main Navigation & Window Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-3">
          
          {/* App Branding & Badges */}
          <div className="flex items-center gap-2.5 sm:gap-3 app-no-drag">
            <div
              id="brand-logo"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-[#C9A227] via-[#06B6D4] to-[#E5C358] p-[1.5px] shadow-[0_0_15px_rgba(6,182,212,0.25)] flex items-center justify-center flex-shrink-0"
            >
              <div className="w-full h-full bg-[#07090E] rounded-[9px] flex items-center justify-center">
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400 animate-pulse" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-bold text-sm sm:text-base md:text-lg tracking-tight bg-gradient-to-r from-cyan-300 via-slate-100 to-amber-300 bg-clip-text text-transparent">
                  Eorzea Loot Ledger
                </h1>
                <span className="text-[9.5px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border bg-cyan-950/70 text-cyan-300 border-cyan-500/40 shadow-[0_0_8px_rgba(34,211,238,0.2)] hidden sm:inline-block">
                  Dawntrail 7.1
                </span>
                
                {/* Version badge button */}
                <button
                  id="header-version-badge-btn"
                  onClick={onOpenUpdateModal}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono border transition-all cursor-pointer ${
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
                    <span className="px-1 py-0.2 rounded font-extrabold text-[8.5px] bg-amber-500/30 border border-amber-400 text-amber-300 uppercase tracking-wider animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.6)]">
                      NEW
                    </span>
                  )}
                </button>
              </div>
              <p className="text-[10.5px] tracking-wide text-slate-400 hidden sm:block">
                FFXIV Loot, Utility & Lodestone Inventory Tracker
              </p>
            </div>
          </div>

          {/* Right Action Buttons & Window Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 app-no-drag">
            {/* Live In-Game Relay (Dalamud) Status Action Button */}
            {(() => {
              const isRelayGreen =
                relayStatus === 'in_game_active' ||
                relayStatus === 'in_game_synced' ||
                relayStatus === 'connected' ||
                relayStatus === 'simulated';

              return (
                <button
                  id="live-relay-trigger-btn"
                  onClick={onOpenLiveRelay}
                  className={`group relative flex items-center gap-2 sm:gap-2.5 px-3 sm:px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer shadow-sm ${
                    isRelayGreen
                      ? 'bg-emerald-950/70 hover:bg-emerald-900/80 border-emerald-500/60 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.3)] ring-1 ring-emerald-500/40'
                      : 'bg-gradient-to-r from-amber-950/80 via-slate-900/90 to-amber-950/60 hover:from-amber-900/90 hover:to-amber-950/80 border-amber-400/80 hover:border-amber-300 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.3)] ring-1 ring-amber-400/50 hover:scale-[1.02]'
                  }`}
                  title={
                    isRelayGreen
                      ? 'Dalamud Live Relay: Connected & syncing. Click to view status & logs.'
                      : 'Dalamud Live Relay: Click to open setup guide & connect your FFXIV game.'
                  }
                >
                  {/* Pulse / Radar Beacon */}
                  <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
                    {isRelayGreen ? (
                      <>
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 shadow-[0_0_6px_#34d399]"></span>
                      </>
                    ) : (
                      <>
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400 shadow-[0_0_6px_#fbbf24]"></span>
                      </>
                    )}
                  </span>

                  <Radio
                    className={`w-3.5 h-3.5 flex-shrink-0 ${
                      isRelayGreen ? 'animate-pulse text-emerald-400' : 'text-amber-400'
                    }`}
                  />

                  <div className="flex flex-col text-left leading-tight">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[11px] text-slate-100 group-hover:text-white transition-colors">
                        Dalamud Live Relay
                      </span>
                    </div>
                    <span
                      className={`text-[9px] font-mono flex items-center gap-1 ${
                        isRelayGreen ? 'text-emerald-300' : 'text-amber-300 font-semibold'
                      }`}
                    >
                      {relayStatus === 'in_game_active'
                        ? 'In-Game Live'
                        : relayStatus === 'in_game_synced' || relayStatus === 'connected'
                        ? 'In-Game Synced'
                        : relayStatus === 'simulated'
                        ? 'Simulated Stream'
                        : 'Click to Set Up →'}
                    </span>
                  </div>

                  {/* Action / Status Pill */}
                  <span
                    className={`text-[9.5px] px-2 py-0.5 rounded font-mono uppercase font-bold tracking-tight flex items-center gap-1 ${
                      isRelayGreen
                        ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                        : 'bg-amber-400/20 text-amber-200 border border-amber-400/60 shadow-[0_0_10px_rgba(251,191,36,0.3)] animate-pulse'
                    }`}
                  >
                    {relayStatus === 'in_game_active'
                      ? 'LIVE'
                      : relayStatus === 'in_game_synced' || relayStatus === 'connected'
                      ? 'SYNCED'
                      : relayStatus === 'simulated'
                      ? 'SIM'
                      : 'SETUP ⚡'}
                  </span>

                  <ChevronRight className="w-3 h-3 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all text-current hidden sm:inline" />
                </button>
              );
            })()}

            {/* AI Advisor Button */}
            <button
              id="ai-advisor-trigger-btn"
              onClick={onOpenAiAdvisor}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-xl transition-all shadow-sm bg-gradient-to-r from-purple-950/50 to-cyan-950/50 hover:from-purple-900/60 hover:to-cyan-900/60 border border-cyan-500/30 hover:border-cyan-400/60 text-cyan-200 shadow-[0_0_10px_rgba(6,182,212,0.15)]"
              title="Tataru's Inventory Optimizer & Ironworks AI"
            >
              <Bot className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span className="hidden sm:inline font-medium">Tataru AI</span>
            </button>

            {/* Lodestone Character Badge */}
            <button
              id="character-sync-btn"
              onClick={onOpenSyncModal}
              className="flex items-center gap-2 px-2.5 py-1 rounded-xl border transition-all bg-[#0B101B]/90 hover:bg-[#101726] border-cyan-950/90 hover:border-cyan-500/50 text-slate-100 shadow-sm"
              title="Click to change, customize photo, or sync Lodestone character"
            >
              <div className="relative">
                <img
                  src={character.avatar}
                  alt={character.name}
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full object-cover border border-cyan-400/50 bg-[#07090E] shadow-[0_0_8px_rgba(34,211,238,0.3)]"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(character.name)}`;
                  }}
                />
                <span className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#07090E] flex items-center justify-center shadow-xs">
                  <UserCheck className="w-1.5 h-1.5 text-white" />
                </span>
              </div>
              <div className="text-left hidden lg:block">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-semibold text-xs truncate max-w-[110px] text-slate-100">{character.name}</span>
                  <span className="text-[9.5px] px-1.5 py-0.2 rounded font-mono font-bold bg-cyan-950/80 text-cyan-300 border border-cyan-500/30">
                    Lv{character.activeJob.level} {formatJobName(character.activeJob.name)}
                  </span>
                </div>
                <div className="text-[9.5px] leading-tight mt-0.5 text-slate-400">
                  {character.server} <span className="text-slate-600">•</span> {character.datacenter}
                </div>
              </div>
              <RefreshCw className="w-3 h-3 text-slate-400 hover:text-cyan-400 transition-colors ml-0.5 hidden sm:inline-block" />
            </button>

            {/* Subtle Divider before Window Controls */}
            <div className="w-[1px] h-6 bg-slate-800/80 mx-0.5 sm:mx-1 hidden sm:block" />

            {/* Desktop / Window Controls */}
            <div className="flex items-center rounded-lg border border-slate-800/80 bg-[#0A0D15]/80 overflow-hidden shadow-xs">
              {/* Minimize */}
              <button
                id="titlebar-minimize-btn"
                onClick={handleMinimize}
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 transition-colors"
                title="Minimize Window"
              >
                <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>

              {/* Maximize / Restore */}
              <button
                id="titlebar-maximize-btn"
                onClick={handleMaximize}
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 transition-colors border-l border-r border-slate-800/60"
                title={isMaximized || isFullscreen ? 'Restore Window' : 'Maximize Window'}
              >
                {isMaximized || isFullscreen ? (
                  <Copy className="w-2.5 h-2.5 sm:w-3 sm:h-3 rotate-180" />
                ) : (
                  <Square className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                )}
              </button>

              {/* Close */}
              <button
                id="titlebar-close-btn"
                onClick={handleClose}
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-slate-400 hover:text-white hover:bg-red-600/90 transition-colors"
                title="Close Application"
              >
                <X className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>

          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="flex items-center justify-between border-t border-cyan-950/60 pt-1 pb-2 overflow-x-auto gap-2 app-no-drag">
          <nav className="flex space-x-1 sm:space-x-2" aria-label="Tabs">
            <button
              id="nav-tab-inventory"
              onClick={() => setActiveTab('inventory')}
              className={`relative flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'inventory'
                  ? 'bg-orange-500/25 text-orange-300 border border-orange-400/60 shadow-[0_0_14px_rgba(249,115,22,0.35)]'
                  : 'text-slate-400 hover:text-orange-300 hover:bg-slate-800/40'
              }`}
            >
              <Layers className={`w-3.5 h-3.5 ${activeTab === 'inventory' ? 'text-orange-400' : 'text-slate-400'}`} />
              <span>Inventory & Bags</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'inventory'
                  ? 'bg-orange-950 text-orange-300 border border-orange-500/50 shadow-[0_0_8px_rgba(249,115,22,0.3)]'
                  : 'bg-[#0B101B] text-slate-400'
              }`}>
                {inventory.length}
              </span>
            </button>

            <button
              id="nav-tab-gear"
              onClick={() => setActiveTab('gear')}
              className={`relative flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'gear'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 shadow-[0_0_14px_rgba(34,211,238,0.35)]'
                  : 'text-slate-400 hover:text-cyan-300 hover:bg-slate-800/40'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-cyan-400" />
              <span>Gear & Upgrades</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'gear'
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/50 shadow-[0_0_8px_rgba(34,211,238,0.4)]'
                  : 'bg-[#0B101B] text-cyan-400'
              }`}>
                Armory
              </span>
            </button>

            <button
              id="nav-tab-relic-planner"
              onClick={() => setActiveTab('relic_planner')}
              className={`relative flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'relic_planner'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-400/50 shadow-[0_0_12px_rgba(168,85,247,0.3)]'
                  : 'text-slate-400 hover:text-purple-300 hover:bg-slate-800/40'
              }`}
            >
              <Award className={`w-3.5 h-3.5 ${activeTab === 'relic_planner' ? 'text-purple-400' : 'text-slate-400'}`} />
              <span>Relic & Quest Planner</span>
              {totalGoalsActive > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-purple-950 text-purple-300 border border-purple-500/40">
                  {totalGoalsActive} goals
                </span>
              )}
            </button>

            <button
              id="nav-tab-encyclopedia"
              onClick={() => setActiveTab('encyclopedia')}
              className={`relative flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'encyclopedia'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                  : 'text-slate-400 hover:text-amber-300 hover:bg-slate-800/40'
              }`}
            >
              <BookOpen className={`w-3.5 h-3.5 ${activeTab === 'encyclopedia' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>Loot Database & Wishlist</span>
            </button>

            <button
              id="nav-tab-glamour"
              onClick={() => setActiveTab('glamour')}
              className={`relative flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'glamour'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-400/50 shadow-[0_0_12px_rgba(244,63,94,0.3)]'
                  : 'text-slate-400 hover:text-rose-300 hover:bg-slate-800/40'
              }`}
            >
              <Shirt className={`w-3.5 h-3.5 ${activeTab === 'glamour' ? 'text-rose-400' : 'text-slate-400'}`} />
              <span>Glamour & Armoire</span>
            </button>

            <button
              id="nav-tab-analytics"
              onClick={() => setActiveTab('analytics')}
              className={`relative flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'analytics'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                  : 'text-slate-400 hover:text-emerald-300 hover:bg-slate-800/40'
              }`}
            >
              <PieChart className={`w-3.5 h-3.5 ${activeTab === 'analytics' ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span>Storage & Gil</span>
            </button>
          </nav>

          {/* Quick Summary Pill on right */}
          <div className="hidden lg:flex items-center gap-2.5 text-xs">
            <span className="text-slate-400" title="Occupied slots across all storage locations and total cumulative item quantity">
              Tracked: <strong className="text-slate-100">{inventory.length} Slots</strong> <span className="opacity-75">({totalItemsCount} Total Items)</span>
            </span>
            {totalGoalsActive > 0 && (
              <>
                <span className="text-slate-700">•</span>
                <span className="text-purple-300">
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

