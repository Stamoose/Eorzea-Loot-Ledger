import React, { useState } from 'react';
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
} from 'lucide-react';
import { InventorySlot, FFXIVItem } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { FFXIVItemIcon } from './FFXIVItemIcon';

interface RelicAndQuestPlannerProps {
  inventory: InventorySlot[];
  onSelectItem: (item: FFXIVItem) => void;
  onQuickAddRequirement: (itemId: number, countNeeded: number, note: string) => void;
  isDarkMode: boolean;
}

interface PlannerProject {
  id: string;
  title: string;
  category: 'Dawntrail Raid & Ex' | 'Manderville Relic' | 'Resistance Relic' | 'Custom Delivery & Allied' | 'Master Crafting';
  expansion: string;
  npc: string;
  location: string;
  description: string;
  requirements: {
    itemId: number;
    name: string;
    icon: string;
    needed: number;
    purpose: string;
  }[];
}

const PROJECTS: PlannerProject[] = [
  {
    id: 'dt-valigarmanda-mount',
    title: 'Wings of Resolve Mount (Valigarmanda Extreme)',
    category: 'Dawntrail Raid & Ex',
    expansion: 'Dawntrail 7.0',
    npc: 'Uahuka',
    location: 'Solution Nine (X: 8.6, Y: 13.5)',
    description: 'Collect 99 Totems from Mountainfire (Valigarmanda Ex) for the guaranteed trial mount.',
    requirements: [
      {
        itemId: 43201,
        name: 'Wings of Resolve Totem',
        icon: 'https://xivapi.com/i/026000/026168.png',
        needed: 99,
        purpose: 'Exchange for Wings of Resolve Whistle at Uahuka in Solution Nine',
      },
    ],
  },
  {
    id: 'dt-zoraalja-mount',
    title: 'Wings of Ruin Mount (Zoraal Ja Extreme)',
    category: 'Dawntrail Raid & Ex',
    expansion: 'Dawntrail 7.0',
    npc: 'Uahuka',
    location: 'Solution Nine (X: 8.6, Y: 13.5)',
    description: 'Collect 99 Resplendent Feathers from Everkeep (Extreme) for the glowing trial mount.',
    requirements: [
      {
        itemId: 43202,
        name: 'Resplendent Feather Totem',
        icon: 'https://xivapi.com/i/026000/026169.png',
        needed: 99,
        purpose: 'Exchange for Wings of Ruin Whistle',
      },
    ],
  },
  {
    id: 'dt-savage-bis-weapon',
    title: 'Dark-Horse Champion i735 Savage BiS Weapon',
    category: 'Dawntrail Raid & Ex',
    expansion: 'Dawntrail 7.05',
    npc: 'Hhihwi',
    location: 'Solution Nine (X: 8.7, Y: 13.4)',
    description: 'Exchange 8 AAC M4S Holosleeve Books for your job\'s top item level 735 weapon coffer.',
    requirements: [
      {
        itemId: 43203,
        name: 'AAC Light-heavyweight Holosleeve S4',
        icon: 'https://xivapi.com/i/026000/026175.png',
        needed: 8,
        purpose: '8 required for i735 Dark-Horse Weapon Coffer at Hhihwi',
      },
    ],
  },
  {
    id: 'manderville-final-step',
    title: 'Mandervillous Final Relic Weapon (i665)',
    category: 'Manderville Relic',
    expansion: 'Endwalker 6.55',
    npc: 'Gerolt & Jubrunnah',
    location: 'Radz-at-Han (X: 12.0, Y: 7.1)',
    description: 'Purchase 3 Cosmic Meteorites with 1,500 Poetics to complete the ultimate glowing Manderville weapon.',
    requirements: [
      {
        itemId: 39501,
        name: 'Cosmic Meteorite',
        icon: 'https://xivapi.com/i/026000/026543.png',
        needed: 3,
        purpose: '3x purchased for 500 Poetics each from Jubrunnah in Radz-at-Han',
      },
    ],
  },
  {
    id: 'resistance-timeworn-step',
    title: 'Augmented Law\'s Order Resistance Relic (i515)',
    category: 'Resistance Relic',
    expansion: 'Shadowbringers 5.45',
    npc: 'Zlatan',
    location: 'Gangos (X: 6.1, Y: 4.9)',
    description: 'Obtain 15 Timeworn Artifacts from Delubrum Reginae or Palace of the Dead.',
    requirements: [
      {
        itemId: 33401,
        name: 'Timeworn Artifact',
        icon: 'https://xivapi.com/i/026000/026410.png',
        needed: 15,
        purpose: 'Delubrum Reginae clears (3 per run) or PotD floor 51-100',
      },
    ],
  },
  {
    id: 'margrat-weekly-deliveries',
    title: 'Margrat Weekly Custom Deliveries (Max Satisfaction)',
    category: 'Custom Delivery & Allied',
    expansion: 'Endwalker 6.5',
    npc: 'Margrat',
    location: 'Labyrinthos (X: 20.4, Y: 20.4)',
    description: 'Deliver 6 Specimen Casks every Tuesday reset for huge Orange/Purple Crafter Scrips and Gil.',
    requirements: [
      {
        itemId: 41901,
        name: 'Margrat\'s Specimen Cask',
        icon: 'https://xivapi.com/i/020000/020612.png',
        needed: 6,
        purpose: '6 weekly turn-ins for maximum scrips & satisfaction title',
      },
    ],
  },
  {
    id: 'crafting-raid-prep-batch',
    title: 'Dawntrail Raid Crafting Batch (710 Weapons & Food)',
    category: 'Master Crafting',
    expansion: 'Dawntrail 7.05',
    npc: 'Master Crafter XI',
    location: 'Solution Nine Market',
    description: 'Collect Ra\'Kaznar Ingots and Endlaurel Aethersand for pentamelded raid gear and Grade 2 pots.',
    requirements: [
      {
        itemId: 42101,
        name: 'Ra\'Kaznar Ingot',
        icon: 'https://xivapi.com/i/021000/021287.png',
        needed: 30,
        purpose: 'Crafting 710 Archeo Kingdom Raid Weapons & Armor Set',
      },
      {
        itemId: 42104,
        name: 'Endlaurel Aethersand',
        icon: 'https://xivapi.com/i/022000/022634.png',
        needed: 50,
        purpose: 'Crafting Grade 2 Gemdraughts of Strength/Dexterity/Mind',
      },
    ],
  },
];

export const RelicAndQuestPlanner: React.FC<RelicAndQuestPlannerProps> = ({
  inventory,
  onSelectItem,
  onQuickAddRequirement,
  isDarkMode,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Calculate current quantities in inventory for every item
  const inventoryCounts = React.useMemo(() => {
    const counts: Record<number, number> = {};
    inventory.forEach((slot) => {
      counts[slot.itemId] = (counts[slot.itemId] || 0) + slot.quantity;
    });
    return counts;
  }, [inventory]);

  const categories = ['All', 'Dawntrail Raid & Ex', 'Manderville Relic', 'Resistance Relic', 'Custom Delivery & Allied', 'Master Crafting'];

  const filteredProjects = PROJECTS.filter((p) => {
    if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div
        className={`p-6 rounded-2xl border relative overflow-hidden shadow-md ${
          isDarkMode
            ? 'bg-[#0B101B]/85 border-cyan-950/70 backdrop-blur-xl shadow-[0_4px_30px_rgba(0,0,0,0.5)]'
            : 'bg-gradient-to-r from-amber-50 via-sky-50 to-white border-amber-100'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold border tracking-wide ${
                isDarkMode
                  ? 'bg-purple-950/80 text-purple-300 border-purple-500/40 shadow-[0_0_10px_rgba(168,85,247,0.2)]'
                  : 'bg-amber-500/10 text-amber-700 border-amber-500/20'
              }`}>
                Quest & Relic Matrix
              </span>
              <span className={`text-xs ${isDarkMode ? 'text-cyan-400 font-medium' : 'text-slate-400'}`}>• Live Inventory Sync</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-100">Relic Weapon & Quest Material Planner</h2>
            <p className={`text-xs max-w-xl ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Automatically compares your current bag quantities against required materials for Relics, Mounts, Savage Books, and Weekly Custom Deliveries.
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div
            className={`px-4 py-2.5 rounded-xl border flex items-center gap-4 text-xs ${
              isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-white border-slate-200'
            }`}
          >
            <div>
              <span className={`block text-[10px] uppercase font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>Tracked Goals</span>
              <strong className={`text-sm font-mono ${isDarkMode ? 'text-purple-300' : 'text-amber-700'}`}>{PROJECTS.length} Projects</strong>
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-1.5 mt-5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                selectedCategory === cat
                  ? isDarkMode
                    ? 'bg-purple-500/25 text-purple-200 border border-purple-400/50 shadow-[0_0_12px_rgba(168,85,247,0.3)] font-bold'
                    : 'bg-amber-600 text-white shadow'
                  : isDarkMode
                  ? 'bg-[#07090E] text-slate-400 hover:bg-[#121927] hover:text-slate-200 border border-cyan-950/60'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Projects List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredProjects.map((project) => {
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
                isDarkMode
                  ? isFullyReady
                    ? 'bg-[#0B101B]/90 border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                    : 'bg-[#0B101B]/85 border-cyan-950/70 hover:border-purple-500/40 hover:shadow-[0_0_20px_rgba(168,85,247,0.15)] backdrop-blur-md'
                  : isFullyReady
                  ? 'bg-emerald-50/40 border-emerald-300'
                  : 'bg-white border-slate-200'
              }`}
            >
              {/* Project Header */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                      isDarkMode
                        ? 'bg-purple-950/70 text-purple-300 border-purple-500/40'
                        : 'bg-amber-500/10 text-amber-700 border-amber-500/20'
                    }`}>
                      {project.category}
                    </span>
                    <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>{project.expansion}</span>
                  </div>

                  <span
                    className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                      isFullyReady
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                        : 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                    }`}
                  >
                    {isFullyReady ? '✓ Complete & Ready' : `${overallPercent}% Progress`}
                  </span>
                </div>

                <h3 className={`font-bold text-sm text-slate-100`}>{project.title}</h3>
                <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {project.description}
                </p>
                <div className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
                  NPC: <strong className={isDarkMode ? 'text-cyan-300' : 'text-slate-700'}>{project.npc}</strong> — {project.location}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-400'}>Materials In Inventory:</span>
                  <span className={`font-mono font-bold ${isFullyReady ? 'text-emerald-400' : isDarkMode ? 'text-purple-300' : 'text-sky-600'}`}>
                    {totalOwned} / {totalNeeded} ({overallPercent}%)
                  </span>
                </div>
                <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-[#07090E] border border-cyan-950/60' : 'bg-slate-100'}`}>
                  <div
                    className={`h-full transition-all duration-300 ${
                      isFullyReady
                        ? 'bg-gradient-to-r from-emerald-400 to-teal-300 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                        : 'bg-gradient-to-r from-purple-500 via-indigo-400 to-cyan-400 shadow-[0_0_10px_rgba(168,85,247,0.4)]'
                    }`}
                    style={{ width: `${overallPercent}%` }}
                  />
                </div>
              </div>

              {/* Requirements Breakdown */}
              <div className={`space-y-2 pt-2 border-t ${isDarkMode ? 'border-cyan-950/60' : 'border-slate-200'}`}>
                <h4 className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
                  Required Items
                </h4>

                <div className="space-y-2">
                  {project.requirements.map((req) => {
                    const currentInBags = inventoryCounts[req.itemId] || 0;
                    const reqProgress = Math.min(100, Math.round((currentInBags / req.needed) * 100));
                    const dbItem = FFXIV_DATABASE.find((i) => i.id === req.itemId);

                    return (
                      <div
                        key={req.itemId}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                          isDarkMode ? 'bg-[#07090E] border-cyan-950/80 hover:border-cyan-500/40' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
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
                              isDarkMode ? 'text-slate-100 group-hover:text-cyan-300' : 'hover:text-amber-600'
                            }`}>
                              {req.name}
                            </div>
                            <p className={`text-[11px] truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>{req.purpose}</p>
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <div className="font-mono font-bold text-xs">
                            <span className={currentInBags >= req.needed ? 'text-emerald-400' : isDarkMode ? 'text-purple-300' : 'text-amber-600'}>
                              {currentInBags}
                            </span>{' '}
                            / {req.needed}
                          </div>

                          {currentInBags < req.needed && (
                            <button
                              onClick={() =>
                                onQuickAddRequirement(
                                  req.itemId,
                                  req.needed,
                                  `For ${project.title}`
                                )
                              }
                              className={`text-[10px] font-semibold mt-0.5 block transition-colors ${
                                isDarkMode ? 'text-cyan-400 hover:text-cyan-300' : 'text-sky-600 hover:text-sky-500'
                              }`}
                            >
                              + Track Goal in Bag
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
