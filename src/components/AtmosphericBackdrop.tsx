import React, { useMemo } from 'react';

interface AtmosphericBackdropProps {
  activeTab: 'inventory' | 'gear' | 'glamour' | 'relic_planner' | 'encyclopedia' | 'analytics';
  isDarkMode: boolean;
  opacity?: number; // 0 to 100
}

export const AtmosphericBackdrop: React.FC<AtmosphericBackdropProps> = ({
  activeTab,
  isDarkMode,
  opacity = 40,
}) => {
  if (!isDarkMode) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none transition-opacity duration-300 ease-out"
      style={{ opacity: opacity / 100 }}
    >
      {/* Full-Page Unified Procedural Vector Linework Backgrounds */}
      {activeTab === 'inventory' && <InventoryVaultArt />}
      {activeTab === 'gear' && <CrystalSanctuaryArt />}
      {activeTab === 'glamour' && <FashionAtelierArt />}
      {activeTab === 'relic_planner' && <RelicForgeArt />}
      {activeTab === 'encyclopedia' && <GubalLibraryArt />}
      {activeTab === 'analytics' && <AstrologianObservatoryArt />}

      {/* Atmospheric Soft Depth Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,transparent_20%,rgba(6,8,14,0.45)_70%,#06080E_100%)]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#06080E] via-transparent to-[#06080E]/60" />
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

/** 3. Relic & Quest Planner: Arcane Blacksmith Workshop & Alchemy Lattice (Evenly distributed) **/
function RelicForgeArt() {
  const embers = useMemo(() => {
    return Array.from({ length: 45 }).map((_, i) => ({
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
          <radialGradient id="forgeGlowFull" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#ea580c" stopOpacity="0.22" />
            <stop offset="45%" stopColor="#7c2d12" stopOpacity="0.1" />
            <stop offset="85%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="960" cy="540" r="850" fill="url(#forgeGlowFull)" />

        {/* Full-Page Arcane Alchemy Transmutation Lattice & Blueprint Grid */}
        <g stroke="#f97316" opacity="0.3" strokeWidth="1.2" fill="none">
          {/* Large Balanced Alchemy Array spanning the canvas */}
          <circle cx="960" cy="540" r="480" strokeWidth="1.5" strokeDasharray="12 8" />
          <circle cx="960" cy="540" r="360" strokeWidth="1.2" />
          <circle cx="960" cy="540" r="240" strokeDasharray="6 6" />

          {/* Tri-Element Alchemy Sacred Geometry */}
          <polygon points="960,180 1271,720 649,720" stroke="#ea580c" strokeWidth="1.5" />
          <polygon points="960,900 1271,360 649,360" stroke="#ea580c" strokeWidth="1.5" />

          {/* Diagonal Ray Calibrations */}
          <line x1="200" y1="100" x2="1720" y2="980" stroke="#f97316" strokeDasharray="8 8" opacity="0.4" />
          <line x1="1720" y1="100" x2="200" y2="980" stroke="#f97316" strokeDasharray="8 8" opacity="0.4" />
          <line x1="960" y1="40" x2="960" y2="1040" stroke="#ea580c" strokeDasharray="4 6" opacity="0.4" />
          <line x1="60" y1="540" x2="1860" y2="540" stroke="#ea580c" strokeDasharray="4 6" opacity="0.4" />

          {/* Secondary Forge Seals (Left & Right Balanced Hubs) */}
          <g transform="translate(420, 540)">
            <circle cx="0" cy="0" r="90" stroke="#c084fc" strokeWidth="1.2" strokeDasharray="4 4" />
            <polygon points="0,-70 60,35 -60,35" stroke="#e879f9" />
          </g>
          <g transform="translate(1500, 540)">
            <circle cx="0" cy="0" r="90" stroke="#c084fc" strokeWidth="1.2" strokeDasharray="4 4" />
            <polygon points="0,70 60,-35 -60,-35" stroke="#e879f9" />
          </g>

          {/* Top Lintel & Horizontal Tool Rail */}
          <line x1="0" y1="160" x2="1920" y2="160" stroke="#f97316" strokeWidth="1.5" />
          <line x1="0" y1="200" x2="1920" y2="200" stroke="#f97316" strokeDasharray="8 6" />
        </g>

        {/* Rising Arcane Embers */}
        {embers.map((e) => (
          <circle
            key={e.id}
            cx={`${e.x}%`}
            cy={`${e.y}%`}
            r={e.size}
            fill={e.id % 2 === 0 ? '#fb923c' : '#c084fc'}
            opacity={e.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

/** 4. Loot Database: Great Gubal Archival Library Dome & Study Arches (Evenly distributed) **/
function GubalLibraryArt() {
  const runes = useMemo(() => {
    return Array.from({ length: 42 }).map((_, i) => ({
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
          <radialGradient id="gubalGlowFull" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.22" />
            <stop offset="45%" stopColor="#0f172a" stopOpacity="0.1" />
            <stop offset="90%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="960" cy="460" r="850" fill="url(#gubalGlowFull)" />

        {/* Full-Width Sharlayan Archival Library Dome Ribs & Archival Grids */}
        <g stroke="#60a5fa" opacity="0.3" strokeWidth="1.2" fill="none">
          {/* Grand Library Ceiling Arch Matrix spanning the full scene */}
          <path d="M 0 350 Q 960 60 1920 350" strokeWidth="1.5" />
          <path d="M 0 450 Q 960 160 1920 450" strokeDasharray="8 6" strokeWidth="1.2" />
          <path d="M 0 550 Q 960 260 1920 550" strokeWidth="1.2" />

          {/* Perspective Bookstack Pillars evenly spaced across the entire page */}
          <line x1="200" y1="200" x2="200" y2="1080" strokeWidth="1.5" stroke="#3b82f6" />
          <line x1="560" y1="300" x2="560" y2="1080" strokeWidth="1.2" stroke="#3b82f6" strokeDasharray="6 4" />
          <line x1="960" y1="180" x2="960" y2="1080" strokeWidth="1.5" stroke="#fbbf24" strokeDasharray="8 6" />
          <line x1="1360" y1="300" x2="1360" y2="1080" strokeWidth="1.2" stroke="#3b82f6" strokeDasharray="6 4" />
          <line x1="1720" y1="200" x2="1720" y2="1080" strokeWidth="1.5" stroke="#3b82f6" />

          {/* Bookshelf Horizon Tier Shelves */}
          <line x1="0" y1="720" x2="1920" y2="720" stroke="#3b82f6" strokeWidth="1.2" />
          <line x1="0" y1="880" x2="1920" y2="880" stroke="#3b82f6" strokeWidth="1.5" />

          {/* Sharlayan Astrolabe Seal Rosette (Top Center) */}
          <circle cx="960" cy="180" r="80" stroke="#fbbf24" strokeWidth="1.5" />
          <circle cx="960" cy="180" r="60" stroke="#60a5fa" strokeDasharray="6 4" />
          <polygon points="960,120 1012,210 908,210" stroke="#fbbf24" />
          <polygon points="960,240 1012,150 908,150" stroke="#fbbf24" />
        </g>

        {/* Floating Arcane Knowledge Script Runes Across Canvas */}
        {runes.map((r) => (
          <circle
            key={r.id}
            cx={`${r.x}%`}
            cy={`${r.y}%`}
            r={r.size}
            fill={r.id % 2 === 0 ? '#93c5fd' : '#fde047'}
            opacity={r.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

/** 5. Storage & Gil Analytics: Astrologian Star Chart & Celestial Harmonics (Evenly distributed) **/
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
          <radialGradient id="astroGlowFull" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.22" />
            <stop offset="45%" stopColor="#0891b2" stopOpacity="0.1" />
            <stop offset="90%" stopColor="#06080E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="960" cy="500" r="850" fill="url(#astroGlowFull)" />

        {/* Full-Page Celestial Star Map & Astrological Armillary Array */}
        <g stroke="#818cf8" opacity="0.3" strokeWidth="1.2" fill="none">
          {/* Sweeping Planetary Orbit Rings spanning the entire canvas */}
          <ellipse cx="960" cy="540" rx="900" ry="400" strokeWidth="1.5" transform="rotate(-15 960 540)" />
          <ellipse cx="960" cy="540" rx="860" ry="340" strokeWidth="1.2" strokeDasharray="8 6" transform="rotate(20 960 540)" />
          <ellipse cx="960" cy="540" rx="920" ry="260" stroke="#38bdf8" strokeDasharray="4 8" transform="rotate(-35 960 540)" />

          {/* Coordinate Grid Calibrations */}
          <line x1="0" y1="540" x2="1920" y2="540" strokeWidth="1" strokeDasharray="10 8" stroke="#67e8f9" opacity="0.4" />
          <line x1="960" y1="0" x2="960" y2="1080" strokeWidth="1" strokeDasharray="10 8" stroke="#67e8f9" opacity="0.4" />

          {/* Astrologian Major Cardinal Meridian Rings (Evenly spaced) */}
          <circle cx="480" cy="540" r="160" stroke="#06b6d4" strokeDasharray="6 6" strokeWidth="1" />
          <circle cx="960" cy="540" r="260" stroke="#818cf8" strokeWidth="1.5" />
          <circle cx="1440" cy="540" r="160" stroke="#fbbf24" strokeDasharray="6 6" strokeWidth="1" />

          {/* Major Constellation Polyline Web spanning the viewport */}
          <g stroke="#67e8f9" strokeWidth="1.2" opacity="0.75">
            {/* Left Constellation (The Bole) */}
            <polyline points="220,380 340,320 460,400 580,340 680,420" />
            <circle cx="220" cy="380" r="4" fill="#67e8f9" />
            <circle cx="340" cy="320" r="4" fill="#fbbf24" />
            <circle cx="460" cy="400" r="5" fill="#e0f2fe" />
            <circle cx="580" cy="340" r="4" fill="#67e8f9" />
            <circle cx="680" cy="420" r="5" fill="#fbbf24" />

            {/* Right Constellation (The Spire / Arrow) */}
            <polyline points="1240,420 1360,340 1480,380 1600,320 1720,400" stroke="#fde047" />
            <circle cx="1240" cy="420" r="4" fill="#fef08a" />
            <circle cx="1360" cy="340" r="5" fill="#67e8f9" />
            <circle cx="1480" cy="380" r="4" fill="#fef08a" />
            <circle cx="1600" cy="320" r="5" fill="#fef08a" />
            <circle cx="1720" cy="400" r="4" fill="#67e8f9" />
          </g>
        </g>

        {/* Field of Distant Eorzean Stars across entire canvas */}
        {stars.map((s) => (
          <circle
            key={s.id}
            cx={`${s.x}%`}
            cy={`${s.y}%`}
            r={s.size}
            fill="#c7d2fe"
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

