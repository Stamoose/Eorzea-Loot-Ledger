import React, { useMemo } from 'react';

interface AtmosphericBackdropProps {
  activeTab: 'inventory' | 'gear' | 'glamour' | 'titles' | 'relic_planner' | 'raid_gear' | 'encyclopedia' | 'compendium' | 'field_ops' | 'limited_jobs' | 'lifestyle' | 'gold_saucer' | 'quests' | 'analytics';
  isDarkMode: boolean;
  opacity?: number; // 0 to 100
  scoped?: boolean;
}

const OPACITY_CLASS_MAP: Record<number, string> = {
  10: 'opacity-10',
  20: 'opacity-20',
  25: 'opacity-25',
  30: 'opacity-30',
  40: 'opacity-40',
  50: 'opacity-50',
  60: 'opacity-60',
  70: 'opacity-70',
  75: 'opacity-75',
  80: 'opacity-80',
  90: 'opacity-90',
  100: 'opacity-100',
};

export const AtmosphericBackdrop: React.FC<AtmosphericBackdropProps> = ({
  activeTab,
  isDarkMode,
  opacity = 40,
  scoped = true,
}) => {
  if (!isDarkMode) return null;

  const opacityClass = OPACITY_CLASS_MAP[opacity] ?? 'opacity-40';

  if (activeTab === 'compendium') {
    return (
      <div
        aria-hidden="true"
        className={`${
          scoped ? 'absolute inset-0 w-full h-full overflow-clip' : 'fixed inset-0 w-full h-full overflow-hidden'
        } pointer-events-none z-0 select-none bg-[#0c1118]`}
      >
        <div
          className={
            scoped
              ? 'sticky top-13 sm:top-14 h-[calc(100vh-3.25rem)] sm:h-[calc(100vh-3.5rem)] w-full overflow-hidden pointer-events-none'
              : 'absolute inset-0 w-full h-full overflow-hidden pointer-events-none'
          }
        >
          <EorzeanAtlasArt />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${
        scoped ? 'absolute inset-0 overflow-clip' : 'fixed inset-0 overflow-hidden'
      } pointer-events-none z-0 select-none transform-gpu`}
    >
      <div
        className={`${
          scoped
            ? 'sticky top-13 sm:top-14 h-[calc(100vh-3.25rem)] sm:h-[calc(100vh-3.5rem)] w-full overflow-hidden'
            : 'absolute inset-0 overflow-hidden'
        } pointer-events-none select-none transform-gpu transition-opacity duration-300 ease-out ${opacityClass}`}
      >
        {/* Full-Page Unified Procedural Vector Linework Backgrounds */}
        {activeTab === 'inventory' && <InventoryVaultArt />}
        {activeTab === 'gear' && <CrystalSanctuaryArt />}
        {activeTab === 'glamour' && <FashionAtelierArt />}
        {activeTab === 'relic_planner' && <RelicForgeArt />}
        {activeTab === 'raid_gear' && <RaidArenaColosseumArt />}
        {activeTab === 'encyclopedia' && <GubalLibraryArt />}
        {activeTab === 'quests' && <GubalLibraryArt />}
        {activeTab === 'titles' && <HallOfHonorsArt />}
        {activeTab === 'field_ops' && <FieldOperationsArt />}
        {activeTab === 'limited_jobs' && <CrystalSanctuaryArt />}
        {activeTab === 'lifestyle' && <AstrologianObservatoryArt />}
        {activeTab === 'gold_saucer' && <GoldSaucerCasinoArt />}
        {activeTab === 'analytics' && <AstrologianObservatoryArt />}

        {/* Atmospheric Soft Depth Vignette (centered on main content pane) */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,transparent_28%,rgba(18,32,46,0.38)_74%,rgba(18,32,46,0.68)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#12202E]/45 via-transparent to-[#12202E]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#12202E]/75 via-transparent to-[#12202E]/40" />
      </div>
    </div>
  );
};

/** 1. Inventory & Saddlebag: Eorzean Grand Treasury Vault & Hallway Arches (Evenly distributed) **/
function InventoryVaultArt() {
  const motes = useMemo(() => {
    return Array.from({ length: 45 }).map((_, i) => ({
      id: i,
      x: (i * 23 + 11) % 100,
      y: (i * 37 + 19) % 100,
      size: (i % 3) + 1.2,
      opacity: 0.2 + (i % 4) * 0.1,
    }));
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full">
      <svg
        className="w-full h-full object-cover"
        viewBox="0 0 1920 1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="invGlowFull" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#ea580c" stopOpacity="0.25" />
            <stop offset="45%" stopColor="#431407" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="invLineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fb923c" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#ea580c" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#7c2d12" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        <circle cx="960" cy="450" r="850" fill="url(#invGlowFull)" />

        {/* Full-width Perspective Hallway Arches & Vaulted Ceiling */}
        <g stroke="#f97316" opacity="0.32" strokeWidth="1.2">
          {/* Ceiling Vault Diagonal Rib Lines radiating uniformly */}
          <line x1="960" y1="0" x2="0" y2="1080" stroke="#ea580c" strokeWidth="1" />
          <line x1="960" y1="0" x2="380" y2="1080" stroke="#ea580c" strokeWidth="1" />
          <line x1="960" y1="0" x2="760" y2="1080" stroke="#ea580c" strokeWidth="1" strokeDasharray="6 6" />
          <line x1="960" y1="0" x2="1160" y2="1080" stroke="#ea580c" strokeWidth="1" strokeDasharray="6 6" />
          <line x1="960" y1="0" x2="1540" y2="1080" stroke="#ea580c" strokeWidth="1" />
          <line x1="960" y1="0" x2="1920" y2="1080" stroke="#ea580c" strokeWidth="1" />

          {/* Concentric Receding Gothic Archways */}
          <path d="M 100 1080 L 100 650 Q 960 100 1820 650 L 1820 1080" strokeWidth="1.5" />
          <path d="M 300 1080 L 300 680 Q 960 250 1620 680 L 1620 1080" strokeDasharray="8 6" strokeWidth="1.2" />
          <path d="M 520 1080 L 520 720 Q 960 400 1400 720 L 1400 1080" strokeWidth="1.2" />
          <path d="M 720 1080 L 720 760 Q 960 520 1200 760 L 1200 1080" strokeDasharray="4 6" strokeWidth="1" />

          {/* Horizontal Flagstone Floor Grid */}
          <line x1="0" y1="750" x2="1920" y2="750" strokeWidth="1" stroke="#9a3412" />
          <line x1="0" y1="840" x2="1920" y2="840" strokeWidth="1.2" stroke="#9a3412" />
          <line x1="0" y1="940" x2="1920" y2="940" strokeWidth="1.5" stroke="#9a3412" />
        </g>

        {/* Distributed Subtle Architectural & Geometric Accents */}
        <g stroke="#fb923c" opacity="0.4" strokeWidth="1" fill="none">
          {/* Subtle Vault Sconces across pillars */}
          <circle cx="300" cy="500" r="18" stroke="#f97316" />
          <circle cx="520" cy="560" r="14" stroke="#f97316" />
          <circle cx="1400" cy="560" r="14" stroke="#fb923c" />
          <circle cx="1620" cy="500" r="18" stroke="#fb923c" />
          {/* Central Keystone Crest */}
          <polygon points="960,180 985,220 960,260 935,220" stroke="#f97316" strokeWidth="1.5" />
          <circle cx="960" cy="220" r="8" stroke="#fb923c" />
        </g>

        {/* Ambient floating copper & orange motes */}
        {motes.map((m) => (
          <circle
            key={m.id}
            cx={`${m.x}%`}
            cy={`${m.y}%`}
            r={m.size}
            fill={m.id % 2 === 0 ? '#f97316' : '#fb923c'}
            opacity={m.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

/** 2. Gear & Upgrades: Mothercrystal Sanctuary & Aether Spire (Preserved) **/
function CrystalSanctuaryArt() {
  const crystalSparks = useMemo(() => {
    return Array.from({ length: 36 }).map((_, i) => ({
      id: i,
      x: (i * 31 + 19) % 100,
      y: (i * 47 + 11) % 100,
      size: (i % 3) + 1.4,
      opacity: 0.3 + (i % 3) * 0.15,
    }));
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full">
      <svg
        className="w-full h-full object-cover"
        viewBox="0 0 1920 1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="mothercrystalGlow" cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
            <stop offset="35%" stopColor="#818cf8" stopOpacity="0.3" />
            <stop offset="70%" stopColor="#c084fc" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="crystalFacetA" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id="crystalFacetB" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#c084fc" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#312e81" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id="crystalFacetC" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#e0e7ff" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Radiant Core Bloom */}
        <circle cx="960" cy="480" r="650" fill="url(#mothercrystalGlow)" />

        {/* Sacred Concentric Arcane Rings (Eorzean Aether Circle) */}
        <g stroke="#38bdf8" opacity="0.45" strokeWidth="1.2" fill="none">
          <circle cx="960" cy="480" r="280" strokeDasharray="12 8" />
          <circle cx="960" cy="480" r="380" strokeWidth="2" />
          <circle cx="960" cy="480" r="460" strokeDasharray="4 6" />

          {/* Geometric Cross-Hatch Axes */}
          <line x1="960" y1="40" x2="960" y2="920" strokeDasharray="8 8" opacity="0.5" strokeWidth="1.5" />
          <line x1="480" y1="480" x2="1440" y2="480" strokeDasharray="8 8" opacity="0.5" strokeWidth="1.5" />
          <line x1="600" y1="120" x2="1320" y2="840" strokeDasharray="4 10" opacity="0.35" />
          <line x1="1320" y1="120" x2="600" y2="840" strokeDasharray="4 10" opacity="0.35" />
        </g>

        {/* Towering Mothercrystal Facets */}
        <g opacity="0.85">
          <polygon points="960,100 1020,440 960,840 900,440" fill="url(#crystalFacetC)" stroke="#67e8f9" strokeWidth="2" />
          <polygon points="960,100 1070,400 1020,440" fill="url(#crystalFacetA)" stroke="#38bdf8" strokeWidth="1.5" />
          <polygon points="960,100 850,400 900,440" fill="url(#crystalFacetB)" stroke="#a855f7" strokeWidth="1.5" />
          <polygon points="1020,440 1070,400 1010,740 960,840" fill="url(#crystalFacetB)" stroke="#a855f7" strokeWidth="1" />
          <polygon points="900,440 850,400 910,740 960,840" fill="url(#crystalFacetA)" stroke="#38bdf8" strokeWidth="1" />

          {/* Flanking Secondary Shards */}
          <polygon points="730,240 780,480 740,740 700,480" fill="url(#crystalFacetA)" stroke="#38bdf8" strokeWidth="1.5" opacity="0.75" />
          <polygon points="1190,240 1240,480 1200,740 1150,480" fill="url(#crystalFacetB)" stroke="#c084fc" strokeWidth="1.5" opacity="0.75" />

          <polygon points="560,360 600,540 570,700 540,540" fill="url(#crystalFacetC)" stroke="#38bdf8" strokeWidth="1.2" opacity="0.5" />
          <polygon points="1360,360 1400,540 1370,700 1330,540" fill="url(#crystalFacetC)" stroke="#818cf8" strokeWidth="1.2" opacity="0.5" />
        </g>

        {/* Orbiting Crystal Shards */}
        {crystalSparks.map((spark) => (
          <polygon
            key={spark.id}
            points={`${spark.x * 19.2},${spark.y * 10.8 - spark.size * 3} ${spark.x * 19.2 + spark.size * 2},${spark.y * 10.8} ${spark.x * 19.2},${spark.y * 10.8 + spark.size * 3} ${spark.x * 19.2 - spark.size * 2},${spark.y * 10.8}`}
            fill="#a5f3fc"
            opacity={spark.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

/** 3. Relic & Quest Planner: Arcane Transmutation Lattice & Mystic Violet/Purple Relic Forge **/
function RelicForgeArt() {
  const embers = useMemo(() => {
    return Array.from({ length: 48 }).map((_, i) => ({
      id: i,
      x: (i * 29 + 13) % 100,
      y: (i * 37 + 7) % 100,
      size: (i % 3) + 1.3,
      opacity: 0.25 + (i % 4) * 0.12,
    }));
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full">
      <svg
        className="w-full h-full object-cover"
        viewBox="0 0 1920 1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="relicPurpleGlowFull" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#9333ea" stopOpacity="0.28" />
            <stop offset="35%" stopColor="#7c3aed" stopOpacity="0.18" />
            <stop offset="65%" stopColor="#4c1d95" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="relicPurpleLineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#c084fc" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#a855f7" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        <circle cx="960" cy="480" r="880" fill="url(#relicPurpleGlowFull)" />

        {/* Full-Page Arcane Alchemy Transmutation Lattice & Mystic Purple Blueprint Grid */}
        <g stroke="#c084fc" opacity="0.34" strokeWidth="1.2" fill="none">
          {/* Large Balanced Alchemy Array spanning the canvas */}
          <circle cx="960" cy="520" r="490" strokeWidth="1.6" strokeDasharray="14 8" stroke="#a855f7" />
          <circle cx="960" cy="520" r="380" strokeWidth="1.2" stroke="#c084fc" />
          <circle cx="960" cy="520" r="250" strokeDasharray="6 6" stroke="#e879f9" />
          <circle cx="960" cy="520" r="140" strokeWidth="1" stroke="#818cf8" strokeDasharray="4 4" />

          {/* Sacred Interlocking Relic Alchemy Geometry */}
          <polygon points="960,160 1280,710 640,710" stroke="#a855f7" strokeWidth="1.6" />
          <polygon points="960,880 1280,330 640,330" stroke="#818cf8" strokeWidth="1.6" strokeDasharray="8 6" />

          {/* Diagonal Ray Calibrations & Aether Channels */}
          <line x1="180" y1="80" x2="1740" y2="960" stroke="#c084fc" strokeDasharray="8 8" opacity="0.45" />
          <line x1="1740" y1="80" x2="180" y2="960" stroke="#c084fc" strokeDasharray="8 8" opacity="0.45" />
          <line x1="960" y1="20" x2="960" y2="1040" stroke="#a855f7" strokeDasharray="4 6" opacity="0.45" />
          <line x1="40" y1="520" x2="1880" y2="520" stroke="#a855f7" strokeDasharray="4 6" opacity="0.45" />

          {/* Secondary Arcane Relic Seals (Left & Right Balanced Hubs) */}
          <g transform="translate(400, 520)">
            <circle cx="0" cy="0" r="95" stroke="#c084fc" strokeWidth="1.2" strokeDasharray="4 4" />
            <circle cx="0" cy="0" r="45" stroke="#e879f9" strokeWidth="1" />
            <polygon points="0,-75 65,38 -65,38" stroke="#d8b4fe" />
          </g>
          <g transform="translate(1520, 520)">
            <circle cx="0" cy="0" r="95" stroke="#c084fc" strokeWidth="1.2" strokeDasharray="4 4" />
            <circle cx="0" cy="0" r="45" stroke="#e879f9" strokeWidth="1" />
            <polygon points="0,75 65,-38 -65,-38" stroke="#d8b4fe" />
          </g>

          {/* Top Lintel & Horizontal Tool Rail */}
          <line x1="0" y1="150" x2="1920" y2="150" stroke="#a855f7" strokeWidth="1.4" />
          <line x1="0" y1="190" x2="1920" y2="190" stroke="#c084fc" strokeDasharray="8 6" />
          <line x1="0" y1="880" x2="1920" y2="880" stroke="#7c3aed" strokeWidth="1.2" />
        </g>

        {/* Rising Arcane Violet & Lavender Catalyst Embers */}
        {embers.map((e) => (
          <circle
            key={e.id}
            cx={`${e.x}%`}
            cy={`${e.y}%`}
            r={e.size}
            fill={e.id % 3 === 0 ? '#c084fc' : e.id % 3 === 1 ? '#e879f9' : '#818cf8'}
            opacity={e.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

/** 4. Loot Database: Great Gubal Archival Library Dome & Warm Amber/Gold Study Vault **/
function GubalLibraryArt() {
  const runes = useMemo(() => {
    return Array.from({ length: 46 }).map((_, i) => ({
      id: i,
      x: (i * 31 + 17) % 100,
      y: (i * 41 + 13) % 100,
      size: (i % 3) + 1.3,
      opacity: 0.22 + (i % 4) * 0.1,
    }));
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full">
      <svg
        className="w-full h-full object-cover"
        viewBox="0 0 1920 1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="gubalAmberGlowFull" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#d97706" stopOpacity="0.27" />
            <stop offset="35%" stopColor="#b45309" stopOpacity="0.16" />
            <stop offset="70%" stopColor="#451a03" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="960" cy="460" r="880" fill="url(#gubalAmberGlowFull)" />

        {/* Full-Width Sharlayan Archival Library Dome Ribs & Warm Amber/Gold Grids */}
        <g stroke="#fbbf24" opacity="0.32" strokeWidth="1.2" fill="none">
          {/* Grand Library Ceiling Arch Matrix spanning the full scene */}
          <path d="M 0 350 Q 960 60 1920 350" strokeWidth="1.6" stroke="#f59e0b" />
          <path d="M 0 450 Q 960 160 1920 450" strokeDasharray="8 6" strokeWidth="1.2" stroke="#fbbf24" />
          <path d="M 0 550 Q 960 260 1920 550" strokeWidth="1.2" stroke="#d97706" />

          {/* Perspective Bookstack Pillars evenly spaced across the entire page */}
          <line x1="200" y1="200" x2="200" y2="1080" strokeWidth="1.5" stroke="#f59e0b" />
          <line x1="560" y1="300" x2="560" y2="1080" strokeWidth="1.2" stroke="#d97706" strokeDasharray="6 4" />
          <line x1="960" y1="180" x2="960" y2="1080" strokeWidth="1.5" stroke="#fbbf24" strokeDasharray="8 6" />
          <line x1="1360" y1="300" x2="1360" y2="1080" strokeWidth="1.2" stroke="#d97706" strokeDasharray="6 4" />
          <line x1="1720" y1="200" x2="1720" y2="1080" strokeWidth="1.5" stroke="#f59e0b" />

          {/* Bookshelf Horizon Tier Shelves */}
          <line x1="0" y1="720" x2="1920" y2="720" stroke="#f59e0b" strokeWidth="1.2" />
          <line x1="0" y1="880" x2="1920" y2="880" stroke="#b45309" strokeWidth="1.5" />

          {/* Sharlayan Astrolabe Seal Rosette (Top Center) in Radiant Gold */}
          <circle cx="960" cy="180" r="85" stroke="#fbbf24" strokeWidth="1.6" />
          <circle cx="960" cy="180" r="62" stroke="#f59e0b" strokeDasharray="6 4" />
          <polygon points="960,115 1015,210 905,210" stroke="#fde047" strokeWidth="1.2" />
          <polygon points="960,245 1015,150 905,150" stroke="#fde047" strokeWidth="1.2" />
        </g>

        {/* Floating Arcane Knowledge Gold Runes & Parchment Sparks Across Canvas */}
        {runes.map((r) => (
          <circle
            key={r.id}
            cx={`${r.x}%`}
            cy={`${r.y}%`}
            r={r.size}
            fill={r.id % 3 === 0 ? '#fbbf24' : r.id % 3 === 1 ? '#fde047' : '#f59e0b'}
            opacity={r.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

/** 5. Storage & Gil Analytics: Emerald Treasury Vault & Celestial Trade Harmonics **/
function AstrologianObservatoryArt() {
  const stars = useMemo(() => {
    return Array.from({ length: 55 }).map((_, i) => ({
      id: i,
      x: (i * 27 + 11) % 100,
      y: (i * 39 + 17) % 100,
      size: (i % 3) + 1.2,
      opacity: 0.25 + (i % 4) * 0.1,
    }));
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full">
      <svg
        className="w-full h-full object-cover"
        viewBox="0 0 1920 1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="treasuryEmeraldGlow" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.28" />
            <stop offset="35%" stopColor="#0d9488" stopOpacity="0.18" />
            <stop offset="70%" stopColor="#064e3b" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
          {/* Subtle warm gil gold glow near metrics */}
          <radialGradient id="treasuryGilGlow" cx="85%" cy="25%" r="35%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.15" />
            <stop offset="60%" stopColor="#b45309" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="960" cy="500" r="880" fill="url(#treasuryEmeraldGlow)" />
        <circle cx="1600" cy="280" r="450" fill="url(#treasuryGilGlow)" />

        {/* Full-Page Celestial Emerald Star Map & Vault Armillary Array */}
        <g stroke="#34d399" opacity="0.32" strokeWidth="1.2" fill="none">
          {/* Sweeping Planetary Orbit Rings & Vault Tumbler Curves */}
          <ellipse cx="960" cy="540" rx="900" ry="400" strokeWidth="1.5" stroke="#10b981" transform="rotate(-15 960 540)" />
          <ellipse cx="960" cy="540" rx="860" ry="340" strokeWidth="1.2" stroke="#34d399" strokeDasharray="8 6" transform="rotate(20 960 540)" />
          <ellipse cx="960" cy="540" rx="920" ry="260" stroke="#14b8a6" strokeDasharray="4 8" transform="rotate(-35 960 540)" />

          {/* Coordinate Grid Calibrations */}
          <line x1="0" y1="540" x2="1920" y2="540" strokeWidth="1" strokeDasharray="10 8" stroke="#6ee7b7" opacity="0.45" />
          <line x1="960" y1="0" x2="960" y2="1080" strokeWidth="1" strokeDasharray="10 8" stroke="#6ee7b7" opacity="0.45" />

          {/* Astrological Major Cardinal Meridian Rings (Treasury Hubs) */}
          <circle cx="480" cy="540" r="160" stroke="#10b981" strokeDasharray="6 6" strokeWidth="1.2" />
          <circle cx="960" cy="540" r="260" stroke="#34d399" strokeWidth="1.6" />
          <circle cx="1440" cy="540" r="160" stroke="#fbbf24" strokeDasharray="6 6" strokeWidth="1.2" />

          {/* Major Constellation Polyline Web with Gilded Gil Nodes */}
          <g stroke="#34d399" strokeWidth="1.2" opacity="0.8">
            {/* Left Constellation (The Bole / Abundance) */}
            <polyline points="220,380 340,320 460,400 580,340 680,420" stroke="#10b981" />
            <circle cx="220" cy="380" r="4" fill="#34d399" />
            <circle cx="340" cy="320" r="4.5" fill="#fbbf24" />
            <circle cx="460" cy="400" r="5" fill="#6ee7b7" />
            <circle cx="580" cy="340" r="4" fill="#34d399" />
            <circle cx="680" cy="420" r="5.5" fill="#fbbf24" />

            {/* Right Constellation (The Spire / Golden Fortune) */}
            <polyline points="1240,420 1360,340 1480,380 1600,320 1720,400" stroke="#fbbf24" />
            <circle cx="1240" cy="420" r="4.5" fill="#fde047" />
            <circle cx="1360" cy="340" r="5" fill="#34d399" />
            <circle cx="1480" cy="380" r="4.5" fill="#fbbf24" />
            <circle cx="1600" cy="320" r="5" fill="#fde047" />
            <circle cx="1720" cy="400" r="4.5" fill="#10b981" />
          </g>
        </g>

        {/* Field of Distant Eorzean Stars & Shimmering Gil Coins */}
        {stars.map((s) => (
          <circle
            key={s.id}
            cx={`${s.x}%`}
            cy={`${s.y}%`}
            r={s.size}
            fill={s.id % 3 === 0 ? '#34d399' : s.id % 3 === 1 ? '#fbbf24' : '#6ee7b7'}
            opacity={s.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

/** 7. Glamour & Armoire: Masked Rose Fashion Atelier & Glamour Prism Shimmer **/
function FashionAtelierArt() {
  const petals = useMemo(() => {
    return Array.from({ length: 40 }).map((_, i) => ({
      id: i,
      x: (i * 27 + 13) % 100,
      y: (i * 39 + 17) % 100,
      size: (i % 3) + 1.2,
      opacity: 0.25 + (i % 4) * 0.12,
    }));
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full">
      <svg
        className="w-full h-full object-cover"
        viewBox="0 0 1920 1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="glamourGlowFull" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.22" />
            <stop offset="40%" stopColor="#db2777" stopOpacity="0.12" />
            <stop offset="85%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="rosePrismGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fb7185" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#f43f5e" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#fda4af" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        <circle cx="960" cy="500" r="850" fill="url(#glamourGlowFull)" />

        {/* Fashion Studio Vector Linework (Mannequin & Prism facets) */}
        <g stroke="#fb7185" opacity="0.3" strokeWidth="1.2" fill="none">
          {/* Concentric Atelier Mirror Arches */}
          <path d="M 640 1080 L 640 450 Q 960 150 1280 450 L 1280 1080" strokeWidth="1.6" />
          <path d="M 720 1080 L 720 490 Q 960 220 1200 490 L 1200 1080" strokeDasharray="6 6" strokeWidth="1.2" />
          <path d="M 800 1080 L 800 530 Q 960 290 1120 530 L 1120 1080" strokeWidth="1" />

          {/* Symmetrical Glamour Prism Diamond Crest */}
          <polygon points="960,260 1040,360 960,480 880,360" stroke="#f43f5e" strokeWidth="1.5" />
          <line x1="960" y1="260" x2="960" y2="480" strokeDasharray="4 4" stroke="#fda4af" />
          <line x1="880" y1="360" x2="1040" y2="360" strokeDasharray="4 4" stroke="#fda4af" />

          {/* Sweeping Ribbon Flairs */}
          <path d="M 200 650 Q 600 400 960 650 Q 1320 900 1720 650" stroke="#f43f5e" strokeWidth="1.2" opacity="0.5" />
          <path d="M 200 700 Q 600 450 960 700 Q 1320 950 1720 700" strokeDasharray="8 6" stroke="#fda4af" opacity="0.35" />

          {/* Tailor's Grid Floor */}
          <line x1="0" y1="850" x2="1920" y2="850" strokeWidth="1" stroke="#f43f5e" opacity="0.4" />
          <line x1="0" y1="940" x2="1920" y2="940" strokeWidth="1.2" stroke="#f43f5e" opacity="0.4" />
        </g>

        {/* Floating Rose/Cherry Blossom Sparkles */}
        {petals.map((p) => (
          <circle
            key={p.id}
            cx={`${p.x}%`}
            cy={`${p.y}%`}
            r={p.size}
            fill={p.id % 2 === 0 ? '#fb7185' : '#fda4af'}
            opacity={p.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

/** 8. Raid Gear & Tokens: Allagan / Arcadion Raid Arena Colosseum in Deep Indigo & Cobalt **/
function RaidArenaColosseumArt() {
  const sparks = useMemo(() => {
    return Array.from({ length: 44 }).map((_, i) => ({
      id: i,
      x: (i * 23 + 17) % 100,
      y: (i * 43 + 9) % 100,
      size: (i % 3) + 1.2,
      opacity: 0.24 + (i % 4) * 0.11,
    }));
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full">
      <svg
        className="w-full h-full object-cover"
        viewBox="0 0 1920 1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="raidIndigoGlowFull" cx="50%" cy="46%" r="65%">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.32" />
            <stop offset="38%" stopColor="#3730a3" stopOpacity="0.18" />
            <stop offset="72%" stopColor="#1e1b4b" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="raidArenaFloorGlow" cx="50%" cy="74%" r="48%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.18" />
            <stop offset="55%" stopColor="#6366f1" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="960" cy="480" r="880" fill="url(#raidIndigoGlowFull)" />
        <ellipse cx="960" cy="790" rx="820" ry="260" fill="url(#raidArenaFloorGlow)" />

        {/* Arcadion / Allagan Raid Arena Perspective & Tactical Floor Linework */}
        <g stroke="#818cf8" opacity="0.33" strokeWidth="1.2" fill="none">
          {/* Monumental Colosseum Stadium Arches */}
          <path d="M 80 1080 L 80 420 Q 960 40 1840 420 L 1840 1080" stroke="#6366f1" strokeWidth="1.6" />
          <path d="M 240 1080 L 240 460 Q 960 120 1680 460 L 1680 1080" stroke="#818cf8" strokeDasharray="10 6" strokeWidth="1.2" />

          {/* Colosseum Tier Pylons & Floodlight Truss Beams */}
          <line x1="220" y1="160" x2="220" y2="1080" stroke="#4f46e5" strokeWidth="1.4" />
          <line x1="430" y1="240" x2="430" y2="1080" stroke="#6366f1" strokeDasharray="6 6" strokeWidth="1.1" />
          <line x1="1490" y1="240" x2="1490" y2="1080" stroke="#6366f1" strokeDasharray="6 6" strokeWidth="1.1" />
          <line x1="1700" y1="160" x2="1700" y2="1080" stroke="#4f46e5" strokeWidth="1.4" />

          {/* Diagonal Arena Floodlight Vectors */}
          <line x1="140" y1="120" x2="960" y2="760" stroke="#38bdf8" strokeDasharray="8 10" opacity="0.4" />
          <line x1="1780" y1="120" x2="960" y2="760" stroke="#38bdf8" strokeDasharray="8 10" opacity="0.4" />

          {/* Perspective Boss Arena Floor Concentric Boundary & Target Rings */}
          <ellipse cx="960" cy="790" rx="760" ry="190" stroke="#6366f1" strokeWidth="1.8" />
          <ellipse cx="960" cy="790" rx="590" ry="145" stroke="#38bdf8" strokeDasharray="12 8" strokeWidth="1.3" />
          <ellipse cx="960" cy="790" rx="390" ry="95" stroke="#818cf8" strokeWidth="1.2" />
          <ellipse cx="960" cy="790" rx="180" ry="44" stroke="#a5b4fc" strokeDasharray="4 4" strokeWidth="1" />

          {/* Cardinal & Intercardinal Arena Clock-Spot Spokes */}
          <line x1="200" y1="790" x2="1720" y2="790" stroke="#818cf8" strokeDasharray="8 6" opacity="0.55" />
          <line x1="960" y1="600" x2="960" y2="980" stroke="#818cf8" strokeDasharray="8 6" opacity="0.55" />
          <line x1="420" y1="655" x2="1500" y2="925" stroke="#38bdf8" strokeDasharray="4 8" opacity="0.45" />
          <line x1="1500" y1="655" x2="420" y2="925" stroke="#38bdf8" strokeDasharray="4 8" opacity="0.45" />

          {/* Central Tactical Raid Crest & Crossed Blade Emblems */}
          <polygon
            points="960,210 1070,350 960,510 850,350"
            stroke="#818cf8"
            strokeWidth="1.6"
          />
          <polygon
            points="960,248 1040,350 960,472 880,350"
            stroke="#38bdf8"
            strokeDasharray="6 4"
            strokeWidth="1.1"
          />
          <line x1="780" y1="220" x2="1140" y2="480" stroke="#a5b4fc" strokeWidth="1.4" opacity="0.65" />
          <line x1="1140" y1="220" x2="780" y2="480" stroke="#a5b4fc" strokeWidth="1.4" opacity="0.65" />
          <circle cx="960" cy="350" r="14" stroke="#38bdf8" strokeWidth="1.4" />

          {/* Side Octagonal Waymark Anchors (West / East) */}
          <g transform="translate(360, 460)">
            <polygon points="0,-42 30,-30 42,0 30,30 0,42 -30,30 -42,0 -30,-30" stroke="#6366f1" strokeWidth="1.2" />
            <circle cx="0" cy="0" r="16" stroke="#38bdf8" strokeDasharray="3 3" />
          </g>
          <g transform="translate(1560, 460)">
            <polygon points="0,-42 30,-30 42,0 30,30 0,42 -30,30 -42,0 -30,-30" stroke="#6366f1" strokeWidth="1.2" />
            <circle cx="0" cy="0" r="16" stroke="#38bdf8" strokeDasharray="3 3" />
          </g>
        </g>

        {/* Ambient Floating Indigo & Steel-Blue Aether Sparks */}
        {sparks.map((s) => (
          <circle
            key={s.id}
            cx={`${s.x}%`}
            cy={`${s.y}%`}
            r={s.size}
            fill={s.id % 3 === 0 ? '#818cf8' : s.id % 3 === 1 ? '#38bdf8' : '#a5b4fc'}
            opacity={s.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

const COMPASS_CX = 800;
const COMPASS_CY = 450;

interface CompassTick {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
  medium: boolean;
}

const COMPASS_INNER_TICKS: CompassTick[] = Array.from({ length: 120 }, (_, idx) => {
  const deg = idx * 3;
  const rad = (deg * Math.PI) / 180;
  const major = deg % 45 === 0;
  const medium = !major && deg % 15 === 0;
  const rInner = 260;
  const rOuter = major ? 280 : medium ? 273 : 267;
  return {
    x1: Number((COMPASS_CX + Math.cos(rad) * rInner).toFixed(2)),
    y1: Number((COMPASS_CY + Math.sin(rad) * rInner).toFixed(2)),
    x2: Number((COMPASS_CX + Math.cos(rad) * rOuter).toFixed(2)),
    y2: Number((COMPASS_CY + Math.sin(rad) * rOuter).toFixed(2)),
    major,
    medium,
  };
});

const COMPASS_OUTER_TICKS: CompassTick[] = Array.from({ length: 72 }, (_, idx) => {
  const deg = idx * 5;
  const rad = (deg * Math.PI) / 180;
  const major = deg % 30 === 0;
  const medium = !major && deg % 15 === 0;
  const rInner = 380;
  const rOuter = major ? 396 : medium ? 390 : 385;
  return {
    x1: Number((COMPASS_CX + Math.cos(rad) * rInner).toFixed(2)),
    y1: Number((COMPASS_CY + Math.sin(rad) * rInner).toFixed(2)),
    x2: Number((COMPASS_CX + Math.cos(rad) * rOuter).toFixed(2)),
    y2: Number((COMPASS_CY + Math.sin(rad) * rOuter).toFixed(2)),
    major,
    medium,
  };
});

interface CartographyMote {
  cx: number;
  cy: number;
  r: number;
  color: string;
  opacity: number;
}

const CARTOGRAPHY_MOTES: CartographyMote[] = (() => {
  const seeded = (seed: number) => {
    const v = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  return Array.from({ length: 52 }, (_, i) => {
    const u = seeded(i + 17);
    const v = seeded(i + 109);
    const w = seeded(i + 251);
    return {
      cx: Number((24 + u * 1552).toFixed(1)),
      cy: Number((24 + v * 852).toFixed(1)),
      r: Number((0.7 + w * 0.8).toFixed(2)),
      color: i % 2 === 0 ? '#38bdf8' : '#14b8a6',
      opacity: Number((0.08 + w * 0.11).toFixed(2)),
    };
  });
})();

/** 9. Duty Loot & Collectibles: Full-Pane Eorzean Duty Cartography & Compass centered at (800, 450) **/
function EorzeanAtlasArt() {
  const cardinalPoints = [
    { x: COMPASS_CX, y: COMPASS_CY - 260 },
    { x: COMPASS_CX + 260, y: COMPASS_CY },
    { x: COMPASS_CX, y: COMPASS_CY + 260 },
    { x: COMPASS_CX - 260, y: COMPASS_CY },
  ];

  const chartWaypoints = [
    { x: 160, y: 270 },
    { x: 420, y: 390 },
    { x: 1180, y: 310 },
    { x: 1440, y: 540 },
    { x: 240, y: 620 },
    { x: 1360, y: 690 },
  ];

  return (
    <div className="absolute inset-0 w-full h-full bg-[#0c1118] overflow-hidden pointer-events-none">
      {/* Subtle Top-Anchored Teal-Cyan Ambient Glow behind header & summary counters */}
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[72%] h-[340px] rounded-full blur-3xl bg-[radial-gradient(ellipse_at_50%_40%,rgba(20,184,166,0.11)_0%,rgba(56,189,248,0.065)_42%,rgba(12,17,24,0)_74%)]" />
      <div className="absolute top-0 left-[64%] -translate-x-1/2 w-[38%] h-[220px] rounded-full blur-2xl bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.075)_0%,rgba(20,184,166,0.035)_48%,transparent_74%)]" />

      {/* Full-Pane Centered Vector Cartography & Compass Rose */}
      <svg
        className="w-full h-full block pointer-events-none"
        viewBox="0 0 1600 900"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Full-Width Sweeping Latitude Arcs, Horizontal Sightlines & Ley-Line Trajectories */}
        <g fill="none">
          <path
            d="M 0 130 Q 800 28 1600 130"
            stroke="#14b8a6"
            strokeOpacity={0.055}
            strokeWidth={0.85}
          />
          <path
            d="M 0 280 Q 800 175 1600 280"
            stroke="#38bdf8"
            strokeOpacity={0.05}
            strokeWidth={0.8}
            strokeDasharray="7 9"
          />
          <path
            d="M 0 620 Q 800 725 1600 620"
            stroke="#38bdf8"
            strokeOpacity={0.05}
            strokeWidth={0.8}
            strokeDasharray="7 9"
          />
          <path
            d="M 0 770 Q 800 872 1600 770"
            stroke="#14b8a6"
            strokeOpacity={0.055}
            strokeWidth={0.85}
          />

          {/* Edge-to-Edge Horizontal Datum Sightlines (x=0 to x=1600) */}
          <line
            x1={0}
            y1={180}
            x2={1600}
            y2={180}
            stroke="#14b8a6"
            strokeOpacity={0.04}
            strokeWidth={0.75}
            strokeDasharray="4 10"
          />
          <line
            x1={0}
            y1={COMPASS_CY}
            x2={1600}
            y2={COMPASS_CY}
            stroke="#14b8a6"
            strokeOpacity={0.058}
            strokeWidth={0.85}
            strokeDasharray="8 10"
          />
          <line
            x1={0}
            y1={720}
            x2={1600}
            y2={720}
            stroke="#38bdf8"
            strokeOpacity={0.04}
            strokeWidth={0.75}
            strokeDasharray="4 10"
          />

          {/* Sweeping Curved Ley-Line Navigation Routes across full 0..1600 width */}
          <path
            d="M 0 540 C 420 340 1180 560 1600 320"
            stroke="#14b8a6"
            strokeOpacity={0.06}
            strokeWidth={0.95}
          />
          <path
            d="M 0 240 C 520 420 1080 180 1600 610"
            stroke="#38bdf8"
            strokeOpacity={0.052}
            strokeWidth={0.85}
            strokeDasharray="5 8"
          />

          {/* Flanking Longitude Meridian Arcs */}
          <path
            d="M 240 0 Q 370 450 240 900"
            stroke="#14b8a6"
            strokeOpacity={0.045}
            strokeWidth={0.75}
            strokeDasharray="4 8"
          />
          <path
            d="M 1360 0 Q 1230 450 1360 900"
            stroke="#14b8a6"
            strokeOpacity={0.045}
            strokeWidth={0.75}
            strokeDasharray="4 8"
          />
        </g>

        {/* Centered Compass Rose Concentric Orbital Rings (cx=800, cy=450) */}
        <g fill="none">
          <circle
            cx={COMPASS_CX}
            cy={COMPASS_CY}
            r={120}
            stroke="#38bdf8"
            strokeOpacity={0.065}
            strokeWidth={0.85}
          />
          <circle
            cx={COMPASS_CX}
            cy={COMPASS_CY}
            r={175}
            stroke="#14b8a6"
            strokeOpacity={0.058}
            strokeWidth={0.8}
            strokeDasharray="3 6"
          />
          <circle
            cx={COMPASS_CX}
            cy={COMPASS_CY}
            r={260}
            stroke="#38bdf8"
            strokeOpacity={0.07}
            strokeWidth={1.0}
          />
          <circle
            cx={COMPASS_CX}
            cy={COMPASS_CY}
            r={280}
            stroke="#14b8a6"
            strokeOpacity={0.05}
            strokeWidth={0.75}
          />
          <circle
            cx={COMPASS_CX}
            cy={COMPASS_CY}
            r={380}
            stroke="#14b8a6"
            strokeOpacity={0.065}
            strokeWidth={0.9}
            strokeDasharray="12 8 3 8"
          />
          <circle
            cx={COMPASS_CX}
            cy={COMPASS_CY}
            r={500}
            stroke="#38bdf8"
            strokeOpacity={0.05}
            strokeWidth={0.85}
          />
          <circle
            cx={COMPASS_CX}
            cy={COMPASS_CY}
            r={650}
            stroke="#14b8a6"
            strokeOpacity={0.048}
            strokeWidth={0.8}
            strokeDasharray="8 12"
          />
          <circle
            cx={COMPASS_CX}
            cy={COMPASS_CY}
            r={800}
            stroke="#38bdf8"
            strokeOpacity={0.044}
            strokeWidth={0.8}
            strokeDasharray="14 14"
          />
          <circle
            cx={COMPASS_CX}
            cy={COMPASS_CY}
            r={950}
            stroke="#14b8a6"
            strokeOpacity={0.04}
            strokeWidth={0.8}
          />

          {/* Segmented Bearing Arcs */}
          <path
            d={`M ${COMPASS_CX - 305} ${COMPASS_CY - 135} A 334 334 0 0 1 ${COMPASS_CX + 305} ${COMPASS_CY - 135}`}
            stroke="#38bdf8"
            strokeOpacity={0.065}
            strokeWidth={0.95}
          />
          <path
            d={`M ${COMPASS_CX - 305} ${COMPASS_CY + 135} A 334 334 0 0 0 ${COMPASS_CX + 305} ${COMPASS_CY + 135}`}
            stroke="#14b8a6"
            strokeOpacity={0.06}
            strokeWidth={0.9}
          />
        </g>

        {/* Fine Radial Degree Tick Marks */}
        <g>
          {COMPASS_INNER_TICKS.map((t, i) => (
            <line
              key={`cit-${i}`}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.major ? '#38bdf8' : '#14b8a6'}
              strokeOpacity={t.major ? 0.07 : t.medium ? 0.058 : 0.042}
              strokeWidth={t.major ? 0.95 : 0.65}
            />
          ))}
          {COMPASS_OUTER_TICKS.map((t, i) => (
            <line
              key={`cot-${i}`}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.major ? '#38bdf8' : '#14b8a6'}
              strokeOpacity={t.major ? 0.068 : t.medium ? 0.054 : 0.04}
              strokeWidth={t.major ? 0.9 : 0.65}
            />
          ))}
        </g>

        {/* 8-Point Mariner's Compass Rose & Corner-to-Corner Crosshairs */}
        <g fill="none">
          <polygon
            points={`${COMPASS_CX},${COMPASS_CY - 236} ${COMPASS_CX + 26},${COMPASS_CY - 26} ${COMPASS_CX + 236},${COMPASS_CY} ${COMPASS_CX + 26},${COMPASS_CY + 26} ${COMPASS_CX},${COMPASS_CY + 236} ${COMPASS_CX - 26},${COMPASS_CY + 26} ${COMPASS_CX - 236},${COMPASS_CY} ${COMPASS_CX - 26},${COMPASS_CY - 26}`}
            stroke="#38bdf8"
            strokeOpacity={0.065}
            strokeWidth={0.85}
          />
          <polygon
            points={`${COMPASS_CX + 140},${COMPASS_CY - 140} ${COMPASS_CX + 20},${COMPASS_CY} ${COMPASS_CX + 140},${COMPASS_CY + 140} ${COMPASS_CX},${COMPASS_CY + 20} ${COMPASS_CX - 140},${COMPASS_CY + 140} ${COMPASS_CX - 20},${COMPASS_CY} ${COMPASS_CX - 140},${COMPASS_CY - 140} ${COMPASS_CX},${COMPASS_CY - 20}`}
            stroke="#14b8a6"
            strokeOpacity={0.052}
            strokeWidth={0.75}
          />

          {/* Vertical Center Meridian (y=0 to y=900) & Full Diagonal Sightlines */}
          <line
            x1={COMPASS_CX}
            y1={0}
            x2={COMPASS_CX}
            y2={900}
            stroke="#38bdf8"
            strokeOpacity={0.055}
            strokeWidth={0.85}
            strokeDasharray="6 8"
          />
          <line
            x1={0}
            y1={0}
            x2={1600}
            y2={900}
            stroke="#38bdf8"
            strokeOpacity={0.044}
            strokeWidth={0.75}
            strokeDasharray="4 10"
          />
          <line
            x1={1600}
            y1={0}
            x2={0}
            y2={900}
            stroke="#14b8a6"
            strokeOpacity={0.044}
            strokeWidth={0.75}
            strokeDasharray="4 10"
          />
        </g>

        {/* Cardinal Diamond Nodes & Chart Waypoint Markers */}
        <g>
          {cardinalPoints.map((pt, idx) => (
            <g key={`cp-${idx}`}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={5.5}
                fill="#0c1118"
                stroke="#38bdf8"
                strokeOpacity={0.07}
                strokeWidth={0.85}
              />
              <circle cx={pt.x} cy={pt.y} r={1.6} fill="#14b8a6" fillOpacity={0.12} />
            </g>
          ))}
          {chartWaypoints.map((wp, idx) => (
            <g key={`wp-${idx}`}>
              <circle
                cx={wp.x}
                cy={wp.y}
                r={4}
                fill="none"
                stroke="#14b8a6"
                strokeOpacity={0.07}
                strokeWidth={0.8}
              />
              <circle cx={wp.x} cy={wp.y} r={1.3} fill="#38bdf8" fillOpacity={0.12} />
            </g>
          ))}
        </g>

        {/* Full-Canvas Starfield & Aether Motes (0..1600 x 0..900) */}
        <g>
          {CARTOGRAPHY_MOTES.map((mote, idx) => (
            <circle
              key={`cm-${idx}`}
              cx={mote.cx}
              cy={mote.cy}
              r={mote.r}
              fill={mote.color}
              fillOpacity={mote.opacity}
            />
          ))}
        </g>
      </svg>

      {/* Soft Edge Vignette keeping edges subtle without clipping center */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,transparent_42%,rgba(12,17,24,0.62)_100%)]" />
    </div>
  );
}

/** 10. Titles & Achievements: Warm Copper / Burnt Orange Hall of Honors & Triumphal Laurel Matrix **/
function HallOfHonorsArt() {
  const embers = useMemo(() => {
    return Array.from({ length: 44 }).map((_, i) => ({
      id: i,
      x: (i * 29 + 13) % 100,
      y: (i * 41 + 9) % 100,
      size: (i % 3) + 1.2,
      opacity: 0.22 + (i % 4) * 0.1,
    }));
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none select-none transform-gpu">
      <svg
        className="w-full h-full object-cover"
        viewBox="0 0 1920 1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="honorsCopperGlowFull" cx="50%" cy="42%" r="65%">
            <stop offset="0%" stopColor="#ea580c" stopOpacity="0.30" />
            <stop offset="35%" stopColor="#c2410c" stopOpacity="0.18" />
            <stop offset="70%" stopColor="#431407" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="honorsCrestGlow" cx="50%" cy="22%" r="36%">
            <stop offset="0%" stopColor="#fb923c" stopOpacity="0.18" />
            <stop offset="60%" stopColor="#9a3412" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="960" cy="460" r="880" fill="url(#honorsCopperGlowFull)" />
        <circle cx="960" cy="240" r="460" fill="url(#honorsCrestGlow)" />

        {/* Architectural Triumphal Rotunda, Radial Medallion & Burnt-Orange Grid */}
        <g stroke="#fb923c" opacity="0.32" strokeWidth="1.2" fill="none">
          {/* Concentric Honor Medallion Rings */}
          <circle cx="960" cy="480" r="470" stroke="#ea580c" strokeWidth="1.5" strokeDasharray="14 8" />
          <circle cx="960" cy="480" r="350" stroke="#f97316" strokeWidth="1.2" />
          <circle cx="960" cy="480" r="220" stroke="#fdba74" strokeWidth="1" strokeDasharray="6 6" />

          {/* Triumphal Column Ribs & Perspective Vault Grid */}
          <line x1="220" y1="120" x2="220" y2="1080" stroke="#c2410c" strokeWidth="1.4" />
          <line x1="540" y1="220" x2="540" y2="1080" stroke="#ea580c" strokeDasharray="6 6" strokeWidth="1.1" />
          <line x1="960" y1="60" x2="960" y2="1080" stroke="#fb923c" strokeDasharray="8 6" strokeWidth="1.3" opacity="0.6" />
          <line x1="1380" y1="220" x2="1380" y2="1080" stroke="#ea580c" strokeDasharray="6 6" strokeWidth="1.1" />
          <line x1="1700" y1="120" x2="1700" y2="1080" stroke="#c2410c" strokeWidth="1.4" />

          {/* Sweeping Gallery Arches & Horizontal Plinth Grid */}
          <path d="M 0 380 Q 960 90 1920 380" stroke="#f97316" strokeWidth="1.5" />
          <path d="M 0 520 Q 960 230 1920 520" stroke="#fb923c" strokeDasharray="8 6" strokeWidth="1.1" />
          <line x1="0" y1="740" x2="1920" y2="740" stroke="#ea580c" strokeWidth="1.2" />
          <line x1="0" y1="880" x2="1920" y2="880" stroke="#9a3412" strokeWidth="1.4" />

          {/* Heraldic Crown & Medallion Crests */}
          <polygon points="960,180 1055,310 960,440 865,310" stroke="#fb923c" strokeWidth="1.5" />
          <polygon points="960,220 1020,310 960,400 900,310" stroke="#fdba74" strokeDasharray="4 4" strokeWidth="1" />
          <circle cx="960" cy="310" r="16" stroke="#f97316" strokeWidth="1.4" />
        </g>

        {/* Warm Copper & Burnt Orange Sparks */}
        {embers.map((e) => (
          <circle
            key={e.id}
            cx={`${e.x}%`}
            cy={`${e.y}%`}
            r={e.size}
            fill={e.id % 3 === 0 ? '#f97316' : e.id % 3 === 1 ? '#fb923c' : '#fdba74'}
            opacity={e.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

/** 11. Field Operations: Static Electric Lime / Aether Green Ley-Line & Topographical Expedition Matrix **/
function FieldOperationsArt() {
  const spores = useMemo(() => {
    return Array.from({ length: 42 }).map((_, i) => ({
      id: i,
      x: (i * 31 + 17) % 100,
      y: (i * 43 + 11) % 100,
      size: (i % 3) + 1.1,
      opacity: 0.2 + (i % 4) * 0.08,
    }));
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none select-none transform-gpu">
      <svg
        className="w-full h-full object-cover"
        viewBox="0 0 1920 1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="fieldOpsLimeGlowFull" cx="50%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#84cc16" stopOpacity="0.26" />
            <stop offset="35%" stopColor="#65a30d" stopOpacity="0.14" />
            <stop offset="72%" stopColor="#365314" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="fieldOpsAetherNodeGlow" cx="50%" cy="22%" r="34%">
            <stop offset="0%" stopColor="#a3e635" stopOpacity="0.16" />
            <stop offset="65%" stopColor="#4d7c0f" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="960" cy="440" r="880" fill="url(#fieldOpsLimeGlowFull)" />
        <circle cx="960" cy="240" r="460" fill="url(#fieldOpsAetherNodeGlow)" />

        <g stroke="#a3e635" opacity="0.26" strokeWidth="1.2" fill="none">
          {/* Concentric Field Radar & Ley-Line Horizon Rings */}
          <circle cx="960" cy="500" r="480" stroke="#84cc16" strokeWidth="1.4" strokeDasharray="14 8" />
          <circle cx="960" cy="500" r="350" stroke="#a3e635" strokeWidth="1.1" />
          <circle cx="960" cy="500" r="210" stroke="#bef264" strokeWidth="1" strokeDasharray="6 6" />

          {/* Topographical Contour Paths */}
          <path d="M 0 360 Q 480 210 960 320 T 1920 280" stroke="#84cc16" strokeWidth="1.3" />
          <path d="M 0 540 Q 480 410 960 510 T 1920 460" stroke="#a3e635" strokeDasharray="8 6" strokeWidth="1.1" />
          <path d="M 0 760 Q 480 640 960 730 T 1920 690" stroke="#65a30d" strokeWidth="1.2" />

          {/* Meridian & Tactical Survey Grid */}
          <line x1="240" y1="80" x2="240" y2="1080" stroke="#4d7c0f" strokeWidth="1.2" />
          <line x1="960" y1="40" x2="960" y2="1080" stroke="#84cc16" strokeDasharray="6 6" strokeWidth="1.2" opacity="0.55" />
          <line x1="1680" y1="80" x2="1680" y2="1080" stroke="#4d7c0f" strokeWidth="1.2" />

          {/* Central Expedition Waymark */}
          <polygon points="960,190 1045,305 960,420 875,305" stroke="#a3e635" strokeWidth="1.4" />
          <circle cx="960" cy="305" r="14" stroke="#84cc16" strokeWidth="1.3" />
        </g>

        {spores.map((s) => (
          <circle
            key={s.id}
            cx={`${s.x}%`}
            cy={`${s.y}%`}
            r={s.size}
            fill={s.id % 3 === 0 ? '#84cc16' : s.id % 3 === 1 ? '#a3e635' : '#bef264'}
            opacity={s.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

/** 12. Triple Triad & Gold Saucer: Static Royal Magenta / Fuchsia Pavilion & Card Lattice **/
function GoldSaucerCasinoArt() {
  const sparks = useMemo(() => {
    return Array.from({ length: 42 }).map((_, i) => ({
      id: i,
      x: (i * 29 + 13) % 100,
      y: (i * 41 + 19) % 100,
      size: (i % 3) + 1.1,
      opacity: 0.2 + (i % 4) * 0.08,
    }));
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none select-none transform-gpu">
      <svg
        className="w-full h-full object-cover"
        viewBox="0 0 1920 1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="goldSaucerFuchsiaGlowFull" cx="50%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#d946ef" stopOpacity="0.26" />
            <stop offset="35%" stopColor="#a21caf" stopOpacity="0.15" />
            <stop offset="72%" stopColor="#4a044e" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="goldSaucerCrownGlow" cx="50%" cy="22%" r="34%">
            <stop offset="0%" stopColor="#f0abfc" stopOpacity="0.16" />
            <stop offset="65%" stopColor="#86198f" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="960" cy="440" r="880" fill="url(#goldSaucerFuchsiaGlowFull)" />
        <circle cx="960" cy="240" r="460" fill="url(#goldSaucerCrownGlow)" />

        <g stroke="#e879f9" opacity="0.26" strokeWidth="1.2" fill="none">
          {/* Concentric Wonder Square Wheel Rings */}
          <circle cx="960" cy="500" r="480" stroke="#d946ef" strokeWidth="1.4" strokeDasharray="14 8" />
          <circle cx="960" cy="500" r="350" stroke="#e879f9" strokeWidth="1.1" />
          <circle cx="960" cy="500" r="210" stroke="#f5d0fe" strokeWidth="1" strokeDasharray="6 6" />

          {/* Sweeping Pavilion Arches */}
          <path d="M 0 380 Q 960 90 1920 380" stroke="#d946ef" strokeWidth="1.4" />
          <path d="M 0 540 Q 960 260 1920 540" stroke="#e879f9" strokeDasharray="8 6" strokeWidth="1.1" />

          {/* Triple Triad 3x3 Center Lattice */}
          <rect x="810" y="210" width="300" height="300" rx="12" stroke="#e879f9" strokeWidth="1.2" opacity="0.45" />
          <line x1="910" y1="210" x2="910" y2="510" stroke="#d946ef" opacity="0.4" />
          <line x1="1010" y1="210" x2="1010" y2="510" stroke="#d946ef" opacity="0.4" />
          <line x1="810" y1="310" x2="1110" y2="310" stroke="#d946ef" opacity="0.4" />
          <line x1="810" y1="410" x2="1110" y2="410" stroke="#d946ef" opacity="0.4" />
          <polygon points="960,295 1025,360 960,425 895,360" stroke="#f0abfc" strokeWidth="1.3" />
        </g>

        {sparks.map((s) => (
          <circle
            key={s.id}
            cx={`${s.x}%`}
            cy={`${s.y}%`}
            r={s.size}
            fill={s.id % 3 === 0 ? '#d946ef' : s.id % 3 === 1 ? '#e879f9' : '#f5d0fe'}
            opacity={s.opacity}
          />
        ))}
      </svg>
    </div>
  );
}




