import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Shield,
  Sword,
  Sparkles,
  ChevronRight,
  TrendingUp,
  MapPin,
  Coins,
  Compass,
  Award,
  Zap,
  Info,
  CheckCircle2,
  ExternalLink,
  Plus,
  RefreshCw,
  ShoppingBag,
  X,
  Camera,
  UserCheck,
  Target,
  Flame,
  Activity,
  Milestone,
  Gauge,
  Layers,
  CircleDot,
} from 'lucide-react';
import { LodestoneCharacter, GearItem, GearSlotKey, GearUpgradeOption, CharacterGearSet, MeldedMateria } from '../types/ffxiv';
import { buildDynamicGearSetFromLodestone } from '../data/gearDatabase';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { formatJobName } from '../utils/jobHelper';
import { resolveMateriaInfo } from '../utils/materiaHelper';
import { batchResolveItemsFromServer } from '../services/ffxivApiService';
import { safeSetItem } from '../services/storageService';

interface CharacterGearViewProps {
  character: LodestoneCharacter;
  isDarkMode: boolean;
  onUpdateCharacter?: (updated: LodestoneCharacter) => void;
  onNavigateToTab?: (tab: 'inventory' | 'relic_planner' | 'encyclopedia' | 'analytics') => void;
  onOpenAiAdvisorWithPrompt?: (prompt: string) => void;
  onOpenLodestoneSyncModal: () => void;
}

// Helper to determine Materia Gem Color by Stat
export const getMateriaColor = (statName: string): { bg: string; border: string; glow: string; text: string } => {
  const s = (statName || '').toLowerCase();
  if (s.includes('crit')) {
    return { bg: 'bg-cyan-400', border: 'border-cyan-300', glow: 'shadow-[0_0_8px_rgba(34,211,238,0.9)]', text: 'text-cyan-300' };
  }
  if (s.includes('direct') || s.includes('d.hit')) {
    return { bg: 'bg-sky-400', border: 'border-sky-300', glow: 'shadow-[0_0_8px_rgba(56,189,248,0.9)]', text: 'text-sky-300' };
  }
  if (s.includes('det') || s.includes('determination')) {
    return { bg: 'bg-purple-400', border: 'border-purple-300', glow: 'shadow-[0_0_8px_rgba(168,85,247,0.9)]', text: 'text-purple-300' };
  }
  if (s.includes('speed') || s.includes('skspd') || s.includes('spspd')) {
    return { bg: 'bg-emerald-400', border: 'border-emerald-300', glow: 'shadow-[0_0_8px_rgba(52,211,153,0.9)]', text: 'text-emerald-300' };
  }
  if (s.includes('tenacity') || s.includes('piety')) {
    return { bg: 'bg-amber-400', border: 'border-amber-300', glow: 'shadow-[0_0_8px_rgba(245,158,11,0.9)]', text: 'text-amber-300' };
  }
  return { bg: 'bg-rose-400', border: 'border-rose-300', glow: 'shadow-[0_0_8px_rgba(251,113,133,0.9)]', text: 'text-rose-300' };
};

export const CharacterGearView: React.FC<CharacterGearViewProps> = ({
  character,
  isDarkMode,
  onUpdateCharacter,
  onNavigateToTab,
  onOpenAiAdvisorWithPrompt,
  onOpenLodestoneSyncModal,
}) => {
  const [imageLoadFailed, setImageLoadFailed] = useState<boolean>(false);

  const activeGearSet: CharacterGearSet = useMemo(() => {
    return buildDynamicGearSetFromLodestone(character);
  }, [character]);

  // Automatically resolve any equipped gear that still has placeholder labels or missing icons
  useEffect(() => {
    const unresolvedIds: number[] = [];
    Object.values(activeGearSet.slots).forEach((item) => {
      if (item) {
        const rawId = item.itemId || (typeof item.id === 'number' ? item.id : Number(String(item.id).replace(/^[^\d]*/, '')) || undefined);
        if (rawId && rawId > 0 && (item.name.startsWith('Item #') || !item.icon || item.icon.includes('020000/020001.png') || item.itemLevel <= 1)) {
          unresolvedIds.push(rawId);
        }
      }
    });

    if (unresolvedIds.length > 0) {
      batchResolveItemsFromServer(unresolvedIds).then((batch) => {
        if (batch && Object.keys(batch).length > 0 && onUpdateCharacter && character && character.equippedGear) {
          const updatedEquipped = { ...character.equippedGear };
          let hasChanges = false;
          Object.keys(updatedEquipped).forEach((slotKey) => {
            const currentSlot = updatedEquipped[slotKey as GearSlotKey];
            if (!currentSlot) return;
            const slotRawId = currentSlot.itemId || (typeof currentSlot.id === 'number' ? currentSlot.id : Number(String(currentSlot.id).replace(/^[^\d]*/, '')) || undefined);
            if (slotRawId && batch[slotRawId] && batch[slotRawId].name && !batch[slotRawId].name.startsWith('Item #')) {
              const remote = batch[slotRawId];
              hasChanges = true;
              updatedEquipped[slotKey as GearSlotKey] = {
                ...currentSlot,
                itemId: slotRawId,
                name: remote.name,
                icon: remote.icon || currentSlot.icon,
                itemLevel: (remote.itemLevel && remote.itemLevel > 1) ? remote.itemLevel : currentSlot.itemLevel,
                equipLevel: remote.equipLevel || currentSlot.equipLevel,
                rarity: (remote.rarity as any) || currentSlot.rarity,
                shortSummary: `IL ${(remote.itemLevel && remote.itemLevel > 1) ? remote.itemLevel : currentSlot.itemLevel} • In-Game Equipped`,
              };
            }
          });
          if (hasChanges) {
            const nextChar = { ...character, equippedGear: updatedEquipped };
            safeSetItem('ffxiv_character', JSON.stringify(nextChar));
            onUpdateCharacter(nextChar);
          }
        }
      });
    }
  }, [activeGearSet, character, onUpdateCharacter]);

  // Active hovered or selected gear slot for detail & upgrade suggestions
  const [activeSlotKey, setActiveSlotKey] = useState<GearSlotKey>('body');
  const [pinnedSlotKey, setPinnedSlotKey] = useState<GearSlotKey | null>('body');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState<boolean>(false);
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  // Currently focused item
  const focusedSlot = pinnedSlotKey || activeSlotKey;
  const currentItem: GearItem | null = activeGearSet.slots[focusedSlot];

  const handleSlotHover = (slotKey: GearSlotKey) => {
    setActiveSlotKey(slotKey);
  };

  const handleSlotClick = (slotKey: GearSlotKey) => {
    setPinnedSlotKey(slotKey);
    setActiveSlotKey(slotKey);
  };

  const showToast = (message: string) => {
    setCopiedNotification(message);
    setTimeout(() => setCopiedNotification(null), 3000);
  };

  // Milestone / BiS progression calculation
  const maxPatchIL = 730; // Dawntrail 7.1 Savage BiS Cap
  const minTierIL = 270;
  const currentAvgIL = activeGearSet.averageItemLevel || 270;
  const progressPercent = Math.min(100, Math.max(15, Math.round(((currentAvgIL - 100) / (maxPatchIL - 100)) * 100)));

  return (
    <div
      id="character-gear-screen"
      className="relative min-h-[calc(100vh-8rem)] w-full overflow-hidden flex flex-col justify-between bg-transparent text-slate-100 select-none font-sans"
    >
      {/* Background Atmosphere Subtle Vignette */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute inset-0 bg-gradient-to-t from-[#06080D] via-transparent to-[#06080D]/60" />
      </div>

      {/* Main Interactive Stage */}
      <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-2 sm:px-6 py-3 flex flex-col items-center justify-between">
        
        {/* Character Title, Guild/FC, Name & Job Headline */}
        <div className="text-center my-1">
          {/* Free Company / Guild Name in Yellow Gold font */}
          <div className="flex items-center justify-center gap-2 flex-wrap mb-0.5">
            {character.freeCompany || character.companyTag || character.title ? (
              <span className="text-xs font-bold tracking-widest uppercase text-amber-400 drop-shadow-[0_1px_8px_rgba(251,191,36,0.35)]">
                « {character.freeCompany || character.companyTag || character.title} »
              </span>
            ) : null}
          </div>

          {/* Character Main Name */}
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] flex items-center justify-center">
            <span>{character.name || activeGearSet.characterName}</span>
          </h1>

          {/* Current Job & Server/DataCenter Headline */}
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-cyan-300/90 tracking-wide mt-1.5 drop-shadow">
            <span className="px-3 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-cyan-200 font-semibold shadow-[0_0_10px_rgba(34,211,238,0.2)]">
              Level {character.activeJob?.level ?? activeGearSet.level} {formatJobName(character.activeJob?.name ?? activeGearSet.job)}
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-300 font-medium">
              {character.server || activeGearSet.server} ({character.datacenter || activeGearSet.datacenter})
            </span>
          </div>
        </div>

        {/* Center Stage: Hero Character Avatar & Symmetrical Equipment Columns */}
        <div className="relative w-full max-w-5xl flex-1 min-h-[460px] flex items-center justify-center my-2">

          {/* Ambient Glowing Pedestal & Atmospheric Floor Platform Aura */}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-[340px] sm:w-[540px] h-36 sm:h-48 pointer-events-none flex items-center justify-center z-0">
            {/* Wide soft radiant floor bloom with purple/pink tint */}
            <div className="absolute inset-0 rounded-[100%] bg-gradient-to-t from-cyan-500/40 via-fuchsia-600/30 to-transparent blur-3xl animate-pulse-glow" />
            {/* Concentrated glowing pedestal base spotlight */}
            <div className="w-72 sm:w-[420px] h-20 sm:h-28 rounded-[100%] bg-gradient-to-r from-cyan-400/50 via-purple-400/45 to-pink-500/45 blur-2xl animate-pulse shadow-[0_0_50px_rgba(236,72,153,0.4)]" />
            {/* Luminous ground contact reflection ellipse */}
            <div className="w-48 sm:w-72 h-8 sm:h-12 rounded-[100%] bg-cyan-300/30 blur-lg" />
          </div>

          {/* Hero Character Visual / Authentic Lodestone Portrait with Rounded Glass Mask & Front Border */}
          <div className="relative z-10 h-[390px] sm:h-[460px] aspect-[640/873] flex items-center justify-center group">
            
            {/* Volumetric Rotating Multi-Spectral Aura Behind Character (Radiating Freely) */}
            <div className="absolute -inset-10 bg-[radial-gradient(circle_at_center,rgba(236,72,153,0.55)_0%,rgba(168,85,247,0.45)_35%,rgba(34,211,238,0.5)_65%,transparent_80%)] rounded-full blur-3xl pointer-events-none animate-spin-slow" />
            <div className="absolute -inset-6 bg-[conic-gradient(from_0deg,rgba(34,211,238,0.55),rgba(168,85,247,0.6),rgba(244,114,182,0.65),rgba(59,130,246,0.5),rgba(34,211,238,0.55))] rounded-full blur-2xl pointer-events-none animate-spin-slow-reverse" />
            <div className="absolute inset-0 bg-gradient-to-t from-cyan-400/60 via-fuchsia-500/50 to-indigo-500/40 rounded-full blur-xl pointer-events-none animate-pulse-glow" />

            {/* Masked Character Container with Rounded Edges & Tight Outer Border */}
            <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-[0_4px_30px_rgba(0,0,0,0.85)] border border-cyan-400/40 group-hover:border-cyan-300/80 transition-colors duration-300">
              
              {/* Real In-Game Full Body Character Photo from Lodestone (Edge-to-Edge Flush Fit) */}
              <img
                src={
                  imageLoadFailed
                    ? activeGearSet.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(activeGearSet.characterName)}`
                    : activeGearSet.characterArtworkUrl || activeGearSet.avatarUrl
                }
                alt={activeGearSet.characterName}
                className="w-full h-full object-cover object-center filter contrast-105 brightness-105 transition-transform duration-300 group-hover:scale-[1.03]"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  if (!imageLoadFailed && activeGearSet.avatarUrl) {
                    setImageLoadFailed(true);
                  } else {
                    (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(activeGearSet.characterName)}`;
                  }
                }}
              />

              {/* Subtle soft gradient highlight at the very bottom edge */}
              <div className="absolute bottom-0 inset-x-0 h-10 bg-gradient-to-t from-[#080C16]/70 to-transparent pointer-events-none z-10" />

              {/* Front Floating Rounded Glass Frame & Highlight Rim (No dark inner shadow) */}
              <div className="absolute inset-0 rounded-2xl border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)] pointer-events-none z-20" />
            </div>
          </div>

          {/* LEFT COLUMN: Main Hand Weapon & Left-Side Armor (Main Hand, Head, Body, Hands, Legs, Feet) */}
          <div className="absolute left-1 sm:left-4 md:left-6 top-1/2 -translate-y-1/2 flex flex-col gap-2 sm:gap-2.5 z-20 max-w-[220px] sm:max-w-[280px] md:max-w-[320px] w-full">
            
            {/* 1. MAIN HAND (WEAPON) */}
            {activeGearSet.slots.main_hand && (
              <GearCalloutCard
                item={activeGearSet.slots.main_hand}
                slotKey="main_hand"
                isPinned={pinnedSlotKey === 'main_hand'}
                isActive={activeSlotKey === 'main_hand'}
                align="left"
                onHover={() => handleSlotHover('main_hand')}
                onClick={() => handleSlotClick('main_hand')}
              />
            )}

            {/* OFF HAND (SHIELD / SECONDARY) */}
            {activeGearSet.slots.off_hand && (
              <GearCalloutCard
                item={activeGearSet.slots.off_hand}
                slotKey="off_hand"
                isPinned={pinnedSlotKey === 'off_hand'}
                isActive={activeSlotKey === 'off_hand'}
                align="left"
                onHover={() => handleSlotHover('off_hand')}
                onClick={() => handleSlotClick('off_hand')}
              />
            )}

            {/* 2. HEAD SLOT */}
            {activeGearSet.slots.head && (
              <GearCalloutCard
                item={activeGearSet.slots.head}
                slotKey="head"
                isPinned={pinnedSlotKey === 'head'}
                isActive={activeSlotKey === 'head'}
                align="left"
                onHover={() => handleSlotHover('head')}
                onClick={() => handleSlotClick('head')}
              />
            )}

            {/* 3. BODY SLOT */}
            {activeGearSet.slots.body && (
              <GearCalloutCard
                item={activeGearSet.slots.body}
                slotKey="body"
                isPinned={pinnedSlotKey === 'body'}
                isActive={activeSlotKey === 'body'}
                align="left"
                onHover={() => handleSlotHover('body')}
                onClick={() => handleSlotClick('body')}
              />
            )}

            {/* 4. HANDS SLOT */}
            {activeGearSet.slots.hands && (
              <GearCalloutCard
                item={activeGearSet.slots.hands}
                slotKey="hands"
                isPinned={pinnedSlotKey === 'hands'}
                isActive={activeSlotKey === 'hands'}
                align="left"
                onHover={() => handleSlotHover('hands')}
                onClick={() => handleSlotClick('hands')}
              />
            )}

            {/* 5. LEGS SLOT */}
            {activeGearSet.slots.legs && (
              <GearCalloutCard
                item={activeGearSet.slots.legs}
                slotKey="legs"
                isPinned={pinnedSlotKey === 'legs'}
                isActive={activeSlotKey === 'legs'}
                align="left"
                onHover={() => handleSlotHover('legs')}
                onClick={() => handleSlotClick('legs')}
              />
            )}

            {/* 6. FEET SLOT */}
            {activeGearSet.slots.feet && (
              <GearCalloutCard
                item={activeGearSet.slots.feet}
                slotKey="feet"
                isPinned={pinnedSlotKey === 'feet'}
                isActive={activeSlotKey === 'feet'}
                align="left"
                onHover={() => handleSlotHover('feet')}
                onClick={() => handleSlotClick('feet')}
              />
            )}
          </div>

          {/* RIGHT COLUMN: Soul Crystal & Accessories (Soul Crystal, Ears, Neck, Wrists, Right Ring, Left Ring) */}
          <div className="absolute right-1 sm:right-4 md:right-6 top-1/2 -translate-y-1/2 flex flex-col gap-2 sm:gap-2.5 z-20 max-w-[220px] sm:max-w-[280px] md:max-w-[320px] w-full items-end">
            
            {/* 1. SOUL CRYSTAL (JOB STONE) */}
            {activeGearSet.slots.soul_crystal ? (
              <GearCalloutCard
                item={activeGearSet.slots.soul_crystal}
                slotKey="soul_crystal"
                isPinned={pinnedSlotKey === 'soul_crystal'}
                isActive={activeSlotKey === 'soul_crystal'}
                align="right"
                onHover={() => handleSlotHover('soul_crystal')}
                onClick={() => handleSlotClick('soul_crystal')}
              />
            ) : (
              <div className="h-10 sm:h-12" />
            )}

            {/* 2. EARRINGS */}
            {activeGearSet.slots.ears && (
              <GearCalloutCard
                item={activeGearSet.slots.ears}
                slotKey="ears"
                isPinned={pinnedSlotKey === 'ears'}
                isActive={activeSlotKey === 'ears'}
                align="right"
                onHover={() => handleSlotHover('ears')}
                onClick={() => handleSlotClick('ears')}
              />
            )}

            {/* 3. NECKLACE */}
            {activeGearSet.slots.neck && (
              <GearCalloutCard
                item={activeGearSet.slots.neck}
                slotKey="neck"
                isPinned={pinnedSlotKey === 'neck'}
                isActive={activeSlotKey === 'neck'}
                align="right"
                onHover={() => handleSlotHover('neck')}
                onClick={() => handleSlotClick('neck')}
              />
            )}

            {/* 4. BRACELETS (WRISTS) */}
            {activeGearSet.slots.wrists && (
              <GearCalloutCard
                item={activeGearSet.slots.wrists}
                slotKey="wrists"
                isPinned={pinnedSlotKey === 'wrists'}
                isActive={activeSlotKey === 'wrists'}
                align="right"
                onHover={() => handleSlotHover('wrists')}
                onClick={() => handleSlotClick('wrists')}
              />
            )}

            {/* 5. RIGHT RING */}
            {activeGearSet.slots.right_ring && (
              <GearCalloutCard
                item={activeGearSet.slots.right_ring}
                slotKey="right_ring"
                isPinned={pinnedSlotKey === 'right_ring'}
                isActive={activeSlotKey === 'right_ring'}
                align="right"
                onHover={() => handleSlotHover('right_ring')}
                onClick={() => handleSlotClick('right_ring')}
              />
            )}

            {/* 6. LEFT RING */}
            {activeGearSet.slots.left_ring && (
              <GearCalloutCard
                item={activeGearSet.slots.left_ring}
                slotKey="left_ring"
                isPinned={pinnedSlotKey === 'left_ring'}
                isActive={activeSlotKey === 'left_ring'}
                align="right"
                onHover={() => handleSlotHover('left_ring')}
                onClick={() => handleSlotClick('left_ring')}
              />
            )}
          </div>
        </div>

        {/* Hovered / Pinned Item Upgrade Panel (Bottom Overlay Drawer) */}
        {currentItem && (
          <div className="relative z-30 w-full max-w-4xl bg-[#0C111D]/95 backdrop-blur-xl border border-cyan-500/40 rounded-xl p-3 sm:p-4 shadow-[0_8px_32px_rgba(0,0,0,0.8)] my-1.5">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-cyan-950/60 pb-3">
              
              {/* Item Overview & 🌟 IDEA 3: Rich Materia Melded Tray */}
              <div className="flex items-center gap-3">
                <div className="relative w-12 h-12 rounded-lg bg-[#0A0D15] border border-cyan-500/50 p-1 flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.3)]">
                  <FFXIVItemIcon
                    icon={currentItem.icon}
                    name={currentItem.name}
                    itemId={currentItem.itemId || (typeof currentItem.id === 'number' ? currentItem.id : Number(String(currentItem.id).replace(/^[^\d]*/, '')) || undefined)}
                    isHQ={currentItem.isHQ}
                    className="w-full h-full object-contain"
                    sizeClassName="w-10 h-10"
                    showHQBadge={currentItem.isHQ}
                  />
                  <span className="absolute -top-1.5 -right-1.5 px-1 py-0.2 rounded bg-cyan-950 border border-cyan-400 text-[9px] font-mono text-cyan-300 font-bold">
                    IL {currentItem.itemLevel}
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm sm:text-base text-white">
                      {currentItem.name}
                    </h3>
                    <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 font-mono">
                      {currentItem.slotLabel}
                    </span>
                  </div>
                  
                  {/* Subline / Materia / Specialization Status in Drawer */}
                  <div className="flex flex-wrap items-center gap-2 mt-1 min-h-[22px]">
                    <span className="text-[11px] text-slate-400">
                      Source: {currentItem.slot === 'soul_crystal' ? 'Job Quest / Hall of the Novice' : (currentItem.sourceSummary || 'Eorzea Gear Vendor / Dungeon')}
                    </span>
                    
                    {/* Melded Gems visual pills OR Job Stone indicator */}
                    {currentItem.slot === 'soul_crystal' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300">
                        <Sparkles className="w-2.5 h-2.5 text-cyan-400" />
                        Class Specialization
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5 bg-[#090D17] border border-cyan-900/60 px-2 py-0.5 rounded-md">
                        <span className="text-[10px] text-cyan-300 font-semibold">Materia:</span>
                        {(currentItem.meldedMateria && currentItem.meldedMateria.length > 0) ? (
                          (currentItem.meldedMateria || []).map((m, mIdx) => {
                            const resolved = resolveMateriaInfo(m);
                            const val = resolved?.value ?? m.value ?? 54;
                            const statName = resolved?.stat || m.stat || 'Substat';
                            const statAbbr = resolved?.statAbbr || (m.stat || m.name || 'MELD').slice(0, 4);
                            const style = resolved?.colorClass || getMateriaColor(statName);
                            return (
                              <span
                                key={mIdx}
                                className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${style.bg}/20 border ${style.border} ${style.text} ${style.glow}`}
                                title={`${resolved?.name || m.name || 'Materia'}: +${val} ${statName}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${style.bg} animate-pulse`} />
                                +{val} {statAbbr}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-[10px] text-slate-400 font-mono italic">Ready to meld</span>
                        )}
                        {Array.from({ length: Math.max(0, (currentItem.materiaSlots || 2) - (currentItem.meldedMateria?.length || 0)) }).map((_, eIdx) => (
                          <span
                            key={eIdx}
                            className="w-3.5 h-3.5 rounded-full border border-dashed border-cyan-700/60 flex items-center justify-center text-[8px] text-cyan-400 font-bold"
                            title="Open Materia Socket"
                          >
                            +
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                {currentItem.slot === 'soul_crystal' ? (
                  <button
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-cyan-950/80 border border-cyan-500/50 hover:bg-cyan-900/80 text-cyan-300 transition-all cursor-pointer"
                  >
                    <Shield className="w-4 h-4 text-cyan-400" />
                    <span>Job Crystal Details</span>
                  </button>
                ) : (currentItem.upgrades || []).length > 0 ? (
                  <button
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-[0_0_15px_rgba(34,211,238,0.4)] transition-all cursor-pointer"
                  >
                    <TrendingUp className="w-4 h-4" />
                    <span>View Upgrade Paths ({(currentItem.upgrades || []).length})</span>
                  </button>
                ) : (
                  <button
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-slate-800/80 border border-slate-700 text-slate-300 hover:bg-slate-700/80 transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Peak Item Status</span>
                  </button>
                )}

                {onOpenAiAdvisorWithPrompt && (
                  <button
                    onClick={() => {
                      if (currentItem.slot === 'soul_crystal') {
                        onOpenAiAdvisorWithPrompt(
                          `Tataru, what are the best opener rotations, job gauge mechanics, and master playstyles for ${activeGearSet.job}?`
                        );
                      } else {
                        onOpenAiAdvisorWithPrompt(
                          `How do I farm or acquire the Best-in-Slot upgrade for my ${currentItem.name} (${currentItem.slotLabel}) on ${activeGearSet.job}? Give exact locations, vendors, and fastest steps.`
                        );
                      }
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#141B2D] border border-[#C9A227]/40 hover:border-[#E5C358] text-[#E5C358] transition-all"
                    title={currentItem.slot === 'soul_crystal' ? "Ask Tataru AI for Job rotation guide" : "Ask Tataru AI how to get upgrade"}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Ask Tataru</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Upgrade Recommendations Cards (Standardized 3-Card Deck with Fixed Height to Prevent Any Layout Shift) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 sm:gap-3 mt-2.5">
              {currentItem.slot === 'soul_crystal' ? (
                <>
                  {/* Card 1: Specialization */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="h-[96px] p-2.5 rounded-lg bg-[#0E1524]/90 border border-cyan-500/30 hover:border-cyan-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                          Job Specialization
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                          Level 30+
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 truncate">
                        {currentItem.name}
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono font-semibold">
                          Job Discipline
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 font-mono font-semibold">
                          Lv. 100 Dawntrail
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-cyan-300 flex items-center gap-1 font-mono truncate">
                      <CheckCircle2 className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                      <span>Permanent Key Soul Stone</span>
                    </div>
                  </div>

                  {/* Card 2: Actions & Gauge */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="h-[96px] p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-indigo-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                          Action Traits
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-indigo-950 border border-indigo-500/40 text-indigo-300">
                          Gauge Active
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-indigo-200 truncate">
                        Job Gauge & Action Pool
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 font-mono font-semibold">
                          Burst Actions
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-300 font-mono font-semibold">
                          Role Actions
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                      <Sparkles className="w-3 h-3 text-indigo-400 flex-shrink-0" />
                      <span>Zero IL / No Upgrades Needed</span>
                    </div>
                  </div>

                  {/* Card 3: Mastery Guide */}
                  <div
                    onClick={() => {
                      if (onOpenAiAdvisorWithPrompt) {
                        onOpenAiAdvisorWithPrompt(
                          `Tataru, what are the best opener rotations, job gauge mechanics, and master playstyles for ${activeGearSet.job}?`
                        );
                      }
                    }}
                    className="h-[96px] p-2.5 rounded-lg bg-[#0E1524]/90 border border-amber-500/30 hover:border-amber-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#E5C358]">
                          Job Mastery
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-950/80 border border-amber-500/40 text-amber-300">
                          BiS Enabler
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-amber-200 truncate">
                        {activeGearSet.job} Master Discipline
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-950/60 border border-amber-500/30 text-amber-300 font-mono font-semibold">
                          High-End Duty Ready
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-[#E5C358] flex items-center gap-1 font-semibold truncate">
                      <Sparkles className="w-3 h-3 text-amber-400 flex-shrink-0" />
                      <span>Ask Tataru for {activeGearSet.job} Guide &rarr;</span>
                    </div>
                  </div>
                </>
              ) : (currentItem.upgrades || []).length === 0 ? (
                <>
                  {/* Peak Gear: Card 1 */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="h-[96px] p-2.5 rounded-lg bg-[#0E1524]/90 border border-emerald-500/30 hover:border-emerald-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                          {currentItem.itemLevel >= 730 ? 'Peak Tier Achieved' : 'Equipment Level'}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300">
                          IL {currentItem.itemLevel}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-emerald-200 truncate">
                        {currentItem.name}
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold">
                          {currentItem.itemLevel >= 730 ? 'Best-in-Slot' : `Tier IL ${currentItem.itemLevel}`}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-300 font-mono font-semibold">
                          {currentItem.rarity === 'relic' ? 'Relic Weapon' : 'Active Gear'}
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-emerald-300 flex items-center gap-1 font-mono truncate">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                      <span>{currentItem.itemLevel >= 730 ? 'Optimal Progression Tier' : 'Equipped Gear Piece'}</span>
                    </div>
                  </div>

                  {/* Peak Gear: Card 2 */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="h-[96px] p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-cyan-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                          Materia Status
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                          {`${currentItem.meldedMateria?.length || 0}/${currentItem.materiaSlots || (currentItem.meldedMateria?.length ? Math.max(currentItem.meldedMateria.length, 2) : 2)} Melded`}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 truncate">
                        {currentItem.meldedMateria && currentItem.meldedMateria.length > 0
                          ? currentItem.meldedMateria.map((m) => {
                              const r = resolveMateriaInfo(m);
                              return `+${r?.value ?? m.value ?? 54} ${r?.statAbbr || 'Stat'}`;
                            }).join(', ')
                          : 'Open Sockets Available'}
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        {currentItem.meldedMateria && currentItem.meldedMateria.length > 0 ? (
                          currentItem.meldedMateria.slice(0, 2).map((m, idx) => {
                            const r = resolveMateriaInfo(m);
                            return (
                              <span key={idx} className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono font-semibold truncate">
                                +{r?.value ?? m.value ?? 54} {r?.statAbbr || r?.stat || 'Stat'}
                              </span>
                            );
                          })
                        ) : (
                          <>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono font-semibold">
                              Ready to Meld
                            </span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-400 font-mono font-semibold">
                              {currentItem.materiaSlots || 2} Open Sockets
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                      <Sparkles className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                      <span>{currentItem.meldedMateria?.length ? 'Melded Stat Boosts Active' : 'Materia Melds Available'}</span>
                    </div>
                  </div>

                  {/* Peak Gear: Card 3 */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="h-[96px] p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-slate-500 transition-all cursor-pointer flex flex-col justify-between shadow-sm group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Next Major Tier
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-300">
                          Upcoming Patch
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-slate-200 truncate">
                        Future Raid & Crafted Sets
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-300 font-mono font-semibold">
                          Savage Tier
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-300 font-mono font-semibold">
                          Augmented
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1 font-mono truncate">
                      <Compass className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span>Check back for new patch releases</span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Upgrade Card 1: Primary Upgrade */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="h-[96px] p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-cyan-400/80 transition-all cursor-pointer group shadow-sm hover:shadow-[0_0_12px_rgba(34,211,238,0.2)] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                          {currentItem.upgrades[0].tierCategory}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                          IL {currentItem.upgrades[0].targetItemLevel}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 truncate">
                        {currentItem.upgrades[0].targetItemName}
                      </h4>

                      {/* Stat Gains Preview */}
                      <div className="flex flex-wrap gap-1.5 my-1">
                        {currentItem.upgrades[0].statGains.map((sg, sIdx) => (
                          <span
                            key={sIdx}
                            className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold"
                          >
                            +{sg.gain} {sg.statName}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Where to get */}
                    <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                      <span>{currentItem.upgrades[0].whereToGet.location}</span>
                    </div>
                  </div>

                  {/* Card 2: Upgrade 2 OR Materia Optimization */}
                  {currentItem.upgrades[1] ? (
                    <div
                      onClick={() => setIsUpgradeModalOpen(true)}
                      className="h-[96px] p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-cyan-400/80 transition-all cursor-pointer group shadow-sm hover:shadow-[0_0_12px_rgba(34,211,238,0.2)] flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                            {currentItem.upgrades[1].tierCategory}
                          </span>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                            IL {currentItem.upgrades[1].targetItemLevel}
                          </span>
                        </div>

                        <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 truncate">
                          {currentItem.upgrades[1].targetItemName}
                        </h4>

                        <div className="flex flex-wrap gap-1.5 my-1">
                          {currentItem.upgrades[1].statGains.map((sg, sIdx) => (
                            <span
                              key={sIdx}
                              className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold"
                            >
                              +{sg.gain} {sg.statName}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                        <span>{currentItem.upgrades[1].whereToGet.location}</span>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => setIsUpgradeModalOpen(true)}
                      className="h-[96px] p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-emerald-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                            Materia Optimization
                          </span>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300">
                            {`${currentItem.meldedMateria?.length || 0}/${currentItem.materiaSlots || (currentItem.meldedMateria?.length ? Math.max(currentItem.meldedMateria.length, 2) : 2)} Melded`}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-white group-hover:text-emerald-200 truncate">
                          Grade XI / XII Overmeld
                        </h4>
                        <div className="flex flex-wrap gap-1.5 my-1">
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono font-semibold">
                            +72 Crit Hit
                          </span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 font-mono font-semibold">
                            +72 Direct Hit
                          </span>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                        <Sparkles className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                        <span>Maximize secondary substat caps</span>
                      </div>
                    </div>
                  )}

                  {/* Card 3: Upgrade 3 OR Acquisition Vendor */}
                  {currentItem.upgrades[2] ? (
                    <div
                      onClick={() => setIsUpgradeModalOpen(true)}
                      className="h-[96px] p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-cyan-400/80 transition-all cursor-pointer group shadow-sm hover:shadow-[0_0_12px_rgba(34,211,238,0.2)] flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                            {currentItem.upgrades[2].tierCategory}
                          </span>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                            IL {currentItem.upgrades[2].targetItemLevel}
                          </span>
                        </div>

                        <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 truncate">
                          {currentItem.upgrades[2].targetItemName}
                        </h4>

                        <div className="flex flex-wrap gap-1.5 my-1">
                          {currentItem.upgrades[2].statGains.map((sg, sIdx) => (
                            <span
                              key={sIdx}
                              className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold"
                            >
                              +{sg.gain} {sg.statName}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                        <span>{currentItem.upgrades[2].whereToGet.location}</span>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => setIsUpgradeModalOpen(true)}
                      className="h-[96px] p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-amber-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#E5C358]">
                            Exchange Route
                          </span>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-950/80 border border-amber-500/40 text-amber-300">
                            Vendor
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-white group-hover:text-amber-200 truncate">
                          {currentItem.upgrades[0]?.whereToGet.method || 'Allagan Tomestone / Raid'}
                        </h4>
                        <div className="flex flex-wrap gap-1.5 my-1">
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-950/60 border border-amber-500/30 text-amber-300 font-mono font-semibold">
                            Tokens & Tomestones
                          </span>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                        <Compass className="w-3 h-3 text-amber-400 flex-shrink-0" />
                        <span>{currentItem.upgrades[0]?.whereToGet.location || 'Solution Nine (X:8.7, Y:13.4)'}</span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Bottom HUD: Stats Attributes Bar with Glowing Meters */}
        <div
          id="gear-stats-hud"
          className="relative z-20 w-full max-w-4xl bg-[#090D16]/90 backdrop-blur-md border border-cyan-900/50 rounded-xl px-4 py-2 shadow-[0_4px_24px_rgba(0,0,0,0.8)] mt-1"
        >
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 text-center">
            
            {/* HP */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">HP</span>
              <span className="text-xs sm:text-sm font-bold text-white font-mono">{activeGearSet.statsHud.hp}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-emerald-400 w-full rounded-full shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
              </div>
            </div>

            {/* MP */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">MP</span>
              <span className="text-xs sm:text-sm font-bold text-white font-mono">{activeGearSet.statsHud.mp}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-blue-400 w-3/4 rounded-full shadow-[0_0_6px_rgba(96,165,250,0.8)]" />
              </div>
            </div>

            {/* STR */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">STR</span>
              <span className="text-xs sm:text-sm font-bold text-amber-300 font-mono">{activeGearSet.statsHud.str}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-amber-400 w-4/5 rounded-full shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
              </div>
            </div>

            {/* VIT */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">VIT</span>
              <span className="text-xs sm:text-sm font-bold text-emerald-300 font-mono">{activeGearSet.statsHud.vit}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-emerald-400 w-4/5 rounded-full shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
              </div>
            </div>

            {/* CRIT */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-cyan-400">Crit</span>
              <span className="text-xs sm:text-sm font-bold text-cyan-300 font-mono drop-shadow-[0_0_6px_rgba(34,211,238,0.7)]">{activeGearSet.statsHud.crit}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-cyan-400 w-2/3 rounded-full shadow-[0_0_6px_rgba(34,211,238,0.8)]" />
              </div>
            </div>

            {/* DIRECT HIT */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-sky-400">Direct Hit</span>
              <span className="text-xs sm:text-sm font-bold text-sky-300 font-mono drop-shadow-[0_0_6px_rgba(56,189,248,0.7)]">{activeGearSet.statsHud.directHit}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-sky-400 w-1/2 rounded-full shadow-[0_0_6px_rgba(56,189,248,0.8)]" />
              </div>
            </div>

            {/* DET */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-purple-400">Det</span>
              <span className="text-xs sm:text-sm font-bold text-purple-300 font-mono drop-shadow-[0_0_6px_rgba(168,85,247,0.7)]">{activeGearSet.statsHud.det}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-purple-400 w-3/5 rounded-full shadow-[0_0_6px_rgba(168,85,247,0.8)]" />
              </div>
            </div>

            {/* TENACITY / SPEED */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                {activeGearSet.statsHud.tenacity ? 'Tenacity' : 'Speed'}
              </span>
              <span className="text-xs sm:text-sm font-bold text-white font-mono">
                {activeGearSet.statsHud.tenacity || activeGearSet.statsHud.skillSpeed || 100}
              </span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-indigo-400 w-1/2 rounded-full shadow-[0_0_6px_rgba(129,140,248,0.8)]" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Upgrade Paths & Location Modal */}
      {isUpgradeModalOpen && currentItem && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in app-no-drag"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <div
            className="relative w-full max-w-2xl bg-[#0E1422] border border-cyan-500/50 rounded-2xl p-6 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col app-no-drag"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-cyan-950/80">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#090D16] border border-cyan-400/60 p-1 flex items-center justify-center shadow-[0_0_15px_rgba(34,211,238,0.3)]">
                  <img
                    src={currentItem.icon}
                    alt={currentItem.name}
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    Upgrade Suggestions for {currentItem.name}
                  </h3>
                  <p className="text-xs text-cyan-300/80">
                    Current Item Level: <strong>IL {currentItem.itemLevel}</strong> • {currentItem.slotLabel} Slot
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsUpgradeModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Upgrade Options List */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
              {(currentItem.upgrades || []).length === 0 ? (
                <div className="p-8 text-center bg-[#121A2C]/60 rounded-xl border border-slate-800">
                  <Sparkles className="w-8 h-8 text-cyan-400 mx-auto mb-2 opacity-80" />
                  <h4 className="text-sm font-bold text-white mb-1">No Upgrade Paths Required</h4>
                  <p className="text-xs text-slate-400">
                    This item is either a unique Job Soul Stone or already at peak tier for this leveling bracket.
                  </p>
                </div>
              ) : (
                (currentItem.upgrades || []).map((upgrade, index) => (
                  <div
                    key={index}
                    className="p-4 rounded-xl bg-[#121A2C] border border-cyan-500/30 hover:border-cyan-400 transition-all shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-cyan-950 border border-cyan-400 text-cyan-300">
                          {upgrade.tierCategory}
                        </span>
                        <h4 className="font-bold text-white text-sm sm:text-base">
                          {upgrade.targetItemName}
                        </h4>
                      </div>

                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-950/80 border border-blue-400 text-blue-300">
                        IL {upgrade.targetItemLevel}
                      </span>
                    </div>

                    {/* Stat Gains */}
                    <div className="flex flex-wrap gap-2 my-2">
                      {upgrade.statGains.map((sg, sIdx) => (
                        <span
                          key={sIdx}
                          className="text-xs px-2 py-0.5 rounded-md bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-mono font-semibold"
                        >
                          +{sg.gain} {sg.statName}
                        </span>
                      ))}
                    </div>

                    {/* Detailed Where to get guide */}
                    <div className="mt-3 p-3 rounded-lg bg-[#0B101D] border border-slate-800 text-xs space-y-1.5">
                      <div className="flex items-center gap-1.5 text-cyan-300 font-semibold">
                        <Compass className="w-4 h-4" />
                        <span>Acquisition Method: {upgrade.whereToGet.method}</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                        <span>
                          <strong>Location / NPC:</strong> {upgrade.whereToGet.npcName ? `${upgrade.whereToGet.npcName} in ` : ''}
                          {upgrade.whereToGet.location}
                        </span>
                      </div>

                      {upgrade.whereToGet.currencyCost && (
                        <div className="flex items-center gap-1.5 text-amber-300">
                          <Coins className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                          <span>
                            Cost / Exchange: <strong>{upgrade.whereToGet.currencyCost}</strong>
                          </span>
                        </div>
                      )}

                      {upgrade.whereToGet.marketCost && (
                        <div className="flex items-center gap-1.5 text-emerald-300">
                          <ShoppingBag className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                          <span>
                            Market Board Value: <strong>{upgrade.whereToGet.marketCost}</strong>
                          </span>
                        </div>
                      )}

                      {upgrade.whereToGet.notes && (
                        <p className="text-slate-400 text-[11px] italic pt-1 border-t border-slate-800">
                          Tip: {upgrade.whereToGet.notes}
                        </p>
                      )}
                    </div>

                    {/* Action row */}
                    <div className="flex items-center justify-end gap-2 mt-3 pt-2">
                      <button
                        onClick={() => {
                          showToast(`Added ${upgrade.targetItemName} to goal planner!`);
                        }}
                        className="flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Track Upgrade</span>
                      </button>
                      {onOpenAiAdvisorWithPrompt && (
                        <button
                          onClick={() => {
                            setIsUpgradeModalOpen(false);
                            onOpenAiAdvisorWithPrompt(
                              `Tataru, what is the best strategy and farming route to obtain ${upgrade.targetItemName} (${upgrade.whereToGet.location})?`
                            );
                          }}
                          className="flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded bg-[#C9A227]/20 border border-[#C9A227]/50 hover:bg-[#C9A227]/30 text-[#E5C358] transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Ask Strategy</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="pt-3 border-t border-cyan-950 flex justify-end">
              <button
                onClick={() => setIsUpgradeModalOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Floating Toast Notification */}
      {copiedNotification && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2 rounded-xl bg-cyan-950 border border-cyan-400 text-cyan-200 text-xs font-semibold shadow-2xl flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-cyan-400" />
          <span>{copiedNotification}</span>
        </div>
      )}
    </div>
  );
};

// Reusable Gear Callout Card Component with 🌟 IDEA 3: Glowing Materia Socket Orbs
interface GearCalloutCardProps {
  item: GearItem;
  slotKey: GearSlotKey;
  isPinned: boolean;
  isActive: boolean;
  align: 'left' | 'right';
  compact?: boolean;
  hasGameTag?: boolean;
  onHover: () => void;
  onClick: () => void;
}

const SLOT_LABEL_MAP: Record<GearSlotKey, string> = {
  main_hand: 'Main Hand',
  off_hand: 'Off Hand',
  head: 'Head',
  body: 'Body',
  hands: 'Hands',
  legs: 'Legs',
  feet: 'Feet',
  soul_crystal: 'Soul Crystal',
  ears: 'Earrings',
  neck: 'Necklace',
  wrists: 'Bracelets',
  right_ring: 'Right Ring',
  left_ring: 'Left Ring',
};

const GearCalloutCard: React.FC<GearCalloutCardProps> = ({
  item,
  slotKey,
  isPinned,
  isActive,
  align,
  compact = false,
  hasGameTag = false,
  onHover,
  onClick,
}) => {
  const isHighlighted = isPinned || isActive;
  const slotDisplayName = SLOT_LABEL_MAP[slotKey] || item.slotLabel || slotKey;

  // Compute Materia Socket Visuals
  const totalSlots = item.materiaSlots || (item.meldedMateria ? item.meldedMateria.length : 0);
  const meldedList = item.meldedMateria || [];

  return (
    <div
      onMouseEnter={onHover}
      onClick={onClick}
      className={`group relative flex items-center gap-2 sm:gap-2.5 transition-all duration-200 cursor-pointer ${
        align === 'right' ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* Item Icon Box */}
      <div
        className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl p-1 flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
          isHighlighted
            ? 'bg-[#0B111F] border-2 border-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.7)] scale-105'
            : 'bg-[#0A0E18]/90 border border-cyan-900/60 group-hover:border-cyan-400/80 group-hover:scale-102'
        }`}
      >
        <FFXIVItemIcon
          icon={item.icon}
          name={item.name}
          itemId={item.itemId || (typeof item.id === 'number' ? item.id : Number(String(item.id).replace(/^[^\d]*/, '')) || undefined)}
          isHQ={item.isHQ}
          className="w-full h-full object-contain"
          sizeClassName="w-8 h-8 sm:w-9 sm:h-9"
          showHQBadge={item.isHQ}
        />
        {/* Glowing Indicator for available upgrades */}
        {item.upgrades && item.upgrades.length > 0 && (
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#07090E] shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
        )}
      </div>

      {/* Info Callout Box */}
      <div
        className={`rounded-xl px-2.5 py-1 sm:py-1.5 transition-all duration-200 backdrop-blur-md min-w-0 ${
          isHighlighted
            ? 'bg-[#0C1220]/95 border border-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.4)]'
            : 'bg-[#090D17]/85 border border-slate-800/80 group-hover:border-cyan-700/80'
        } ${align === 'right' ? 'text-right' : 'text-left'}`}
      >
        <div className={`flex items-center gap-1.5 ${align === 'right' ? 'justify-end' : 'justify-start'}`}>
          <span className="text-[8px] sm:text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-cyan-950/90 text-cyan-300 border border-cyan-800/60 font-mono tracking-wider">
            {slotDisplayName}
          </span>
          {item.itemLevel > 1 && (
            <span className="text-[8px] sm:text-[9px] font-mono font-bold text-amber-300">
              IL {item.itemLevel}
            </span>
          )}
        </div>

        <h4 className="text-[11px] sm:text-xs font-bold text-white group-hover:text-cyan-200 leading-tight truncate max-w-[130px] sm:max-w-[180px] mt-0.5">
          {item.name}
        </h4>

        {!compact && item.shortSummary && (
          <p className="text-[10px] sm:text-[11px] text-cyan-300/90 font-mono mt-0.5 leading-tight truncate max-w-[130px] sm:max-w-[180px]">
            {item.shortSummary}
          </p>
        )}
      </div>
    </div>
  );
};
