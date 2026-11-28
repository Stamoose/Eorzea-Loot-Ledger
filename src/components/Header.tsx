import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  UserCheck,
  ChevronRight,
  Minus,
  Square,
  Copy,
  X,
  ArrowUpCircle,
  Search,
} from 'lucide-react';
import { LodestoneCharacter } from '../types/ffxiv';
import { RelayConnectionStatus } from '../types/relay';
import { AppReleaseInfo } from '../services/updateService';
import { formatJobName } from '../utils/jobHelper';

interface HeaderProps {
  character: LodestoneCharacter;
  onOpenSyncModal: () => void;
  onOpenLiveRelay: () => void;
  onOpenItemLookup?: () => void;
  relayStatus: RelayConnectionStatus;
  isGameRunning?: boolean;
  releaseInfo?: AppReleaseInfo | null;
  onOpenUpdateModal?: () => void;
  isPluginOutdated?: boolean;
  connectedPluginVersion?: string;
}

export const Header: React.FC<HeaderProps> = ({
  character,
  onOpenSyncModal,
  onOpenLiveRelay,
  onOpenItemLookup,
  relayStatus,
  isGameRunning = false,
  releaseInfo,
  onOpenUpdateModal,
  isPluginOutdated = false,
  connectedPluginVersion = '',
}) => {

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
      {/* Top Main Navigation & Window Bar - Left Branding, Centered Dalamud Relay, Right Actions & Flush Window Controls */}
      <div
        className="w-full grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch h-13 sm:h-14 pl-0 pr-0 overflow-hidden relative app-drag-region"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        
        {/* Left Column: App Branding & Badges (draggable except interactive update button) */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 py-1.5 pl-3 sm:pl-4 lg:pl-6 pr-2">
          <div
            id="brand-logo"
            className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-tr from-[#C9A227] via-[#06B6D4] to-[#E5C358] p-[1.5px] shadow-[0_0_16px_rgba(6,182,212,0.3)] flex items-center justify-center flex-shrink-0"
          >
            <div className="w-full h-full bg-[#07090E] rounded-[9px] flex items-center justify-center relative overflow-hidden">
              {/* Subtle radial aether aura */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.22)_0%,transparent_72%)] animate-pulse pointer-events-none" />
              <svg
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5 sm:w-6 sm:h-6 relative z-10 drop-shadow-[0_0_6px_rgba(34,211,238,0.65)]"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="eorzeaGoldRing" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#E5C358" />
                    <stop offset="50%" stopColor="#C9A227" />
                    <stop offset="100%" stopColor="#FDE68A" />
                  </linearGradient>
                  <linearGradient id="aetheryteMain" x1="16" y1="3" x2="16" y2="29" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#CFFAFE" />
                    <stop offset="45%" stopColor="#22D3EE" />
                    <stop offset="100%" stopColor="#0891B2" />
                  </linearGradient>
                  <linearGradient id="aetheryteFacetDark" x1="16" y1="6" x2="22" y2="27" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#06B6D4" />
                    <stop offset="100%" stopColor="#164E63" />
                  </linearGradient>
                </defs>

                {/* Outer Eorzean Astrolabe / Octagonal Seal */}
                <circle
                  cx="16"
                  cy="16"
                  r="12.2"
                  stroke="url(#eorzeaGoldRing)"
                  strokeWidth="0.9"
                  strokeOpacity="0.65"
                  strokeDasharray="4.5 2.5"
                />
                {/* Cardinal compass ticks */}
                <path
                  d="M16 1.8 L16 4.4 M16 27.6 L16 30.2 M1.8 16 L4.4 16 M27.6 16 L30.2 16"
                  stroke="url(#eorzeaGoldRing)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeOpacity="0.85"
                />

                {/* Flanking Orbiting Aetheryte Shards */}
                <path
                  d="M6.4 12.2 L8.1 16 L6.4 19.8 L4.7 16 Z"
                  fill="#22D3EE"
                  fillOpacity="0.85"
                  className="animate-pulse"
                />
                <path
                  d="M25.6 12.2 L27.3 16 L25.6 19.8 L23.9 16 Z"
                  fill="#22D3EE"
                  fillOpacity="0.85"
                  className="animate-pulse"
                />

                {/* Central Faceted Aetheryte Crystal */}
                <g className="animate-pulse">
                  {/* Left & bright upper facets */}
                  <polygon points="16,4.2 10.6,14.8 16,27.8" fill="url(#aetheryteMain)" />
                  {/* Right shaded crystal facet */}
                  <polygon points="16,4.2 21.4,14.8 16,27.8" fill="url(#aetheryteFacetDark)" />
                  {/* Inner glowing bevel */}
                  <polygon points="16,8.2 13.1,14.8 16,23.2 18.9,14.8" fill="#A5F3FC" fillOpacity="0.35" />
                  {/* Crisp crystal outline & central spine */}
                  <polygon
                    points="16,4.2 21.4,14.8 16,27.8 10.6,14.8"
                    stroke="#A5F3FC"
                    strokeWidth="0.85"
                    strokeLinejoin="round"
                  />
                  <line x1="16" y1="4.4" x2="16" y2="27.6" stroke="#ECFEFF" strokeWidth="0.7" strokeOpacity="0.75" />
                  <line x1="10.8" y1="14.8" x2="21.2" y2="14.8" stroke="#67E8F9" strokeWidth="0.65" strokeOpacity="0.65" />
                </g>

                {/* Gold collar accent at crystal center */}
                <circle cx="16" cy="14.8" r="1.4" fill="#FDE68A" stroke="#07090E" strokeWidth="0.5" />
              </svg>
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display font-bold text-sm sm:text-base md:text-[17px] leading-snug tracking-[0.03em] bg-gradient-to-r from-cyan-300 via-slate-100 to-amber-300 bg-clip-text text-transparent truncate">
                Eorzea Loot Ledger
              </h1>
              {releaseInfo?.hasUpdate && onOpenUpdateModal && (
                <button
                  id="header-update-available-btn"
                  type="button"
                  onClick={onOpenUpdateModal}
                  className="app-no-drag inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/60 shadow-[0_0_10px_rgba(251,191,36,0.3)] transition-all cursor-pointer flex-shrink-0"
                  style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
                  title={`Update v${releaseInfo.version} is available! Click to view patch notes & download.`}
                >
                  <ArrowUpCircle className="w-3 h-3 text-amber-300" />
                  <span className="hidden xl:inline">Update</span>
                  <span className="font-mono">v{releaseInfo.version}</span>
                </button>
              )}
            </div>
            <p className="font-sans text-[10px] sm:text-[10.5px] font-medium tracking-[0.02em] text-slate-400 hidden sm:block truncate -mt-0.5">
              FFXIV Loot, Utility & Lodestone Inventory Tracker
            </p>
          </div>
        </div>

        {/* Center Column: Live In-Game Relay (Dalamud) Status Action Button */}
        <div className="flex items-center justify-center px-2 py-1.5 shrink-0">
          {(() => {
            const isRelayGreen =
              isGameRunning &&
              (relayStatus === 'in_game_active' || relayStatus === 'simulated');

            return (
              <button
                id="live-relay-trigger-btn"
                onClick={onOpenLiveRelay}
                className={`app-no-drag group relative flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer shadow-sm whitespace-nowrap shrink-0 ${
                  isRelayGreen
                    ? 'bg-emerald-950/70 hover:bg-emerald-900/80 border-emerald-500/60 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.3)] ring-1 ring-emerald-500/40'
                    : 'bg-gradient-to-r from-amber-950/80 via-slate-900/90 to-amber-950/60 hover:from-amber-900/90 hover:to-amber-950/80 border-amber-400/80 hover:border-amber-300 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.3)] ring-1 ring-amber-400/50 hover:scale-[1.02]'
                }`}
                style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
                title={
                  isPluginOutdated
                    ? `Dalamud plugin v${connectedPluginVersion} is older than Eorzea Loot Ledger. Click to update your plugin.`
                    : isRelayGreen
                    ? 'Dalamud Live Relay: Connected & streaming live from FFXIV.'
                    : 'Dalamud Live Relay: Game offline / waiting for FFXIV connection.'
                }
              >
                {/* Single Pulse / Status Dot */}
                <span className="relative flex h-2 w-2 shrink-0">
                  {isRelayGreen ? (
                    <>
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 shadow-[0_0_6px_#34d399]"></span>
                    </>
                  ) : (
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400 shadow-[0_0_6px_#fbbf24]"></span>
                  )}
                </span>

                <span className="font-bold text-[11px] text-slate-100 group-hover:text-white transition-colors whitespace-nowrap">
                  Dalamud Relay
                </span>

                {/* Status Badge */}
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold tracking-tight whitespace-nowrap shrink-0 ${
                    isRelayGreen
                      ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-500/40'
                      : 'bg-amber-400/20 text-amber-200 border border-amber-400/60'
                  }`}
                >
                  {isRelayGreen ? 'Live' : 'Offline'}
                </span>

                {isPluginOutdated && (
                  <span
                    id="header-plugin-update-badge"
                    className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-amber-500/25 text-amber-200 border border-amber-400/60 shadow-[0_0_8px_rgba(251,191,36,0.3)] whitespace-nowrap shrink-0"
                  >
                    Plugin Update Available
                  </span>
                )}

                <ChevronRight className="w-3 h-3 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all text-current shrink-0 hidden sm:inline" />
              </button>
            );
          })()}
        </div>

        {/* Right Column: Actions & Window Controls (empty space remains draggable) */}
        <div className="flex items-stretch justify-end min-w-0 h-full">
          <div className="flex flex-nowrap items-center justify-end gap-2 py-1.5 mr-2 sm:mr-3 min-w-0 flex-1">
            {onOpenItemLookup && (
              <button
                id="header-item-lookup-btn"
                type="button"
                onClick={onOpenItemLookup}
                className="app-no-drag flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all bg-[#0B101B]/90 hover:bg-[#101726] border-cyan-950/90 hover:border-cyan-400/60 text-xs font-semibold text-slate-200 hover:text-cyan-200 shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
                title="Search 40,000+ FFXIV items across all expansions"
              >
                <Search className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="hidden sm:inline whitespace-nowrap">Item Lookup</span>
              </button>
            )}

            {/* Lodestone Character Badge */}
            {(() => {
              const hasCharacter = Boolean(character?.name && character.name.trim());
              return (
                <button
                  id="character-sync-btn"
                  onClick={onOpenSyncModal}
                  className="app-no-drag flex items-center gap-2 px-2.5 py-1 rounded-xl border transition-all bg-[#0B101B]/90 hover:bg-[#101726] border-cyan-950/90 hover:border-cyan-500/50 text-slate-100 shadow-sm min-w-0 shrink cursor-pointer"
                  style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
                  title={hasCharacter ? 'Click to change, customize photo, or sync Lodestone character' : 'Link your FFXIV Lodestone character'}
                >
                  {hasCharacter ? (
                    <>
                      <div className="relative shrink-0">
                        <img
                          src={character.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(character.name)}`}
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
                      <div className="text-left hidden lg:block min-w-0">
                        <div className="flex items-center gap-1.5 leading-none min-w-0">
                          <span className="font-semibold text-xs truncate max-w-[130px] xl:max-w-[160px] text-slate-100">
                            {character.name}
                          </span>
                          {character.activeJob?.name ? (
                            <span className="text-[9.5px] px-1.5 py-0.2 rounded font-mono font-bold bg-cyan-950/80 text-cyan-300 border border-cyan-500/30 whitespace-nowrap shrink-0">
                              {Number(character.activeJob.level) > 0 ? `Lv${Math.floor(Number(character.activeJob.level))} ` : ''}
                              {formatJobName(character.activeJob.name)}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[9.5px] leading-tight mt-0.5 text-slate-400 truncate">
                          {character.server ? (
                            <>
                              {character.server}
                              {character.datacenter ? (
                                <>
                                  {' '}<span className="text-slate-600">•</span> {character.datacenter}
                                </>
                              ) : null}
                            </>
                          ) : (
                            'Lodestone Synced'
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-cyan-500/40 bg-cyan-950/50 flex items-center justify-center shrink-0 text-cyan-300">
                        <UserCheck className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-left hidden lg:block min-w-0">
                        <div className="font-semibold text-xs text-slate-100 leading-none">
                          Link Character
                        </div>
                        <div className="text-[9.5px] leading-tight mt-0.5 text-slate-400 truncate">
                          Sync Lodestone or Dalamud
                        </div>
                      </div>
                    </>
                  )}
                  <RefreshCw className="w-3 h-3 text-slate-400 hover:text-cyan-400 transition-colors ml-0.5 hidden sm:inline-block shrink-0" />
                </button>
              );
            })()}
          </div>

          {/* Desktop / Window Controls - Sits flush with the right edge of the window, never overlapped */}
          <div
            id="app-window-controls"
            className="flex items-stretch flex-shrink-0 h-full app-no-drag border-l border-cyan-950/70 bg-[#07090E]/60 select-none"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
          {/* Minimize */}
          <button
            id="titlebar-minimize-btn"
            onClick={handleMinimize}
            className="app-no-drag w-10 sm:w-11 md:w-12 h-full flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 active:bg-slate-700/80 transition-colors cursor-pointer"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            title="Minimize Window"
          >
            <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Maximize / Restore */}
          <button
            id="titlebar-maximize-btn"
            onClick={handleMaximize}
            className="app-no-drag w-10 sm:w-11 md:w-12 h-full flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 active:bg-slate-700/80 transition-colors border-l border-slate-800/40 cursor-pointer"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            title={isMaximized || isFullscreen ? 'Restore Window' : 'Maximize Window'}
          >
            {isMaximized || isFullscreen ? (
              <Copy className="w-3 h-3 sm:w-3.5 sm:h-3.5 rotate-180" />
            ) : (
              <Square className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            )}
          </button>

          {/* Close / Exit */}
          <button
            id="titlebar-close-btn"
            onClick={handleClose}
            className="app-no-drag w-11 sm:w-12 md:w-13 h-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-red-600 active:bg-red-700 transition-colors border-l border-slate-800/40 group cursor-pointer"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            title="Close Application"
          >
            <X className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:scale-110 transition-transform" />
          </button>
        </div>

        </div>

      </div>
    </header>
  );
};

