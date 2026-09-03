import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Search,
  Filter,
  Shirt,
  Box,
  Wand2,
  Info,
} from 'lucide-react';
import { InventorySlot, FFXIVItem } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { getItemRarityVisuals } from '../services/ffxivApiService';
import { isArmoireStorable } from '../utils/glamourHelper';

interface GlamourViewProps {
  inventory: InventorySlot[];
  onSelectItem: (item: FFXIVItem, slot: InventorySlot | null) => void;
  onUpdateInventorySlot?: (updatedSlot: InventorySlot) => void;
  isDarkMode: boolean;
}

export const GlamourView: React.FC<GlamourViewProps> = ({
  inventory,
  onSelectItem,
  isDarkMode,
}) => {
  const [selectedStorage, setSelectedStorage] = useState<'all' | 'glamour_dresser' | 'armoire'>('all');
  const [selectedSlotCategory, setSelectedSlotCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // 1. STRICT FILTERING: Only pull items currently in glamour_dresser or armoire
  const storedGlamourItems = useMemo(() => {
    return inventory.filter(
      (slot) => slot.location === 'glamour_dresser' || slot.location === 'armoire'
    );
  }, [inventory]);

  // 2. Capacity & Metrics
  const dresserCount = useMemo(() => {
    return inventory.filter((s) => s.location === 'glamour_dresser').length;
  }, [inventory]);

  const armoireCount = useMemo(() => {
    return inventory.filter((s) => s.location === 'armoire').length;
  }, [inventory]);

  const glamourPrismTotal = useMemo(() => {
    return inventory
      .filter((s) => s.item.name.toLowerCase() === 'glamour prism')
      .reduce((acc, curr) => acc + curr.quantity, 0);
  }, [inventory]);

  // Filtered Stored Items for Main Grid
  const filteredStoredItems = useMemo(() => {
    return storedGlamourItems.filter((slot) => {
      // Storage location filter
      if (selectedStorage === 'glamour_dresser' && slot.location !== 'glamour_dresser') return false;
      if (selectedStorage === 'armoire' && slot.location !== 'armoire') return false;

      // Slot category quick filter
      if (selectedSlotCategory !== 'All') {
        const name = slot.item.name.toLowerCase();
        if (selectedSlotCategory === 'Weapons' && !name.includes('blade') && !name.includes('sword') && !name.includes('bow') && !name.includes('axe') && !name.includes('spear') && !name.includes('rod') && !name.includes('cane') && !name.includes('grimoire') && !name.includes('daggers') && !name.includes('knuckles') && !name.includes('rapier') && !name.includes('gunblade') && !name.includes('scythe') && !name.includes('shield') && !name.includes('brush') && !name.includes('chakram')) return false;
        if (selectedSlotCategory === 'Head' && !name.includes('hat') && !name.includes('helm') && !name.includes('mask') && !name.includes('circlet') && !name.includes('beret') && !name.includes('cap') && !name.includes('ribbon') && !name.includes('eyepatch') && !name.includes('veil') && !name.includes('bandana') && !name.includes('visor')) return false;
        if (selectedSlotCategory === 'Body' && !name.includes('chest') && !name.includes('coat') && !name.includes('robe') && !name.includes('top') && !name.includes('tunic') && !name.includes('jacket') && !name.includes('vest') && !name.includes('shirt') && !name.includes('dress') && !name.includes('mail') && !name.includes('armor') && !name.includes('cuirass') && !name.includes('suit') && !name.includes('tabard')) return false;
        if (selectedSlotCategory === 'Hands' && !name.includes('gloves') && !name.includes('gauntlets') && !name.includes('cuffs') && !name.includes('armguards') && !name.includes('mitts') && !name.includes('bracers') && !name.includes('half针')) return false;
        if (selectedSlotCategory === 'Legs' && !name.includes('trousers') && !name.includes('pants') && !name.includes('skirt') && !name.includes('breeches') && !name.includes('bottoms') && !name.includes('sarouel') && !name.includes('tights') && !name.includes('gaskins') && !name.includes('cuisses') && !name.includes('culottes')) return false;
        if (selectedSlotCategory === 'Feet' && !name.includes('boots') && !name.includes('shoes') && !name.includes('sandals') && !name.includes('greaves') && !name.includes('thighboots') && !name.includes('caligae') && !name.includes('sollerets') && !name.includes('jackboots')) return false;
        if (selectedSlotCategory === 'Accessories' && !name.includes('ring') && !name.includes('earring') && !name.includes('choker') && !name.includes('necklace') && !name.includes('bracelet') && !name.includes('wristlet')) return false;
      }

      // Text search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return slot.item.name.toLowerCase().includes(q) || (slot.item.description && slot.item.description.toLowerCase().includes(q));
      }

      return true;
    });
  }, [storedGlamourItems, selectedStorage, selectedSlotCategory, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header Banner & Storage Metrics */}
      <div
        id="glamour-header-banner"
        className={`rounded-2xl p-5 border transition-all ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#0C111F] via-[#1A0E1C] to-[#250F1E] border-rose-900/40 shadow-[0_4px_24px_rgba(0,0,0,0.6)]'
            : 'bg-gradient-to-r from-rose-50 via-pink-50 to-amber-50 border-rose-200'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                  isDarkMode
                    ? 'bg-rose-950/80 border-rose-800 text-rose-300'
                    : 'bg-rose-100 border-rose-200 text-rose-800'
                }`}
              >
                Glamour & Style Wardrobe
              </span>
            </div>
            <div>
              <h1 className={`text-xl font-extrabold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Glamour Dresser & Armoire
              </h1>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mt-0.5`}>
                Automatically reflects items stored in your in-game Glamour Dresser (800 slots) and Armoire (Job Artifact & Event outfits).
              </p>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-shrink-0">
            {/* Glamour Dresser Capacity */}
            <div
              id="metric-glamour-dresser"
              className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 whitespace-nowrap ${
                isDarkMode ? 'bg-[#0A0E1A]/90 border-rose-900/60' : 'bg-white border-rose-200 shadow-sm'
              }`}
            >
              <Box className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <div className="leading-tight">
                <div className="text-[10px] uppercase font-bold text-rose-300">Glamour Dresser</div>
                <div className="text-xs font-mono font-bold text-white">
                  {dresserCount} <span className="text-slate-500 font-normal">/ 800 Slots</span>
                </div>
              </div>
            </div>

            {/* Armoire Stored Count */}
            <div
              id="metric-armoire"
              className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 whitespace-nowrap ${
                isDarkMode ? 'bg-[#0A0E1A]/90 border-pink-900/60' : 'bg-white border-pink-200 shadow-sm'
              }`}
            >
              <Shirt className="w-4 h-4 text-pink-400 flex-shrink-0" />
              <div className="leading-tight">
                <div className="text-[10px] uppercase font-bold text-pink-300">Armoire Outfits</div>
                <div className="text-xs font-mono font-bold text-white">
                  {armoireCount} <span className="text-slate-500 font-normal">Stored (Unlimited)</span>
                </div>
              </div>
            </div>

            {/* Prism Stock in Bags */}
            <div
              id="metric-glamour-prisms"
              className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 whitespace-nowrap ${
                isDarkMode ? 'bg-[#0A0E1A]/90 border-cyan-900/60' : 'bg-white border-cyan-200 shadow-sm'
              }`}
            >
              <Wand2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
              <div className="leading-tight">
                <div className="text-[10px] uppercase font-bold text-cyan-300">Glamour Prisms</div>
                <div className="text-xs font-mono font-bold text-white">
                  {glamourPrismTotal} in Bags
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div
        id="glamour-filter-bar"
        className={`p-4 rounded-2xl border space-y-3 ${
          isDarkMode ? 'bg-[#090D17]/90 border-cyan-950/80' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          {/* Strict Storage Filter (All Stored / Dresser / Armoire) */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#060911] border border-cyan-950/60 w-full sm:w-auto overflow-x-auto">
            <button
              id="filter-storage-all"
              onClick={() => setSelectedStorage('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                selectedStorage === 'all'
                  ? 'bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Stored ({storedGlamourItems.length})
            </button>
            <button
              id="filter-storage-dresser"
              onClick={() => setSelectedStorage('glamour_dresser')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                selectedStorage === 'glamour_dresser'
                  ? 'bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Glamour Dresser ({dresserCount})
            </button>
            <button
              id="filter-storage-armoire"
              onClick={() => setSelectedStorage('armoire')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                selectedStorage === 'armoire'
                  ? 'bg-pink-600 text-white shadow-[0_0_12px_rgba(236,72,153,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Armoire ({armoireCount})
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              id="input-glamour-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stored glamour pieces..."
              className={`w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-rose-400 ${
                isDarkMode ? 'bg-[#07090E] border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            />
          </div>
        </div>

        {/* Slot Quick Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-cyan-950/40">
          <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 mr-1">
            <Filter className="w-3 h-3" /> Slot:
          </span>
          {['All', 'Weapons', 'Head', 'Body', 'Hands', 'Legs', 'Feet', 'Accessories'].map((slot) => (
            <button
              key={slot}
              id={`filter-slot-${slot.toLowerCase()}`}
              onClick={() => setSelectedSlotCategory(slot)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                selectedSlotCategory === slot
                  ? 'bg-rose-950 text-rose-300 border border-rose-500/50 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200 bg-[#07090E]/60 border border-transparent'
              }`}
            >
              {slot}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid or Empty State */}
      {storedGlamourItems.length === 0 ? (
        // Empty State when NO items are currently in Glamour Dresser or Armoire
        <div
          id="glamour-empty-state-no-items"
          className={`rounded-2xl p-10 text-center border ${
            isDarkMode ? 'bg-[#090D17]/80 border-cyan-950/80 text-slate-400' : 'bg-white border-slate-200 text-slate-600'
          }`}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-rose-950/40 border border-rose-500/30 flex items-center justify-center text-rose-400 shadow-[0_0_24px_rgba(244,63,94,0.2)]">
            <Shirt className="w-8 h-8 text-rose-400" />
          </div>
          <h3 className="text-base font-bold text-white mb-1.5">No Items Stored in Glamour Dresser or Armoire</h3>
          <p className="text-xs max-w-lg mx-auto text-slate-400 mb-5 leading-relaxed">
            This tab automatically reflects equipment stored in your in-game Glamour Dresser (up to 800 slots) and Armoire (inn room cabinet). Items placed into your Glamour Dresser or Armoire in Final Fantasy XIV will automatically sync and appear here.
          </p>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs font-semibold shadow-xs">
            <Sparkles className="w-4 h-4 text-rose-400" />
            <span>Automated In-Game Storage Sync Active</span>
          </div>

          {/* Educational Storage Guide */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto mt-8 text-left">
            <div className="p-3.5 rounded-xl bg-[#06080F] border border-rose-950/60 flex items-start gap-3">
              <Box className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white">Glamour Dresser (800 Slots)</h4>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-normal">
                  Stores any wearable weapons, armor, or accessories. Costs 1 Glamour Prism per item. Items can be applied to Glamour Plates.
                </p>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#06080F] border border-pink-950/60 flex items-start gap-3">
              <Shirt className="w-5 h-5 text-pink-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white">Armoire (Unlimited)</h4>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-normal">
                  Free storage for Job Artifact armor (AF1), Seasonal Event costumes, and Online Store attire. Saves Glamour Dresser slots!
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : filteredStoredItems.length === 0 ? (
        // Empty Search/Filter State
        <div className="p-12 text-center rounded-2xl border border-slate-800 bg-[#070A14] text-slate-400">
          <Search className="w-8 h-8 mx-auto mb-2 text-slate-600" />
          <h4 className="text-sm font-bold text-white">No Matching Stored Glamour Pieces</h4>
          <p className="text-xs text-slate-400 mt-1">
            Try adjusting your search query or slot filter above.
          </p>
        </div>
      ) : (
        // Grid of Stored Items
        <div
          id="glamour-items-grid"
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5"
        >
          {filteredStoredItems.map((slot) => {
            const isDresserStored = slot.location === 'glamour_dresser';
            const isArmoireStored = slot.location === 'armoire';
            const isArmoireEligible = isArmoireStorable(slot.item) || Boolean(slot.item.utility?.isArmoireEligible);
            const rarityVisuals = getItemRarityVisuals(slot.item.name, slot.item.rarity, slot.item.itemLevel, isDarkMode);

            return (
              <div
                key={slot.id}
                id={`glamour-card-${slot.id}`}
                onClick={() => onSelectItem(slot.item, slot)}
                className={`group relative p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                  isDarkMode
                    ? 'bg-[#080D1A] hover:bg-[#0E1528] border-rose-950/60 hover:border-rose-500/60 shadow-lg hover:shadow-[0_0_20px_rgba(244,63,94,0.25)]'
                    : 'bg-white hover:bg-rose-50/50 border-rose-200/80 hover:border-rose-400 shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-start gap-3">
                    {/* Item Icon */}
                    <div className="relative w-12 h-12 rounded-xl bg-black/60 border border-slate-800/80 p-1 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                      <FFXIVItemIcon
                        icon={slot.item.icon}
                        name={slot.item.name}
                        itemId={slot.itemId}
                        isHQ={slot.isHQ}
                        className="w-full h-full object-contain"
                        sizeClassName="w-10 h-10"
                      />
                      {slot.item.itemLevel > 1 && (
                        <span className="absolute -bottom-1 -right-1 text-[8.5px] font-mono px-1 rounded bg-slate-900/90 text-slate-300 border border-slate-700 font-bold">
                          i{slot.item.itemLevel}
                        </span>
                      )}
                    </div>

                    {/* Item Name & Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded border ${rarityVisuals.badgeClass}`}
                        >
                          {rarityVisuals.label}
                        </span>
                        {slot.item.utility?.sourceOrigin && (
                          <span className="text-[9px] font-mono text-slate-400">
                            {slot.item.utility.sourceOrigin}
                          </span>
                        )}
                      </div>

                      <h4 className="text-xs font-bold text-white group-hover:text-rose-300 truncate leading-snug mt-1">
                        {slot.item.name}
                      </h4>

                      <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                        {isDresserStored ? (
                          <span className="text-rose-300 font-semibold flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-rose-400" /> Glamour Dresser
                          </span>
                        ) : isArmoireStored ? (
                          <span className="text-pink-300 font-semibold flex items-center gap-1">
                            <Shirt className="w-3 h-3 text-pink-400" /> Armoire (Free AF/Event)
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* Informational Hint for Dresser Items Eligible for Armoire */}
                  {isDresserStored && isArmoireEligible && (
                    <div className="mt-2 text-[9.5px] px-2 py-1 rounded bg-pink-950/40 border border-pink-500/30 text-pink-300 flex items-center gap-1.5">
                      <Info className="w-3 h-3 text-pink-400 flex-shrink-0" />
                      <span>Armoire Eligible (In-game transfer saves 1 dresser slot)</span>
                    </div>
                  )}
                </div>

                {/* Footer: Read-only Storage Status */}
                <div className="mt-3 pt-2 border-t border-rose-950/40 flex items-center justify-between text-[10px]">
                  <span className="text-slate-400 font-mono">
                    {isDresserStored ? '1 Prism Used' : 'Free Storage'}
                  </span>

                  <span className="font-semibold flex items-center gap-1">
                    {isDresserStored ? (
                      <span className="text-rose-300 flex items-center gap-1">
                        <Box className="w-3 h-3 text-rose-400" /> Glamour Dresser
                      </span>
                    ) : (
                      <span className="text-pink-300 flex items-center gap-1">
                        <Shirt className="w-3 h-3 text-pink-400" /> Armoire
                      </span>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
