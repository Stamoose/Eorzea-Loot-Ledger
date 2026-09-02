import React, { useState, useMemo } from 'react';
import { Sparkles, Search, Filter, Shirt, Box, Wand2 } from 'lucide-react';
import { InventorySlot, FFXIVItem } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { getItemRarityVisuals } from '../services/ffxivApiService';

interface GlamourViewProps {
  inventory: InventorySlot[];
  onSelectItem: (item: FFXIVItem, slot: InventorySlot | null) => void;
  isDarkMode: boolean;
}

export const GlamourView: React.FC<GlamourViewProps> = ({
  inventory,
  onSelectItem,
  isDarkMode,
}) => {
  const [selectedStorage, setSelectedStorage] = useState<'all' | 'glamour_dresser' | 'armoire' | 'other_gear'>('all');
  const [selectedSlotCategory, setSelectedSlotCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter glamour and equipment across the inventory
  const allGlamourItems = useMemo(() => {
    return inventory.filter((slot) => {
      const isDresser = slot.location === 'glamour_dresser';
      const isArmoire = (slot.location as string) === 'armoire' || (slot.item.category === 'Gear & Glamour' && !slot.item.utility?.marketBoard?.isTradable);
      const isGear = slot.item.category === 'Gear & Glamour' || (slot.item.equipLevel && slot.item.equipLevel > 0);
      const isGlamourPrismOrDye = slot.item.name.toLowerCase().includes('glamour prism') || slot.item.name.toLowerCase().includes('glamour dispeller') || slot.item.name.toLowerCase().includes('dye');

      return isDresser || isArmoire || isGear || isGlamourPrismOrDye;
    });
  }, [inventory]);

  // Capacity Counts
  const dresserCount = useMemo(() => {
    return inventory.filter((s) => s.location === 'glamour_dresser').length;
  }, [inventory]);

  const armoireCount = useMemo(() => {
    return inventory.filter((s) => (s.location as string) === 'armoire').length;
  }, [inventory]);

  const glamourPrismSlot = useMemo(() => {
    return inventory.find((s) => s.item.name.toLowerCase() === 'glamour prism');
  }, [inventory]);

  // Filtered List
  const filteredItems = useMemo(() => {
    return allGlamourItems.filter((slot) => {
      // Storage filter
      if (selectedStorage === 'glamour_dresser' && slot.location !== 'glamour_dresser') return false;
      if (selectedStorage === 'armoire' && (slot.location as string) !== 'armoire') return false;
      if (selectedStorage === 'other_gear' && (slot.location === 'glamour_dresser' || (slot.location as string) === 'armoire')) return false;

      // Slot category filter
      if (selectedSlotCategory !== 'All') {
        const name = slot.item.name.toLowerCase();
        if (selectedSlotCategory === 'Weapons' && !name.includes('blade') && !name.includes('sword') && !name.includes('bow') && !name.includes('axe') && !name.includes('spear') && !name.includes('rod') && !name.includes('cane') && !name.includes('grimoire') && !name.includes('daggers') && !name.includes('knuckles') && !name.includes('rapier') && !name.includes('gunblade') && !name.includes('scythe') && !name.includes('shield')) return false;
        if (selectedSlotCategory === 'Head' && !name.includes('hat') && !name.includes('helm') && !name.includes('mask') && !name.includes('circlet') && !name.includes('beret') && !name.includes('cap') && !name.includes('ribbon') && !name.includes('eyepatch') && !name.includes('veil')) return false;
        if (selectedSlotCategory === 'Body' && !name.includes('chest') && !name.includes('coat') && !name.includes('robe') && !name.includes('top') && !name.includes('tunic') && !name.includes('jacket') && !name.includes('vest') && !name.includes('shirt') && !name.includes('dress') && !name.includes('mail') && !name.includes('armor') && !name.includes('suit')) return false;
        if (selectedSlotCategory === 'Hands' && !name.includes('gloves') && !name.includes('gauntlets') && !name.includes('cuffs') && !name.includes('armguards') && !name.includes('mitts') && !name.includes('half针')) return false;
        if (selectedSlotCategory === 'Legs' && !name.includes('trousers') && !name.includes('pants') && !name.includes('skirt') && !name.includes('breeches') && !name.includes('bottoms') && !name.includes('sarouel') && !name.includes('tights') && !name.includes('gaskins')) return false;
        if (selectedSlotCategory === 'Feet' && !name.includes('boots') && !name.includes('shoes') && !name.includes('sandals') && !name.includes('greaves') && !name.includes('thighboots') && !name.includes('caligae') && !name.includes('sollerets')) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return slot.item.name.toLowerCase().includes(q) || (slot.item.category && slot.item.category.toLowerCase().includes(q));
      }

      return true;
    });
  }, [allGlamourItems, selectedStorage, selectedSlotCategory, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header Banner & Storage Metrics */}
      <div className={`rounded-2xl p-5 border transition-all ${
        isDarkMode
          ? 'bg-gradient-to-r from-[#0C111F] via-[#1A0E1C] to-[#250F1E] border-rose-900/40 shadow-[0_4px_24px_rgba(0,0,0,0.6)]'
          : 'bg-gradient-to-r from-rose-50 via-pink-50 to-amber-50 border-rose-200'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-500 via-pink-500 to-fuchsia-500 p-0.5 shadow-[0_0_20px_rgba(244,63,94,0.4)] flex items-center justify-center flex-shrink-0">
              <div className="w-full h-full bg-[#07090E] rounded-[14px] flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-rose-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-white">Glamour Dresser & Armoire</h1>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-950/90 text-rose-300 border border-rose-500/40">
                  Storage Vault
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage your Glamour Dresser (800 slots), Armoire stored job artifacts, event costumes, and glamour prisms.
              </p>
            </div>
          </div>

          {/* Quick Metrics & Prism Stock */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Glamour Dresser Capacity */}
            <div className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 ${
              isDarkMode ? 'bg-[#0A0E1A]/90 border-rose-900/60' : 'bg-white border-rose-200 shadow-sm'
            }`}>
              <Box className="w-4 h-4 text-rose-400" />
              <div className="leading-tight">
                <div className="text-[10px] uppercase font-bold text-rose-300">Glamour Dresser</div>
                <div className="text-xs font-mono font-bold text-white">
                  {dresserCount} <span className="text-slate-500 font-normal">/ 800 Slots</span>
                </div>
              </div>
            </div>

            {/* Armoire Items */}
            <div className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 ${
              isDarkMode ? 'bg-[#0A0E1A]/90 border-pink-900/60' : 'bg-white border-pink-200 shadow-sm'
            }`}>
              <Shirt className="w-4 h-4 text-pink-400" />
              <div className="leading-tight">
                <div className="text-[10px] uppercase font-bold text-pink-300">Armoire Outfits</div>
                <div className="text-xs font-mono font-bold text-white">
                  {armoireCount > 0 ? armoireCount : 'Unlimited AF / Event'}
                </div>
              </div>
            </div>

            {/* Prism Stock */}
            <div className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 ${
              isDarkMode ? 'bg-[#0A0E1A]/90 border-cyan-900/60' : 'bg-white border-cyan-200 shadow-sm'
            }`}>
              <Wand2 className="w-4 h-4 text-cyan-400" />
              <div className="leading-tight">
                <div className="text-[10px] uppercase font-bold text-cyan-300">Glamour Prisms</div>
                <div className="text-xs font-mono font-bold text-white">
                  {glamourPrismSlot ? `${glamourPrismSlot.quantity} in Bags` : '0 in Bags (Vendor 200 GC)'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className={`p-4 rounded-2xl border space-y-3 ${
        isDarkMode ? 'bg-[#090D17]/90 border-cyan-950/80' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          {/* Storage Tab Switcher */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#060911] border border-cyan-950/60 w-full sm:w-auto overflow-x-auto">
            <button
              onClick={() => setSelectedStorage('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                selectedStorage === 'all'
                  ? 'bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Glamour ({allGlamourItems.length})
            </button>
            <button
              onClick={() => setSelectedStorage('glamour_dresser')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                selectedStorage === 'glamour_dresser'
                  ? 'bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Glamour Dresser ({dresserCount})
            </button>
            <button
              onClick={() => setSelectedStorage('armoire')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                selectedStorage === 'armoire'
                  ? 'bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Armoire
            </button>
            <button
              onClick={() => setSelectedStorage('other_gear')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                selectedStorage === 'other_gear'
                  ? 'bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              In Bags / Storage
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search glamour items..."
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
          {['All', 'Weapons', 'Head', 'Body', 'Hands', 'Legs', 'Feet'].map((slot) => (
            <button
              key={slot}
              onClick={() => setSelectedSlotCategory(slot)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap ${
                selectedSlotCategory === slot
                  ? 'bg-rose-950 text-rose-300 border border-rose-500/50'
                  : 'text-slate-400 hover:text-slate-200 bg-[#07090E]/60 border border-transparent'
              }`}
            >
              {slot}
            </button>
          ))}
        </div>
      </div>

      {/* Glamour Items Grid */}
      {filteredItems.length === 0 ? (
        <div className={`rounded-2xl p-12 text-center border ${
          isDarkMode ? 'bg-[#090D17]/60 border-cyan-950/60 text-slate-400' : 'bg-white border-slate-200 text-slate-500'
        }`}>
          <Shirt className="w-12 h-12 mx-auto text-rose-400/50 mb-3" />
          <h3 className="text-base font-bold text-white mb-1">No Glamour Items Found</h3>
          <p className="text-xs max-w-md mx-auto">
            Try adjusting your search query or storage filters above. Any equipment in your Glamour Dresser, Armoire, or bags will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {filteredItems.map((slot) => {
            const rarity = getItemRarityVisuals(slot.item.name, slot.item.rarity, slot.item.itemLevel, isDarkMode);
            const isArmoireEligible = !slot.item.utility?.marketBoard?.isTradable && (slot.item.category === 'Gear & Glamour' || (slot.item.equipLevel && slot.item.equipLevel >= 50));

            return (
              <div
                key={slot.id}
                onClick={() => onSelectItem(slot.item, slot)}
                className={`group relative rounded-xl p-3 border transition-all cursor-pointer flex flex-col justify-between ${
                  isDarkMode
                    ? 'bg-[#0A0E1A]/90 hover:bg-[#140E1B] border-rose-950/60 hover:border-rose-500/60 shadow-sm hover:shadow-[0_0_16px_rgba(244,63,94,0.2)]'
                    : 'bg-white hover:bg-rose-50/50 border-slate-200 hover:border-rose-300 shadow-xs'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="relative w-11 h-11 rounded-xl p-1 bg-[#06080F] border border-slate-800 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                    <FFXIVItemIcon
                      icon={slot.item.icon}
                      name={slot.item.name}
                      itemId={slot.itemId}
                      isHQ={slot.isHQ}
                      className="w-full h-full object-contain"
                      sizeClassName="w-9 h-9"
                    />
                    {slot.isHQ && (
                      <span className="absolute -top-1 -right-1 px-1 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/50 text-[8px] font-bold">
                        HQ
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                      {slot.item.itemLevel > 1 && (
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-800/60">
                          iLv {slot.item.itemLevel}
                        </span>
                      )}
                      <span className={`text-[9px] font-semibold px-1.5 py-0.2 rounded ${rarity.badgeClass}`}>
                        {rarity.label}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-white group-hover:text-rose-300 truncate leading-snug">
                      {slot.item.name}
                    </h4>

                    <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                      <span>{slot.location === 'glamour_dresser' ? '👗 Glamour Dresser' : (slot.location as string) === 'armoire' ? '🚪 Armoire' : `📦 ${slot.location.replace('_', ' ')}`}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-rose-950/40 flex items-center justify-between text-[10px]">
                  {isArmoireEligible ? (
                    <span className="text-pink-300 flex items-center gap-1 font-semibold">
                      <Shirt className="w-3 h-3 text-pink-400" /> Armoire Storable
                    </span>
                  ) : (
                    <span className="text-rose-300 flex items-center gap-1 font-semibold">
                      <Sparkles className="w-3 h-3 text-rose-400" /> Glamour Dresser
                    </span>
                  )}
                  <span className="text-slate-500 font-mono">1 Prism</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

