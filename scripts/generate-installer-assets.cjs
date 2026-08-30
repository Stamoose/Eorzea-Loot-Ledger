const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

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

// CRC32 table for PNG chunk generation
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
  }
  crcTable[i] = c;
}

function crc32(buf) {
  let crc = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ (-1)) >>> 0;
}

function createPngBuffer(width, height, drawFn) {
  const rowSize = width * 4 + 1; // 1 filter byte (0) + RGBA
  const rawData = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowSize;
    rawData[rowStart] = 0; // Filter: None
    for (let x = 0; x < width; x++) {
      const { r, g, b, a } = drawFn(x, y, width, height);
      const px = rowStart + 1 + x * 4;
      rawData[px] = r;
      rawData[px + 1] = g;
      rawData[px + 2] = b;
      rawData[px + 3] = a !== undefined ? a : 255;
    }
  }

  const compressed = zlib.deflateSync(rawData);

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type);
    const crcBuf = Buffer.alloc(4);
    const crcVal = crc32(Buffer.concat([typeBuf, data]));
    crcBuf.writeUInt32BE(crcVal, 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8); // 8-bit depth
  ihdr.writeUInt8(6, 9); // RGBA
  ihdr.writeUInt8(0, 10); // compression
  ihdr.writeUInt8(0, 11); // filter
  ihdr.writeUInt8(0, 12); // interlace

  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    pngSig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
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

// Generate Full Multi-Resolution Application Icon (.ico) (256, 128, 64, 48, 32, 16)
console.log('Generating multi-resolution 256x256 icon.ico...');
function drawIconPixel(x, y, w, h) {
  const cX = w / 2;
  const cY = h / 2;
  const dx = x - cX;
  const dy = y - cY;
  const dist = Math.hypot(dx, dy);
  const maxR = w / 2 - 1.5;

  if (dist > maxR) {
    return { r: 0, g: 0, b: 0, a: 0 }; // Transparent corners for smooth circle
  }

  // Outer Gold Filigree Ring
  if (dist > maxR - Math.max(2, w * 0.05)) {
    return { r: 212, g: 175, b: 55, a: 255 };
  }

  // Inner Dark Gradient
  let r = 11 + Math.round((y / h) * 16);
  let g = 14 + Math.round((y / h) * 20);
  let b = 26 + Math.round((y / h) * 35);

  // Crystal Aether Glow
  const glowDist = dist / (w * 0.45);
  if (glowDist < 1) {
    const glow = Math.pow(1 - glowDist, 1.8);
    r = Math.min(255, Math.round(r + 30 * glow));
    g = Math.min(255, Math.round(g + 140 * glow));
    b = Math.min(255, Math.round(b + 235 * glow));
  }

  // Central Crystal Diamond
  const diamond = (Math.abs(dx * 1.3) + Math.abs(dy)) / (w * 0.28);
  if (diamond < 1.0) {
    if (diamond < 0.28) {
      return { r: 255, g: 255, b: 255, a: 255 }; // Diamond white center
    } else if (diamond < 0.7) {
      return { r: 56, g: 189, b: 248, a: 255 }; // Cyan aether facet
    } else {
      return { r: 212, g: 175, b: 55, a: 255 }; // Gold rim
    }
  }

  return { r, g, b, a: 255 };
}

function createFullIcoBuffer() {
  const sizes = [256, 128, 64, 48, 32, 16];
  const pngs = sizes.map(s => ({ size: s, data: createPngBuffer(s, s, drawIconPixel) }));

  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type 1 = Icon
  header.writeUInt16LE(pngs.length, 4); // Count of images

  let offset = 6 + pngs.length * 16;
  const dirEntries = [];
  const imageBuffers = [];

  for (const item of pngs) {
    const dir = Buffer.alloc(16);
    dir.writeUInt8(item.size === 256 ? 0 : item.size, 0); // Width: 0 indicates 256
    dir.writeUInt8(item.size === 256 ? 0 : item.size, 1); // Height: 0 indicates 256
    dir.writeUInt8(0, 2); // Color palette count (0 = >=8bpp)
    dir.writeUInt8(0, 3); // Reserved
    dir.writeUInt16LE(1, 4); // Color planes
    dir.writeUInt16LE(32, 6); // Bits per pixel (32-bit RGBA)
    dir.writeUInt32LE(item.data.length, 8); // Size of image buffer
    dir.writeUInt32LE(offset, 12); // Offset in ICO file
    dirEntries.push(dir);
    imageBuffers.push(item.data);
    offset += item.data.length;
  }

  return Buffer.concat([header, ...dirEntries, ...imageBuffers]);
}

fs.writeFileSync(path.join(buildDir, 'icon.ico'), createFullIcoBuffer());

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

