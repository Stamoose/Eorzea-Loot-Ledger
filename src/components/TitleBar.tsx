import React, { useState, useEffect } from 'react';
import {
  Minus,
  Square,
  Copy,
  X,
  Sparkles,
  Radio,
  User,
  ExternalLink,
  Bot,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { LodestoneCharacter } from '../types/ffxiv';
import { RelayConnectionStatus } from '../types/relay';
import { AppReleaseInfo } from '../services/updateService';

interface TitleBarProps {
  character: LodestoneCharacter;
  relayStatus: RelayConnectionStatus;
  isGameRunning?: boolean;
  isJsonAttached?: boolean;
  onOpenSyncModal: () => void;
  onOpenLiveRelay: () => void;
  onOpenAiAdvisor: () => void;
  releaseInfo?: AppReleaseInfo | null;
  onOpenUpdateModal?: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  character,
  relayStatus,
  isGameRunning = false,
  isJsonAttached = false,
  onOpenSyncModal,
  onOpenLiveRelay,
  onOpenAiAdvisor,
  releaseInfo,
  onOpenUpdateModal,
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
      // Browser fallback: toggle fullscreen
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

  // Determine relay display status and colors
  let statusBadgeText = 'Dalamud Sync: Ready';
  let statusDotColor = 'bg-amber-400';
  let statusTextColor = 'text-amber-300';
  let statusPulse = false;

  if (relayStatus === 'in_game_active' || isGameRunning) {
    statusBadgeText = 'Dalamud: In-Game Active';
    statusDotColor = 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]';
    statusTextColor = 'text-emerald-300';
    statusPulse = true;
  } else if (relayStatus === 'connected') {
    statusBadgeText = 'Dalamud: Linked';
    statusDotColor = 'bg-cyan-400';
    statusTextColor = 'text-cyan-300';
  } else if (relayStatus === 'waiting_for_game') {
    statusBadgeText = 'Dalamud: Waiting for Game';
    statusDotColor = 'bg-amber-400 animate-pulse';
    statusTextColor = 'text-amber-300';
  } else if (relayStatus === 'error') {
    statusBadgeText = 'Dalamud: Offline';
    statusDotColor = 'bg-rose-500';
    statusTextColor = 'text-rose-400';
  }

  return (
    <div
      id="custom-game-titlebar"
      className="app-drag-region h-8 select-none bg-[#07090F] border-b border-slate-800/80 text-slate-300 flex items-center justify-between px-2.5 z-50 text-xs font-sans relative"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      {/* Left: Branding & Game Companion Title */}
      <div className="flex items-center gap-2 app-no-drag">
        {/* Crystal icon */}
        <div className="w-4 h-4 rounded-sm bg-gradient-to-tr from-[#C9A227] via-[#06B6D4] to-[#E5C358] p-[1px] flex items-center justify-center shadow-[0_0_8px_rgba(201,162,39,0.3)]">
          <div className="w-full h-full bg-[#07090F] rounded-[1px] flex items-center justify-center">
            <Sparkles className="w-2.5 h-2.5 text-amber-400" />
          </div>
        </div>

        {/* Title */}
        <span className="font-semibold text-amber-200/95 tracking-wide text-[11.5px] font-sans">
          Eorzea Loot Ledger
        </span>

        {/* Version Badge */}
        <button
          id="titlebar-version-btn"
          onClick={onOpenUpdateModal}
          className="px-1.5 py-0.2 rounded text-[10px] font-mono text-slate-400 hover:text-cyan-300 border border-slate-800 hover:border-cyan-500/40 bg-slate-900/60 transition-colors"
          title="Version 1.0.6 - Click to check updates"
        >
          v1.0.6
        </button>

        {/* Expansion Tag */}
        <span className="text-[9.5px] font-bold text-cyan-400/80 bg-cyan-950/40 border border-cyan-800/30 px-1 rounded uppercase tracking-wider hidden sm:inline-block">
          Dawntrail 7.1
        </span>
      </div>

      {/* Center: Subtle Drag Area */}
      <div className="flex-1 h-full mx-2" />

      {/* Right: Quick Action Badges & Native-Style Window Controls */}
      <div className="flex items-center gap-1.5 app-no-drag">
        {/* Dalamud Relay Status Pill */}
        <button
          id="titlebar-relay-status"
          onClick={onOpenLiveRelay}
          className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[10.5px] font-medium border border-slate-800/80 bg-slate-900/70 hover:bg-slate-800/90 transition-all ${statusTextColor}`}
          title="Click to configure Dalamud Live Sync"
        >
          <span className={`w-1.5 h-1.5 rounded-full ${statusDotColor} ${statusPulse ? 'animate-ping' : ''}`} />
          <span className="truncate max-w-[130px] hidden md:inline">{statusBadgeText}</span>
        </button>

        {/* Character Sync Button */}
        <button
          id="titlebar-character-btn"
          onClick={onOpenSyncModal}
          className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[10.5px] font-medium text-slate-300 border border-slate-800/80 bg-slate-900/70 hover:bg-slate-800/90 hover:text-amber-200 transition-all"
          title="Switch or sync character profile"
        >
          {character.avatar ? (
            <img
              src={character.avatar}
              alt=""
              className="w-3.5 h-3.5 rounded-full object-cover border border-amber-400/40"
            />
          ) : (
            <User className="w-3 h-3 text-slate-400" />
          )}
          <span className="truncate max-w-[140px] font-normal">
            <span className="text-amber-200 font-semibold">{character.name}</span>
            <span className="text-slate-400 text-[10px] ml-1 hidden lg:inline">· {character.server}</span>
          </span>
        </button>

        {/* Tataru AI Quick Button */}
        <button
          id="titlebar-tataru-btn"
          onClick={onOpenAiAdvisor}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] text-purple-300/90 border border-purple-900/40 bg-purple-950/30 hover:bg-purple-900/50 transition-colors hidden sm:flex"
          title="Ask Tataru AI Advisor"
        >
          <Bot className="w-3 h-3 text-purple-400" />
          <span className="text-[10px]">Tataru</span>
        </button>

        {/* Divider before window controls */}
        <div className="w-[1px] h-4 bg-slate-800 mx-1" />

        {/* Window Control Action Buttons */}
        <div className="flex items-center">
          {/* Minimize */}
          <button
            id="titlebar-minimize-btn"
            onClick={handleMinimize}
            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 transition-colors"
            title="Minimize"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          {/* Maximize / Restore */}
          <button
            id="titlebar-maximize-btn"
            onClick={handleMaximize}
            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 transition-colors"
            title={isMaximized || isFullscreen ? 'Restore' : 'Maximize'}
          >
            {isMaximized || isFullscreen ? (
              <Copy className="w-3 h-3 rotate-180" />
            ) : (
              <Square className="w-3 h-3" />
            )}
          </button>

          {/* Close */}
          <button
            id="titlebar-close-btn"
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white hover:bg-red-600/90 transition-colors rounded-tr-[2px]"
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
