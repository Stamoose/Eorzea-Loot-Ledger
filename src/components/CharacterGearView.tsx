import React, { useState, useMemo } from 'react';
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
  Eye,
  Sliders,
  User,
  Layers,
  ShoppingBag,
  Bell,
  X,
  Menu,
  Camera,
  UserCheck,
} from 'lucide-react';
import { LodestoneCharacter, GearItem, GearSlotKey, GearUpgradeOption, CharacterGearSet } from '../types/ffxiv';
import { PRESET_GEAR_SETS, getGearSetForCharacter, buildDynamicGearSetFromLodestone } from '../data/gearDatabase';

interface CharacterGearViewProps {
  character: LodestoneCharacter;
  isDarkMode: boolean;
  onNavigateToTab: (tab: 'inventory' | 'relic_planner' | 'encyclopedia' | 'analytics') => void;
  onOpenAiAdvisorWithPrompt?: (prompt: string) => void;
  onOpenLodestoneSyncModal: () => void;
}

export const CharacterGearView: React.FC<CharacterGearViewProps> = ({
  character,
  isDarkMode,
  onNavigateToTab,
  onOpenAiAdvisorWithPrompt,
  onOpenLodestoneSyncModal,
}) => {
  // Active selected character gear set - default to imported active profile
  const [selectedGearSetId, setSelectedGearSetId] = useState<string>('active-imported');
  const [displayPhotoType, setDisplayPhotoType] = useState<'portrait' | 'avatar'>('portrait');
  const [imageLoadFailed, setImageLoadFailed] = useState<boolean>(false);

  const activeGearSet: CharacterGearSet = useMemo(() => {
    if (selectedGearSetId === 'active-imported' || !selectedGearSetId) {
      return buildDynamicGearSetFromLodestone(character);
    }
    const foundPreset = PRESET_GEAR_SETS.find((set) => set.id === selectedGearSetId);
    if (foundPreset) return foundPreset;
    return buildDynamicGearSetFromLodestone(character);
  }, [selectedGearSetId, character]);

  // Active hovered or selected gear slot for detail & upgrade suggestions
  const [activeSlotKey, setActiveSlotKey] = useState<GearSlotKey>('body');
  const [pinnedSlotKey, setPinnedSlotKey] = useState<GearSlotKey | null>('body');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState<boolean>(false);
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  // Sub-navigation tab inside Character Profile
  const [subTab, setSubTab] = useState<'character' | 'gear' | 'inventory' | 'loot'>('gear');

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

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'relic':
        return 'text-purple-400 border-purple-500/50 bg-purple-950/40';
      case 'rare':
        return 'text-sky-400 border-sky-500/50 bg-sky-950/40';
      case 'uncommon':
        return 'text-emerald-400 border-emerald-500/50 bg-emerald-950/40';
      default:
        return 'text-slate-300 border-slate-600/50 bg-slate-900/40';
    }
  };

  return (
    <div
      id="character-gear-screen"
      className="relative min-h-[calc(100vh-8rem)] w-full overflow-hidden flex flex-col justify-between bg-[#07090E] text-slate-100 select-none font-sans"
    >
      {/* Background Scene: Gothic Dark Castle Ruins with Moonlit Night Sky and Arcane Mist */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-screen scale-105"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 40%, rgba(30, 58, 138, 0.45) 0%, rgba(10, 14, 26, 0.95) 75%, #05070B 100%), url('https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1600&auto=format&fit=crop&q=80')`,
          }}
        />
        {/* Starry Dust Overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-transparent to-black" />
        {/* Soft Vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#06080D] via-transparent to-[#06080D]/90" />
      </div>

      {/* Top Header Bar matching Mockup */}
      <div className="relative z-20 border-b border-cyan-950/60 bg-[#0A0E17]/80 backdrop-blur-md px-4 sm:px-6 py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Left: Mobile Nav Toggle & Brand Indicator */}
          <div className="flex items-center gap-3">
            <button
              id="gear-profile-menu-btn"
              onClick={() => onNavigateToTab('inventory')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
              title="Return to Main Inventory"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-[11px] tracking-wider uppercase font-semibold text-cyan-300/80">
                Armory Inspection Mode
              </span>
            </div>
          </div>

          {/* Center: Title & Navigation Sub-Tabs matching Mockup */}
          <div className="flex flex-col items-center">
            <h2 className="text-xs tracking-[0.25em] uppercase font-bold text-slate-300/90 mb-1">
              CHARACTER PROFILE
            </h2>
            <div className="flex items-center gap-1 sm:gap-4 text-xs font-medium">
              <button
                onClick={() => {
                  setSubTab('character');
                  onOpenLodestoneSyncModal();
                }}
                className={`px-3 py-1 rounded transition-all ${
                  subTab === 'character'
                    ? 'text-cyan-300 font-semibold border-b-2 border-cyan-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Character
              </button>
              <button
                onClick={() => setSubTab('gear')}
                className={`relative px-4 py-1 text-cyan-300 font-semibold transition-all ${
                  subTab === 'gear'
                    ? 'border-b-2 border-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Gear
                {/* Glowing pill underneath */}
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
              </button>
              <button
                onClick={() => onNavigateToTab('inventory')}
                className="px-3 py-1 text-slate-400 hover:text-slate-200 transition-all"
              >
                Inventory
              </button>
              <button
                onClick={() => onNavigateToTab('encyclopedia')}
                className="px-3 py-1 text-slate-400 hover:text-slate-200 transition-all"
              >
                Loot
              </button>
            </div>
          </div>

          {/* Right: Character Switcher & Quick Actions */}
          <div className="flex items-center gap-2">
            {/* Character Preset / Imported Profile Selector */}
            <div className="relative">
              <select
                id="gear-character-selector"
                value={selectedGearSetId}
                onChange={(e) => {
                  setSelectedGearSetId(e.target.value);
                  setImageLoadFailed(false);
                }}
                className="text-xs bg-[#111726] border border-cyan-500/40 text-cyan-200 rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:ring-1 focus:ring-cyan-400 shadow-inner font-medium"
              >
                <option value="active-imported">
                  ⭐ {character.name} ({character.activeJob?.name || 'VPR'} Lv{character.activeJob?.level || 100}) [Active Profile]
                </option>
                <optgroup label="Preset Archetypes">
                  {PRESET_GEAR_SETS.map((set) => (
                    <option key={set.id} value={set.id}>
                      {set.characterName} ({set.jobAbbr} Lv{set.level})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <button
              onClick={onOpenLodestoneSyncModal}
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/30 text-cyan-300 transition-colors shadow-xs"
              title="Import Character or Custom Photo from Lodestone"
            >
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline font-semibold">Import Photo</span>
            </button>

            <button
              onClick={() => showToast('Synced latest character armory stats!')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors"
              title="Refresh Gear Stats"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive Stage */}
      <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-2 sm:px-6 py-4 flex flex-col items-center justify-between">
        
        {/* Character Title & Job Headline */}
        <div className="text-center my-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] flex items-center justify-center gap-2">
            <span>{activeGearSet.characterName}</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full shadow-xs">
              <UserCheck className="w-3 h-3 text-emerald-400" />
              Lodestone Verified
            </span>
          </h1>
          <p className="text-xs sm:text-sm font-medium text-cyan-300/90 tracking-wide mt-0.5 drop-shadow">
            Level {activeGearSet.level} {activeGearSet.job} <span className="text-slate-500 mx-1">|</span> {activeGearSet.server} ({activeGearSet.datacenter})
          </p>
          <div className="flex items-center justify-center gap-2 mt-1">
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 font-mono">
              Avg Item Level: <strong className="text-white font-bold">{activeGearSet.averageItemLevel}</strong>
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-500/30 text-amber-300 font-mono">
              {activeGearSet.title}
            </span>
          </div>
        </div>

        {/* Center Stage: Hero Character Avatar & Symmetrical Callout Cards */}
        <div className="relative w-full max-w-5xl flex-1 min-h-[440px] flex items-center justify-center my-2">
          
          {/* Summoning Sigil Magic Circle on the Floor */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-80 sm:w-[480px] h-32 sm:h-44 pointer-events-none flex items-center justify-center">
            {/* Glowing magic circle SVG with rotating runic effect */}
            <div className="relative w-full h-full flex items-center justify-center">
              {/* Outer oval ring glow */}
              <div className="absolute inset-0 rounded-[100%] bg-gradient-to-r from-cyan-500/30 via-purple-500/35 to-blue-500/30 blur-xl animate-pulse" />
              {/* Rotating SVG Sigil */}
              <svg
                viewBox="0 0 400 200"
                className="w-full h-full text-cyan-400/70 drop-shadow-[0_0_20px_rgba(34,211,238,0.8)]"
              >
                <ellipse cx="200" cy="100" rx="180" ry="70" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 4" />
                <ellipse cx="200" cy="100" rx="140" ry="50" fill="none" stroke="#A855F7" strokeWidth="1.5" />
                <ellipse cx="200" cy="100" rx="90" ry="32" fill="none" stroke="#38BDF8" strokeWidth="1" strokeDasharray="3 3" />
                {/* Cross Sigil Lines */}
                <line x1="20" y1="100" x2="380" y2="100" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.4" />
                <line x1="200" y1="30" x2="200" y2="170" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.4" />
              </svg>
            </div>
          </div>

          {/* Hero Character Visual / Authentic Lodestone Portrait */}
          <div className="relative z-10 w-64 sm:w-80 h-[380px] sm:h-[450px] flex items-center justify-center group">
            <div className="relative w-full h-full flex items-center justify-center">
              {/* Glowing Aura Behind Character */}
              <div className="absolute inset-0 bg-gradient-to-t from-cyan-500/25 via-indigo-500/20 to-transparent rounded-full blur-2xl pointer-events-none" />
              
              {/* Real In-Game Character Photo from Lodestone */}
              <img
                src={
                  imageLoadFailed
                    ? activeGearSet.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(activeGearSet.characterName)}`
                    : displayPhotoType === 'portrait'
                    ? activeGearSet.characterArtworkUrl || activeGearSet.avatarUrl
                    : activeGearSet.avatarUrl || activeGearSet.characterArtworkUrl
                }
                alt={activeGearSet.characterName}
                className="max-h-full w-auto object-contain drop-shadow-[0_15px_35px_rgba(0,0,0,0.9)] filter contrast-105 brightness-105 transition-all duration-300 hover:scale-[1.02]"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  if (!imageLoadFailed && activeGearSet.avatarUrl) {
                    setImageLoadFailed(true);
                  } else {
                    (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(activeGearSet.characterName)}`;
                  }
                }}
              />

              {/* Radiant Light Particles overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#07090E]/90 pointer-events-none" />

              {/* Photo Mode Toggle Floating Pill (Hover or Touch) */}
              <div className="absolute bottom-2 z-30 flex items-center gap-1.5 bg-[#0A0E17]/90 backdrop-blur-md px-2.5 py-1 rounded-full border border-cyan-500/40 shadow-lg opacity-90 hover:opacity-100 transition-opacity">
                <button
                  onClick={() => setDisplayPhotoType('portrait')}
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full transition-all cursor-pointer ${
                    displayPhotoType === 'portrait'
                      ? 'bg-cyan-500 text-slate-950 shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Show Full Body Lodestone Portrait"
                >
                  Full Body
                </button>
                <button
                  onClick={() => setDisplayPhotoType('avatar')}
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full transition-all cursor-pointer ${
                    displayPhotoType === 'avatar'
                      ? 'bg-cyan-500 text-slate-950 shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Show Face Avatar"
                >
                  Face Avatar
                </button>
                <button
                  onClick={onOpenLodestoneSyncModal}
                  className="text-[10px] text-cyan-300 hover:text-cyan-200 border-l border-cyan-900/60 pl-1.5 flex items-center gap-0.5"
                  title="Import from Lodestone"
                >
                  <Camera className="w-2.5 h-2.5" />
                  Sync
                </button>
              </div>
            </div>
          </div>

          {/* LEFT COLUMN: Main Hand Weapon & Left-Side Armor (Main Hand, Head, Body, Hands, Legs, Feet) */}
          <div className="absolute left-1 sm:left-4 md:left-6 top-1/2 -translate-y-1/2 flex flex-col gap-2 sm:gap-2.5 z-20 max-w-[220px] sm:max-w-[280px] md:max-w-[320px] w-full">
            
            {/* 1. MAIN HAND (WEAPON) + OFF HAND (SHIELD) */}
            {activeGearSet.slots.main_hand && (
              <div className="relative">
                <GearCalloutCard
                  item={activeGearSet.slots.main_hand}
                  slotKey="main_hand"
                  isPinned={pinnedSlotKey === 'main_hand'}
                  isActive={activeSlotKey === 'main_hand'}
                  align="left"
                  hasGameTag
                  onHover={() => handleSlotHover('main_hand')}
                  onClick={() => handleSlotClick('main_hand')}
                />
                {/* Secondary Off-hand Shield button if present (e.g. Paladin) */}
                {activeGearSet.slots.off_hand && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSlotClick('off_hand');
                    }}
                    onMouseEnter={() => handleSlotHover('off_hand')}
                    className={`absolute -right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg border flex items-center justify-center transition-all z-30 shadow-md ${
                      pinnedSlotKey === 'off_hand' || activeSlotKey === 'off_hand'
                        ? 'border-cyan-400 bg-cyan-950/90 shadow-[0_0_12px_rgba(34,211,238,0.6)] scale-110'
                        : 'border-slate-700 bg-[#0E1320]/90 hover:border-cyan-500/80 hover:scale-105'
                    }`}
                    title={`Off Hand: ${activeGearSet.slots.off_hand.name}`}
                  >
                    <img
                      src={activeGearSet.slots.off_hand.icon}
                      alt={activeGearSet.slots.off_hand.name}
                      className="w-6 h-6 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                )}
              </div>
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
          <div className="relative z-30 w-full max-w-4xl bg-[#0C111D]/90 backdrop-blur-xl border border-cyan-500/40 rounded-xl p-3 sm:p-4 shadow-[0_8px_32px_rgba(0,0,0,0.8)] my-2">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-cyan-950/60 pb-3">
              
              {/* Item Overview */}
              <div className="flex items-center gap-3">
                <div className="relative w-12 h-12 rounded-lg bg-[#0A0D15] border border-cyan-500/50 p-1 flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.3)]">
                  <img
                    src={currentItem.icon}
                    alt={currentItem.name}
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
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
                  <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                    <span>Source: {currentItem.sourceSummary || 'Eorzea Gear Vendor / Dungeon'}</span>
                    <span className="text-slate-600">•</span>
                    <span className="text-cyan-300">
                      Materia: {(currentItem.meldedMateria || []).length}/{currentItem.materiaSlots || 0} Melded
                    </span>
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                <button
                  onClick={() => setIsUpgradeModalOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-[0_0_15px_rgba(34,211,238,0.4)] transition-all cursor-pointer"
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>View Upgrade Paths ({(currentItem.upgrades || []).length})</span>
                </button>

                {onOpenAiAdvisorWithPrompt && (
                  <button
                    onClick={() => {
                      onOpenAiAdvisorWithPrompt(
                        `How do I farm or acquire the Best-in-Slot upgrade for my ${currentItem.name} (${currentItem.slotLabel}) on ${activeGearSet.job}? Give exact locations, vendors, and fastest steps.`
                      );
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#141B2D] border border-[#C9A227]/40 hover:border-[#E5C358] text-[#E5C358] transition-all"
                    title="Ask Tataru AI how to get upgrade"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Ask Tataru</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Upgrade Recommendations Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 sm:gap-3 mt-3">
              {(currentItem.upgrades || []).length === 0 ? (
                <div className="col-span-full py-2 px-3 rounded-lg bg-[#0E1524]/60 border border-slate-800 text-xs text-slate-400 flex items-center justify-between">
                  <span>No immediate upgrade pathways registered for this specific piece.</span>
                  <span className="text-cyan-400 font-mono text-[11px]">Best-in-Tier or Class Stone</span>
                </div>
              ) : (
                (currentItem.upgrades || []).slice(0, 3).map((upgrade, idx) => (
                  <div
                    key={idx}
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-cyan-400/80 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                        {upgrade.tierCategory}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                        IL {upgrade.targetItemLevel}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 line-clamp-1">
                      {upgrade.targetItemName}
                    </h4>

                    {/* Stat Gains Preview */}
                    <div className="flex flex-wrap gap-1.5 my-1.5">
                      {upgrade.statGains.map((sg, sIdx) => (
                        <span
                          key={sIdx}
                          className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold"
                        >
                          +{sg.gain} {sg.statName}
                        </span>
                      ))}
                    </div>

                    {/* Where to get */}
                    <div className="text-[10px] text-slate-400 line-clamp-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                      <span>{upgrade.whereToGet.location}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Bottom HUD: Stats Attributes Bar (Matching Mockup HUD Exactly) */}
        <div
          id="gear-stats-hud"
          className="relative z-20 w-full max-w-4xl bg-[#090D16]/90 backdrop-blur-md border border-cyan-900/50 rounded-xl px-4 py-2.5 shadow-[0_4px_24px_rgba(0,0,0,0.8)] mt-2"
        >
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 text-center">
            
            {/* HP */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">HP</span>
              <span className="text-xs sm:text-sm font-bold text-white font-mono">{activeGearSet.statsHud.hp}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-emerald-400 w-full rounded-full" />
              </div>
            </div>

            {/* MP */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">MP</span>
              <span className="text-xs sm:text-sm font-bold text-white font-mono">{activeGearSet.statsHud.mp}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-blue-400 w-3/4 rounded-full" />
              </div>
            </div>

            {/* STR */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">STR</span>
              <span className="text-xs sm:text-sm font-bold text-white font-mono">{activeGearSet.statsHud.str}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-amber-400 w-4/5 rounded-full" />
              </div>
            </div>

            {/* VIT */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">VIT</span>
              <span className="text-xs sm:text-sm font-bold text-white font-mono">{activeGearSet.statsHud.vit}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-orange-400 w-4/5 rounded-full" />
              </div>
            </div>

            {/* CRIT */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">Crit</span>
              <span className="text-xs sm:text-sm font-bold text-cyan-300 font-mono">{activeGearSet.statsHud.crit}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-cyan-400 w-2/3 rounded-full" />
              </div>
            </div>

            {/* DIRECT HIT */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">Direct Hit</span>
              <span className="text-xs sm:text-sm font-bold text-white font-mono">{activeGearSet.statsHud.directHit}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-sky-400 w-1/2 rounded-full" />
              </div>
            </div>

            {/* DET */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">Det</span>
              <span className="text-xs sm:text-sm font-bold text-white font-mono">{activeGearSet.statsHud.det}</span>
              <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-indigo-400 w-3/5 rounded-full" />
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
                <div className="h-full bg-purple-400 w-1/2 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Upgrade Paths & Location Modal */}
      {isUpgradeModalOpen && currentItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-2xl bg-[#0E1422] border border-cyan-500/50 rounded-2xl p-6 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            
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
        </div>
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

// Reusable Gear Callout Card Component with Leader Line style (matching Mockup)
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
        <img
          src={item.icon}
          alt={item.name}
          className="w-full h-full object-contain"
          referrerPolicy="no-referrer"
        />
        {/* Glowing Indicator for available upgrades */}
        {item.upgrades && item.upgrades.length > 0 && (
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#07090E]" />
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
          {hasGameTag && (
            <span className="text-[8px] font-bold px-1 rounded bg-slate-800 text-slate-300">
              FFXIV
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
