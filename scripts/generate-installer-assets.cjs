const fs = require('fs');
const path = require('path');

const buildDir = path.join(__dirname, '..', 'build');
if (!fs.existsSync(buildDir)) {
  fs.mkdirSync(buildDir, { recursive: true });
}

// 24-bit BMP generator without external dependencies
function createBmpBuffer(width, height, drawFn) {
  const rowSize = Math.floor((24 * width + 31) / 32) * 4; // 4-byte aligned
  const pixelArraySize = rowSize * height;
  const fileSize = 54 + pixelArraySize;

  const buf = Buffer.alloc(fileSize);

  // BMP Header
  buf.write('BM', 0); // Type
  buf.writeUInt32LE(fileSize, 2); // File size
  buf.writeUInt16LE(0, 6); // Reserved 1
  buf.writeUInt16LE(0, 8); // Reserved 2
  buf.writeUInt32LE(54, 10); // Offset to pixel data

  // DIB Header (BITMAPINFOHEADER)
  buf.writeUInt32LE(40, 14); // Header size
  buf.writeInt32LE(width, 18); // Width
  buf.writeInt32LE(height, 22); // Height (positive = bottom-up)
  buf.writeUInt16LE(1, 26); // Planes
  buf.writeUInt16LE(24, 28); // Bit count (24 bit RGB)
  buf.writeUInt32LE(0, 30); // Compression (0 = BI_RGB)
  buf.writeUInt32LE(pixelArraySize, 34); // Image size
  buf.writeInt32LE(2835, 38); // X pixels per meter (~72 DPI)
  buf.writeInt32LE(2835, 42); // Y pixels per meter
  buf.writeUInt32LE(0, 46); // Colors used
  buf.writeUInt32LE(0, 50); // Important colors

  // Draw pixels
  for (let y = 0; y < height; y++) {
    // BMP is bottom-up
    const actualY = height - 1 - y;
    const rowOffset = 54 + actualY * rowSize;
    for (let x = 0; x < width; x++) {
      const { r, g, b } = drawFn(x, y, width, height);
      const pixelOffset = rowOffset + x * 3;
      buf[pixelOffset] = b; // BMP is BGR
      buf[pixelOffset + 1] = g;
      buf[pixelOffset + 2] = r;
    }
  }

  return buf;
}

// Generate Installer Header (150x57) - FFXIV Dark Navy & Gold Filigree Aesthetic
console.log('Generating installerHeader.bmp (150x57)...');
const headerBmp = createBmpBuffer(150, 57, (x, y, w, h) => {
  // Deep obsidian sapphire background with subtle vertical gradient
  const grad = y / h;
  let r = Math.round(11 + grad * 12);
  let g = Math.round(14 + grad * 16);
  let b = Math.round(24 + grad * 28);

  // Gold border frame (1px inner, 1px outer)
  if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
    return { r: 180, g: 140, b: 50 }; // Antique gold border
  }
  if (x === 2 || x === w - 3 || y === 2 || y === h - 3) {
    return { r: 90, g: 70, b: 25 }; // Shadow gold
  }

  // Right-side Glowing Aether Crystal Motif (centered around x=125, y=28)
  const dx = x - 125;
  const dy = y - 28;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Crystal diamond shape
  const diamondDist = Math.abs(dx * 1.5) + Math.abs(dy);
  if (diamondDist < 16) {
    if (diamondDist < 6) {
      return { r: 240, g: 255, b: 255 }; // Bright cyan/white core
    } else if (diamondDist < 12) {
      return { r: 56, g: 189, b: 248 }; // Sky blue aether
    } else {
      return { r: 212, g: 175, b: 55 }; // Gold crystal rim
    }
  }

  // Soft aether glow around crystal
  if (dist < 26) {
    const glow = (1 - dist / 26) * 0.45;
    r = Math.min(255, Math.round(r + 30 * glow));
    g = Math.min(255, Math.round(g + 120 * glow));
    b = Math.min(255, Math.round(b + 200 * glow));
  }

  // Subtle gold accent horizontal bar at bottom
  if (y === h - 4 && x > 8 && x < w - 8) {
    return { r: 212, g: 175, b: 55 };
  }

  return { r, g, b };
});
fs.writeFileSync(path.join(buildDir, 'installerHeader.bmp'), headerBmp);

// Generate Installer Sidebar (164x314) - FFXIV Dawntrail Dark Obsidian & Gold filigree
console.log('Generating installerSidebar.bmp (164x314)...');
const sidebarBmp = createBmpBuffer(164, 314, (x, y, w, h) => {
  // Deep void dark gradient
  const vGrad = y / h;
  let r = Math.round(7 + vGrad * 12);
  let g = Math.round(10 + vGrad * 15);
  let b = Math.round(18 + vGrad * 26);

  // Ornate Double Gold Border
  if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
    return { r: 212, g: 175, b: 55 }; // Outer gold line
  }
  if (x === 3 || x === w - 4 || y === 3 || y === h - 4) {
    return { r: 140, g: 105, b: 35 }; // Inner accent gold
  }

  // Corner decorative flourishes
  const cornerDistTL = Math.hypot(x - 10, y - 10);
  const cornerDistTR = Math.hypot(x - (w - 10), y - 10);
  const cornerDistBL = Math.hypot(x - 10, y - (h - 10));
  const cornerDistBR = Math.hypot(x - (w - 10), y - (h - 10));
  if (cornerDistTL < 6 || cornerDistTR < 6 || cornerDistBL < 6 || cornerDistBR < 6) {
    return { r: 235, g: 195, b: 85 };
  }

  // Central Aether Crystal Crest (Center X: 82, Y: 85)
  const cX = 82;
  const cY = 85;
  const cDx = x - cX;
  const cDy = y - cY;
  const cDist = Math.sqrt(cDx * cDx + cDy * cDy);

  // Aetherial outer glow
  if (cDist < 55) {
    const aetherGlow = Math.pow(1 - cDist / 55, 2);
    r = Math.min(255, Math.round(r + 30 * aetherGlow));
    g = Math.min(255, Math.round(g + 140 * aetherGlow));
    b = Math.min(255, Math.round(b + 230 * aetherGlow));
  }

  // Outer Gold Sun Ring / Astrologian Dial
  if (Math.abs(cDist - 34) < 2) {
    return { r: 230, g: 185, b: 70 };
  }

  // Inner Crystal Diamond
  const diamond = Math.abs(cDx * 1.3) + Math.abs(cDy * 0.9);
  if (diamond < 24) {
    if (diamond < 7) {
      return { r: 255, g: 255, b: 255 }; // Diamond brilliant center
    } else if (diamond < 15) {
      return { r: 56, g: 189, b: 248 }; // Blue aether facet
    } else {
      return { r: 212, g: 175, b: 55 }; // Gold filigree bezel
    }
  }

  // Horizontal Gold Dividers
  if ((y === 165 || y === 167) && x > 20 && x < w - 20) {
    return { r: 212, g: 175, b: 55 };
  }
  if ((y === 265 || y === 267) && x > 20 && x < w - 20) {
    return { r: 180, g: 140, b: 50 };
  }

  // Micro stardust particles
  const noise = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  if ((noise - Math.floor(noise)) > 0.992) {
    return { r: 200, g: 225, b: 255 };
  }

  return { r, g, b };
});
fs.writeFileSync(path.join(buildDir, 'installerSidebar.bmp'), sidebarBmp);
fs.writeFileSync(path.join(buildDir, 'uninstallerSidebar.bmp'), sidebarBmp);

// Generate crisp 256x256 Application Icon (.ico)
console.log('Generating icon.ico...');
function createIcoBuffer() {
  const size = 64;
  const bmp = createBmpBuffer(size, size, (x, y, w, h) => {
    const cX = w / 2;
    const cY = h / 2;
    const dx = x - cX;
    const dy = y - cY;
    const dist = Math.hypot(dx, dy);

    // Rounded app icon shape
    if (dist > size / 2 - 2) {
      return { r: 0, g: 0, b: 0 };
    }

    // Outer gold border
    if (dist > size / 2 - 5) {
      return { r: 220, g: 180, b: 65 };
    }

    // Background gradient
    let r = 12 + Math.round((y / h) * 15);
    let g = 16 + Math.round((y / h) * 20);
    let b = 28 + Math.round((y / h) * 35);

    // Center Crystal Motif
    const diamond = Math.abs(dx * 1.2) + Math.abs(dy);
    if (diamond < 18) {
      if (diamond < 6) return { r: 255, g: 255, b: 255 };
      if (diamond < 12) return { r: 56, g: 189, b: 248 };
      return { r: 212, g: 175, b: 55 };
    }

    if (dist < 24) {
      const glow = (1 - dist / 24) * 0.4;
      r = Math.min(255, Math.round(r + 40 * glow));
      g = Math.min(255, Math.round(g + 140 * glow));
      b = Math.min(255, Math.round(b + 220 * glow));
    }

    return { r, g, b };
  });

  // Wrap BMP in ICO header
  const icoHeader = Buffer.alloc(6 + 16);
  icoHeader.writeUInt16LE(0, 0); // Reserved
  icoHeader.writeUInt16LE(1, 2); // Type 1 = Icon
  icoHeader.writeUInt16LE(1, 4); // 1 Image

  icoHeader.writeUInt8(size, 6); // Width
  icoHeader.writeUInt8(size, 7); // Height
  icoHeader.writeUInt8(0, 8); // Color count (0 = >=8bpp)
  icoHeader.writeUInt8(0, 9); // Reserved
  icoHeader.writeUInt16LE(1, 10); // Color planes
  icoHeader.writeUInt16LE(24, 12); // Bits per pixel
  icoHeader.writeUInt32LE(bmp.length, 14); // Size of image data
  icoHeader.writeUInt32LE(22, 18); // Offset of image data (6 + 16 = 22)

  return Buffer.concat([icoHeader, bmp]);
}

fs.writeFileSync(path.join(buildDir, 'icon.ico'), createIcoBuffer());

// Generate Custom NSIS Script with Shortcut Options & Custom FFXIV Styling
console.log('Generating installer.nsh...');
const nsisScript = `
!include "MUI2.nsh"

; Custom Dark FFXIV UI Styling for NSIS Wizard
!define MUI_BGCOLOR "0B0E14"
!define MUI_TEXTCOLOR "E2E8F0"

; Enable standard shortcut prompt macros
!macro customHeader
  DetailPrint "Configuring Eorzea Loot Ledger FFXIV Companion..."
!macroend

!macro customInstall
  ; Explicitly ensure Desktop Shortcut creation support
  CreateShortCut "$DESKTOP\\Eorzea Loot Ledger.lnk" "$INSTDIR\\Eorzea Loot Ledger.exe" "" "$INSTDIR\\Eorzea Loot Ledger.exe" 0
  CreateDirectory "$SMPROGRAMS\\Eorzea Loot Ledger"
  CreateShortCut "$SMPROGRAMS\\Eorzea Loot Ledger\\Eorzea Loot Ledger.lnk" "$INSTDIR\\Eorzea Loot Ledger.exe" "" "$INSTDIR\\Eorzea Loot Ledger.exe" 0
  CreateShortCut "$SMPROGRAMS\\Eorzea Loot Ledger\\Uninstall Eorzea Loot Ledger.lnk" "$INSTDIR\\Uninstall Eorzea Loot Ledger.exe" "" "$INSTDIR\\Uninstall Eorzea Loot Ledger.exe" 0
!macroend

!macro customUnInstall
  Delete "$DESKTOP\\Eorzea Loot Ledger.lnk"
  Delete "$SMPROGRAMS\\Eorzea Loot Ledger\\Eorzea Loot Ledger.lnk"
  Delete "$SMPROGRAMS\\Eorzea Loot Ledger\\Uninstall Eorzea Loot Ledger.lnk"
  RMDir "$SMPROGRAMS\\Eorzea Loot Ledger"
!macroend
`;

fs.writeFileSync(path.join(buildDir, 'installer.nsh'), nsisScript.trim());
console.log('✅ All installer assets and custom NSIS configuration generated successfully in /build!');
